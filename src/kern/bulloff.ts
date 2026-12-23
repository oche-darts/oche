// Bull-off (tab 2, Wie begint): iedereen gooit één pijl op de bull; Oche kan de afstand niet meten, dus jij klikt aan wie het dichtst zat.
// De uitkomst bewaren we als spelgebeurtenis, zodat we de onderlinge stand kunnen tonen ("Won 7 van 12").
import { markeerGewijzigd } from './backupDienst';
import { nieuwId } from './db';
import { db } from './systeem';

export const BULLOFF = 'bulloff';

interface BulloffGegevens {
  /** Id's (spelers met profiel) die meededen, en de winnaar daarvan. */
  deelnemers: string[];
  winnaar: string;
}

/** Zet de beginner van een wedstrijd die nog geen beurten heeft: de winnaar van de bull-off. */
export async function zetBeginner(wedstrijdId: string, plek: number, bulloff?: { deelnemers: string[]; winnaar: string }) {
  const wedstrijd = await db().wedstrijden.get(wedstrijdId);
  if (!wedstrijd) return;
  const legs = await db().legs.where('wedstrijd').equals(wedstrijdId).toArray();
  const eerste = legs.sort((a, b) => a.start.localeCompare(b.start))[0];
  const eenheden = wedstrijd.instellingen.teams
    ? (wedstrijd.instellingen.teams as { id: string }[]).map((t) => t.id)
    : wedstrijd.deelnemers.map((d, i) => d.spelerId ?? ((wedstrijd.instellingen.gastIds as (string | null)[] | undefined)?.[i] ?? `gast-${i}`));
  await db().transaction('rw', db().wedstrijden, db().legs, db().spelgebeurtenissen, async () => {
    await db().wedstrijden.update(wedstrijdId, { instellingen: { ...wedstrijd.instellingen, startBeginner: plek } });
    if (eerste && eenheden[plek]) await db().legs.update(eerste.id, { beginner: eenheden[plek] });
    if (bulloff) {
      await db().spelgebeurtenissen.add({ id: nieuwId(), wedstrijd: wedstrijdId, soort: BULLOFF, gegevens: bulloff satisfies BulloffGegevens, tijdstip: new Date().toISOString() });
    }
  });
  void markeerGewijzigd();
}

/** Hoe vaak won `speler` een bull-off waarin ook `tegen` meedeed, en hoe vaak deden ze samen mee? */
export async function onderlingeStand(spelerIds: string[]): Promise<Record<string, { won: number; van: number }>> {
  const gebeurtenissen = (await db().spelgebeurtenissen.toArray()).filter((g) => g.soort === BULLOFF);
  const uit: Record<string, { won: number; van: number }> = Object.fromEntries(spelerIds.map((id) => [id, { won: 0, van: 0 }]));
  for (const g of gebeurtenissen) {
    const d = g.gegevens as BulloffGegevens;
    if (!spelerIds.every((id) => d.deelnemers.includes(id))) continue;
    for (const id of spelerIds) {
      uit[id].van++;
      if (d.winnaar === id) uit[id].won++;
    }
  }
  return uit;
}
