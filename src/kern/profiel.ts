// Gegevens voor de spelersprofielpagina (ontwerp "Spelersprofielpagina D · Combinatie").
import { maakKaartData, type KaartData } from './kaart';
import { bouwSessie, nieuweSessieCache, type Sessie } from './sessie';
import { db } from './systeem';
import type { Speler } from './typen';
import { niveauVan, titelVan, totaalXp, volgendeTitel, type Niveau, type XpOnderdelen } from './xp';

export interface ProfielKaart {
  wedstrijdId: string;
  plek: number;
  datum: string;
  soort: 'x01' | 'cricket' | 'training';
  team: boolean;
  data: KaartData;
  sessie: Sessie;
  xp: number;
  /** Persoonlijk record in deze wedstrijd. */
  record: boolean;
}

export interface Profiel {
  speler: Speler;
  xp: number;
  niveau: Niveau;
  titel: string;
  volgende?: { titel: string; vanaf: number };
  kaarten: ProfielKaart[];
}

/** Totaal behaalde XP van een speler, uit de opgeslagen XP-gebeurtenissen. */
export async function totaalXpVan(spelerId: string): Promise<number> {
  const g = await db().spelgebeurtenissen.filter((e) => e.soort === 'xp').toArray();
  return g.reduce((t, e) => {
    const x = e.gegevens as { speler: string; onderdelen: XpOnderdelen };
    return x.speler === spelerId ? t + totaalXp(x.onderdelen) : t;
  }, 0);
}

export async function laadProfiel(spelerId: string, max = 30): Promise<Profiel | undefined> {
  const speler = await db().spelers.get(spelerId);
  if (!speler) return undefined;
  const xp = await totaalXpVan(spelerId);
  const niveau = niveauVan(xp);
  const wedstrijden = (await db().wedstrijden.where('deelnemerIds').equals(spelerId).toArray())
    .filter((w) => w.status === 'klaar')
    .sort((a, b) => b.start.localeCompare(a.start))
    .slice(0, max);
  const xpGebeurtenissen = await db().spelgebeurtenissen.filter((e) => e.soort === 'xp').toArray();
  const kaarten: ProfielKaart[] = [];
  const cache = nieuweSessieCache();
  for (const w of wedstrijden) {
    const sessie = await bouwSessie(w.id, cache);
    if (!sessie) continue;
    const plek = sessie.spel.eenheden.findIndex((e) => e.leden.some((li) => sessie.spel.deelnemers[li].id === spelerId));
    if (plek < 0) continue;
    const eigen = xpGebeurtenissen.find((g) => g.wedstrijd === w.id && (g.gegevens as { speler: string }).speler === spelerId);
    kaarten.push({
      wedstrijdId: w.id,
      plek,
      datum: w.start,
      soort: 'x01',
      team: sessie.spel.eenheden.some((e) => e.team),
      data: maakKaartData(sessie, plek),
      sessie,
      xp: eigen ? totaalXp((eigen.gegevens as { onderdelen: XpOnderdelen }).onderdelen) : 0,
      record: sessie.hoogtepunten.some((h) => h.eenheid === plek && h.soort === 'record'),
    });
  }
  return { speler, xp, niveau, titel: titelVan(niveau.niveau), volgende: volgendeTitel(niveau.niveau), kaarten };
}
