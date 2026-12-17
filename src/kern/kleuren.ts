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
export const initialen = (naam: string): string => naam.replace(/[^\p{L}]/gu, '').slice(0, 2).toUpperCase() || '?';

/** Kleur van een speler; zonder gekozen kleur krijgt hij er een op volgorde van zijn plek in de lijst. */
export function kleurVoor(kleur: string | undefined, plek: number): string {
  return kleurHex(kleur, plek);
}
