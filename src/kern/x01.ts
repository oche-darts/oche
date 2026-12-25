// Spelregels van X01 (tab 2 en 3 van het ontwerpdocument).
// Zuivere functies zonder opslag, zodat ze los te testen zijn.

export type Regel = 'straight' | 'double' | 'master';

export interface X01Instellingen {
  start: number;
  in: Regel;
  uit: Regel;
}

export const STANDAARD_X01: X01Instellingen = { start: 501, in: 'straight', uit: 'double' };

export const REGEL_NAMEN: Record<Regel, string> = { straight: 'Straight', double: 'Double', master: 'Master' };

// ---------- Wat er met drie pijlen kan ----------

const ENKEL = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];
const DOUBLE = [...Array.from({ length: 20 }, (_, i) => 2 * (i + 1)), 50];
const TRIPLE = Array.from({ length: 20 }, (_, i) => 3 * (i + 1));
const ELKE_PIJL = [...new Set([0, ...ENKEL, ...DOUBLE, ...TRIPLE])];

/** Alle totalen die met drie pijlen te gooien zijn (179, 178, 176, 175, 173, 172, 169, 166, 163 niet). */
export const MOGELIJKE_TOTALEN = (() => {
  const totalen = new Set<number>();
  for (const a of ELKE_PIJL) for (const b of ELKE_PIJL) for (const c of ELKE_PIJL) totalen.add(a + b + c);
  return totalen;
})();

function laatstePijlen(uit: Regel): number[] {
  if (uit === 'double') return DOUBLE;
  if (uit === 'master') return [...new Set([...DOUBLE, ...TRIPLE])];
  return [...new Set([...ENKEL, ...DOUBLE, ...TRIPLE])];
}

/** Per uitgooiregel: het kleinste aantal pijlen waarmee elke rest uit te gooien is. */
const MIN_PIJLEN: Record<Regel, Map<number, number>> = (() => {
  const uitkomst = {} as Record<Regel, Map<number, number>>;
  const voor1 = new Set([0]);
  const voor2 = new Set(ELKE_PIJL.filter((x) => x > 0));
  const voor3 = new Set<number>();
  for (const a of voor2) for (const b of voor2) voor3.add(a + b);
  for (const uit of ['straight', 'double', 'master'] as Regel[]) {
    const kaart = new Map<number, number>();
    const laatste = laatstePijlen(uit);
    [voor1, voor2, voor3].forEach((voor, i) => {
      for (const v of voor)
        for (const l of laatste) {
          const som = v + l;
          if (!kaart.has(som)) kaart.set(som, i + 1);
        }
    });
    uitkomst[uit] = kaart;
  }
  return uitkomst;
})();

/** Totalen die met precies 1 of 2 pijlen te gooien zijn (een gemiste pijl telt 0). */
const MET_1_PIJL = new Set(ELKE_PIJL);
const MET_2_PIJLEN = (() => {
  const totalen = new Set<number>();
  for (const a of ELKE_PIJL) for (const b of ELKE_PIJL) totalen.add(a + b);
  return totalen;
})();

/**
 * Hoeveel pijlen van deze beurt kunnen op een double zijn gegooid? Dat kan alleen als de rest op dat moment 50 of lager was:
 * vooraf (dan alle 3 pijlen), of nadat de eerste pijl(en) de rest daar hebben gebracht (dan 2 of 1 pijl).
 * 0 betekent dat de laatste pijl nooit op een double kan zijn gegooid, bijvoorbeeld 180 gooien met 230 over.
 * Bij een bust telt alleen de rest vooraf.
 */
export function maxPijlenOpDouble(restVoor: number, totaal: number, bust: boolean): number {
  if (restVoor <= 50) return 3;
  if (bust) return 0;
  const restNa = restVoor - totaal;
  if (restNa < 2 || restNa > 50) return 0;
  const sets = [new Set([0]), MET_1_PIJL, MET_2_PIJLEN];
  const rest = [MET_2_PIJLEN, MET_1_PIJL];
  // k pijlen eerst (scoren), daarna 3 - k pijlen richting een double; hoe vroeger je op een double kunt mikken, hoe meer pijlen.
  for (let k = 1; k <= 2; k++) {
    for (const eerst of sets[k]) {
      const naEerst = restVoor - eerst;
      if (naEerst >= 2 && naEerst <= 50 && rest[k - 1].has(totaal - eerst)) return 3 - k;
    }
  }
  return 0;
}

/** Kleinste aantal pijlen om deze rest uit te gooien, of undefined als het met drie pijlen niet kan. */
export function minPijlen(rest: number, uit: Regel): number | undefined {
  return MIN_PIJLEN[uit].get(rest);
}

// ---------- Eén beurt beoordelen ----------

export type Oordeel =
  | { soort: 'fout'; melding: string }
  | { soort: 'bust'; reden: string }
  | { soort: 'uitgooi'; minPijlen: number }
  | { soort: 'score' };

/** Beoordeelt een ingevoerd beurttotaal, voordat het wordt opgeslagen. */
export function beoordeel(inst: X01Instellingen, restVoor: number, binnen: boolean, totaal: number): Oordeel {
  if (!Number.isInteger(totaal) || totaal < 0 || totaal > 180)
    return { soort: 'fout', melding: 'Typ een score van 0 tot en met 180.' };
  if (!MOGELIJKE_TOTALEN.has(totaal))
    return { soort: 'fout', melding: `${totaal} kan niet met drie pijlen.` };
  if (!binnen || totaal === 0) return { soort: 'score' };
  const restNa = restVoor - totaal;
  if (restNa < 0) return { soort: 'bust', reden: 'Meer dan de rest.' };
  if (restNa === 1 && inst.uit !== 'straight') return { soort: 'bust', reden: 'Rest 1 is niet uit te gooien.' };
  if (restNa === 0) {
    const min = minPijlen(restVoor, inst.uit);
    if (min === undefined) {
      const hoe = inst.uit === 'double' ? 'op een double' : 'op een double of triple';
      return { soort: 'bust', reden: `${restVoor} is niet ${hoe} uit te gooien.` };
    }
    return { soort: 'uitgooi', minPijlen: min };
  }
  return { soort: 'score' };
}

// ---------- Een hele leg naspelen ----------

/** Wat er is ingevoerd. Bij een uitgooi ook het aantal pijlen en de pijlen op een double. */
export interface Invoer {
  totaal: number;
  /** false = de speler gaf aan dat hij niet op een double eindigde (bust). */
  uitgegooid?: boolean;
  pijlen?: number;
  pijlenOpDouble?: number;
}

export interface Uitkomst extends Invoer {
  speler: number;
  restVoor: number;
  restNa: number;
  bust: boolean;
  /** Punten die echt tellen (0 bij een bust of als de speler nog niet binnen is). */
  telt: number;
  pijlen: number;
  pijlenOpDouble: number;
  /** Was de rest aan het begin van deze beurt uit te gooien? */
  kans: boolean;
  uit: boolean;
}

export interface Stand {
  beurten: Uitkomst[];
  rest: number[];
  binnen: boolean[];
  aanBeurt: number;
  winnaar?: number;
  /** Aantal ingevoerde beurten na de winnende beurt (na een bewerking). */
  overbodig: number;
}

export function speelLeg(inst: X01Instellingen, aantalSpelers: number, invoer: Invoer[], beginner = 0): Stand {
  const rest = Array(aantalSpelers).fill(inst.start) as number[];
  const binnen = Array(aantalSpelers).fill(inst.in === 'straight') as boolean[];
  const beurten: Uitkomst[] = [];
  let winnaar: number | undefined;
  let i = 0;
  for (; i < invoer.length && winnaar === undefined; i++) {
    const inv = invoer[i];
    const speler = (beginner + i) % aantalSpelers;
    const restVoor = rest[speler];
    const kans = binnen[speler] && minPijlen(restVoor, inst.uit) !== undefined;
    const oordeel = beoordeel(inst, restVoor, binnen[speler], inv.totaal);
    let bust = oordeel.soort === 'bust' || (oordeel.soort === 'uitgooi' && inv.uitgegooid === false);
    let telt = 0;
    let pijlen = 3;
    let pijlenOpDouble = 0;
    let uit = false;
    if (oordeel.soort === 'fout') bust = true; // kan alleen na een bewerking; telt dan als bust
    if (bust) pijlenOpDouble = inst.uit === 'straight' ? 0 : Math.min(3, Math.max(0, inv.pijlenOpDouble ?? 0));
    if (!bust) {
      if (!binnen[speler] && inv.totaal > 0) binnen[speler] = true;
      telt = binnen[speler] ? inv.totaal : 0;
      // Pijlen op een double: bij een gemiste poging vraagt Oche dat bij een rest van 50 of lager (tab 5, Checkout).
      pijlenOpDouble = inst.uit === 'straight' ? 0 : Math.min(3, Math.max(0, inv.pijlenOpDouble ?? 0));
      if (oordeel.soort === 'uitgooi') {
        uit = true;
        pijlen = Math.min(3, Math.max(oordeel.minPijlen, inv.pijlen ?? oordeel.minPijlen));
        pijlenOpDouble = inst.uit === 'straight' ? 0 : Math.min(pijlen, Math.max(1, inv.pijlenOpDouble ?? 1));
      }
    }
    const restNa = restVoor - telt;
    rest[speler] = restNa;
    beurten.push({ ...inv, speler, restVoor, restNa, bust, telt, pijlen, pijlenOpDouble, kans, uit });
    if (uit) winnaar = speler;
  }
  return {
    beurten,
    rest,
    binnen,
    aanBeurt: (beginner + beurten.length) % aantalSpelers,
    winnaar,
    overbodig: invoer.length - i,
  };
}

// ---------- Statistieken per speler ----------

export interface Cijfers {
  gemiddelde?: number;
  first9?: number;
  hoogste?: number;
  /** Hoe vaak de speler zijn hoogste score gooide (1 als hij hem maar één keer gooide). */
  hoogsteKeer: number;
  uitgooien: number;
  kansen: number;
  pijlen: number;
  /** Pijlen die op een double gingen, geteld bij een rest van 50 of lager en bij elke uitgooi. */
  dubbelPijlen: number;
}

export function cijfers(stand: Stand, speler: number): Cijfers {
  return cijfersOverLegs([stand], speler);
}

/** Cijfers over meerdere legs samen, zoals het gemiddelde van de hele wedstrijd tot nu toe. First-9 telt per leg de eerste drie beurten. */
export function cijfersOverLegs(standen: Stand[], speler: number): Cijfers {
  const perLeg = standen.map((st) => st.beurten.filter((b) => b.speler === speler));
  const eigen = perLeg.flat();
  const punten = eigen.reduce((t, b) => t + b.telt, 0);
  const pijlen = eigen.reduce((t, b) => t + b.pijlen, 0);
  const eerste = perLeg.flatMap((l) => l.slice(0, 3));
  const pijlen9 = eerste.reduce((t, b) => t + b.pijlen, 0);
  const hoogste = eigen.length ? Math.max(...eigen.map((b) => b.telt)) : undefined;
  return {
    gemiddelde: pijlen ? (punten / pijlen) * 3 : undefined,
    first9: pijlen9 ? (eerste.reduce((t, b) => t + b.telt, 0) / pijlen9) * 3 : undefined,
    hoogste,
    hoogsteKeer: eigen.length ? eigen.filter((b) => b.telt === hoogste).length : 0,
    uitgooien: eigen.filter((b) => b.uit).length,
    kansen: eigen.filter((b) => b.kans).length,
    pijlen,
    dubbelPijlen: eigen.reduce((t, b) => t + b.pijlenOpDouble, 0),
  };
}
