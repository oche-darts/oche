import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bewaarLeg, laadSpel, maakSpel, volgendeLeg, type SpelDeelnemer, type TeamKeuze } from './spel';
import { db, startOpslag } from './systeem';

// Automatische back-ups horen niet bij deze test.
vi.mock('./backupDienst', () => ({ markeerGewijzigd: async () => undefined }));

const namen = ['Bas', 'Din', 'Eva', 'Jan'];
const deelnemers: SpelDeelnemer[] = namen.map((naam) => ({ id: `gast-${naam}`, naam, soort: 'gast' }));
const teams: TeamKeuze[] = [
  { id: 'tA', naam: 'Team Rood', leden: ['gast-Bas', 'gast-Eva'] },
  { id: 'tB', naam: 'Team Blauw', leden: ['gast-Din', 'gast-Jan'] },
];

beforeAll(async () => {
  await startOpslag();
});

describe('teamspel in de opslag', () => {
  it('slaat per beurt de werper en het team op, en laadt het spel weer in', async () => {
    const id = await maakSpel({ start: 501, in: 'straight', uit: 'double' }, deelnemers, 0, teams);
    const spel = (await laadSpel(id))!;
    expect(spel.eenheden.map((e) => e.naam)).toEqual(['Team Rood', 'Team Blauw']);
    expect(spel.beginner).toBe(0);

    const tijd = new Date().toISOString();
    const invoer = [60, 45, 100, 26, 41].map((totaal, i) => ({ id: `b${i}`, tijdstip: tijd, totaal }));
    const stand = await bewaarLeg(spel, invoer);
    expect(stand.rest).toEqual([501 - 60 - 100 - 41, 501 - 45 - 26]);

    const beurten = await db().beurten.where('wedstrijd').equals(id).sortBy('volgnummer');
    // Om en om: Bas (rood), Din (blauw), Eva (rood), Jan (blauw), Bas (rood)
    expect(beurten.map((b) => b.speler)).toEqual(['gast-Bas', 'gast-Din', 'gast-Eva', 'gast-Jan', 'gast-Bas']);
    expect(beurten.map((b) => b.team)).toEqual(['tA', 'tB', 'tA', 'tB', 'tA']);

    const opnieuw = (await laadSpel(id))!;
    expect(opnieuw.invoer.map((b) => b.totaal)).toEqual([60, 45, 100, 26, 41]);
    expect(opnieuw.deelnemers.map((d) => d.naam)).toEqual(namen);
  });

  it('laat bij een nieuwe leg het andere team beginnen en houdt de teams', async () => {
    const id = await maakSpel({ start: 301, in: 'straight', uit: 'double' }, deelnemers, 0, teams);
    const eerste = (await laadSpel(id))!;
    // Rood wint de eerste leg met 301 in één keer (180 + 121 uitgooi, andere team gooit 0).
    await bewaarLeg(eerste, [180, 0, 0, 0, 121].map((totaal, i) => ({ id: `u${i}`, tijdstip: new Date().toISOString(), totaal, ...(i === 4 ? { uitgegooid: true, pijlen: 3, pijlenOpDouble: 1 } : {}) })));
    const volgende = (await laadSpel(await volgendeLeg((await laadSpel(id))!)))!;
    expect(volgende.beginner).toBe(1);
    expect(volgende.eenheden.map((e) => e.naam)).toEqual(['Team Rood', 'Team Blauw']);
  });

  it('werkt nog steeds zonder teams', async () => {
    const id = await maakSpel({ start: 501, in: 'straight', uit: 'double' }, deelnemers.slice(0, 2));
    const spel = (await laadSpel(id))!;
    expect(spel.eenheden.map((e) => e.naam)).toEqual(['Bas', 'Din']);
  });

  it('speelt First to 2 in één wedstrijd: de wedstrijd is pas klaar na de tweede leg', async () => {
    const twee = deelnemers.slice(0, 2);
    const id = await maakSpel({ start: 101, in: 'straight', uit: 'double' }, twee, 0, undefined, { formaat: 'first', legs: 2 });
    const tijd = new Date().toISOString();
    // Bas (rest 101) wint met 60 + 41 uit; Din gooit 0. Per beurt: Bas, Din, Bas.
    const winst = [60, 0, 41].map((totaal, i) => ({ id: `w${i}`, tijdstip: tijd, totaal, ...(i === 2 ? { uitgegooid: true, pijlen: 3, pijlenOpDouble: 1 } : {}) }));

    const leg1 = (await laadSpel(id))!;
    await bewaarLeg(leg1, winst);
    expect((await db().wedstrijden.get(id))!.status).toBe('bezig');

    await volgendeLeg((await laadSpel(id))!);
    const leg2 = (await laadSpel(id))!;
    expect(leg2.leg.leg).toBe(2);
    expect(leg2.beginner).toBe(1);
    expect(leg2.eerder).toEqual([{ set: 1, leg: 1, winnaar: 0 }]);
    expect(leg2.vorm).toEqual({ formaat: 'first', legs: 2 });

    // Din begint leg 2 en gooit 60, Bas 0, Din 41 uit: 1-1. Daarna beslist leg 3.
    await bewaarLeg(leg2, winst.map((b, i) => ({ ...b, id: `x${i}` })));
    expect((await db().wedstrijden.get(id))!.status).toBe('bezig');
    await volgendeLeg((await laadSpel(id))!);
    const leg3 = (await laadSpel(id))!;
    expect(leg3.leg.leg).toBe(3);
    expect(leg3.beginner).toBe(0);
    await bewaarLeg(leg3, winst.map((b, i) => ({ ...b, id: `y${i}` })));
    const klaar = (await db().wedstrijden.get(id))!;
    expect(klaar.status).toBe('klaar');
    expect(klaar.winnaar).toBe('gast-Bas');
    expect(await db().legs.where('wedstrijd').equals(id).count()).toBe(3);
  });
});

describe('invoer per pijl in de opslag', () => {
  it('bewaart de pijlen bij een beurt, laadt ze terug en ruimt ze op als de beurt weggaat', async () => {
    const twee: SpelDeelnemer[] = [
      { id: 'gast-A', naam: 'A', soort: 'gast', invoer: 'pijl' },
      { id: 'gast-B', naam: 'B', soort: 'gast', invoer: 'beurt' },
    ];
    const id = await maakSpel({ start: 130, in: 'straight', uit: 'double' }, twee, 0);
    const spel = (await laadSpel(id))!;
    expect(spel.deelnemers.map((d) => d.invoer)).toEqual(['pijl', 'beurt']);
    const tijd = new Date().toISOString();
    const invoer = [
      { id: 'p1', tijdstip: tijd, totaal: 60, pijlCodes: ['T20', '0', '0'] },
      { id: 'p2', tijdstip: tijd, totaal: 45 },
      { id: 'p3', tijdstip: tijd, totaal: 70, pijlCodes: ['T20', '5', 'D5'] },
    ];
    const stand = await bewaarLeg(spel, invoer);
    expect(stand.rest[0]).toBe(0);
    const beurten = await db().beurten.where('wedstrijd').equals(id).sortBy('volgnummer');
    expect(beurten.map((b) => b.invoermodus)).toEqual(['pijl', 'beurt', 'pijl']);
    const pijlen = await db().pijlen.where('beurt').anyOf(['p1', 'p2', 'p3']).toArray();
    expect(pijlen.filter((p) => p.beurt === 'p3').sort((a, b) => a.volgnummer - b.volgnummer).map((p) => [p.segment, p.waarde])).toEqual([['T20', 60], ['5', 5], ['D5', 10]]);
    expect((await laadSpel(id))!.invoer.map((b) => b.pijlCodes)).toEqual([['T20', '0', '0'], undefined, ['T20', '5', 'D5']]);
    // Een beurt terugzetten haalt ook zijn pijlen weg.
    await bewaarLeg(spel, invoer.slice(0, 2));
    expect(await db().pijlen.where('beurt').equals('p3').count()).toBe(0);
    expect(await db().pijlen.where('beurt').equals('p1').count()).toBe(3);
  });
});

