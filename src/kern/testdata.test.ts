import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { OcheDb } from './db';
import { MOGELIJKE_TOTALEN, TEST_LEGS, maakTestgegevens } from './testdata';

describe('testgegevens', () => {
  it('maakt precies 500 kloppende legs voor Test Bas en Test Tim', async () => {
    const db = new OcheDb('test-' + Math.random());
    const uitkomst = await maakTestgegevens(db, new Date('2026-12-16T20:00:00Z'));
    expect(uitkomst.legs).toBe(TEST_LEGS);
    expect((await db.spelers.toArray()).map((s) => s.naam).sort()).toEqual(['Test Bas', 'Test Tim']);

    const beurten = await db.beurten.toArray();
    for (const b of beurten) {
      expect(MOGELIJKE_TOTALEN.has(b.totaal)).toBe(true);
      expect(b.restNa).toBe(b.restVoor - b.totaal);
      expect(b.restNa === 1 || b.restNa < 0).toBe(false);
      if (b.bust) expect(b.totaal).toBe(0);
    }
    for (const leg of await db.legs.toArray()) {
      const eigen = beurten.filter((b) => b.leg === leg.id && b.speler === leg.winnaar).sort((x, y) => x.volgnummer - y.volgnummer);
      expect(eigen.at(-1)?.restNa).toBe(0);
    }
    for (const w of await db.wedstrijden.toArray()) {
      const legs = await db.legs.where('wedstrijd').equals(w.id).toArray();
      expect(legs.filter((l) => l.winnaar === w.winnaar).length).toBeGreaterThanOrEqual(1);
    }
  });

  it('geeft elke keer dezelfde geschiedenis', async () => {
    const a = new OcheDb('a-' + Math.random());
    const b = new OcheDb('b-' + Math.random());
    const nu = new Date('2026-12-16T20:00:00Z');
    await maakTestgegevens(a, nu);
    await maakTestgegevens(b, nu);
    expect(await a.beurten.count()).toBe(await b.beurten.count());
    expect((await a.beurten.limit(50).toArray()).map((x) => x.totaal)).toEqual((await b.beurten.limit(50).toArray()).map((x) => x.totaal));
  });
});
