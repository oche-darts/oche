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
    const volgende = (await laadSpel(await volgendeLeg((await laadSpel(id))!)))!;
    expect(volgende.beginner).toBe(1);
    expect(volgende.eenheden.map((e) => e.naam)).toEqual(['Team Rood', 'Team Blauw']);
  });

  it('werkt nog steeds zonder teams', async () => {
    const id = await maakSpel({ start: 501, in: 'straight', uit: 'double' }, deelnemers.slice(0, 2));
    const spel = (await laadSpel(id))!;
    expect(spel.eenheden.map((e) => e.naam)).toEqual(['Bas', 'Din']);
  });
});
