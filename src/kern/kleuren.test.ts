import { describe, expect, it } from 'vitest';
import { initialen, kleurHex, spelerKleuren } from './kleuren';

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
});
