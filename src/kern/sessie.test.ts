import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bewaarLeg, laadSpel, maakSpel, volgendeLeg, type SpelDeelnemer } from './spel';
import { bewaarXp, bouwSessie, maakGastVast, nieuweSessieCache } from './sessie';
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
    // Drie legs is weinig: de lijn krijgt dan een punt na elke ronde, en het laatste punt van elke leg draagt de vlag.
    expect(s.lijn.filter((p) => p.legEinde)).toHaveLength(3);
    expect(s.lijn.length).toBeGreaterThan(3);
    expect(s.lijn.map((p) => p.leg)).toEqual([...s.lijn.map((p) => p.leg)].sort());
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

  it('geeft met een gedeelde cache dezelfde sessies (profielpagina)', async () => {
    const eerste = await speel();
    await bewaarXp((await bouwSessie(eerste))!);
    const tweede = await speel();
    const cache = nieuweSessieCache();
    for (const id of [eerste, tweede]) {
      const zonder = (await bouwSessie(id))!;
      const met = (await bouwSessie(id, cache))!;
      expect(met.xp).toEqual(zonder.xp);
      expect(met.hoogtepunten).toEqual(zonder.hoogtepunten);
    }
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

  it('geeft bij teamspel elk lid XP voor de eigen legs en het hele team de winstbonus', async () => {
    const dl: SpelDeelnemer[] = [
      { id: 'bas', naam: 'Bas', soort: 'speler' },
      { id: 'gast-b1', naam: 'Tim', soort: 'gast' },
      { id: 'gast-a2', naam: 'Sanne', soort: 'gast' },
      { id: 'gast-b2', naam: 'Joep', soort: 'gast' },
    ];
    const teams = [
      { id: 'tA', naam: 'De Pijlers', leden: ['bas', 'gast-a2'] },
      { id: 'tB', naam: 'Trippel Twintig', leden: ['gast-b1', 'gast-b2'] },
    ];
    const id = await maakSpel({ start: 101, in: 'straight', uit: 'straight' }, dl, 0, teams, { formaat: 'first', legs: 1 });
    // Beurten: Bas 60, Tim 20, Sanne 41 (uit). Joep gooit niet.
    await bewaarLeg((await laadSpel(id))!, inv([60, 20, 41], { pijlen: 3 }));
    const s = (await bouwSessie(id))!;
    expect(s.xp[0]).toBeUndefined();
    expect(s.ledenXp[0].map((l) => [l.naam, l.nieuw])).toEqual([['Bas', 15], ['Sanne', 15]]);
    expect(s.ledenXp[1].map((l) => [l.naam, l.nieuw])).toEqual([['Tim', 10], ['Joep', 0]]);
    await bewaarXp(s);
    const opgeslagen = await db().spelgebeurtenissen.where('wedstrijd').equals(id).filter((g) => g.soort === 'xp').toArray();
    // Alleen Bas heeft een profiel.
    expect(opgeslagen).toHaveLength(1);
  });
});

describe('profiel', () => {
  it('toont niveau, titel en de kaarten van afgeronde wedstrijden', async () => {
    const { laadProfiel } = await import('./profiel');
    const id = await speel();
    await bewaarXp((await bouwSessie(id))!);
    const p = (await laadProfiel('bas'))!;
    expect(p.xp).toBeGreaterThan(0);
    expect(p.titel).toBe('Rookie');
    expect(p.volgende).toEqual({ titel: 'Pijlgooier', vanaf: 5 });
    expect(p.kaarten.length).toBeGreaterThan(0);
    expect(p.kaarten[0].data.naam).toBe('Bas');
    expect(p.kaarten[0].xp).toBeGreaterThan(0);
    expect(await laadProfiel('bestaat-niet')).toBeUndefined();
  });
});
