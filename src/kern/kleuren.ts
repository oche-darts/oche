// De acht spelerskleuren uit het ontwerp (Spelersprofiel, stap 3).
export interface SpelerKleur {
  id: string;
  naam: string;
  hex: string;
}

export const KLEUREN: SpelerKleur[] = [
  { id: 'paars', naam: 'Paars', hex: '#B57BFF' },
  { id: 'turkoois', naam: 'Turkoois', hex: '#2EC4B6' },
  { id: 'roze', naam: 'Roze', hex: '#FF6FB5' },
  { id: 'limoen', naam: 'Limoen', hex: '#B8E04A' },
  { id: 'ijsblauw', naam: 'IJsblauw', hex: '#8FD3FF' },
  { id: 'zand', naam: 'Zand', hex: '#D9C3A0' },
  { id: 'mint', naam: 'Mint', hex: '#8EF0C4' },
  { id: 'zilver', naam: 'Zilver', hex: '#DCE3EE' },
];

export const kleurHex = (id: string | undefined, plek = 0): string => KLEUREN.find((k) => k.id === id)?.hex ?? KLEUREN[plek % KLEUREN.length].hex;

/** Twee letters in het rondje: "BA" voor Bas. */
export const initialen = (naam: string): string => {
  const woorden = naam.trim().split(/\s+/).filter(Boolean);
  const letters = woorden.length > 1 ? woorden[0][0] + woorden[1][0] : (woorden[0] ?? '').slice(0, 2);
  return letters.toUpperCase() || '?';
};

/** Kleur van een speler; zonder gekozen kleur krijgt hij er een op volgorde van zijn plek in de lijst. */
export function kleurVoor(kleur: string | undefined, plek: number): string {
  return kleurHex(kleur, plek);
}

/** Vaste kleur per speler: de gekozen kleur, anders op volgorde van aanmaken. */
export function spelerKleuren(spelers: { id: string; kleur?: string; aangemaaktOp: string }[]): Map<string, string> {
  const volgorde = [...spelers].sort((a, b) => a.aangemaaktOp.localeCompare(b.aangemaaktOp));
  return new Map(volgorde.map((s, i) => [s.id, kleurHex(s.kleur, i)]));
}

/** Kleur van een gast: gasten krijgen de kleuren die vaste spelers vaak niet hebben, op volgorde van toevoegen. */
export function gastKleur(deelnemers: { id: string; soort: string }[], id: string): string {
  const idx = deelnemers.filter((d) => d.soort === 'gast').findIndex((d) => d.id === id);
  return kleurHex(undefined, 3 + Math.max(0, idx));
}
