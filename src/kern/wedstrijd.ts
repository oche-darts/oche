// Wedstrijdvorm van X01 (tab 2, Wedstrijdvorm en Wie begint): First to of Best of, met of zonder sets.
// Zuivere functies zonder opslag, zodat ze los te testen zijn.

export type Telling = 'first' | 'best';

export interface Vorm {
  formaat: Telling;
  /** Aantal legs: First to N, of Best of N (N oneven). Bij sets: legs per set. */
  legs: number;
  /** Alleen als er in sets wordt gespeeld. */
  sets?: { formaat: Telling; aantal: number };
}

export const EEN_LEG: Vorm = { formaat: 'first', legs: 1 };

/** Hoeveel er nodig is om te winnen: First to 3 is 3; Best of 5 is 3. */
export function nodig(formaat: Telling, aantal: number): number {
  return formaat === 'first' ? aantal : Math.floor(aantal / 2) + 1;
}

/** Korte tekst voor in beeld: "First to 3", "Best of 5", "First to 2 sets · Best of 3 legs". */
export function vormTekst(v: Vorm): string {
  const legs = `${v.formaat === 'first' ? 'First to' : 'Best of'} ${v.legs}`;
  if (!v.sets) return v.legs === 1 && v.formaat === 'first' ? 'Eén leg' : legs;
  return `${v.sets.formaat === 'first' ? 'First to' : 'Best of'} ${v.sets.aantal} sets · ${legs} ${v.legs === 1 ? 'leg' : 'legs'}`;
}

/** Een afgeronde leg: in welke set hij viel en wie (plek in de eenheden) hem won. */
export interface GespeeldeLeg {
  set: number;
  leg: number;
  winnaar: number;
}

export interface MatchStand {
  /** Legs gewonnen in de huidige set (zonder sets: in de hele wedstrijd). */
  legs: number[];
  /** Gewonnen sets per eenheid; leeg bij een wedstrijd zonder sets. */
  sets: number[];
  /** Totaal aantal legs per eenheid in de hele wedstrijd. */
  legsTotaal: number[];
  /** Nummer van de set die nu wordt gespeeld (vanaf 1). */
  set: number;
  /** Nummer van de leg binnen die set (vanaf 1). */
  leg: number;
  /** Alle sets die klaar zijn, met de winnaar en de legstand van die set. */
  gespeeldeSets: { set: number; winnaar: number; legs: number[] }[];
  /** De eenheid die de wedstrijd won, zodra de vorm bereikt is. */
  winnaar?: number;
  /** De laatst gespeelde leg besliste ook een set (of, zonder sets, de wedstrijd). */
  setAf: boolean;
}

/** Rekent de stand uit alle afgeronde legs, op volgorde van spelen. */
export function matchStand(vorm: Vorm, aantal: number, gespeeld: GespeeldeLeg[]): MatchStand {
  const nul = () => Array<number>(aantal).fill(0);
  const legNodig = nodig(vorm.formaat, vorm.legs);
  const setNodig = vorm.sets ? nodig(vorm.sets.formaat, vorm.sets.aantal) : 0;
  let legs = nul();
  const sets = nul();
  const legsTotaal = nul();
  let set = 1;
  let legInSet = 0;
  let winnaar: number | undefined;
  let setAf = false;
  const gespeeldeSets: MatchStand['gespeeldeSets'] = [];
  for (const g of gespeeld) {
    if (winnaar !== undefined) break;
    legs[g.winnaar]++;
    legsTotaal[g.winnaar]++;
    legInSet++;
    setAf = false;
    if (legs[g.winnaar] >= legNodig) {
      setAf = true;
      if (!vorm.sets) {
        winnaar = g.winnaar;
      } else {
        sets[g.winnaar]++;
        gespeeldeSets.push({ set, winnaar: g.winnaar, legs: [...legs] });
        if (sets[g.winnaar] >= setNodig) winnaar = g.winnaar;
        else {
          set++;
          legs = nul();
          legInSet = 0;
        }
      }
    }
  }
  return {
    legs,
    sets: vorm.sets ? sets : [],
    legsTotaal,
    set,
    leg: legInSet + 1,
    gespeeldeSets,
    winnaar,
    setAf,
  };
}

/**
 * Wie begint een leg? De wedstrijd begint met de winnaar van de bull-off; daarna begint om de beurt een andere speler.
 * Bij sets wisselt ook de beginner van elke set: set s begint met speler (start + s − 1), en de legs daarbinnen wisselen om de beurt.
 */
export function beginnerVan(start: number, aantal: number, set: number, legInSet: number): number {
  return (start + (set - 1) + (legInSet - 1)) % aantal;
}
