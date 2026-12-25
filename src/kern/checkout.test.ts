import { describe, expect, it } from 'vitest';
import { BOGEYS, isAfgeweken, kanUitgooien, routeWeergave, uitgooiroutes } from './checkout';
import { waardeVan } from './pijlen';

const beste = (rest: number, aantal = 3, voorkeur?: string) => uitgooiroutes(rest, aantal, voorkeur)[0]?.pijlen.join(' ');

describe('uitgooiroutes: voorbeelden', () => {
  it('130 is T20 T20 D5, met een alternatief dat nog klopt', () => {
    expect(beste(130)).toBe('T20 T20 D5');
    expect(uitgooiroutes(130, 3)[1].pijlen.join(' ')).toBe('T20 20 Bull');
  });
  it.each([
    [170, 'T20 T20 Bull'],
    [141, 'T20 T19 D12'],
    [121, 'T20 T11 D14'],
    [100, 'T20 D20'],
    [81, 'T19 D12'],
    [56, '16 D20'],
    [50, 'Bull'],
    [41, '9 D16'],
  ])('rest %i: %s', (rest, route) => expect(beste(rest)).toBe(route));
  it('kiest de voorkeursdouble als de rest daarmee even goed uit te gooien is', () => {
    expect(beste(32, 1)).toBe('D16');
    expect(beste(40, 2, 'D16')).toBe('D20');
    expect(uitgooiroutes(36, 2, 'D18')[0].pijlen).toEqual(['D18']);
  });
  it('geeft een lege lijst als de pijlen niet genoeg zijn', () => {
    expect(uitgooiroutes(170, 2)).toEqual([]);
    expect(uitgooiroutes(1, 3)).toEqual([]);
    expect(uitgooiroutes(171, 3)).toEqual([]);
  });
});

describe('uitgooiroutes: alle resten', () => {
  it('elke rest van 2 tot en met 170 heeft een geldige route, behalve de bogeys', () => {
    const zonder: number[] = [];
    for (let rest = 2; rest <= 170; rest++) {
      const lijst = uitgooiroutes(rest, 3);
      if (!lijst.length) {
        zonder.push(rest);
        continue;
      }
      for (const r of lijst.slice(0, 5)) {
        expect(r.pijlen.length).toBeLessThanOrEqual(3);
        expect(r.pijlen.reduce((t, c) => t + waardeVan(c), 0)).toBe(rest);
        const laatste = r.pijlen[r.pijlen.length - 1];
        expect(laatste === 'Bull' || laatste.startsWith('D')).toBe(true);
      }
    }
    expect(zonder).toEqual(BOGEYS);
  });
  it('kanUitgooien volgt de pijlen die nog over zijn', () => {
    expect(kanUitgooien(40, 1)).toBe(true);
    expect(kanUitgooien(41, 1)).toBe(false);
    expect(kanUitgooien(41, 2)).toBe(true);
    expect(kanUitgooien(60, 0)).toBe(false);
  });
});

describe('alternatieven zonder dubbelen', () => {
  it('toont geen route die in punten gelijk is aan een andere', () => {
    for (const rest of [35, 41, 57, 100]) {
      const punten = uitgooiroutes(rest, 2).map((r) => r.pijlen.map(waardeVan).join());
      expect(new Set(punten).size).toBe(punten.length);
    }
    expect(routeWeergave(35, 2, 'D16').alternatief).not.toEqual(['T1', 'D16']);
  });
});

describe('weergave onder de restscore', () => {
  it('toont route en alternatief', () => {
    expect(routeWeergave(130, 3)).toMatchObject({ soort: 'route', route: ['T20', 'T20', 'D5'], alternatief: ['20', 'T20', 'Bull'] });
  });
  it('het alternatief is de route na een gemiste triple van de eerste pijl', () => {
    expect(routeWeergave(78, 3).alternatief).toEqual(['18', '20', 'D20']);
    expect(routeWeergave(78, 3).route).toEqual(['T18', 'D12']);
    expect(routeWeergave(100, 3).alternatief).toBeDefined();
  });
  it('zegt geen finish met de route voor de volgende beurt', () => {
    expect(routeWeergave(130, 1)).toEqual({ soort: 'geen', volgende: ['T20', 'T20', 'D5'] });
    expect(routeWeergave(169, 3)).toEqual({ soort: 'geen', volgende: undefined });
  });
  it('toont niets bij een te hoge rest', () => {
    expect(routeWeergave(171, 3).soort).toBe('niets');
    expect(routeWeergave(501, 3).soort).toBe('niets');
  });
  it('merkt op dat een pijl afweek van de route', () => {
    expect(isAfgeweken(130, ['T20'], waardeVan)).toBe(false);
    expect(isAfgeweken(130, ['20'], waardeVan)).toBe(true);
    expect(isAfgeweken(130, ['T20', 'T20'], waardeVan)).toBe(false);
  });
});
