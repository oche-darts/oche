// Opslag van een X01-spel: elke beurt staat direct in de database (tab 3, Onderbreken; tab 8).
import { markeerGewijzigd } from './backupDienst';
import { nieuwId } from './db';
import { gastKleur, spelerKleuren } from './kleuren';
import { db } from './systeem';
import type { Beurt, Deelnemer, Leg, Speler, Wedstrijd } from './typen';
import { speelLeg, type Invoer, type Stand, type X01Instellingen } from './x01';

export interface SpelDeelnemer {
  id: string;
  naam: string;
  soort: 'speler' | 'gast';
  /** Fonetische schrijfwijze voor de caller en bijnaam, uit het spelersprofiel. */
  uitspraak?: string;
  bijnaam?: string;
  /** Kleur (hex) van de speler: zijn profielkleur, of voor een gast de eerstvolgende vrije. Alleen ingevuld bij een geladen spel. */
  kleur?: string;
}

/** Een team zoals gekozen bij het starten: de leden staan op deelnemer-id. */
export interface TeamKeuze {
  id: string;
  naam: string;
  leden: string[];
}

/**
 * Wie er om de beurt gooit: één speler, of een team. Een team heeft één gezamenlijke score;
 * de leden gooien om en om (A1, B1, A2, B2, ...). Leden staan als plek in `deelnemers`.
 */
export interface Eenheid {
  id: string;
  naam: string;
  leden: number[];
  team: boolean;
}

export const MAX_SPELERS_TEAMS = 8;
export const MAX_TEAMS = 4;

export function bouwEenheden(deelnemers: SpelDeelnemer[], teams?: TeamKeuze[]): Eenheid[] {
  if (!teams?.length) return deelnemers.map((d, i) => ({ id: d.id, naam: d.naam, leden: [i], team: false }));
  return teams.map((t) => ({
    id: t.id,
    naam: t.naam,
    leden: t.leden.map((id) => deelnemers.findIndex((d) => d.id === id)).filter((i) => i >= 0),
    team: true,
  }));
}

/** Welk lid van de eenheid gooit in deze beurt? Beurt 0 is de eerste van de leg. */
export function werperVan(eenheid: Eenheid, beurtNummer: number, aantalEenheden: number): number {
  return eenheid.leden[Math.floor(beurtNummer / aantalEenheden) % eenheid.leden.length];
}

export interface IngevoerdeBeurt extends Invoer {
  id: string;
  tijdstip: string;
}

export interface Spel {
  wedstrijd: Wedstrijd;
  leg: Leg;
  inst: X01Instellingen;
  deelnemers: SpelDeelnemer[];
  /** Wie er om de beurt gooit: bij een spel zonder teams dezelfde als de deelnemers. */
  eenheden: Eenheid[];
  /** Plek in `eenheden` van wie de leg begint. */
  beginner: number;
  invoer: IngevoerdeBeurt[];
}

export const LAATSTE_X01 = 'laatsteX01';

export async function actieveSpelers(): Promise<Speler[]> {
  const alle = await db().spelers.where('status').equals('actief').toArray();
  return alle.sort((a, b) => a.naam.localeCompare(b.naam, 'nl'));
}

export async function maakSpel(
  inst: X01Instellingen,
  deelnemers: SpelDeelnemer[],
  beginner = 0,
  teams?: TeamKeuze[],
): Promise<string> {
  const nu = new Date().toISOString();
  const eenheden = bouwEenheden(deelnemers, teams);
  const wedstrijd: Wedstrijd = {
    id: nieuwId(),
    spelvorm: 'x01',
    instellingen: { ...inst, format: 'leg', legs: 1 },
    deelnemers: deelnemers.map((d): Deelnemer => {
      const teamId = teams?.find((t) => t.leden.includes(d.id))?.id;
      return d.soort === 'speler' ? { soort: 'speler', spelerId: d.id, teamId } : { soort: 'gast', naam: d.naam, teamId };
    }),
    deelnemerIds: deelnemers.filter((d) => d.soort === 'speler').map((d) => d.id),
    start: nu,
    status: 'bezig',
  };
  const leg: Leg = { id: nieuwId(), wedstrijd: wedstrijd.id, set: 1, leg: 1, beginner: eenheden[beginner].id, start: nu };
  // Gasten krijgen binnen dit spel een eigen id, zodat hun beurten te volgen zijn.
  wedstrijd.instellingen.gastIds = deelnemers.map((d) => (d.soort === 'gast' ? d.id : null));
  if (teams?.length) wedstrijd.instellingen.teams = teams;
  await db().transaction('rw', db().wedstrijden, db().legs, db().instellingen, async () => {
    await db().wedstrijden.add(wedstrijd);
    await db().legs.add(leg);
    await db().instellingen.put({ sleutel: LAATSTE_X01, waarde: { inst, deelnemers, beginner, teams } });
  });
  return wedstrijd.id;
}

export async function laadSpel(wedstrijdId: string): Promise<Spel | undefined> {
  const wedstrijd = await db().wedstrijden.get(wedstrijdId);
  if (!wedstrijd) return undefined;
  const leg = (await db().legs.where('wedstrijd').equals(wedstrijdId).first())!;
  const { start, in: inRegel, uit } = wedstrijd.instellingen as unknown as X01Instellingen;
  const gastIds = (wedstrijd.instellingen.gastIds as (string | null)[] | undefined) ?? [];
  const spelers = await db().spelers.bulkGet(wedstrijd.deelnemers.map((d) => d.spelerId ?? ''));
  const deelnemers = wedstrijd.deelnemers.map(
    (d, i): SpelDeelnemer =>
      d.soort === 'speler'
        ? {
            id: d.spelerId!,
            naam: spelers[i]?.naam ?? 'Onbekend',
            soort: 'speler',
            uitspraak: spelers[i]?.uitspraak,
            bijnaam: spelers[i]?.bijnaam,
          }
        : { id: gastIds[i] ?? `gast-${i}`, naam: d.naam ?? 'Gast', soort: 'gast' },
  );
  const kleuren = spelerKleuren(await db().spelers.toArray());
  for (const d of deelnemers) d.kleur = d.soort === 'speler' ? kleuren.get(d.id) : gastKleur(deelnemers, d.id);
  const teams = wedstrijd.instellingen.teams as TeamKeuze[] | undefined;
  const eenheden = bouwEenheden(deelnemers, teams);
  const beurten = await db().beurten.where('[leg+volgnummer]').between([leg.id, 0], [leg.id, Infinity]).toArray();
  return {
    wedstrijd,
    leg,
    inst: { start, in: inRegel, uit },
    deelnemers,
    eenheden,
    beginner: Math.max(0, eenheden.findIndex((e) => e.id === leg.beginner)),
    invoer: beurten.map((b) => ({
      id: b.id,
      tijdstip: b.tijdstip,
      totaal: b.totaal,
      uitgegooid: b.bust && b.restVoor === b.totaal ? false : undefined,
      pijlen: b.restNa === 0 ? b.pijlen : undefined,
      pijlenOpDouble: b.pijlenOpDouble,
    })),
  };
}

/** Schrijft alle beurten van de leg opnieuw weg (na invoer, herstel of bewerking). */
export async function bewaarLeg(spel: Spel, invoer: IngevoerdeBeurt[]): Promise<Stand> {
  const n = spel.eenheden.length;
  const stand = speelLeg(spel.inst, n, invoer, spel.beginner);
  const beurten: Beurt[] = stand.beurten.map((b, i) => ({
    id: invoer[i].id,
    leg: spel.leg.id,
    wedstrijd: spel.wedstrijd.id,
    speler: spel.deelnemers[werperVan(spel.eenheden[b.speler], i, n)].id,
    team: spel.eenheden[b.speler].team ? spel.eenheden[b.speler].id : undefined,
    volgnummer: i + 1,
    invoermodus: 'beurt',
    totaal: b.totaal,
    restVoor: b.restVoor,
    restNa: b.restNa,
    bust: b.bust,
    pijlen: b.pijlen,
    pijlenOpDouble: b.pijlenOpDouble,
    tijdstip: invoer[i].tijdstip,
  }));
  const winnaar = stand.winnaar === undefined ? undefined : spel.eenheden[stand.winnaar].id;
  const einde = winnaar ? new Date().toISOString() : undefined;
  await db().transaction('rw', db().beurten, db().legs, db().wedstrijden, async () => {
    await db().beurten.where('[leg+volgnummer]').between([spel.leg.id, 0], [spel.leg.id, Infinity]).delete();
    await db().beurten.bulkAdd(beurten);
    await db().legs.update(spel.leg.id, { winnaar, einde });
    await db().wedstrijden.update(spel.wedstrijd.id, { winnaar, einde, status: winnaar ? 'klaar' : 'bezig' });
  });
  void markeerGewijzigd();
  return stand;
}

export async function stopSpel(spel: Spel) {
  if (spel.wedstrijd.status === 'klaar') return;
  await db().wedstrijden.update(spel.wedstrijd.id, { status: 'afgebroken', einde: new Date().toISOString() });
  void markeerGewijzigd();
}

/** Nieuwe leg met dezelfde spelers en regels; de beginner schuift één plek door. */
export async function volgendeLeg(spel: Spel): Promise<string> {
  const teams = spel.eenheden.some((e) => e.team)
    ? spel.eenheden.map((e): TeamKeuze => ({ id: e.id, naam: e.naam, leden: e.leden.map((i) => spel.deelnemers[i].id) }))
    : undefined;
  return maakSpel(spel.inst, spel.deelnemers, (spel.beginner + 1) % spel.eenheden.length, teams);
}
