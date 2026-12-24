// XP en spelersniveaus (tab 6, Gamification).
// Een leg meedoen is 10 XP, een leg winnen 5 erbij, een record en een nieuwe badge zijn elk 25.
// Van niveau n naar n+1 kost n × 100 XP; er zijn 50 niveaus.

export const XP_PER_LEG = 10;
export const XP_PER_GEWONNEN_LEG = 5;
export const XP_PER_RECORD = 25;
export const XP_PER_BADGE = 25;
export const MAX_NIVEAU = 50;

export interface XpOnderdelen {
  legs: number;
  gewonnen: number;
  records: number;
  badges: number;
}

export interface XpRegel {
  sleutel: 'legs' | 'gewonnen' | 'records' | 'badges';
  tekst: string;
  xp: number;
}

/** De regels waaruit de XP van één wedstrijd bestaat, alleen die iets opleveren. */
export function xpRegels(o: XpOnderdelen): XpRegel[] {
  const regels: XpRegel[] = [
    { sleutel: 'legs', tekst: `${o.legs} ${o.legs === 1 ? 'leg' : 'legs'}`, xp: o.legs * XP_PER_LEG },
    { sleutel: 'gewonnen', tekst: `${o.gewonnen} gewonnen`, xp: o.gewonnen * XP_PER_GEWONNEN_LEG },
    { sleutel: 'records', tekst: o.records > 1 ? `${o.records} records` : 'Record', xp: o.records * XP_PER_RECORD },
    { sleutel: 'badges', tekst: o.badges > 1 ? `${o.badges} badges` : 'Badge', xp: o.badges * XP_PER_BADGE },
  ];
  return regels.filter((r) => r.xp > 0);
}

export const totaalXp = (o: XpOnderdelen): number => xpRegels(o).reduce((t, r) => t + r.xp, 0);

/** Totaal aantal XP dat nodig is om niveau n te bereiken (niveau 1 begint bij 0). */
export function xpVoorNiveau(n: number): number {
  return (100 * n * (n - 1)) / 2;
}

export interface Niveau {
  niveau: number;
  /** XP binnen dit niveau. */
  binnen: number;
  /** XP die dit niveau in totaal duurt (n × 100). */
  duur: number;
  /** Deel van het niveau dat gevuld is, 0 tot 1. */
  deel: number;
}

export function niveauVan(xp: number): Niveau {
  let niveau = 1;
  while (niveau < MAX_NIVEAU && xp >= xpVoorNiveau(niveau + 1)) niveau++;
  const duur = niveau * 100;
  const binnen = niveau === MAX_NIVEAU ? duur : Math.max(0, xp - xpVoorNiveau(niveau));
  return { niveau, binnen, duur, deel: Math.min(1, binnen / duur) };
}

// Titels per vijf niveaus (ontwerpdocument, tab 6 Extra's).
export const TITELS: { vanaf: number; titel: string }[] = [
  { vanaf: 1, titel: 'Rookie' },
  { vanaf: 5, titel: 'Pijlgooier' },
  { vanaf: 10, titel: 'Kroegheld' },
  { vanaf: 15, titel: 'Dubbelaar' },
  { vanaf: 20, titel: 'Tonjager' },
  { vanaf: 25, titel: 'Clubspeler' },
  { vanaf: 30, titel: 'Finisher' },
  { vanaf: 35, titel: 'Maximumgooier' },
  { vanaf: 40, titel: 'Kampioen' },
  { vanaf: 45, titel: 'Meester' },
  { vanaf: 50, titel: 'Oche-legende' },
];

export function titelVan(niveau: number): string {
  return [...TITELS].reverse().find((t) => niveau >= t.vanaf)!.titel;
}

/** De eerstvolgende titel en vanaf welk niveau je die krijgt; niets op het hoogste niveau. */
export function volgendeTitel(niveau: number): { titel: string; vanaf: number } | undefined {
  return TITELS.find((t) => t.vanaf > niveau);
}
