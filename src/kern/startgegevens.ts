// Wat het startscherm toont: begroeting, opgeslagen spellen om te hervatten, recente spellen en de cijfers van vanavond.
import { db } from './systeem';
import type { Beurt, Speler, Wedstrijd } from './typen';

export interface SpelRegel {
  id: string;
  /** Bijvoorbeeld "X01 · 501". */
  titel: string;
  /** Bijvoorbeeld "Bas – Tim · Gisteren". */
  sub: string;
  uitslag?: { tekst: string; wie: string };
  start: string;
}

export interface Startgegevens {
  /** Wie er begroet wordt: de speler die het laatst gespeeld heeft. */
  speler?: Speler;
  gemiddelde?: number;
  hervatten: SpelRegel[];
  recent: SpelRegel[];
  spelers: Speler[];
  vanavond: { potjes: number; sinds?: string; gemiddelde?: number };
}

export function begroeting(nu = new Date()): string {
  const uur = nu.getHours();
  if (uur < 6) return 'Goedenacht';
  if (uur < 12) return 'Goedemorgen';
  if (uur < 18) return 'Goedemiddag';
  return 'Goedenavond';
}

export function gemiddeldeVan(beurten: Pick<Beurt, 'totaal' | 'bust' | 'pijlen'>[]): number | undefined {
  const pijlen = beurten.reduce((t, b) => t + b.pijlen, 0);
  if (!pijlen) return undefined;
  const punten = beurten.reduce((t, b) => t + (b.bust ? 0 : b.totaal), 0);
  return (punten / pijlen) * 3;
}

export function dagNaam(iso: string, nu = new Date()): string {
  const d = new Date(iso);
  const dagen = Math.round((new Date(nu.getFullYear(), nu.getMonth(), nu.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (dagen <= 0) return 'Vandaag';
  if (dagen === 1) return 'Gisteren';
  if (dagen < 7) return d.toLocaleDateString('nl-NL', { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase());
  if (dagen < 14) return 'Vorige week';
  return d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
}

function namenVan(w: Wedstrijd, spelers: Map<string, Speler>): string[] {
  return w.deelnemers.map((d) => (d.spelerId ? (spelers.get(d.spelerId)?.naam ?? 'Onbekend') : (d.naam ?? 'Gast')));
}

function regel(w: Wedstrijd, spelers: Map<string, Speler>): SpelRegel {
  const namen = namenVan(w, spelers);
  const teams = w.instellingen.teams as { id: string; naam: string }[] | undefined;
  const start = (w.instellingen as { start?: number }).start ?? 501;
  let wie = '';
  if (w.winnaar) {
    const teamNaam = teams?.find((t) => t.id === w.winnaar)?.naam;
    const idx = w.deelnemers.findIndex((d) => (d.spelerId ?? '') === w.winnaar);
    wie = teamNaam ?? (idx >= 0 ? namen[idx] : (namen[0] ?? ''));
  }
  return {
    id: w.id,
    titel: `X01 · ${start}`,
    sub: `${teams?.length ? teams.map((t) => t.naam).join(' – ') : namen.join(' – ')}`,
    uitslag: w.status === 'klaar' && wie ? { tekst: 'Gewonnen', wie } : undefined,
    start: w.start,
  };
}

export async function laadStartgegevens(): Promise<Startgegevens> {
  const alleSpelers = await db().spelers.toArray();
  const actief = alleSpelers.filter((s) => s.status === 'actief').sort((a, b) => a.naam.localeCompare(b.naam, 'nl'));
  const kaart = new Map(alleSpelers.map((s) => [s.id, s]));
  const wedstrijden = (await db().wedstrijden.orderBy('start').reverse().limit(40).toArray()).filter((w) => w.spelvorm === 'x01');

  const laatste = wedstrijden.find((w) => w.deelnemerIds.length > 0);
  const speler = laatste ? kaart.get(laatste.deelnemerIds[0]) : undefined;
  let gemiddelde: number | undefined;
  if (speler) gemiddelde = gemiddeldeVan(await db().beurten.where('speler').equals(speler.id).toArray());

  const hervatten = wedstrijden.filter((w) => w.status === 'bezig').map((w) => regel(w, kaart));
  const recent = wedstrijden
    .filter((w) => w.status === 'klaar')
    .slice(0, 3)
    .map((w) => regel(w, kaart));

  const beginVandaag = new Date();
  beginVandaag.setHours(0, 0, 0, 0);
  const vandaag = wedstrijden.filter((w) => new Date(w.start) >= beginVandaag);
  let vanavondGemiddelde: number | undefined;
  if (vandaag.length) {
    const beurten = (await Promise.all(vandaag.map((w) => db().beurten.where('wedstrijd').equals(w.id).toArray()))).flat();
    vanavondGemiddelde = gemiddeldeVan(beurten);
  }
  const eerste = vandaag.at(-1);
  return {
    speler,
    gemiddelde,
    hervatten,
    recent,
    spelers: actief,
    vanavond: {
      potjes: vandaag.length,
      sinds: eerste ? new Date(eerste.start).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : undefined,
      gemiddelde: vanavondGemiddelde,
    },
  };
}
