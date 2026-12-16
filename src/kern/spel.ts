// Opslag van een X01-spel: elke beurt staat direct in de database (tab 3, Onderbreken; tab 8).
import { markeerGewijzigd } from './backupDienst';
import { nieuwId } from './db';
import { db } from './systeem';
import type { Beurt, Deelnemer, Leg, Speler, Wedstrijd } from './typen';
import { speelLeg, type Invoer, type Stand, type X01Instellingen } from './x01';

export interface SpelDeelnemer {
  id: string;
  naam: string;
  soort: 'speler' | 'gast';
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
  beginner: number;
  invoer: IngevoerdeBeurt[];
}

export const LAATSTE_X01 = 'laatsteX01';

export async function actieveSpelers(): Promise<Speler[]> {
  const alle = await db().spelers.where('status').equals('actief').toArray();
  return alle.sort((a, b) => a.naam.localeCompare(b.naam, 'nl'));
}

export async function maakSpel(inst: X01Instellingen, deelnemers: SpelDeelnemer[], beginner = 0): Promise<string> {
  const nu = new Date().toISOString();
  const wedstrijd: Wedstrijd = {
    id: nieuwId(),
    spelvorm: 'x01',
    instellingen: { ...inst, format: 'leg', legs: 1 },
    deelnemers: deelnemers.map(
      (d): Deelnemer => (d.soort === 'speler' ? { soort: 'speler', spelerId: d.id } : { soort: 'gast', naam: d.naam }),
    ),
    deelnemerIds: deelnemers.filter((d) => d.soort === 'speler').map((d) => d.id),
    start: nu,
    status: 'bezig',
  };
  const leg: Leg = { id: nieuwId(), wedstrijd: wedstrijd.id, set: 1, leg: 1, beginner: deelnemers[beginner].id, start: nu };
  // Gasten krijgen binnen dit spel een eigen id, zodat hun beurten te volgen zijn.
  wedstrijd.instellingen.gastIds = deelnemers.map((d) => (d.soort === 'gast' ? d.id : null));
  await db().transaction('rw', db().wedstrijden, db().legs, db().instellingen, async () => {
    await db().wedstrijden.add(wedstrijd);
    await db().legs.add(leg);
    await db().instellingen.put({ sleutel: LAATSTE_X01, waarde: { inst, deelnemers, beginner } });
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
        ? { id: d.spelerId!, naam: spelers[i]?.naam ?? 'Onbekend', soort: 'speler' }
        : { id: gastIds[i] ?? `gast-${i}`, naam: d.naam ?? 'Gast', soort: 'gast' },
  );
  const beurten = await db().beurten.where('[leg+volgnummer]').between([leg.id, 0], [leg.id, Infinity]).toArray();
  return {
    wedstrijd,
    leg,
    inst: { start, in: inRegel, uit },
    deelnemers,
    beginner: Math.max(0, deelnemers.findIndex((d) => d.id === leg.beginner)),
    invoer: beurten.map((b) => ({
      id: b.id,
      tijdstip: b.tijdstip,
      totaal: b.totaal,
      uitgegooid: b.bust && b.restVoor === b.totaal ? false : undefined,
      pijlen: b.restNa === 0 ? b.pijlen : undefined,
      pijlenOpDouble: b.restNa === 0 ? b.pijlenOpDouble : undefined,
    })),
  };
}

/** Schrijft alle beurten van de leg opnieuw weg (na invoer, herstel of bewerking). */
export async function bewaarLeg(spel: Spel, invoer: IngevoerdeBeurt[]): Promise<Stand> {
  const stand = speelLeg(spel.inst, spel.deelnemers.length, invoer, spel.beginner);
  const beurten: Beurt[] = stand.beurten.map((b, i) => ({
    id: invoer[i].id,
    leg: spel.leg.id,
    wedstrijd: spel.wedstrijd.id,
    speler: spel.deelnemers[b.speler].id,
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
  const winnaar = stand.winnaar === undefined ? undefined : spel.deelnemers[stand.winnaar].id;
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
  return maakSpel(spel.inst, spel.deelnemers, (spel.beginner + 1) % spel.deelnemers.length);
}
