import { describe, expect, it } from 'vitest';
import { bouwEenheden, werperVan, type SpelDeelnemer, type TeamKeuze } from './spel';
import { speelLeg } from './x01';

const spelers: SpelDeelnemer[] = ['A1', 'B1', 'A2', 'B2'].map((naam) => ({ id: naam, naam, soort: 'speler' }));
const teams: TeamKeuze[] = [
  { id: 'tA', naam: 'Team A', leden: ['A1', 'A2'] },
  { id: 'tB', naam: 'Team B', leden: ['B1', 'B2'] },
];

describe('teams', () => {
  it('maakt zonder teams een eenheid per speler', () => {
    const e = bouwEenheden(spelers);
    expect(e.map((x) => x.naam)).toEqual(['A1', 'B1', 'A2', 'B2']);
    expect(e.every((x) => !x.team)).toBe(true);
  });

  it('laat de leden om en om gooien: A1, B1, A2, B2, A1, ...', () => {
    const e = bouwEenheden(spelers, teams);
    expect(e.map((x) => x.naam)).toEqual(['Team A', 'Team B']);
    const volgorde = Array.from({ length: 6 }, (_, beurt) => {
      const eenheid = e[beurt % 2];
      return spelers[werperVan(eenheid, beurt, e.length)].naam;
    });
    expect(volgorde).toEqual(['A1', 'B1', 'A2', 'B2', 'A1', 'B1']);
  });

  it('houdt één gezamenlijke score per team bij', () => {
    const uitkomst = speelLeg({ start: 501, in: 'straight', uit: 'double' }, 2, [{ totaal: 60 }, { totaal: 100 }, { totaal: 41 }], 0);
    expect(uitkomst.rest).toEqual([501 - 60 - 41, 401]);
  });

  it('laat een tweede beginner mee wisselen met de teams', () => {
    const e = bouwEenheden(spelers, teams);
    // Team B begint: de eerste beurt is van B1 (het eerste lid van B).
    expect(spelers[werperVan(e[1], 0, 2)].naam).toBe('B1');
    expect(spelers[werperVan(e[1], 2, 2)].naam).toBe('B2');
  });

  it('werkt met drie spelers tegen één speler (ongelijke teams)', () => {
    const e = bouwEenheden(
      ['x', 'y', 'z', 'q'].map((id) => ({ id, naam: id, soort: 'speler' as const })),
      [
        { id: 't1', naam: 'Drie', leden: ['x', 'y', 'z'] },
        { id: 't2', naam: 'Een', leden: ['q'] },
      ],
    );
    const namen = Array.from({ length: 8 }, (_, b) => ['x', 'y', 'z', 'q'][werperVan(e[b % 2], b, 2)]);
    expect(namen).toEqual(['x', 'q', 'y', 'q', 'z', 'q', 'x', 'q']);
  });
});
