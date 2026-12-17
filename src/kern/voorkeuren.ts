// Voorkeuren van de speler: caller en beweging. Opgeslagen als instelling; wijzigingen gaan direct door naar wie meeluistert.
import { markeerGewijzigd } from './backupDienst';
import type { CallerStand } from './stemzinnen';
import { db } from './systeem';

export type StemKeuze = 'michael' | 'browser' | 'uit';

export interface Voorkeuren {
  stem: StemKeuze;
  stand: CallerStand;
  /** 0 t/m 1 */
  volume: number;
  /** 0,8 t/m 1,3 */
  snelheid: number;
  /** undefined = volg de instelling van Windows/Chrome */
  minderBeweging?: boolean;
  /** Naam van een eigen Engelse browserstem (alleen bij stem = browser). */
  browserStem?: string;
  /** De kleine regel "Numpad + Enter · ? = sneltoetsen" onder het invoervak. */
  hulpregel: boolean;
  /** Gouden flits, springende getallen en andere extra bewegingen. */
  leukeAnimaties: boolean;
  /** Automatisch een back-up na elke sessie (als er een map is gekozen). */
  backupAuto: boolean;
  /** Herinnering op het startscherm na 7 dagen zonder back-up. */
  backupHerinnering: boolean;
}

export const STANDAARD_VOORKEUREN: Voorkeuren = { stem: 'michael', stand: 'hoogtepunten', volume: 0.9, snelheid: 1, hulpregel: true, leukeAnimaties: true, backupAuto: true, backupHerinnering: true };

const SLEUTEL = 'voorkeuren';
let huidig: Voorkeuren = STANDAARD_VOORKEUREN;
const luisteraars = new Set<(v: Voorkeuren) => void>();

export function voorkeuren(): Voorkeuren {
  return huidig;
}

export function luisterNaarVoorkeuren(f: (v: Voorkeuren) => void): () => void {
  luisteraars.add(f);
  return () => luisteraars.delete(f);
}

export function minderBeweging(v: Voorkeuren = huidig): boolean {
  return v.minderBeweging ?? window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function pasToe() {
  document.documentElement.classList.toggle('minder-beweging', minderBeweging());
  document.documentElement.classList.toggle('geen-animaties', !huidig.leukeAnimaties);
  luisteraars.forEach((f) => f(huidig));
}

export async function laadVoorkeuren() {
  const bewaard = (await db().instellingen.get(SLEUTEL))?.waarde as Partial<Voorkeuren> | undefined;
  huidig = { ...STANDAARD_VOORKEUREN, ...bewaard };
  pasToe();
}

export async function bewaarVoorkeuren(wijziging: Partial<Voorkeuren>) {
  huidig = { ...huidig, ...wijziging };
  pasToe();
  await db().instellingen.put({ sleutel: SLEUTEL, waarde: huidig });
  void markeerGewijzigd();
}
