// Een beurt opbouwen uit losse pijlen (invoer per pijl, tab 3). Zuivere functies, los te testen.
import { isDouble, isTriple, waardeVan } from './pijlen';
import type { Invoer, Regel, X01Instellingen } from './x01';

export interface PijlBeurt {
  /** Wat Oche opslaat als beurt: totaal en, bij een uitgooi, het aantal pijlen en de pijlen op een double. */
  invoer: Invoer;
  /** Rest na de pijlen die er zijn (bij een bust: de rest van vóór de beurt). */
  rest: number;
  /** Waar de pijlen telden: de rest net vóór elke pijl. */
  restVoor: number[];
  bust: boolean;
  /** Met reden voor een bust, voor in de melding. */
  reden?: string;
  uit: boolean;
  /** De beurt is afgelopen: drie pijlen, een bust of een uitgooi. */
  klaar: boolean;
  /** Pijlen die nog gegooid kunnen worden in deze beurt. */
  links: number;
  /** Is de speler tijdens deze beurt binnengekomen (of al binnen)? */
  binnen: boolean;
}

/** Mag de laatste pijl hier de leg beëindigen? */
function eindigtGoed(uit: Regel, code: string): boolean {
  if (uit === 'straight') return true;
  if (uit === 'master') return isDouble(code) || isTriple(code);
  return isDouble(code);
}

/** Telt een pijl bij het binnenkomen? Bij straight in altijd; bij double in alleen een double (of de bull); bij master in ook een triple. */
function komtBinnen(inRegel: Regel, code: string): boolean {
  if (inRegel === 'straight') return true;
  if (inRegel === 'master') return isDouble(code) || isTriple(code);
  return isDouble(code);
}

export function pijlenNaarBeurt(inst: X01Instellingen, restVoorBeurt: number, binnenVoor: boolean, codes: string[]): PijlBeurt {
  let rest = restVoorBeurt;
  let binnen = binnenVoor;
  let totaal = 0;
  let bust = false;
  let reden: string | undefined;
  let uit = false;
  let uitgegooid: boolean | undefined;
  let opDouble = 0;
  const restVoor: number[] = [];
  let gegooid = 0;
  for (const code of codes) {
    if (bust || uit || gegooid >= 3) break;
    gegooid++;
    restVoor.push(rest);
    // Een pijl telt als pijl op een double als hij op een double kan worden gericht om uit te gooien (rest even tot 40, of 50),
    // of als hij zelf op een double viel. Een pijl bij rest 42 of 45 is een voorbereidende pijl en telt niet mee.
    if (inst.uit === 'double' && ((rest >= 2 && rest <= 40 && rest % 2 === 0) || rest === 50 || (rest <= 50 && isDouble(code)))) opDouble++;
    if (inst.uit === 'master' && rest >= 2 && rest <= 60 && (rest % 2 === 0 || rest % 3 === 0 || rest === 50)) opDouble++;
    if (!binnen) {
      if (!komtBinnen(inst.in, code)) continue; // telt nog niet mee
      binnen = true;
    }
    const waarde = waardeVan(code);
    totaal += waarde;
    rest -= waarde;
    if (rest < 0) {
      bust = true;
      reden = 'Meer dan de rest.';
    } else if (rest === 1 && inst.uit !== 'straight') {
      bust = true;
      reden = 'Rest 1 is niet uit te gooien.';
    } else if (rest === 0) {
      if (eindigtGoed(inst.uit, code)) uit = true;
      else {
        bust = true;
        uitgegooid = false;
        reden = inst.uit === 'double' ? 'Niet op een double geëindigd.' : 'Niet op een double of triple geëindigd.';
      }
    }
  }
  const klaar = bust || uit || gegooid >= 3;
  const invoer: Invoer = { totaal };
  if (uitgegooid === false) invoer.uitgegooid = false;
  if (inst.uit !== 'straight') invoer.pijlenOpDouble = uit ? Math.max(1, opDouble) : opDouble;
  if (uit) invoer.pijlen = gegooid;
  return { invoer, rest: bust ? restVoorBeurt : rest, restVoor, bust, reden, uit, klaar, links: klaar ? 0 : 3 - gegooid, binnen };
}
