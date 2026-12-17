// Bepaalt wat de caller na een beurt of aan het begin van een leg zegt, en hoe Oche erbij kijkt (tab 6 en 11).
// Zuivere functies zonder geluid of scherm, zodat ze los te testen zijn.
import {
  inWoorden, naamOnderdeel, OCHE_ZINNEN, requireOnderdeel, scoreOnderdeel, STAND_MOMENTEN, VAST, zinOnderdelen, zinOnderdeel,
  MAX_REQUIRE, MIN_REQUIRE, type CallerStand, type Moment, type Onderdeel,
} from './stemzinnen';
import type { Uitdrukking } from '../oche/uitdrukkingen';

export interface Genoemd {
  /** Zoals getoond. */
  naam: string;
  /** Fonetische schrijfwijze voor de stem. */
  uitspraak?: string;
  bijnaam?: string;
}

export const spreekNaam = (g: Genoemd): Onderdeel => naamOnderdeel(g.uitspraak?.trim() || g.naam);

export interface Omroep {
  onderdelen: Onderdeel[];
  /** Regels voor de tekstballon, bijv. ["Sixty!", "Bas, you require 141"]. */
  regels: string[];
  uitdrukking: Uitdrukking;
  /** Welke Oche-zin erbij hoorde; nodig om nooit twee keer dezelfde te kiezen. */
  moment?: { moment: Moment; variant: number };
}

export interface BeurtOmroep {
  totaal: number;
  bust: boolean;
  uitgegooid: boolean;
  /** De uitgooi beslist de hele wedstrijd (nu altijd zo: één leg per wedstrijd). */
  wedstrijd?: boolean;
  /** Wie gooide. */
  speler: Genoemd;
  /** Wie is hierna aan de beurt (niet nodig na een uitgooi). */
  volgende?: Genoemd;
  /** Rest van de volgende speler of het volgende team; alleen als die kan uitgooien. */
  requireRest?: number;
  stand: CallerStand;
  /** Aantal beurten sinds de laatste "gewone" aanmoediging. */
  sindsAanmoediging: number;
  /** Variant die vorige keer bij een moment is gebruikt. */
  vorige?: Partial<Record<Moment, number>>;
  toeval?: () => number;
}

function kiesZin(moment: Moment, o: BeurtOmroep, speler: Onderdeel) {
  const zinnen = OCHE_ZINNEN[moment];
  const toeval = o.toeval ?? Math.random;
  let variant = Math.floor(toeval() * zinnen.length) % zinnen.length;
  if (zinnen.length > 1 && variant === o.vorige?.[moment]) variant = (variant + 1) % zinnen.length;
  return { variant, ...zinOnderdelen(zinnen[variant], speler) };
}

export function momentVoor(o: BeurtOmroep): Moment | undefined {
  const toegestaan = STAND_MOMENTEN[o.stand];
  let moment: Moment | undefined;
  if (o.uitgegooid) moment = o.totaal >= 100 ? 'tonfinish' : undefined;
  else if (o.bust) moment = 'bust';
  else if (o.totaal === 180) moment = 'max';
  else if (o.totaal >= 140) moment = 'ton40';
  else if (o.totaal >= 100) moment = 'ton';
  else if (o.sindsAanmoediging >= 5) moment = 'gewoon';
  return moment && toegestaan.includes(moment) ? moment : undefined;
}

export function uitdrukkingVoor(o: BeurtOmroep): Uitdrukking {
  if (o.uitgegooid) return o.totaal >= 100 ? 'extatisch' : 'juichend';
  if (o.bust) return 'aanmoedigend';
  if (o.totaal === 180) return 'extatisch';
  if (o.totaal >= 100) return 'juichend';
  if (o.totaal <= 25) return 'aanmoedigend';
  if (o.requireRest !== undefined) return 'focus';
  return 'blij';
}

/** De omroep na een ingevoerde beurt. */
export function omroepNaBeurt(o: BeurtOmroep): Omroep {
  const speler = spreekNaam(o.speler);
  const onderdelen: Onderdeel[] = [];
  const regels: string[] = [];

  if (o.uitgegooid) {
    onderdelen.push(o.wedstrijd ? VAST.gameShotMatch : VAST.gameShotLeg, speler);
    regels.push(`Game shot, and the ${o.wedstrijd ? 'match' : 'leg'}, ${o.speler.naam}!`);
  } else if (o.bust) {
    onderdelen.push(VAST.bust);
    regels.push('Bust!');
  } else {
    onderdelen.push(scoreOnderdeel(o.totaal));
    regels.push(o.totaal === 0 ? 'No score' : `${inWoorden(o.totaal)}!`);
  }
  if (!o.uitgegooid && o.volgende && o.requireRest !== undefined && o.requireRest >= MIN_REQUIRE && o.requireRest <= MAX_REQUIRE) {
    onderdelen.push(spreekNaam(o.volgende), requireOnderdeel(o.requireRest));
    regels.push(`${o.volgende.naam}, you require ${o.requireRest}`);
  }

  let moment: Omroep['moment'];
  const gekozen = momentVoor(o);
  if (gekozen) {
    const z = kiesZin(gekozen, o, speler);
    onderdelen.push(...z.onderdelen);
    regels.push(z.tekst);
    moment = { moment: gekozen, variant: z.variant };
  }
  return { onderdelen, regels, uitdrukking: uitdrukkingVoor(o), moment };
}

/** De omroep bij het begin van een leg: "Bas, to throw first. Game on!" (met bijnaam: "Bas, The Quiet Storm, to throw first."). */
export function omroepBijStart(beginner: Genoemd): Omroep {
  const onderdelen: Onderdeel[] = [spreekNaam(beginner)];
  let regel = beginner.naam;
  if (beginner.bijnaam?.trim()) {
    onderdelen.push(naamOnderdeel(beginner.bijnaam));
    regel += `, ${beginner.bijnaam.trim()}`;
  }
  onderdelen.push(VAST.toThrowFirst, VAST.gameOn);
  return { onderdelen, regels: [`${regel}, to throw first. Game on!`], uitdrukking: 'blij' };
}

/** Alle namen die bij deze spelers als geluid moeten bestaan. */
export function benodigdeNamen(spelers: Genoemd[]): string[] {
  const namen: string[] = [];
  for (const s of spelers) {
    namen.push(spreekNaam(s).tekst);
    if (s.bijnaam?.trim()) namen.push(s.bijnaam.trim());
  }
  return [...new Set(namen)];
}

export { zinOnderdeel };
