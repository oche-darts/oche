import { describe, expect, it } from 'vitest';
import { eenheidKleuren, initialen, kleurHex, spelerKleuren } from './kleuren';

describe('kleuren', () => {
  it('maakt initialen uit één of twee woorden', () => {
    expect(initialen('Test Bas')).toBe('TB');
    expect(initialen('Bas')).toBe('BA');
    expect(initialen('  ')).toBe('?');
  });
  it('geeft een gekozen kleur voorrang en valt anders terug op de volgorde', () => {
    expect(kleurHex('roze')).toBe('#FF6FB5');
    expect(kleurHex(undefined, 1)).toBe('#2EC4B6');
  });
  it('houdt kleuren stabiel op volgorde van aanmaken', () => {
    const m = spelerKleuren([
      { id: 'b', aangemaaktOp: '2026-02-01' },
      { id: 'a', aangemaaktOp: '2026-01-01', kleur: 'mint' },
    ]);
    expect(m.get('a')).toBe('#8EF0C4');
    expect(m.get('b')).toBe('#2EC4B6');
  });
  it('geeft in een spel elke speler zijn eigen profielkleur, ook als hij als tweede staat', () => {
    const eenheden = [{ team: false, leden: [0] }, { team: false, leden: [1] }];
    expect(eenheidKleuren(eenheden, [{ kleur: '#2EC4B6' }, { kleur: '#B57BFF' }])).toEqual(['#2EC4B6', '#B57BFF']);
  });
  it('kiest een andere kleur als twee spelers dezelfde hebben, en voor teams en gasten zonder kleur', () => {
    const eenheden = [{ team: false, leden: [0] }, { team: false, leden: [1] }, { team: true, leden: [2, 3] }];
    const k = eenheidKleuren(eenheden, [{ kleur: '#B57BFF' }, { kleur: '#B57BFF' }, {}, {}]);
    expect(k[0]).toBe('#B57BFF');
    expect(new Set(k).size).toBe(3);
  });
});
