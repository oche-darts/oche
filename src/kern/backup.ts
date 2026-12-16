import { BACKUP_TABELLEN, DATAMODEL_VERSIE, nieuwId, type BackupTabel, type OcheDb } from './db';
import type { BackupLogRegel } from './typen';

// Back-ups maken, controleren en terugzetten (tab 8, Back-ups en Herstellen).
// Dit deel kent geen scherm en geen browsermap, zodat het met tests te controleren is.

export interface BackupInhoud {
  app: 'Oche';
  datamodelVersie: number;
  appVersie: string;
  modus: 'echt' | 'test';
  exportDatum: string;
  tabellen: Record<BackupTabel, unknown[]>;
}

export async function maakBackupInhoud(db: OcheDb, appVersie: string, modus: 'echt' | 'test'): Promise<BackupInhoud> {
  const tabellen = {} as Record<BackupTabel, unknown[]>;
  await db.transaction('r', BACKUP_TABELLEN.map((t) => db.table(t)), async () => {
    for (const t of BACKUP_TABELLEN) tabellen[t] = await db.table(t).toArray();
  });
  return { app: 'Oche', datamodelVersie: DATAMODEL_VERSIE, appVersie, modus, exportDatum: new Date().toISOString(), tabellen };
}

function tweeCijfers(n: number) {
  return String(n).padStart(2, '0');
}

/** oche-backup-2026-12-13-2130.json; handmatige en test-back-ups herken je aan de naam. */
export function bestandsnaam(soort: BackupLogRegel['soort'], datum: Date, modus: 'echt' | 'test') {
  const d = `${datum.getFullYear()}-${tweeCijfers(datum.getMonth() + 1)}-${tweeCijfers(datum.getDate())}-${tweeCijfers(datum.getHours())}${tweeCijfers(datum.getMinutes())}`;
  const test = modus === 'test' ? 'test-' : '';
  const extra = soort === 'automatisch' ? '' : `${soort}-`;
  return `oche-${test}backup-${extra}${d}.json`;
}

const AUTO_PATROON = /^oche-(test-)?backup-(\d{4})-(\d{2})-(\d{2})-(\d{4})\.json$/;

/**
 * Welke automatische back-ups mogen weg: Oche houdt de laatste 30, plus de laatste van elke maand
 * voor 12 maanden. Handmatige en andere back-ups worden nooit verwijderd.
 */
export function teVerwijderen(namen: string[], nu: Date, modus: 'echt' | 'test'): string[] {
  const auto = namen
    .map((naam) => ({ naam, m: AUTO_PATROON.exec(naam) }))
    .filter((x) => x.m && (modus === 'test') === !!x.m[1])
    .map((x) => ({ naam: x.naam, sleutel: `${x.m![2]}${x.m![3]}${x.m![4]}${x.m![5]}`, maand: `${x.m![2]}-${x.m![3]}` }))
    .sort((a, b) => b.sleutel.localeCompare(a.sleutel));

  const houden = new Set(auto.slice(0, 30).map((x) => x.naam));
  const grens = new Date(nu.getFullYear(), nu.getMonth() - 11, 1);
  const grensMaand = `${grens.getFullYear()}-${tweeCijfers(grens.getMonth() + 1)}`;
  const gezieneMaanden = new Set<string>();
  for (const x of auto) {
    if (x.maand < grensMaand || gezieneMaanden.has(x.maand)) continue;
    gezieneMaanden.add(x.maand);
    houden.add(x.naam);
  }
  return auto.filter((x) => !houden.has(x.naam)).map((x) => x.naam);
}

export interface Controle {
  geldig: boolean;
  fout?: string;
  inhoud?: BackupInhoud;
  samenvatting?: { spelers: number; wedstrijden: number; legs: number; beurten: number; datum: string; testgegevens: boolean };
}

/** Controleert een back-upbestand voordat het wordt teruggezet. */
export function controleerBackup(tekst: string): Controle {
  let data: unknown;
  try {
    data = JSON.parse(tekst);
  } catch {
    return { geldig: false, fout: 'Dit is geen leesbaar back-upbestand.' };
  }
  const b = data as Partial<BackupInhoud>;
  if (b?.app !== 'Oche' || typeof b.datamodelVersie !== 'number' || typeof b.tabellen !== 'object' || !b.tabellen) {
    return { geldig: false, fout: 'Dit bestand is geen back-up van Oche.' };
  }
  if (b.datamodelVersie > DATAMODEL_VERSIE) {
    return { geldig: false, fout: 'Deze back-up komt van een nieuwere versie van Oche. Werk Oche eerst bij.' };
  }
  for (const t of BACKUP_TABELLEN) {
    const rijen = (b.tabellen as Record<string, unknown>)[t];
    if (rijen !== undefined && !Array.isArray(rijen)) {
      return { geldig: false, fout: `De back-up is beschadigd (tabel ${t}).` };
    }
  }
  const tel = (t: BackupTabel) => ((b.tabellen as Record<string, unknown[]>)[t] ?? []).length;
  return {
    geldig: true,
    inhoud: zetOm(b as BackupInhoud),
    samenvatting: {
      spelers: tel('spelers'),
      wedstrijden: tel('wedstrijden'),
      legs: tel('legs'),
      beurten: tel('beurten'),
      datum: b.exportDatum ?? '',
      testgegevens: b.modus === 'test',
    },
  };
}

/** Zet een back-up van een oudere datamodelversie om naar de huidige. Bij versie 1 is er nog niets om te zetten. */
function zetOm(inhoud: BackupInhoud): BackupInhoud {
  return inhoud;
}

/** Vervangt alle gegevens door die uit de back-up, in één keer: lukt het niet, dan blijft alles zoals het was. */
export async function zetTerug(db: OcheDb, inhoud: BackupInhoud) {
  await db.transaction('rw', [...BACKUP_TABELLEN.map((t) => db.table(t)), db.cache], async () => {
    for (const t of BACKUP_TABELLEN) {
      await db.table(t).clear();
      const rijen = inhoud.tabellen[t] ?? [];
      if (rijen.length) await db.table(t).bulkAdd(rijen);
    }
    await db.cache.clear();
  });
}

export async function logBackup(db: OcheDb, regel: Omit<BackupLogRegel, 'id' | 'tijdstip'>) {
  await db.backuplog.add({ id: nieuwId(), tijdstip: new Date().toISOString(), ...regel });
}

/** Moet Oche herinneren aan een back-up? Na 7 dagen zonder geslaagde back-up, als er gegevens zijn. */
export function herinneringNodig(laatsteGeslaagd: string | undefined, nu: Date, heeftGegevens: boolean) {
  if (!heeftGegevens) return false;
  if (!laatsteGeslaagd) return true;
  return nu.getTime() - new Date(laatsteGeslaagd).getTime() > 7 * 24 * 3600 * 1000;
}
