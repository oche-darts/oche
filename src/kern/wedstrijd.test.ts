import { describe, expect, it } from 'vitest';
import { beginnerVan, matchStand, nodig, vormTekst, type GespeeldeLeg } from './wedstrijd';

const legs = (...winnaars: number[]): GespeeldeLeg[] => winnaars.map((w, i) => ({ set: 1, leg: i + 1, winnaar: w }));

describe('nodig', () => {
  it('First to N is N, Best of N is de helft plus een', () => {
    expect(nodig('first', 3)).toBe(3);
    expect(nodig('best', 5)).toBe(3);
    expect(nodig('best', 1)).toBe(1);
    expect(nodig('best', 9)).toBe(5);
  });
});

describe('matchStand zonder sets', () => {
  it('Best of 5: de wedstrijd is af bij 3 legs', () => {
    const v = { formaat: 'best', legs: 5 } as const;
    expect(matchStand(v, 2, legs(0, 1, 0)).winnaar).toBeUndefined();
    const s = matchStand(v, 2, legs(0, 1, 0, 0));
    expect(s.winnaar).toBe(0);
    expect(s.legs).toEqual([3, 1]);
    expect(s.setAf).toBe(true);
  });

  it('telt niets na de beslissende leg', () => {
    const s = matchStand({ formaat: 'first', legs: 2 }, 2, legs(1, 1, 0));
    expect(s.winnaar).toBe(1);
    expect(s.legsTotaal).toEqual([0, 2]);
  });

  it('First to 3 met drie spelers', () => {
    const s = matchStand({ formaat: 'first', legs: 3 }, 3, legs(0, 1, 2, 0, 1, 2, 2));
    expect(s.winnaar).toBe(2);
    expect(s.legs).toEqual([2, 2, 3]);
  });

  it('geeft de volgende leg het juiste nummer', () => {
    const s = matchStand({ formaat: 'first', legs: 3 }, 2, legs(0, 1));
    expect(s.leg).toBe(3);
    expect(s.set).toBe(1);
    expect(s.setAf).toBe(false);
  });
});

describe('matchStand met sets', () => {
  const v = { formaat: 'best', legs: 5, sets: { formaat: 'best', aantal: 5 } } as const;

  it('begint een nieuwe set met een lege legstand', () => {
    const s = matchStand(v, 2, legs(0, 0, 0));
    expect(s.sets).toEqual([1, 0]);
    expect(s.legs).toEqual([0, 0]);
    expect(s.set).toBe(2);
    expect(s.leg).toBe(1);
    expect(s.setAf).toBe(true);
    expect(s.gespeeldeSets).toEqual([{ set: 1, winnaar: 0, legs: [3, 0] }]);
  });

  it('Best of 5 sets van best of 5 legs telt goed (stap 4, klaar als)', () => {
    const uitslag: number[] = [];
    // Bas wint sets 1, 3 en 5; Tim wint sets 2 en 4. Elke set 3-0.
    for (const setWinnaar of [0, 1, 0, 1, 0]) uitslag.push(setWinnaar, setWinnaar, setWinnaar);
    const s = matchStand(v, 2, legs(...uitslag));
    expect(s.sets).toEqual([3, 2]);
    expect(s.winnaar).toBe(0);
    expect(s.legsTotaal).toEqual([9, 6]);
    expect(s.gespeeldeSets).toHaveLength(5);
  });

  it('is niet af na twee sets in een best of 5', () => {
    const s = matchStand(v, 2, legs(0, 0, 0, 0, 0, 0));
    expect(s.sets).toEqual([2, 0]);
    expect(s.winnaar).toBeUndefined();
    expect(s.set).toBe(3);
  });
});

describe('beginnerVan', () => {
  it('wisselt om de leg', () => {
    expect([1, 2, 3, 4].map((l) => beginnerVan(0, 2, 1, l))).toEqual([0, 1, 0, 1]);
  });

  it('wisselt ook van set', () => {
    // Set 1 begint met speler 0, set 2 met speler 1.
    expect(beginnerVan(0, 2, 2, 1)).toBe(1);
    expect(beginnerVan(0, 2, 2, 2)).toBe(0);
  });

  it('gaat rond bij drie spelers en een andere startspeler', () => {
    expect([1, 2, 3, 4].map((l) => beginnerVan(1, 3, 1, l))).toEqual([1, 2, 0, 1]);
  });
});

describe('vormTekst', () => {
  it('schrijft de Engelse termen', () => {
    expect(vormTekst({ formaat: 'first', legs: 3 })).toBe('First to 3');
    expect(vormTekst({ formaat: 'best', legs: 5 })).toBe('Best of 5');
    expect(vormTekst({ formaat: 'first', legs: 1 })).toBe('Eén leg');
    expect(vormTekst({ formaat: 'best', legs: 3, sets: { formaat: 'first', aantal: 2 } })).toBe('First to 2 sets · Best of 3 legs');
  });
});
