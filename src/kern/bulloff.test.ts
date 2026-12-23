import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { onderlingeStand, zetBeginner } from './bulloff';
import { laadSpel, maakSpel, type SpelDeelnemer } from './spel';
import { startOpslag } from './systeem';

vi.mock('./backupDienst', () => ({ markeerGewijzigd: async () => undefined }));

const gasten: SpelDeelnemer[] = ['Bas', 'Tim', 'Eva'].map((naam) => ({ id: `g-${naam}`, naam, soort: 'gast' }));

beforeAll(async () => {
  await startOpslag();
});

describe('bull-off', () => {
  it('maakt de winnaar de beginner van de wedstrijd en van leg 1', async () => {
    const id = await maakSpel({ start: 501, in: 'straight', uit: 'double' }, gasten, 0, undefined, { formaat: 'best', legs: 5 });
    await zetBeginner(id, 2);
    const spel = (await laadSpel(id))!;
    expect(spel.beginner).toBe(2);
    expect(spel.startBeginner).toBe(2);
  });

  it('telt de onderlinge bull-offs van spelers met een profiel', async () => {
    const dn: SpelDeelnemer[] = [{ id: 'p1', naam: 'Bas', soort: 'gast' }, { id: 'p2', naam: 'Din', soort: 'gast' }];
    for (const winnaar of ['p1', 'p1', 'p2']) {
      const id = await maakSpel({ start: 501, in: 'straight', uit: 'double' }, dn);
      await zetBeginner(id, 0, { deelnemers: ['p1', 'p2'], winnaar });
    }
    expect(await onderlingeStand(['p1', 'p2'])).toEqual({ p1: { won: 2, van: 3 }, p2: { won: 1, van: 3 } });
  });
});
