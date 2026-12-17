import { describe, expect, it } from 'vitest';
import { benodigdeNamen, omroepBijStart, omroepNaBeurt, type BeurtOmroep } from './omroepen';
import { alleBestanden, getalInWoorden, inWoorden, MAX_REQUIRE, MIN_REQUIRE } from './stemzinnen';

const bas = { naam: 'Bas', uitspraak: 'Bus' };
const din = { naam: 'Din' };
const basis: BeurtOmroep = { totaal: 60, bust: false, uitgegooid: false, speler: bas, volgende: din, stand: 'hoogtepunten', sindsAanmoediging: 0, toeval: () => 0 };

describe('getallen in Engelse woorden', () => {
  it('zegt getallen zoals een caller', () => {
    expect(inWoorden(0)).toBe('No score');
    expect(inWoorden(45)).toBe('Forty-five');
    expect(inWoorden(100)).toBe('One hundred');
    expect(getalInWoorden(141)).toBe('one hundred and forty-one');
    expect(inWoorden(180)).toBe('One hundred and eighty');
  });
});

describe('meegeleverde zinnen', () => {
  it('bevat alle scores en alle "you require"-zinnen', () => {
    const ids = new Set(alleBestanden().map((b) => b.id));
    for (let n = 0; n <= 180; n++) expect(ids.has(`s-${n}`)).toBe(true);
    for (let n = MIN_REQUIRE; n <= MAX_REQUIRE; n++) expect(ids.has(`r-${n}`)).toBe(true);
    expect(ids.has('z-game-on')).toBe(true);
  });
});

describe('omroep na een beurt', () => {
  it('roept alleen de score om bij een gewone beurt', () => {
    const o = omroepNaBeurt(basis);
    expect(o.onderdelen.map((x) => x.id)).toEqual(['s-60']);
    expect(o.regels).toEqual(['Sixty!']);
    expect(o.uitdrukking).toBe('blij');
  });
  it('noemt "you require" met de naam van de volgende als die kan uitgooien', () => {
    const o = omroepNaBeurt({ ...basis, requireRest: 141 });
    expect(o.onderdelen.map((x) => x.id)).toEqual(['s-60', 'naam:din', 'r-141']);
    expect(o.regels[1]).toBe('Din, you require 141');
    expect(o.uitdrukking).toBe('focus');
  });
  it('roept bust om en laat Oche aanmoedigen', () => {
    const o = omroepNaBeurt({ ...basis, totaal: 100, bust: true });
    expect(o.onderdelen.map((x) => x.id)).toEqual(['z-bust']);
    expect(o.uitdrukking).toBe('aanmoedigend');
  });
  it('gebruikt de fonetische uitspraak bij game shot', () => {
    const o = omroepNaBeurt({ ...basis, totaal: 120, uitgegooid: true, volgende: undefined });
    expect(o.onderdelen.map((x) => x.id)).toEqual(['z-game-shot-and-the-leg', 'naam:bus', expect.stringMatching(/^z-/)]);
    expect(o.uitdrukking).toBe('extatisch');
  });
  it('voegt bij Hoogtepunten een Oche-zin toe na een 180, bij Alleen scores niet', () => {
    const met = omroepNaBeurt({ ...basis, totaal: 180 });
    expect(met.onderdelen.length).toBe(2);
    expect(met.moment?.moment).toBe('max');
    const zonder = omroepNaBeurt({ ...basis, totaal: 180, stand: 'scores' });
    expect(zonder.onderdelen.length).toBe(1);
  });
  it('geeft bij Praatgraag na een bust een positieve zin en na vijf beurten een aanmoediging', () => {
    expect(omroepNaBeurt({ ...basis, stand: 'praatgraag', bust: true }).moment?.moment).toBe('bust');
    expect(omroepNaBeurt({ ...basis, stand: 'praatgraag', sindsAanmoediging: 5 }).moment?.moment).toBe('gewoon');
    expect(omroepNaBeurt({ ...basis, stand: 'praatgraag', sindsAanmoediging: 2 }).moment).toBeUndefined();
  });
  it('kiest nooit twee keer dezelfde variant achter elkaar', () => {
    const eerste = omroepNaBeurt({ ...basis, totaal: 180 });
    const tweede = omroepNaBeurt({ ...basis, totaal: 180, vorige: { max: eerste.moment!.variant } });
    expect(tweede.moment!.variant).not.toBe(eerste.moment!.variant);
  });
});

describe('omroep bij de start', () => {
  it('zegt "to throw first" en "Game on"', () => {
    const o = omroepBijStart(bas);
    expect(o.onderdelen.map((x) => x.id)).toEqual(['naam:bus', 'z-to-throw-first', 'z-game-on']);
  });
  it('noemt de bijnaam als die er is', () => {
    const o = omroepBijStart({ ...bas, bijnaam: 'The Hammer' });
    expect(o.regels[0]).toBe('Bas, The Hammer, to throw first. Game on!');
  });
  it('geeft alle namen die als geluid nodig zijn', () => {
    expect(benodigdeNamen([bas, { ...din, bijnaam: 'The Iceman' }])).toEqual(['Bus', 'Din', 'The Iceman']);
  });
});

describe('omroep bij een wedstrijdwinst', () => {
  it('roept "Game shot, and the match" om', () => {
    const o = omroepNaBeurt({
      totaal: 40, bust: false, uitgegooid: true, wedstrijd: true, speler: { naam: 'Bas' }, stand: 'scores', sindsAanmoediging: 0,
    });
    expect(o.regels[0]).toBe('Game shot, and the match, Bas!');
    expect(o.onderdelen[0].id).toBe('z-game-shot-and-the-match');
  });
});
