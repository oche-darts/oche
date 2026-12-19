import { describe, expect, it } from 'vitest';
import { podiumNaBeurt, telBeurt, type Tellers } from './podium';

const beurt = (naam: string, totaal: number, extra = {}) => ({ naam, totaal, bust: false, uitgegooid: false, ...extra });

describe('podium', () => {
  it('geeft elke 180 een Podium, met een badge bij de mijlpalen', () => {
    const t = new Map<string, Tellers>();
    const lijst = Array.from({ length: 10 }, () => podiumNaBeurt(beurt('Bas', 180), t));
    expect(lijst.every((p) => p?.soort === 'max')).toBe(true);
    expect(lijst[0]?.badge).toBe('Bas · eerste 180');
    expect(lijst[1]?.badge).toBeUndefined();
    expect(lijst[9]?.badge).toBe('Bas · 10e 180');
  });
  it('geeft tons alleen een Podium bij de 1e, 10e, 25e en 50e, daarna niet meer', () => {
    const t = new Map<string, Tellers>();
    const welke: number[] = [];
    for (let i = 1; i <= 60; i++) if (podiumNaBeurt(beurt('Bas', 100 + (i % 40)), t)) welke.push(i);
    expect(welke).toEqual([1, 10, 25, 50]);
  });
  it('telt per speler', () => {
    const t = new Map<string, Tellers>();
    expect(podiumNaBeurt(beurt('Bas', 120), t)?.badge).toBe('Bas · eerste ton');
    expect(podiumNaBeurt(beurt('Tim', 120), t)?.badge).toBe('Tim · eerste ton');
  });
  it('geeft bust, uitgooi en lage scores geen Podium en telt ze niet', () => {
    const t = new Map<string, Tellers>();
    expect(podiumNaBeurt(beurt('Bas', 0, { bust: true }), t)).toBeUndefined();
    expect(podiumNaBeurt(beurt('Bas', 120, { uitgegooid: true }), t)).toBeUndefined();
    expect(podiumNaBeurt(beurt('Bas', 99), t)).toBeUndefined();
    expect(podiumNaBeurt(beurt('Bas', 100), t)?.badge).toBe('Bas · eerste ton');
  });
  it('noemt de rest in de tekst', () => {
    expect(podiumNaBeurt(beurt('Bas', 180, { rest: 141 }), new Map())?.tekst).toContain('Nog 141 te gaan.');
  });
  it('geeft ton (100-139), hoge ton (140-177) en 180 elk een eigen teller', () => {
    const t = new Map<string, Tellers>();
    expect(podiumNaBeurt(beurt('Bas', 100), t)?.badge).toBe('Bas · eerste ton');
    expect(podiumNaBeurt(beurt('Bas', 139), t)).toBeUndefined();
    expect(podiumNaBeurt(beurt('Bas', 140), t)?.badge).toBe('Bas · eerste hoge ton');
    expect(podiumNaBeurt(beurt('Bas', 177), t)).toBeUndefined();
    expect(podiumNaBeurt(beurt('Bas', 180), t)?.badge).toBe('Bas · eerste 180');
  });
  it('draait de teller terug bij ongedaan maken, zodat een opnieuw ingevoerde 140 weer de eerste is', () => {
    const t = new Map<string, Tellers>();
    expect(podiumNaBeurt(beurt('Bas', 140), t)?.badge).toBe('Bas · eerste hoge ton');
    telBeurt(beurt('Bas', 140), -1, t);
    expect(podiumNaBeurt(beurt('Bas', 140), t)?.badge).toBe('Bas · eerste hoge ton');
    telBeurt(beurt('Bas', 140), -1, t);
    telBeurt(beurt('Bas', 140), -1, t);
    expect(t.get('Bas')?.hoog).toBe(0);
  });
});
