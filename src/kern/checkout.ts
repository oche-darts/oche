// Checkout-routes: welke pijlen gooi je met de rest die er nog is (tab 3 en 5 van het ontwerpdocument, ontwerp stap 5).
// De volgorde van de regels, zoals Bas haar vastlegde:
//  1. Minste pijlen.
//  2. Geen bull tussendoor: routes met een bull vóór de laatste pijl komen achter de andere routes met evenveel pijlen.
//  3. Goede rest bij een misser, op elke pijl: een triple die niet de laatste pijl is, kost punten als de single van hetzelfde getal
//     geen finish meer overlaat met de pijlen die nog komen. Daarna de laatste double: bij een rest van 50 of lager telt hoe vaak je hem
//     kunt halveren (D16: 5, D20: 3), bij een hogere rest alleen even of oneven.
//  4. Voorkeursdouble van de speler (zonder voorkeur D20, daarna D16).
//  5. Grote vakken eerst: minder triples, dan de hoogste eerste pijl.
// Tussenpijlen zijn single, triple of 25; een double (of de bull) is alleen de laatste pijl.

interface Pijl {
  /** Code zoals in de invoer: 20, T20, D16, 25, Bull. */
  code: string;
  waarde: number;
  soort: 'S' | 'D' | 'T';
  /** Getal van het vak (25 voor de bull). */
  vak: number;
}

const ALLE: Pijl[] = (() => {
  const p: Pijl[] = [];
  for (let n = 1; n <= 20; n++) {
    p.push({ code: String(n), waarde: n, soort: 'S', vak: n });
    p.push({ code: `D${n}`, waarde: 2 * n, soort: 'D', vak: n });
    p.push({ code: `T${n}`, waarde: 3 * n, soort: 'T', vak: n });
  }
  p.push({ code: '25', waarde: 25, soort: 'S', vak: 25 });
  p.push({ code: 'Bull', waarde: 50, soort: 'D', vak: 25 });
  return p;
})();
const UIT = ALLE.filter((p) => p.soort === 'D');
const TUSSEN = ALLE.filter((p) => p.soort !== 'D' || p.code === 'Bull');

/** Alle routes met precies de rest als som, hoogstens `aantal` pijlen, de laatste op een double. */
function routes(rest: number, aantal: number): Pijl[][] {
  const uit: Pijl[][] = [];
  const rec = (r: number, links: number, pad: Pijl[]) => {
    for (const l of UIT) if (l.waarde === r) uit.push([...pad, l]);
    if (links > 1) for (const p of TUSSEN) if (p.waarde < r - 1) rec(r - p.waarde, links - 1, [...pad, p]);
  };
  rec(rest, aantal, []);
  return uit;
}

/** Kan deze rest met nog `links` pijlen worden uitgegooid? */
export function kanUitgooien(rest: number, links: number): boolean {
  return links > 0 && rest >= 2 && routes(rest, links).length > 0;
}

/** Hoeveel triples (niet de laatste pijl) laten na een misser geen finish meer over? */
function straf(route: Pijl[]): number {
  const totaal = route.reduce((t, p) => t + p.waarde, 0);
  let n = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const p = route[i];
    if (p.soort !== 'T') continue;
    const voor = route.slice(0, i).reduce((t, q) => t + q.waarde, 0);
    if (!kanUitgooien(totaal - voor - p.vak, route.length - 1 - i)) n++;
  }
  return n;
}

/** Hoe vaak een double te halveren is: D16 → 5, D20 → 3, D8 → 4, oneven → 1. */
const ketting = (n: number): number => (n % 2 ? 1 : 1 + ketting(n / 2));

export const STANDAARD_VOORKEUR = ['D20', 'D16'];

function sleutel(route: Pijl[], voorkeur: string[]): number[] {
  const laatste = route[route.length - 1];
  const bull = laatste.code === 'Bull';
  const bullTussen = route.slice(0, -1).some((p) => p.vak === 25);
  const triples = route.filter((p) => p.soort === 'T').length;
  const pref = voorkeur.indexOf(laatste.code);
  const totaal = route.reduce((t, p) => t + p.waarde, 0);
  const scherp = totaal <= 50;
  const goedeRest = bull ? 0 : scherp ? ketting(laatste.vak) : laatste.vak % 2 === 0 ? 1 : 0;
  return [route.length, bullTussen ? 1 : 0, straf(route), -goedeRest, bull ? 1 : 0, pref === -1 ? 9 : pref, triples, -route[0].waarde, -(route[1]?.waarde ?? 0)];
}

export interface Uitgooiroute {
  /** De pijlen op volgorde, als codes (T20, 25, Bull, D16, 5). */
  pijlen: string[];
  /** Triples onderweg die na een misser geen finish meer overlaten. 0 = elke misser laat nog een finish over. */
  risico: number;
}

const geheugen = new Map<string, Uitgooiroute[]>();

/**
 * Alle uitgooiroutes voor deze rest met hoogstens `aantal` pijlen, de beste eerst.
 * De voorkeursdouble is de eigen voorkeur van de speler, bijvoorbeeld "D16"; zonder voorkeur geldt D20 en dan D16.
 */
export function uitgooiroutes(rest: number, aantal: number, voorkeursdouble?: string): Uitgooiroute[] {
  if (rest < 2 || rest > 170 || aantal < 1) return [];
  const voorkeur = voorkeursdouble ? [voorkeursdouble, ...STANDAARD_VOORKEUR.filter((d) => d !== voorkeursdouble)] : STANDAARD_VOORKEUR;
  const sl = `${rest}|${aantal}|${voorkeur.join(',')}`;
  const bekend = geheugen.get(sl);
  if (bekend) return bekend;
  const lijst = routes(rest, aantal)
    .map((r) => ({ r, s: sleutel(r, voorkeur) }))
    .sort((a, b) => {
      for (let i = 0; i < a.s.length; i++) if (a.s[i] !== b.s[i]) return a.s[i] - b.s[i];
      return 0;
    })
    .map((x) => ({ pijlen: x.r.map((p) => p.code), risico: straf(x.r), punten: x.r.map((p) => p.waarde).join() }))
    // T1 · D16 en 3 · D16 zijn dezelfde route in punten: alleen de beste van de twee blijft staan.
    .filter((r, i, alle) => alle.findIndex((a) => a.punten === r.punten) === i)
    .map(({ pijlen, risico }) => ({ pijlen, risico }));
  geheugen.set(sl, lijst);
  return lijst;
}

/** Rest waarvoor met drie pijlen geen route bestaat (de bogey-getallen). */
export const BOGEYS = [159, 162, 163, 165, 166, 168, 169];

/** Heeft een van de pijlen van deze beurt afgeweken van de route die er op dat moment stond? Dan toont Oche het alternatief duidelijk. */
export function isAfgeweken(restBegin: number, codes: string[], waarden: (code: string) => number, voorkeursdouble?: string): boolean {
  let rest = restBegin;
  for (let i = 0; i < codes.length; i++) {
    const verwacht = uitgooiroutes(rest, 3 - i, voorkeursdouble)[0]?.pijlen[0];
    if (verwacht !== undefined && verwacht !== codes[i]) return true;
    rest -= waarden(codes[i]);
  }
  return false;
}

export interface RouteWeergave {
  /** route: een finish is mogelijk; geen: met de pijlen die er zijn kan het niet; niets: er is niets te tonen (rest te hoog). */
  soort: 'route' | 'geen' | 'niets';
  route?: string[];
  alternatief?: string[];
  /** Bij "geen": de route voor de volgende beurt, als die er is. */
  volgende?: string[];
}

/** Wat er onder de restscore staat: de route, het alternatief, of "Geen finish mogelijk" met de route voor de volgende beurt. */
export function routeWeergave(rest: number, links: number, voorkeursdouble?: string): RouteWeergave {
  if (rest < 2 || rest > 170 || links < 1) return { soort: 'niets' };
  const lijst = uitgooiroutes(rest, links, voorkeursdouble);
  if (lijst.length) {
    // Vast alternatief, al vóór de pijl: mis je de triple van de eerste pijl (dan is het de single), dan de beste route daarna.
    const eerste = lijst[0].pijlen[0];
    const naMisser = /^T\d+$/.test(eerste) && links > 1 ? uitgooiroutes(rest - Number(eerste.slice(1)), links - 1, voorkeursdouble)[0] : undefined;
    const alternatief = naMisser ? [eerste.slice(1), ...naMisser.pijlen] : lijst[1]?.pijlen;
    return { soort: 'route', route: lijst[0].pijlen, alternatief };
  }
  return { soort: 'geen', volgende: links < 3 ? uitgooiroutes(rest, 3, voorkeursdouble)[0]?.pijlen : undefined };
}
