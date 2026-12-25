import { describe, expect, it } from 'vitest';
import { pijlenNaarBeurt } from './beurtPijlen';
import { leesPijl, waardeVan } from './pijlen';
import { beoordeel, speelLeg, STANDAARD_X01, type X01Instellingen } from './x01';

const dubbelIn: X01Instellingen = { start: 501, in: 'double', uit: 'double' };

describe('pijlen lezen', () => {
  it.each([
    ['5', '5', 5],
    ['*20', 'T20', 60],
    ['/16', 'D16', 32],
    ['25', '25', 25],
    ['/25', 'Bull', 50],
    ['.', 'Bull', 50],
    ['0', '0', 0],
  ])('%s', (tekst, code, waarde) => {
    const p = leesPijl(tekst);
    expect(p).toMatchObject({ ok: true, code, waarde });
    expect(waardeVan(code)).toBe(waarde);
  });
  it.each(['*25', '21', '24', '*0', '', '*', '123'])('%s is ongeldig', (tekst) => expect(leesPijl(tekst).ok).toBe(false));
});

describe('beurt uit pijlen', () => {
  it('een gewone beurt telt drie pijlen op', () => {
    const b = pijlenNaarBeurt(STANDAARD_X01, 501, true, ['T20', 'T20', '5']);
    expect(b).toMatchObject({ rest: 381 - 5 + 0, klaar: true, bust: false, uit: false, links: 0 });
    expect(b.invoer.totaal).toBe(125);
  });
  it('wacht op de volgende pijl zolang er minder dan drie zijn', () => {
    const b = pijlenNaarBeurt(STANDAARD_X01, 130, true, ['T20']);
    expect(b).toMatchObject({ rest: 70, klaar: false, links: 2 });
  });
  it('130 uitgooien met T20 T20 D5', () => {
    const b = pijlenNaarBeurt(STANDAARD_X01, 130, true, ['T20', 'T20', 'D5']);
    expect(b).toMatchObject({ uit: true, rest: 0, klaar: true });
    expect(b.invoer).toMatchObject({ totaal: 130, pijlen: 3, pijlenOpDouble: 1 });
  });
  it('uitgooien met één pijl en dubbel tellen vanaf rest 50', () => {
    const b = pijlenNaarBeurt(STANDAARD_X01, 45, true, ['5', 'D20']);
    expect(b.invoer).toMatchObject({ totaal: 45, pijlen: 2, pijlenOpDouble: 1 });
    const c = pijlenNaarBeurt(STANDAARD_X01, 40, true, ['0', '0', 'D20']);
    expect(c.invoer).toMatchObject({ pijlen: 3, pijlenOpDouble: 3 });
  });
  it('een voorbereidende pijl bij rest 42 telt niet als pijl op een double', () => {
    const b = pijlenNaarBeurt(STANDAARD_X01, 42, true, ['0', '0', '0']);
    expect(b.invoer.pijlenOpDouble).toBe(0);
    expect(pijlenNaarBeurt(STANDAARD_X01, 24, true, ['0', '0', '0']).invoer.pijlenOpDouble).toBe(3);
  });
  it('bust: te veel, rest 1 en niet op een double', () => {
    expect(pijlenNaarBeurt(STANDAARD_X01, 40, true, ['T20'])).toMatchObject({ bust: true, rest: 40, klaar: true });
    expect(pijlenNaarBeurt(STANDAARD_X01, 40, true, ['20', '19'])).toMatchObject({ bust: true, rest: 40 });
    const b = pijlenNaarBeurt(STANDAARD_X01, 20, true, ['10', '10']);
    expect(b).toMatchObject({ bust: true, rest: 20, invoer: { totaal: 20, uitgegooid: false } });
  });
  it('na een bust of uitgooi tellen pijlen niet meer mee', () => {
    const b = pijlenNaarBeurt(STANDAARD_X01, 40, true, ['D20', 'T20', 'T20']);
    expect(b.invoer.totaal).toBe(40);
  });
  it('bij double in telt alleen een double mee', () => {
    const b = pijlenNaarBeurt(dubbelIn, 501, false, ['T20', 'D10', '5']);
    expect(b).toMatchObject({ binnen: true, rest: 501 - 25, invoer: { totaal: 25 } });
    const geen = pijlenNaarBeurt(dubbelIn, 501, false, ['T20', '5', '1']);
    expect(geen).toMatchObject({ binnen: false, rest: 501, invoer: { totaal: 0 } });
  });
  it('geeft hetzelfde oordeel als het totaal van de beurt', () => {
    const gevallen: [number, string[]][] = [
      [40, ['T20']],
      [20, ['10', '10']],
      [130, ['T20', 'T20', 'D5']],
      [170, ['T20', 'T20', 'Bull']],
      [100, ['T20', 'D20']],
      [60, ['20', '20', '20']],
    ];
    for (const [rest, codes] of gevallen) {
      const b = pijlenNaarBeurt(STANDAARD_X01, rest, true, codes);
      const o = beoordeel(STANDAARD_X01, rest, true, b.invoer.totaal);
      const stand = speelLeg({ ...STANDAARD_X01, start: rest }, 1, [b.invoer], 0);
      expect(stand.beurten[0].bust).toBe(b.bust);
      expect(stand.beurten[0].uit).toBe(b.uit);
      expect(stand.beurten[0].restNa).toBe(b.rest);
      expect(o.soort).not.toBe('fout');
    }
  });
});
