// Eén pijl als code (tab 3): 20 = single 20, *20 = triple 20, /16 = double 16, 25 = single bull, . = bullseye, 0 = mis.
// Opgeslagen als T20, D16, 5, 25, Bull en 0, zodat de codes ook zonder uitleg te lezen zijn.

export type PijlSoort = 'S' | 'D' | 'T';

export interface Pijlwaarde {
  /** Opgeslagen code: T20, D16, 5, 25, Bull of 0. */
  code: string;
  waarde: number;
  soort: PijlSoort | 'mis';
  /** Getal van het vak (1 tot en met 20, of 25 voor de bull); 0 bij een misser. */
  vak: number;
}

export type PijlUitkomst = ({ ok: true } & Pijlwaarde) | { ok: false; melding: string };

/** Leest wat er in het veld staat: een eventuele / of *, dan cijfers. De bullseye (.) wordt apart ingevoerd. */
export function leesPijl(tekst: string): PijlUitkomst {
  const t = tekst.trim();
  if (t === '.') return { ok: true, code: 'Bull', waarde: 50, soort: 'D', vak: 25 };
  const voorvoegsel = t[0] === '/' || t[0] === '*' ? t[0] : '';
  const cijfers = t.slice(voorvoegsel.length);
  if (!/^\d{1,2}$/.test(cijfers)) return { ok: false, melding: 'Typ een pijl, bijvoorbeeld *20 of 5 en dan Enter.' };
  const n = Number(cijfers);
  if (n === 0) return voorvoegsel ? { ok: false, melding: 'Een misser is gewoon 0.' } : { ok: true, code: '0', waarde: 0, soort: 'mis', vak: 0 };
  if (n === 25) {
    if (voorvoegsel === '*') return { ok: false, melding: 'Een triple bull bestaat niet.' };
    return voorvoegsel === '/' ? { ok: true, code: 'Bull', waarde: 50, soort: 'D', vak: 25 } : { ok: true, code: '25', waarde: 25, soort: 'S', vak: 25 };
  }
  if (n > 20) return { ok: false, melding: `${n} staat niet op het bord.` };
  const soort: PijlSoort = voorvoegsel === '/' ? 'D' : voorvoegsel === '*' ? 'T' : 'S';
  const code = soort === 'S' ? String(n) : `${soort}${n}`;
  return { ok: true, code, waarde: n * (soort === 'D' ? 2 : soort === 'T' ? 3 : 1), soort, vak: n };
}

/** Wat een opgeslagen code waard is. Onbekende codes tellen 0. */
export function waardeVan(code: string): number {
  if (code === 'Bull') return 50;
  if (code === '25') return 25;
  const m = /^([DT]?)(\d{1,2})$/.exec(code);
  if (!m) return 0;
  return Number(m[2]) * (m[1] === 'D' ? 2 : m[1] === 'T' ? 3 : 1);
}

export const isDouble = (code: string) => code === 'Bull' || code.startsWith('D');
export const isTriple = (code: string) => code.startsWith('T');

/** Leesbare tekst voor op het scherm: Mis, T20, D16, 5, Bull. */
export const toonCode = (code: string) => (code === '0' ? 'Mis' : code);
