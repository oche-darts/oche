import { VERSIE } from '../version';
import {
  bestandsnaam, controleerBackup, herinneringNodig, logBackup, maakBackupInhoud, teVerwijderen, zetTerug,
  type Controle,
} from './backup';
import { BACKUP_TABELLEN } from './db';
import { bewaarSysteem, db, leesSysteem, modus } from './systeem';
import type { BackupLogRegel } from './typen';

// Back-ups in de browser: de gekozen map, automatische back-ups na een sessie en handmatige back-ups.

export type MapStatus = 'geen' | 'toegestaan' | 'vraag' | 'niet-ondersteund';

export interface BackupStatus {
  map: MapStatus;
  mapNaam?: string;
  laatsteGeslaagd?: string;
  laatsteFout?: string;
  herinnering: boolean;
}

const luisteraars = new Set<(s: BackupStatus) => void>();
let status: BackupStatus = { map: 'geen', herinnering: false };

export function volgStatus(f: (s: BackupStatus) => void) {
  luisteraars.add(f);
  f(status);
  return () => void luisteraars.delete(f);
}

function zet(s: Partial<BackupStatus>) {
  status = { ...status, ...s };
  luisteraars.forEach((f) => f(status));
}

const kanMapKiezen = () => typeof window !== 'undefined' && 'showDirectoryPicker' in window;

async function map(): Promise<FileSystemDirectoryHandle | undefined> {
  return leesSysteem<FileSystemDirectoryHandle>('backupmap');
}

export async function verversStatus() {
  if (!kanMapKiezen()) {
    zet({ map: 'niet-ondersteund' });
  } else {
    const handle = await map();
    if (!handle) zet({ map: 'geen', mapNaam: undefined });
    else {
      const p = await handle.queryPermission({ mode: 'readwrite' });
      zet({ map: p === 'granted' ? 'toegestaan' : 'vraag', mapNaam: handle.name });
    }
  }
  const log = await db().backuplog.orderBy('tijdstip').reverse().toArray();
  const geslaagd = log.find((r) => r.gelukt);
  const laatste = log[0];
  const heeftGegevens = (await db().wedstrijden.count()) > 0;
  zet({
    laatsteGeslaagd: geslaagd?.tijdstip,
    laatsteFout: laatste && !laatste.gelukt ? laatste.fout : undefined,
    herinnering: (await voorkeurAan('backupHerinnering')) && herinneringNodig(geslaagd?.tijdstip, new Date(), heeftGegevens),
  });
}

export async function kiesMap() {
  const handle = await window.showDirectoryPicker!({ id: 'oche-backup', mode: 'readwrite' });
  await bewaarSysteem('backupmap', handle);
  await verversStatus();
}

/** Na een klik op "Back-upmap toestaan": Chrome vraagt opnieuw toestemming. */
export async function staMapToe() {
  const handle = await map();
  if (handle) await handle.requestPermission({ mode: 'readwrite' });
  await verversStatus();
}

async function tekstVanBackup() {
  const inhoud = await maakBackupInhoud(db(), VERSIE, modus());
  return JSON.stringify(inhoud);
}

/** Schrijft een back-up naar de gekozen map. Lukt dat niet, dan wordt dat gelogd en gemeld. */
export async function backupNaarMap(soort: BackupLogRegel['soort']): Promise<boolean> {
  const naam = bestandsnaam(soort, new Date(), modus());
  try {
    const handle = await map();
    if (!handle) throw new Error('Er is nog geen back-upmap gekozen.');
    if ((await handle.queryPermission({ mode: 'readwrite' })) !== 'granted') {
      throw new Error('Oche heeft geen toestemming voor de back-upmap.');
    }
    const tekst = await tekstVanBackup();
    const bestand = await handle.getFileHandle(naam, { create: true });
    const schrijver = await bestand.createWritable();
    await schrijver.write(tekst);
    await schrijver.close();
    await logBackup(db(), { soort, bestandsnaam: naam, grootte: tekst.length, gelukt: true });
    await bewaarSysteem(`gewijzigd-${modus()}`, false);
    if (soort === 'automatisch') await ruimOp(handle);
    await verversStatus();
    return true;
  } catch (e) {
    await logBackup(db(), { soort, bestandsnaam: naam, grootte: 0, gelukt: false, fout: (e as Error).message });
    await verversStatus();
    return false;
  }
}

async function ruimOp(handle: FileSystemDirectoryHandle) {
  const namen: string[] = [];
  for await (const [naam, item] of handle as unknown as AsyncIterable<[string, FileSystemHandle]>) {
    if (item.kind === 'file') namen.push(naam);
  }
  for (const naam of teVerwijderen(namen, new Date(), modus())) {
    await handle.removeEntry(naam);
  }
}

/** Handmatige back-up: Chrome vraagt waar het bestand moet komen. */
export async function handmatigeBackup(): Promise<string | null> {
  const naam = bestandsnaam('handmatig', new Date(), modus());
  const tekst = await tekstVanBackup();
  const w = window as unknown as {
    showSaveFilePicker?: (o: unknown) => Promise<FileSystemFileHandle>;
  };
  if (w.showSaveFilePicker) {
    try {
      const bestand = await w.showSaveFilePicker({
        suggestedName: naam,
        id: 'oche-backup',
        types: [{ description: 'Back-up van Oche', accept: { 'application/json': ['.json'] } }],
      });
      const schrijver = await bestand.createWritable();
      await schrijver.write(tekst);
      await schrijver.close();
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return null;
      throw e;
    }
  } else {
    download(naam, tekst);
  }
  await logBackup(db(), { soort: 'handmatig', bestandsnaam: naam, grootte: tekst.length, gelukt: true });
  await bewaarSysteem(`gewijzigd-${modus()}`, false);
  await verversStatus();
  return naam;
}

export function download(naam: string, tekst: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([tekst], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = naam;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function controleerBestand(bestand: File): Promise<Controle> {
  return controleerBackup(await bestand.text());
}

/** Terugzetten: eerst een back-up van de huidige stand, dan alles vervangen. */
export async function terugzetten(controle: Controle): Promise<void> {
  if (!controle.geldig || !controle.inhoud) throw new Error(controle.fout ?? 'Ongeldige back-up');
  const heeftGegevens = (await Promise.all(BACKUP_TABELLEN.map((t) => db().table(t).count()))).some((n) => n > 0);
  if (heeftGegevens) {
    const gelukt = status.map === 'toegestaan' && (await backupNaarMap('voor-terugzetten'));
    if (!gelukt) {
      // Geen map beschikbaar: de huidige stand gaat als download mee, zodat er altijd een kopie is.
      download(bestandsnaam('voor-terugzetten', new Date(), modus()), await tekstVanBackup());
    }
  }
  await zetTerug(db(), controle.inhoud);
  await verversStatus();
}

// ---------- Automatisch na een sessie ----------

const RUST_MS = 15 * 60 * 1000;
let rustTimer: number | undefined;

/** Roep aan na elke opgeslagen wijziging. Na 15 minuten rust volgt een automatische back-up. */
export async function markeerGewijzigd() {
  await bewaarSysteem(`gewijzigd-${modus()}`, true);
  window.clearTimeout(rustTimer);
  rustTimer = window.setTimeout(() => void backupAlsGewijzigd(), RUST_MS);
}

/** Leest een aan/uit-voorkeur direct uit de opslag (voorkeuren.ts importeert dit bestand, dus niet andersom). */
async function voorkeurAan(sleutel: 'backupAuto' | 'backupHerinnering'): Promise<boolean> {
  const v = (await db().instellingen.get('voorkeuren'))?.waarde as Record<string, unknown> | undefined;
  return v?.[sleutel] !== false;
}

export async function backupAlsGewijzigd() {
  if (!(await voorkeurAan('backupAuto'))) return;
  if (await leesSysteem<boolean>(`gewijzigd-${modus()}`)) await backupNaarMap('automatisch');
}

/** Bij het opstarten: openstaande back-up van de vorige keer, en een back-up bij een nieuwe versie. */
export async function bijOpstarten() {
  await verversStatus();
  const vorigeVersie = await leesSysteem<string>('laatsteVersie');
  if (vorigeVersie && vorigeVersie !== VERSIE && status.map === 'toegestaan') {
    await backupNaarMap('nieuwe-versie');
  } else {
    await backupAlsGewijzigd();
  }
  await bewaarSysteem('laatsteVersie', VERSIE);
  // Bij het sluiten of wegklikken van Oche: back-up als er iets veranderd is.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void backupAlsGewijzigd();
  });
}
