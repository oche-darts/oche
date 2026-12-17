// Wanneer krijgt een beurt een Podium (Oche groot over het wedstrijdscherm)? Besloten in het ontwerp "Omroepmoment · Podium afgewerkt":
// elke 180; tons (100 tot 179) alleen bij de eerste, 10e, 25e en 50e ton van díe speler; bust en gewone scores nooit.
// De tellers gelden per speler en beginnen elke sessie (pagina laden) opnieuw.

export const MIJLPALEN = [1, 10, 25, 50] as const;

export interface Tellers {
  tons: number;
  max: number;
}

export interface Podium {
  soort: 'max' | 'ton';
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

/** Telt de beurt mee voor deze speler en zegt of er een Podium bij hoort. `tellers` is de opslag; standaard die van de sessie. */
export function podiumNaBeurt(b: PodiumInvoer, tellers: Map<string, Tellers> = sessie): Podium | undefined {
  if (b.bust || b.uitgegooid || b.totaal < 100) return undefined;
  const t = tellers.get(b.naam) ?? { tons: 0, max: 0 };
  tellers.set(b.naam, t);
  const nogTeGaan = b.rest !== undefined ? ` Nog ${b.rest} te gaan.` : '';
  if (b.totaal === 180) {
    t.max += 1;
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
  t.tons += 1;
  if (!(MIJLPALEN as readonly number[]).includes(t.tons)) return undefined;
  return {
    soort: 'ton',
    badge: `${b.naam} · ${ordinaal(t.tons, 'ton')}`,
    tekst: t.tons === 1 ? `${b.naam} gooit de eerste ton van deze sessie.${nogTeGaan}` : `${b.naam}, dit is je ${t.tons}e ton van deze sessie.${nogTeGaan}`,
  };
}
