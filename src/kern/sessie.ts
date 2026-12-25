// Sessieoverzicht na een wedstrijd (stap 4, ontwerp 13): cijfers, lijn per leg, hoogtepunten en XP.
// De rekenfuncties zijn zuiver; alleen `bouwSessie` en `maakGastVast` raken de opslag.
import { markeerGewijzigd } from './backupDienst';
import { nieuwId } from './db';
import { laadSpel, type Spel } from './spel';
import { db } from './systeem';
import type { Badge, Beurt, Leg, Speler } from './typen';
import { matchStand, type Vorm } from './wedstrijd';
import { speelLeg, type Stand } from './x01';
import { niveauVan, totaalXp, xpRegels, type Niveau, type XpOnderdelen, type XpRegel } from './xp';

export interface SessieEenheid {
  id: string;
  naam: string;
  kleur: string;
  /** Een gast zonder profiel (alleen bij een spel zonder teams). */
  gast: boolean;
}

export interface Kerncijfers {
  gemiddelde?: number;
  first9?: number;
  uitgooien: number;
  dubbelPijlen: number;
  hoogsteBeurt?: number;
  hoogsteFinish?: number;
  honderdPlus: number;
  honderdVeertigPlus: number;
  honderdTachtig: number;
  pijlenPerGewonnenLeg?: number;
  legsGewonnen: number;
  legsGespeeld: number;
}

export interface LijnPunt {
  /** Plek van de leg in de wedstrijd (vanaf 0). Bij een fijne lijn staan er meer punten op dezelfde leg. */
  leg: number;
  /** Is dit het laatste punt van zijn leg? Daar komt de vlag van een hoogtepunt. */
  legEinde: boolean;
  set: number;
  legInSet: number;
  /** Gemiddelde van elke eenheid over de wedstrijd tot en met deze leg. */
  waarden: (number | undefined)[];
}

export type HoogtepuntSoort = 'beste-leg' | 'hoog' | 'nieuw' | 'record' | 'beslissend';

export interface Hoogtepunt {
  nummer: number;
  soort: HoogtepuntSoort;
  eenheid: number;
  /** Plek van de leg in de lijn, waar de vlag komt. */
  leg: number;
  set: number;
  legInSet: number;
  titel: string;
  detail?: string;
}

export interface SetUitslag {
  set: number;
  winnaar: number;
  legs: number[];
}

export interface Sessie {
  spel: Spel;
  eenheden: SessieEenheid[];
  /** Sets, of zonder sets de legs, per eenheid. */
  score: number[];
  legsTotaal: number[];
  sets: SetUitslag[];
  /** Wie elke afgeronde leg won (plek in de eenheden), op volgorde van spelen. */
  legWinnaars: number[];
  winnaar?: number;
  lijn: LijnPunt[];
  cijfers: Kerncijfers[];
  hoogtepunten: Hoogtepunt[];
  /** XP-onderdelen per eenheid; leeg bij een teamspel. */
  xp: (SessieXp | undefined)[];
  /** Bij teamspel: XP per teamlid (eigen legs en worpen, winst telt voor het hele team). */
  ledenXp: SessieLidXp[][];
  /** Bij een team: de cijfers van elk lid apart. Anders leeg. */
  leden: SessieLid[][];
  /** Volgnummer voor op de kaart, bijvoorbeeld OCHE-501-0007. */
  nummer: string;
}

export interface SessieLid {
  naam: string;
  gemiddelde?: number;
  honderdTachtig: number;
}

export interface SessieLidXp extends SessieXp {
  /** Deelnemers-id van het teamlid. */
  id: string;
  naam: string;
  gast: boolean;
}

export interface SessieXp {
  onderdelen: XpOnderdelen;
  regels: XpRegel[];
  /** XP van deze wedstrijd. */
  nieuw: number;
  /** XP vóór deze wedstrijd; 0 voor een gast. */
  voor: number;
  van: Niveau;
  naar: Niveau;
  /** Een gast krijgt deze XP pas als hij een profiel krijgt. */
  alsProfiel: boolean;
}

// ---------- Zuivere berekening ----------

export interface LegGegevens {
  leg: Leg;
  stand: Stand;
  /** Plek in de eenheden van wie de leg won. */
  winnaar?: number;
}

export function rekenCijfers(legs: LegGegevens[], aantal: number): Kerncijfers[] {
  return Array.from({ length: aantal }, (_, e) => {
    let punten = 0;
    let pijlen = 0;
    let punten9 = 0;
    let pijlen9 = 0;
    let uitgooien = 0;
    let dubbelPijlen = 0;
    let hoogsteBeurt: number | undefined;
    let hoogsteFinish: number | undefined;
    let honderdPlus = 0;
    let honderdVeertigPlus = 0;
    let honderdTachtig = 0;
    let gewonnen = 0;
    let gewonnenPijlen = 0;
    let gespeeld = 0;
    for (const { stand, winnaar } of legs) {
      const eigen = stand.beurten.filter((b) => b.speler === e);
      if (!eigen.length) continue;
      gespeeld++;
      for (const b of eigen) {
        punten += b.telt;
        pijlen += b.pijlen;
        dubbelPijlen += b.pijlenOpDouble;
        if (b.uit) {
          uitgooien++;
          hoogsteFinish = Math.max(hoogsteFinish ?? 0, b.restVoor);
        }
        hoogsteBeurt = Math.max(hoogsteBeurt ?? 0, b.telt);
        if (b.telt === 180) honderdTachtig++;
        else if (b.telt >= 140) honderdVeertigPlus++;
        else if (b.telt >= 100) honderdPlus++;
      }
      for (const b of eigen.slice(0, 3)) {
        punten9 += b.telt;
        pijlen9 += b.pijlen;
      }
      if (winnaar === e) {
        gewonnen++;
        gewonnenPijlen += eigen.reduce((t, b) => t + b.pijlen, 0);
      }
    }
    return {
      gemiddelde: pijlen ? (punten / pijlen) * 3 : undefined,
      first9: pijlen9 ? (punten9 / pijlen9) * 3 : undefined,
      uitgooien,
      dubbelPijlen,
      hoogsteBeurt,
      hoogsteFinish,
      honderdPlus,
      honderdVeertigPlus,
      honderdTachtig,
      pijlenPerGewonnenLeg: gewonnen ? gewonnenPijlen / gewonnen : undefined,
      legsGewonnen: gewonnen,
      legsGespeeld: gespeeld,
    };
  });
}

/** Zo weinig legs dat de lijn met één punt per leg te kaal is: dan krijgt de lijn een punt na elke ronde. */
export const FIJNE_LIJN_TOT = 5;

/**
 * Het gemiddelde van elke eenheid over de wedstrijd, voor de lijn. Standaard één punt per leg;
 * bij `fijn` na elke ronde (alle eenheden één keer aan de beurt) en aan het eind van elke leg.
 */
export function rekenLijn(legs: LegGegevens[], aantal: number, fijn = legs.length < FIJNE_LIJN_TOT): LijnPunt[] {
  const punten = Array<number>(aantal).fill(0);
  const pijlen = Array<number>(aantal).fill(0);
  const waarden = () => punten.map((p, e) => (pijlen[e] ? (p / pijlen[e]) * 3 : undefined));
  const uit: LijnPunt[] = [];
  legs.forEach(({ leg, stand }, i) => {
    const punt = (legEinde: boolean): LijnPunt => ({ leg: i, legEinde, set: leg.set, legInSet: leg.leg, waarden: waarden() });
    stand.beurten.forEach((b, k) => {
      punten[b.speler] += b.telt;
      pijlen[b.speler] += b.pijlen;
      const laatste = k === stand.beurten.length - 1;
      if (fijn && !laatste && (k + 1) % aantal === 0) uit.push(punt(false));
    });
    uit.push(punt(true));
  });
  return uit;
}

/** Wat eerder in een speler zijn geschiedenis stond: nodig om records en nieuwe badges te herkennen. */
export interface Voorgeschiedenis {
  hoogsteFinish?: number;
  heeft140?: boolean;
}

export function zoekHoogtepunten(
  legs: LegGegevens[],
  cijfers: Kerncijfers[],
  eerder: (Voorgeschiedenis | undefined)[],
  vormTekstLegs: string,
  vorm: Vorm,
): Hoogtepunt[] {
  const lijst: Omit<Hoogtepunt, 'nummer'>[] = [];
  const plek = (i: number) => ({ leg: i, set: legs[i].leg.set, legInSet: legs[i].leg.leg });

  // Beste leg: de leg die in de minste pijlen is gewonnen.
  let beste: { i: number; e: number; pijlen: number; punten: number } | undefined;
  legs.forEach(({ stand, winnaar }, i) => {
    if (winnaar === undefined) return;
    const eigen = stand.beurten.filter((b) => b.speler === winnaar);
    const pijlen = eigen.reduce((t, b) => t + b.pijlen, 0);
    if (!beste || pijlen < beste.pijlen) beste = { i, e: winnaar, pijlen, punten: eigen.reduce((t, b) => t + b.telt, 0) };
  });
  if (beste) {
    lijst.push({
      soort: 'beste-leg',
      eenheid: beste.e,
      ...plek(beste.i),
      titel: `${legStart(legs[beste.i])} in ${beste.pijlen} pijlen`,
      detail: `gem. ${(beste.punten / beste.pijlen * 3).toFixed(1).replace('.', ',')}`,
    });
  }

  // Eerste 140+ van een speler in deze wedstrijd.
  const gezien = new Set<number>();
  legs.forEach(({ stand }, i) => {
    for (const b of stand.beurten) {
      if (b.telt >= 140 && !gezien.has(b.speler)) {
        gezien.add(b.speler);
        const nieuw = eerder[b.speler] !== undefined && !eerder[b.speler]!.heeft140;
        lijst.push({
          soort: nieuw ? 'nieuw' : 'hoog',
          eenheid: b.speler,
          ...plek(i),
          titel: nieuw ? `Eerste 140+: ${b.telt}` : `140+: ${b.telt}`,
          detail: nieuw ? 'badge Ton-40 brons' : undefined,
        });
      }
    }
  });

  // Hoogste finish van de wedstrijd; record als hij boven alles uit de geschiedenis ligt.
  let finish: { i: number; e: number; waarde: number } | undefined;
  legs.forEach(({ stand }, i) => {
    for (const b of stand.beurten) {
      if (b.uit && (!finish || b.restVoor > finish.waarde)) finish = { i, e: b.speler, waarde: b.restVoor };
    }
  });
  if (finish && finish.waarde >= 40) {
    const vorige = eerder[finish.e];
    const record = vorige !== undefined && (vorige.hoogsteFinish ?? 0) < finish.waarde;
    lijst.push({
      soort: record ? 'record' : 'hoog',
      eenheid: finish.e,
      ...plek(finish.i),
      titel: `Hoogste finish: ${finish.waarde}`,
    });
  }

  // Beslissende leg: voor de laatste leg stond de wedstrijd (of de laatste set) gelijk op de laatste leg.
  const laatste = legs.length - 1;
  if (laatste >= 1 && legs[laatste].winnaar !== undefined) {
    const e = legs[laatste].winnaar!;
    const ervoor = matchStand(vorm, cijfers.length, legs.slice(0, laatste).filter((l) => l.winnaar !== undefined).map((l) => ({ set: l.leg.set, leg: l.leg.leg, winnaar: l.winnaar! })));
    const maat = ervoor.legs;
    const top = Math.max(...maat);
    const gelijk = maat.filter((x) => x === top).length >= 2 && maat[e] === top;
    if (gelijk && top > 0) lijst.push({ soort: 'beslissend', eenheid: e, ...plek(laatste), titel: vormTekstLegs });
  }

  // Vroegste eerst; bij gelijke leg staat de soort vast.
  const volgorde: Record<HoogtepuntSoort, number> = { 'beste-leg': 0, hoog: 1, nieuw: 1, record: 2, beslissend: 3 };
  lijst.sort((a, b) => a.leg - b.leg || volgorde[a.soort] - volgorde[b.soort]);
  return lijst.slice(0, 6).map((h, i) => ({ ...h, nummer: i + 1 }));
}

function legStart(l: LegGegevens): string {
  const eerste = l.stand.beurten[0];
  return String(eerste?.restVoor ?? '');
}

export function onderdelenVan(legs: LegGegevens[], e: number, records: number, badges: number): XpOnderdelen {
  return {
    legs: legs.filter((l) => l.stand.beurten.some((b) => b.speler === e)).length,
    gewonnen: legs.filter((l) => l.winnaar === e).length,
    records,
    badges,
  };
}

// ---------- Opslag ----------

/** Zet de opgeslagen beurten van een leg weer om in een stand. */
export function standVanBeurten(spel: Spel, leg: Leg, beurten: Beurt[]): Stand {
  const beginner = Math.max(0, spel.eenheden.findIndex((e) => e.id === leg.beginner));
  const gesorteerd = [...beurten].sort((a, b) => a.volgnummer - b.volgnummer);
  return speelLeg(
    spel.inst,
    spel.eenheden.length,
    gesorteerd.map((b) => ({
      totaal: b.totaal,
      uitgegooid: b.bust && b.restVoor === b.totaal ? false : undefined,
      pijlen: b.restNa === 0 ? b.pijlen : undefined,
      pijlenOpDouble: b.pijlenOpDouble,
    })),
    beginner,
  );
}

/** Gedeelde opzoekgegevens voor meerdere sessies achter elkaar (bijv. de profielpagina), zodat elke tabel maar één keer wordt gelezen. */
export interface SessieCache {
  beurtenVan: Map<string, Promise<Beurt[]>>;
  xp?: Promise<{ wedstrijd: string; gegevens: unknown }[]>;
}

export const nieuweSessieCache = (): SessieCache => ({ beurtenVan: new Map() });

function beurtenVan(spelerId: string, cache?: SessieCache): Promise<Beurt[]> {
  if (!cache) return db().beurten.where('speler').equals(spelerId).toArray();
  let p = cache.beurtenVan.get(spelerId);
  if (!p) {
    p = db().beurten.where('speler').equals(spelerId).toArray();
    cache.beurtenVan.set(spelerId, p);
  }
  return p;
}

async function voorgeschiedenis(spelerId: string, wedstrijdId: string, cache?: SessieCache): Promise<Voorgeschiedenis> {
  const beurten = await beurtenVan(spelerId, cache);
  const eerder = beurten.filter((b) => b.wedstrijd !== wedstrijdId);
  return {
    hoogsteFinish: eerder.reduce<number | undefined>((m, b) => (b.restNa === 0 && !b.bust ? Math.max(m ?? 0, b.restVoor) : m), undefined),
    heeft140: eerder.some((b) => !b.bust && b.totaal >= 140),
  };
}

interface OpgeslagenXp {
  speler: string;
  onderdelen: XpOnderdelen;
}

async function xpVoor(spelerId: string, wedstrijdId: string, cache?: SessieCache): Promise<number> {
  const gebeurtenissen = cache
    ? (await (cache.xp ??= db().spelgebeurtenissen.filter((g) => g.soort === 'xp').toArray())).filter((g) => g.wedstrijd !== wedstrijdId)
    : await db().spelgebeurtenissen.where('wedstrijd').notEqual(wedstrijdId).filter((g) => g.soort === 'xp').toArray();
  return gebeurtenissen.reduce((t, g) => {
    const x = g.gegevens as OpgeslagenXp;
    return x.speler === spelerId ? t + totaalXp(x.onderdelen) : t;
  }, 0);
}

export async function bouwSessie(wedstrijdId: string, cache?: SessieCache): Promise<Sessie | undefined> {
  const spel = await laadSpel(wedstrijdId);
  if (!spel) return undefined;
  const n = spel.eenheden.length;
  const alleLegs = (await db().legs.where('wedstrijd').equals(wedstrijdId).toArray()).sort(
    (a, b) => a.start.localeCompare(b.start) || a.set - b.set || a.leg - b.leg,
  );
  const alleBeurten = await db().beurten.where('wedstrijd').equals(wedstrijdId).toArray();
  const legs: LegGegevens[] = alleLegs
    .filter((l) => l.winnaar !== undefined || alleBeurten.some((b) => b.leg === l.id))
    .map((leg) => ({
      leg,
      stand: standVanBeurten(spel, leg, alleBeurten.filter((b) => b.leg === leg.id)),
      winnaar: leg.winnaar === undefined ? undefined : spel.eenheden.findIndex((e) => e.id === leg.winnaar),
    }));
  const stand = matchStand(spel.vorm, n, legs.filter((l) => l.winnaar !== undefined && l.winnaar >= 0).map((l) => ({ set: l.leg.set, leg: l.leg.leg, winnaar: l.winnaar! })));
  const cijfers = rekenCijfers(legs, n);
  const eenheden: SessieEenheid[] = spel.eenheden.map((e) => {
    const d = spel.deelnemers[e.leden[0]];
    return { id: e.id, naam: e.naam, kleur: d?.kleur ?? '#B57BFF', gast: !e.team && d?.soort === 'gast' };
  });

  // Geschiedenis van profielspelers: voor records en de eerste 140+.
  const eerder: (Voorgeschiedenis | undefined)[] = await Promise.all(
    spel.eenheden.map((e) => (e.team || eenheden[spel.eenheden.indexOf(e)].gast ? undefined : voorgeschiedenis(e.id, wedstrijdId, cache))),
  );
  const vormTekstLegs = legs.length ? `${spel.vorm.sets ? `Set ${legs[legs.length - 1].leg.set} in de ${rangTelwoord(legs[legs.length - 1].leg.leg)} leg` : `Wedstrijd in leg ${legs.length}`}` : '';
  const hoogtepunten = zoekHoogtepunten(legs, cijfers, eerder, vormTekstLegs, spel.vorm);

  // XP: alleen voor een afgeronde wedstrijd zonder teams.
  const klaar = spel.wedstrijd.status === 'klaar';
  const xp: (SessieXp | undefined)[] = await Promise.all(
    spel.eenheden.map(async (e, i): Promise<SessieXp | undefined> => {
      if (e.team || !klaar) return undefined;
      const records = hoogtepunten.filter((h) => h.eenheid === i && h.soort === 'record').length;
      const badges = hoogtepunten.filter((h) => h.eenheid === i && h.soort === 'nieuw').length;
      const onderdelen = onderdelenVan(legs, i, records, badges);
      const gast = eenheden[i].gast;
      const voor = gast ? 0 : await xpVoor(e.id, wedstrijdId, cache);
      const nieuw = totaalXp(onderdelen);
      return { onderdelen, regels: xpRegels(onderdelen), nieuw, voor, van: niveauVan(voor), naar: niveauVan(voor + nieuw), alsProfiel: gast };
    }),
  );
  const ledenXp: SessieLidXp[][] = await Promise.all(
    spel.eenheden.map(async (e, i): Promise<SessieLidXp[]> => {
      if (!e.team || !klaar) return [];
      return Promise.all(
        e.leden.map(async (li) => {
          const d = spel.deelnemers[li];
          const eigen = alleBeurten.filter((b) => b.speler === d.id && b.team === e.id);
          // Elke leg waarin dit lid zelf gooide telt; de winst van een leg geldt voor het hele team.
          const gast = d.soort === 'gast';
          // Records en badges tellen alleen bij eigen worpen: de hoogste finish en de eerste 140+ van dit lid.
          const vorige = gast ? undefined : await voorgeschiedenis(d.id, wedstrijdId);
          const beste = eigen.filter((b) => b.restNa === 0 && !b.bust).reduce((m, b) => Math.max(m, b.restVoor), 0);
          const onderdelen: XpOnderdelen = {
            legs: legs.filter((l) => eigen.some((b) => b.leg === l.leg.id)).length,
            gewonnen: legs.filter((l) => l.winnaar === i).length,
            records: vorige && beste > 0 && (vorige.hoogsteFinish ?? 0) < beste && vorige.hoogsteFinish !== undefined ? 1 : 0,
            badges: vorige && !vorige.heeft140 && eigen.some((b) => !b.bust && b.totaal >= 140) ? 1 : 0,
          };
          const voor = gast ? 0 : await xpVoor(d.id, wedstrijdId);
          const nieuw = totaalXp(onderdelen);
          return { id: d.id, naam: d.naam, gast, onderdelen, regels: xpRegels(onderdelen), nieuw, voor, van: niveauVan(voor), naar: niveauVan(voor + nieuw), alsProfiel: gast };
        }),
      );
    }),
  );
  const leden: SessieLid[][] = spel.eenheden.map((e) =>
    e.team
      ? e.leden.map((i) => {
          const d = spel.deelnemers[i];
          const eigen = alleBeurten.filter((b) => b.speler === d.id && b.team === e.id);
          const pijlen = eigen.reduce((t, b) => t + b.pijlen, 0);
          const punten = eigen.reduce((t, b) => t + (b.bust ? 0 : b.restVoor - b.restNa), 0);
          return { naam: d.naam, gemiddelde: pijlen ? (punten / pijlen) * 3 : undefined, honderdTachtig: eigen.filter((b) => !b.bust && b.totaal === 180).length };
        })
      : [],
  );
  const eerderGespeeld = await db().wedstrijden.where('start').belowOrEqual(spel.wedstrijd.start).count();
  return {
    spel,
    eenheden,
    leden,
    nummer: `OCHE-${spel.inst.start}-${String(eerderGespeeld).padStart(4, '0')}`,
    score: spel.vorm.sets ? stand.sets : stand.legsTotaal,
    legsTotaal: stand.legsTotaal,
    sets: stand.gespeeldeSets,
    legWinnaars: legs.filter((l) => l.winnaar !== undefined && l.winnaar >= 0).map((l) => l.winnaar!),
    winnaar: stand.winnaar,
    lijn: rekenLijn(legs, n),
    cijfers,
    hoogtepunten,
    xp,
    ledenXp,
  };
}

function rangTelwoord(n: number): string {
  return ['', 'eerste', 'tweede', 'derde', 'vierde', 'vijfde', 'zesde', 'zevende', 'achtste', 'negende'][n] ?? `${n}e`;
}

/**
 * Schrijft de XP van deze wedstrijd weg bij de profielspelers, zodat hun niveau doorloopt.
 * Doet niets als dit al gebeurd is, of als de wedstrijd nog bezig is.
 */
export async function bewaarXp(sessie: Sessie): Promise<void> {
  const { spel } = sessie;
  if (spel.wedstrijd.status !== 'klaar') return;
  const bestaand = await db().spelgebeurtenissen.where('wedstrijd').equals(spel.wedstrijd.id).filter((g) => g.soort === 'xp').toArray();
  const nu = new Date().toISOString();
  for (let i = 0; i < sessie.eenheden.length; i++) {
    const x = sessie.xp[i];
    const e = sessie.eenheden[i];
    if (!x || e.gast || bestaand.some((g) => (g.gegevens as OpgeslagenXp).speler === e.id)) continue;
    await db().spelgebeurtenissen.add({ id: nieuwId(), wedstrijd: spel.wedstrijd.id, soort: 'xp', gegevens: { speler: e.id, onderdelen: x.onderdelen } satisfies OpgeslagenXp, tijdstip: nu });
    if (x.onderdelen.badges > 0) {
      const badge: Badge = { id: nieuwId(), speler: e.id, badge: 'ton-40', niveau: 'brons', behaaldOp: nu, wedstrijd: spel.wedstrijd.id };
      await db().badges.add(badge);
    }
  }
  for (const lid of sessie.ledenXp.flat()) {
    if (lid.gast || bestaand.some((g) => (g.gegevens as OpgeslagenXp).speler === lid.id)) continue;
    await db().spelgebeurtenissen.add({ id: nieuwId(), wedstrijd: spel.wedstrijd.id, soort: 'xp', gegevens: { speler: lid.id, onderdelen: lid.onderdelen } satisfies OpgeslagenXp, tijdstip: nu });
    if (lid.onderdelen.badges > 0) await db().badges.add({ id: nieuwId(), speler: lid.id, badge: 'ton-40', niveau: 'brons', behaaldOp: nu, wedstrijd: spel.wedstrijd.id });
  }
  void markeerGewijzigd();
}

/**
 * Maakt van een gast een vast profiel, met terugwerkende kracht: zijn beurten, legs en deze wedstrijd
 * gaan naar het nieuwe profiel. Geeft het id van het profiel terug.
 */
export async function maakGastVast(wedstrijdId: string, gastId: string, naam: string): Promise<string> {
  const wedstrijd = await db().wedstrijden.get(wedstrijdId);
  if (!wedstrijd) throw new Error('Wedstrijd niet gevonden');
  const gastIds = (wedstrijd.instellingen.gastIds as (string | null)[] | undefined) ?? [];
  const plek = gastIds.indexOf(gastId);
  if (plek < 0) throw new Error('Deze speler is geen gast');
  const nu = new Date().toISOString();
  const bestaand = await db().spelers.toArray();
  const speler: Speler = {
    id: nieuwId(),
    naam: naam.trim() || wedstrijd.deelnemers[plek].naam || 'Speler',
    status: 'actief',
    gamification: true,
    aangemaaktOp: nu,
    kleur: kiesKleur(bestaand),
  };
  await db().transaction('rw', db().spelers, db().wedstrijden, db().legs, db().beurten, db().spelgebeurtenissen, async () => {
    await db().spelers.add(speler);
    const nieuweGastIds = gastIds.map((g, i) => (i === plek ? null : g));
    const teams = wedstrijd.instellingen.teams as { id: string; leden: string[] }[] | undefined;
    await db().wedstrijden.update(wedstrijdId, {
      deelnemers: wedstrijd.deelnemers.map((d, i) => (i === plek ? { soort: 'speler', spelerId: speler.id, teamId: d.teamId } : d)),
      deelnemerIds: [...wedstrijd.deelnemerIds, speler.id],
      winnaar: wedstrijd.winnaar === gastId ? speler.id : wedstrijd.winnaar,
      instellingen: {
        ...wedstrijd.instellingen,
        gastIds: nieuweGastIds,
        ...(teams ? { teams: teams.map((t) => ({ ...t, leden: t.leden.map((l) => (l === gastId ? speler.id : l)) })) } : {}),
      },
    });
    const legs = await db().legs.where('wedstrijd').equals(wedstrijdId).toArray();
    for (const l of legs) {
      const wijziging: Partial<Leg> = {};
      if (l.beginner === gastId) wijziging.beginner = speler.id;
      if (l.winnaar === gastId) wijziging.winnaar = speler.id;
      if (Object.keys(wijziging).length) await db().legs.update(l.id, wijziging);
    }
    await db().beurten.where('wedstrijd').equals(wedstrijdId).filter((b) => b.speler === gastId).modify({ speler: speler.id });
    await db().beurten.where('wedstrijd').equals(wedstrijdId).filter((b) => b.team === gastId).modify({ team: speler.id });
  });
  void markeerGewijzigd();
  return speler.id;
}

function kiesKleur(bestaand: Speler[]): string {
  const ids = ['paars', 'turkoois', 'roze', 'limoen', 'ijsblauw', 'zand', 'mint', 'zilver'];
  const gebruikt = new Set(bestaand.map((s) => s.kleur));
  return ids.find((k) => !gebruikt.has(k)) ?? ids[bestaand.length % ids.length];
}
