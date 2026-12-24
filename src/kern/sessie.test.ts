import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bewaarLeg, laadSpel, maakSpel, volgendeLeg, type SpelDeelnemer } from './spel';
import { bewaarXp, bouwSessie, maakGastVast } from './sessie';
import { db, startOpslag } from './systeem';

vi.mock('./backupDienst', () => ({ markeerGewijzigd: async () => undefined }));

beforeAll(async () => {
  await startOpslag();
  await db().spelers.add({ id: 'bas', naam: 'Bas', status: 'actief', aangemaaktOp: '2026-01-01' });
});

const inv = (totalen: number[], uit?: { pijlen: number }) =>
  totalen.map((totaal, i) => ({ id: `b${Math.random()}${i}`, tijdstip: new Date().toISOString(), totaal, ...(uit && i === totalen.length - 1 ? { uitgegooid: true, pijlen: uit.pijlen, pijlenOpDouble: 1 } : {}) }));

async function speel(): Promise<string> {
  const dl: SpelDeelnemer[] = [
    { id: 'bas', naam: 'Bas', soort: 'speler' },
    { id: 'gast-tim', naam: 'Tim', soort: 'gast' },
  ];
  // 101, double out, first to 2: Bas wint leg 1 (60+41), Tim leg 2, Bas leg 3.
  const id = await maakSpel({ start: 101, in: 'straight', uit: 'double' }, dl, 0, undefined, { formaat: 'first', legs: 2 });
  let spel = (await laadSpel(id))!;
  // Bas 60, Tim 20, Bas 41 = uit.
  await bewaarLeg(spel, inv([60, 20, 41], { pijlen: 3 }));
  await volgendeLeg((await laadSpel(id))!);
  spel = (await laadSpel(id))!;
  // Tim begint leg 2: Tim 61, Bas 26, Tim 40 uit.
  await bewaarLeg(spel, inv([61, 26, 40], { pijlen: 3 }));
  await volgendeLeg((await laadSpel(id))!);
  spel = (await laadSpel(id))!;
  // Bas begint leg 3: Bas 60, Tim 30, Bas 41 uit.
  await bewaarLeg(spel, inv([60, 30, 41], { pijlen: 3 }));
  return id;
}

describe('sessieoverzicht', () => {
  it('rekent de cijfers, de lijn en de XP van een afgeronde wedstrijd', async () => {
    const id = await speel();
    const s = (await bouwSessie(id))!;
    expect(s.winnaar).toBe(0);
    expect(s.score).toEqual([2, 1]);
    expect(s.lijn).toHaveLength(3);
    expect(s.cijfers[0].legsGewonnen).toBe(2);
    expect(s.cijfers[0].hoogsteFinish).toBe(41);
    expect(s.cijfers[1].hoogsteFinish).toBe(40);
    expect(s.hoogtepunten.length).toBeGreaterThan(0);
    expect(s.hoogtepunten.map((h) => h.nummer)).toEqual(s.hoogtepunten.map((_, i) => i + 1));
    // Bas heeft een profiel, Tim is gast: Tim krijgt zijn XP pas bij een profiel.
    expect(s.eenheden[1].gast).toBe(true);
    expect(s.xp[0]!.onderdelen).toMatchObject({ legs: 3, gewonnen: 2 });
    expect(s.xp[1]!.alsProfiel).toBe(true);
    expect(s.xp[1]!.voor).toBe(0);
  });

  it('bewaart XP één keer en laat het niveau doorlopen', async () => {
    const id = await speel();
    const s = (await bouwSessie(id))!;
    await bewaarXp(s);
    await bewaarXp(s);
    const xp = await db().spelgebeurtenissen.where('wedstrijd').equals(id).filter((g) => g.soort === 'xp').toArray();
    expect(xp).toHaveLength(1);
    const volgende = (await bouwSessie(await speel()))!;
    expect(volgende.xp[0]!.voor).toBeGreaterThan(0);
  });

  it('maakt een gast vast met terugwerkende kracht', async () => {
    const id = await speel();
    const profiel = await maakGastVast(id, 'gast-tim', 'Tim');
    const spel = (await laadSpel(id))!;
    expect(spel.deelnemers[1]).toMatchObject({ id: profiel, soort: 'speler', naam: 'Tim' });
    const beurten = await db().beurten.where('wedstrijd').equals(id).toArray();
    expect(beurten.some((b) => b.speler === 'gast-tim')).toBe(false);
    expect(beurten.filter((b) => b.speler === profiel).length).toBeGreaterThan(0);
    const s = (await bouwSessie(id))!;
    expect(s.eenheden[1].gast).toBe(false);
    expect(s.xp[1]!.alsProfiel).toBe(false);
    expect(s.score).toEqual([2, 1]);
  });
});
