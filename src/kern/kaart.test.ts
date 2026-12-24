import { describe, expect, it } from 'vitest';
import { FORMATEN, splitsMoment } from './kaart';

describe('wedstrijdkaart', () => {
  it('splitst een hoogtepunt in tekst en getal', () => {
    expect(splitsMoment('Eerste 180')).toEqual({ links: 'EERSTE', groot: '180', rechts: '' });
    expect(splitsMoment('Hoogste finish 94')).toEqual({ links: 'HOOGSTE FINISH', groot: '94', rechts: '' });
  });

  it('kent vier formaten met de verhoudingen uit het ontwerp', () => {
    expect(FORMATEN.story.w / FORMATEN.story.h).toBeCloseTo(9 / 16, 2);
    expect(FORMATEN.post.w / FORMATEN.post.h).toBeCloseTo(4 / 5, 2);
    expect(FORMATEN.vierkant.w).toBe(FORMATEN.vierkant.h);
    expect(FORMATEN.a4.h / FORMATEN.a4.w).toBeCloseTo(1.414, 1);
  });
});
