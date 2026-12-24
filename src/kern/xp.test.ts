import { describe, expect, it } from 'vitest';
import { niveauVan, totaalXp, xpRegels, xpVoorNiveau } from './xp';

describe('xp en niveaus', () => {
  it('telt de XP van een wedstrijd op volgens de regels', () => {
    const o = { legs: 13, gewonnen: 7, records: 1, badges: 1 };
    expect(xpRegels(o).map((r) => r.xp)).toEqual([130, 35, 25, 25]);
    expect(totaalXp(o)).toBe(215);
  });
  it('laat regels zonder XP weg', () => {
    expect(xpRegels({ legs: 2, gewonnen: 0, records: 0, badges: 0 })).toHaveLength(1);
  });
  it('rekent niveaus uit: van n naar n+1 kost n × 100', () => {
    expect(xpVoorNiveau(1)).toBe(0);
    expect(xpVoorNiveau(2)).toBe(100);
    expect(xpVoorNiveau(3)).toBe(300);
    expect(niveauVan(0).niveau).toBe(1);
    expect(niveauVan(160)).toMatchObject({ niveau: 2, binnen: 60, duur: 200 });
    expect(niveauVan(300).niveau).toBe(3);
  });
  it('houdt op bij niveau 50', () => {
    expect(niveauVan(10 ** 9).niveau).toBe(50);
  });
});

describe('titels', () => {
  it('geeft per vijf niveaus een titel en noemt de volgende', async () => {
    const { titelVan, volgendeTitel } = await import('./xp');
    expect(titelVan(1)).toBe('Rookie');
    expect(titelVan(12)).toBe('Kroegheld');
    expect(titelVan(50)).toBe('Oche-legende');
    expect(volgendeTitel(12)).toEqual({ titel: 'Dubbelaar', vanaf: 15 });
    expect(volgendeTitel(50)).toBeUndefined();
  });
});
