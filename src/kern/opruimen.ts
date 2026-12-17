// Opruimen (Instellingen, Back-up en opruimen): elke actie maakt eerst een back-up en vraagt om bevestiging.
import { db } from './systeem';
import { markeerGewijzigd } from './backupDienst';

export type Opruimactie = 'wedstrijden' | 'gasten' | 'cache';

export interface Opruimtelling {
  wedstrijden: number;
  legs: number;
  beurten: number;
}

/** Wedstrijden waarin een gast meespeelde, of alle wedstrijden. */
async function teWissen(actie: 'wedstrijden' | 'gasten') {
  const alle = await db().wedstrijden.toArray();
  return actie === 'wedstrijden' ? alle : alle.filter((w) => w.deelnemers.some((d) => d.soort === 'gast'));
}

export async function telOpruimen(actie: Opruimactie): Promise<Opruimtelling> {
  if (actie === 'cache') return { wedstrijden: 0, legs: 0, beurten: await db().cache.count() };
  const ws = await teWissen(actie);
  const ids = ws.map((w) => w.id);
  const legs = ids.length ? await db().legs.where('wedstrijd').anyOf(ids).count() : 0;
  const beurten = ids.length ? await db().beurten.where('wedstrijd').anyOf(ids).count() : 0;
  return { wedstrijden: ws.length, legs, beurten };
}

export async function voerOpruimenUit(actie: Opruimactie): Promise<void> {
  if (actie === 'cache') {
    await db().cache.clear();
    return;
  }
  const ids = (await teWissen(actie)).map((w) => w.id);
  await db().transaction('rw', [db().wedstrijden, db().legs, db().beurten, db().pijlen, db().spelgebeurtenissen], async () => {
    for (const id of ids) {
      const beurten = await db().beurten.where('wedstrijd').equals(id).primaryKeys();
      if (beurten.length) await db().pijlen.where('beurt').anyOf(beurten).delete();
      await db().beurten.where('wedstrijd').equals(id).delete();
      await db().spelgebeurtenissen.where('wedstrijd').equals(id).delete();
      await db().legs.where('wedstrijd').equals(id).delete();
    }
    await db().wedstrijden.bulkDelete(ids);
  });
  void markeerGewijzigd();
}
