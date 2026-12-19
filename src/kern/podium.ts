// Wanneer krijgt een beurt een Podium (Oche groot over het wedstrijdscherm)? Besloten in het ontwerp "Omroepmoment · Podium afgewerkt",
// daarna verfijnd: drie categorieën met elk een eigen teller per speler:
//   ton (100 tot 139) en hoge ton (140 tot 177): alleen bij de eerste, 10e, 25e en 50e van díe speler;
//   180: elke keer, met een badge bij de mijlpalen.
// Bust, uitgooi en gewone scores nooit. De tellers beginnen elke sessie (pagina laden) opnieuw en draaien terug bij ongedaan maken.

export const MIJLPALEN = [1, 10, 25, 50] as const;

export interface Tellers {
  tons: number;
  hoog: number;
  max: number;
}

export interface Podium {
  soort: 'max' | 'hoog' | 'ton';
  /** Mijlpaal van deze speler, bijv. "Bas · 10e 180". Alleen bij een mijlpaal. */
  badge?: string;
  /** Uitleg onder het getal, zonder de rest ("Bas gooit 180."). */
  tekst: string;
}

const sessie = new Map<string, Tellers>();

export function wisSessieTellers() {
  sessie.clear();
}

function ordinaal(n: number, zelfst: string) {
  if (n === 1) return `eerste ${zelfst}`;
  return `${n}e ${zelfst}`;
}

export interface PodiumInvoer {
  naam: string;
  totaal: number;
  bust: boolean;
  uitgegooid: boolean;
  /** Overige score na de beurt; voor "Nog 141 te gaan". */
  rest?: number;
}

type Teller = keyof Tellers;

/** Bij welke teller hoort deze beurt? Bust, uitgooi en scores onder de 100 tellen nergens mee. */
function teller(b: Pick<PodiumInvoer, 'totaal' | 'bust' | 'uitgegooid'>): Teller | undefined {
  if (b.bust || b.uitgegooid || b.totaal < 100) return undefined;
  if (b.totaal === 180) return 'max';
  return b.totaal >= 140 ? 'hoog' : 'tons';
}

/** Telt een beurt zonder Podium mee (of terug met -1), bijvoorbeeld bij opnieuw doen, ongedaan maken en bewerken. */
export function telBeurt(b: Pick<PodiumInvoer, 'naam' | 'totaal' | 'bust' | 'uitgegooid'>, delta: 1 | -1, tellers: Map<string, Tellers> = sessie) {
  const welke = teller(b);
  if (!welke) return;
  const t = tellers.get(b.naam) ?? { tons: 0, hoog: 0, max: 0 };
  tellers.set(b.naam, t);
  t[welke] = Math.max(0, t[welke] + delta);
}

/** Telt de beurt mee voor deze speler en zegt of er een Podium bij hoort. `tellers` is de opslag; standaard die van de sessie. */
export function podiumNaBeurt(b: PodiumInvoer, tellers: Map<string, Tellers> = sessie): Podium | undefined {
  const welke = teller(b);
  if (!welke) return undefined;
  telBeurt(b, 1, tellers);
  const t = tellers.get(b.naam)!;
  const nogTeGaan = b.rest !== undefined ? ` Nog ${b.rest} te gaan.` : '';
  if (welke === 'max') {
    const mijlpaal = (MIJLPALEN as readonly number[]).includes(t.max);
    return {
      soort: 'max',
      badge: mijlpaal ? `${b.naam} · ${ordinaal(t.max, '180')}` : undefined,
      tekst: mijlpaal
        ? t.max === 1
          ? `${b.naam} gooit de eerste 180 van deze sessie.${nogTeGaan}`
          : `${b.naam}, dit is je ${t.max}e 180 van deze sessie.${nogTeGaan}`
        : `${b.naam} gooit 180.${nogTeGaan}`,
    };
  }
  const aantal = welke === 'hoog' ? t.hoog : t.tons;
  if (!(MIJLPALEN as readonly number[]).includes(aantal)) return undefined;
  const zelfst = welke === 'hoog' ? 'hoge ton' : 'ton';
  return {
    soort: welke === 'hoog' ? 'hoog' : 'ton',
    badge: `${b.naam} · ${ordinaal(aantal, zelfst)}`,
    tekst:
      aantal === 1
        ? `${b.naam} gooit de eerste ${zelfst} van deze sessie.${nogTeGaan}`
        : `${b.naam}, dit is je ${aantal}e ${zelfst} van deze sessie.${nogTeGaan}`,
  };
}
