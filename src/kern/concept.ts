// Het spel dat je aan het klaarzetten bent: spelkeuze, spelers en X01-regels. Het blijft staan tot je start (en bij een herlaad in dit tabblad).
import { useEffect, useState } from 'react';
import { LAATSTE_X01, MAX_SPELERS_TEAMS, type SpelDeelnemer, type TeamKeuze } from './spel';
import { db } from './systeem';
import { STANDAARD_X01, type X01Instellingen } from './x01';
import { EEN_LEG, type Vorm } from './wedstrijd';

export const MAX_SPELERS_ZONDER_TEAMS = 4;
export const TEAMLETTERS = ['1', '2', '3', '4'];

export interface Concept {
  inst: X01Instellingen;
  /** Wedstrijdvorm: First to of Best of, met of zonder sets (standaard Best of 5 legs, tab 2). */
  vorm: Vorm;
  deelnemers: SpelDeelnemer[];
  metTeams: boolean;
  aantalTeams: number;
  teamNamen: string[];
  /** Per deelnemer (id): in welk team, 0 t/m 3. */
  teamVan: Record<string, number>;
}

const SLEUTEL = 'oche-concept';

export const leegConcept = (): Concept => ({
  inst: STANDAARD_X01,
  vorm: { formaat: 'best', legs: 5 },
  deelnemers: [],
  metTeams: false,
  aantalTeams: 2,
  teamNamen: ['', '', '', ''],
  teamVan: {},
});

let huidig: Concept | null = null;
const luisteraars = new Set<() => void>();

export function concept(): Concept {
  if (!huidig) {
    try {
      huidig = { ...leegConcept(), ...(JSON.parse(sessionStorage.getItem(SLEUTEL) ?? 'null') as Partial<Concept> | null) };
    } catch {
      huidig = leegConcept();
    }
  }
  return huidig;
}

export function zetConcept(wijziging: Partial<Concept>) {
  huidig = { ...concept(), ...wijziging };
  sessionStorage.setItem(SLEUTEL, JSON.stringify(huidig));
  luisteraars.forEach((f) => f());
}

export function wisConcept() {
  huidig = leegConcept();
  sessionStorage.removeItem(SLEUTEL);
  luisteraars.forEach((f) => f());
}

export function useConcept(): Concept {
  const [, ververs] = useState(0);
  useEffect(() => {
    const f = () => ververs((n) => n + 1);
    luisteraars.add(f);
    return () => void luisteraars.delete(f);
  }, []);
  return concept();
}

export interface LaatsteSpel {
  inst: X01Instellingen;
  vorm?: Vorm;
  deelnemers: SpelDeelnemer[];
  teams?: TeamKeuze[];
}

export async function laatsteSpel(): Promise<LaatsteSpel | undefined> {
  return (await db().instellingen.get(LAATSTE_X01))?.waarde as LaatsteSpel | undefined;
}

/** Zet de teams uit het laatste spel klaar in het concept. */
export function conceptVan(l: LaatsteSpel, nogActief: (id: string) => boolean): Concept {
  const deelnemers = l.deelnemers.filter((d) => d.soort === 'speler' && nogActief(d.id));
  const teamVan: Record<string, number> = {};
  const teams = l.teams?.length ? l.teams : undefined;
  teams?.forEach((t, i) => t.leden.forEach((id) => (teamVan[id] = i)));
  return {
    ...leegConcept(),
    inst: l.inst,
    vorm: l.vorm ?? EEN_LEG,
    deelnemers: teams ? deelnemers.filter((d) => teamVan[d.id] !== undefined) : deelnemers,
    metTeams: !!teams,
    aantalTeams: teams?.length ?? 2,
    teamNamen: ['', '', '', ''].map((_, i) => teams?.[i]?.naam ?? ''),
    teamVan,
  };
}

export { MAX_SPELERS_TEAMS };
