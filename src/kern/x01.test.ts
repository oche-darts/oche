import { describe, expect, it } from 'vitest';
import { beoordeel, cijfers, MOGELIJKE_TOTALEN, maxPijlenOpDouble, minPijlen, speelLeg, STANDAARD_X01, type X01Instellingen } from './x01';

const DO: X01Instellingen = STANDAARD_X01;

describe('mogelijke totalen', () => {
  it('weigert totalen die met drie pijlen niet kunnen', () => {
    for (const t of [179, 178, 176, 175, 173, 172, 169, 166, 163]) expect(MOGELIJKE_TOTALEN.has(t)).toBe(false);
    for (const t of [0, 1, 60, 100, 140, 171, 174, 177, 180]) expect(MOGELIJKE_TOTALEN.has(t)).toBe(true);
    expect(beoordeel(DO, 501, true, 179)).toEqual({ soort: 'fout', melding: '179 kan niet met drie pijlen.' });
    expect(beoordeel(DO, 501, true, 181).soort).toBe('fout');
  });
});

describe('uitgooien', () => {
  it('kent de bekende grenzen van double-out', () => {
    expect(minPijlen(170, 'double')).toBe(3);
    expect(minPijlen(40, 'double')).toBe(1);
    expect(minPijlen(50, 'double')).toBe(1);
    expect(minPijlen(41, 'double')).toBe(2);
    for (const r of [169, 168, 166, 165, 163, 162, 159, 1]) expect(minPijlen(r, 'double')).toBeUndefined();
    expect(minPijlen(180, 'master')).toBe(3);
    expect(minPijlen(1, 'straight')).toBe(1);
  });

  it('bust op 1 en op 0 bij double-out', () => {
    expect(beoordeel(DO, 41, true, 40)).toEqual({ soort: 'bust', reden: 'Rest 1 is niet uit te gooien.' });
    expect(beoordeel(DO, 40, true, 60).soort).toBe('bust');
    // 0 bereikt zonder double: 168 kan niet op een double eindigen
    expect(beoordeel(DO, 168, true, 168).soort).toBe('bust');
    expect(beoordeel(DO, 40, true, 40)).toEqual({ soort: 'uitgooi', minPijlen: 1 });
  });

  it('straight-out staat rest 1 toe', () => {
    const so = { ...DO, uit: 'straight' as const };
    expect(beoordeel(so, 41, true, 40).soort).toBe('score');
    expect(beoordeel(so, 1, true, 1).soort).toBe('uitgooi');
  });

  it('master-out: uitgooien op een triple mag, rest 1 is bust', () => {
    const mo = { ...DO, uit: 'master' as const };
    expect(beoordeel(mo, 180, true, 180)).toEqual({ soort: 'uitgooi', minPijlen: 3 });
    expect(beoordeel(mo, 57, true, 57)).toEqual({ soort: 'uitgooi', minPijlen: 1 });
    expect(beoordeel(DO, 57, true, 57)).toEqual({ soort: 'uitgooi', minPijlen: 2 });
    expect(beoordeel(mo, 42, true, 41).soort).toBe('bust');
  });

  it('een speler die zegt niet op een double te eindigen, is bust', () => {
    const s = speelLeg({ ...DO, start: 40 }, 1, [{ totaal: 40, uitgegooid: false }]);
    expect(s.beurten[0].bust).toBe(true);
    expect(s.rest[0]).toBe(40);
    expect(s.winnaar).toBeUndefined();
  });
});

describe('double-in', () => {
  it('telt pas vanaf de eerste score; 0 houdt de speler buiten', () => {
    const di = { ...DO, in: 'double' as const };
    const s = speelLeg(di, 2, [{ totaal: 0 }, { totaal: 40 }, { totaal: 60 }]);
    expect(s.binnen).toEqual([true, true]);
    expect(s.rest).toEqual([441, 461]);
    expect(s.beurten[0].telt).toBe(0);
    expect(s.beurten[0].kans).toBe(false);
  });
});

describe('een hele leg', () => {
  it('speelt 501 uit, wisselt de beurt en geeft de winnaar', () => {
    const inv = [180, 60, 180, 60, 81, 60, { totaal: 60, pijlen: 2, pijlenOpDouble: 1 }].map((x) =>
      typeof x === 'number' ? { totaal: x } : x,
    );
    const s = speelLeg(DO, 2, inv);
    expect(s.winnaar).toBe(0);
    expect(s.rest).toEqual([0, 321]);
    const c = cijfers(s, 0);
    expect(c.pijlen).toBe(11);
    expect(c.gemiddelde).toBeCloseTo((501 / 11) * 3);
    expect(c.hoogste).toBe(180);
    expect(c.uitgooien).toBe(1);
    expect(c.kansen).toBe(2); // rest 141 en 60 waren allebei uit te gooien
  });

  it('ongedaan maken is de laatste invoer weglaten, ook van de vorige speler', () => {
    const inv = [{ totaal: 100 }, { totaal: 45 }];
    const na = speelLeg(DO, 2, inv);
    expect(na.aanBeurt).toBe(0);
    const terug = speelLeg(DO, 2, inv.slice(0, -1));
    expect(terug.aanBeurt).toBe(1);
    expect(terug.rest).toEqual([401, 501]);
  });

  it('een bewerkte beurt rekent alles daarna opnieuw uit', () => {
    const inv = [{ totaal: 100 }, { totaal: 45 }, { totaal: 100 }, { totaal: 45 }];
    inv[0] = { totaal: 140 };
    const s = speelLeg(DO, 2, inv);
    expect(s.beurten[2].restVoor).toBe(361);
    expect(s.rest).toEqual([261, 411]);
  });

  it('beurten na een uitgooi tellen niet en worden gemeld', () => {
    const s = speelLeg({ ...DO, start: 40 }, 2, [{ totaal: 40, pijlen: 1 }, { totaal: 20 }]);
    expect(s.winnaar).toBe(0);
    expect(s.beurten).toHaveLength(1);
    expect(s.overbodig).toBe(1);
  });
});

describe('checkout: pijlen op een double', () => {
  it('telt gemiste pogingen bij rest 50 of lager mee in het percentage', () => {
    const inst = { ...DO, start: 40 };
    const s = speelLeg(inst, 1, [{ totaal: 0, pijlenOpDouble: 3 }, { totaal: 40, pijlen: 1, pijlenOpDouble: 1 }]);
    const c = cijfers(s, 0);
    expect(c.dubbelPijlen).toBe(4);
    expect(c.uitgooien).toBe(1);
    expect(s.beurten[0].pijlenOpDouble).toBe(3);
  });

  it('bij straight-out wordt niets op een double geteld', () => {
    const s = speelLeg({ ...DO, uit: 'straight', start: 40 }, 1, [{ totaal: 0, pijlenOpDouble: 3 }]);
    expect(cijfers(s, 0).dubbelPijlen).toBe(0);
  });
});


describe('maxPijlenOpDouble', () => {
  it('geeft 3 pijlen als de rest vooraf 50 of lager is', () => {
    expect(maxPijlenOpDouble(40, 8, false)).toBe(3);
    expect(maxPijlenOpDouble(50, 0, false)).toBe(3);
  });
  it('geeft 0 als de laatste pijl nooit op een double kan zijn gegooid (230 over, 180 gegooid)', () => {
    expect(maxPijlenOpDouble(230, 180, false)).toBe(0);
    expect(maxPijlenOpDouble(100, 100, true)).toBe(0);
  });
  it('geeft hooguit 2 pijlen als de rest pas tijdens de beurt onder de 51 komt', () => {
    expect(maxPijlenOpDouble(64, 32, false)).toBe(2); // 64 - 32 = 32: één pijl ervoor kan de 64 op 40 of minder hebben gebracht
    expect(maxPijlenOpDouble(60, 40, false)).toBe(2);
  });
  it('vraagt niet als de rest na de beurt nog boven de 50 ligt', () => {
    expect(maxPijlenOpDouble(100, 26, false)).toBe(0);
  });
});

describe('hoogste score en pijlen', () => {
  it('telt hoe vaak de hoogste score is gegooid en hoeveel pijlen er zijn gegooid', () => {
    const stand = speelLeg(DO, 2, [{ totaal: 100 }, { totaal: 20 }, { totaal: 100 }, { totaal: 60 }, { totaal: 45 }, { totaal: 41 }]);
    const bas = cijfers(stand, 0);
    expect(bas.hoogste).toBe(100);
    expect(bas.hoogsteKeer).toBe(2);
    expect(bas.pijlen).toBe(9);
    expect(cijfers(stand, 1).hoogsteKeer).toBe(1);
  });
});
