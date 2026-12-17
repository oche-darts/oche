import { describe, expect, it } from 'vitest';
import { bedenkBijnaam } from './bijnamen';

describe('bijnamen', () => {
  it('maakt een Engelse bijnaam met The', () => {
    expect(bedenkBijnaam('Bas', () => 0.9)).toMatch(/^The [A-Z][a-z]+ [A-Z][a-z]+$/);
  });
  it('maakt een woordspeling op de voornaam als de letter past', () => {
    expect(bedenkBijnaam('Dan', () => 0.1)).toMatch(/^D[a-z]+ Dan$/);
  });
  it('geeft niet twee keer dezelfde bijnaam achter elkaar', () => {
    let i = 0;
    const toeval = () => (i++ % 10) / 10 + 0.03;
    const eerste = bedenkBijnaam('Bas', () => 0.5);
    expect(bedenkBijnaam('Bas', toeval, eerste)).not.toBe(eerste);
  });
});
