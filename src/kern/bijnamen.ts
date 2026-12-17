// Bijnamen-generator (tab 4): een Engels bijvoeglijk naamwoord met een zelfstandig naamwoord ("The Quiet Storm"),
// eventueel met een woordspeling op de voornaam (zelfde beginletter, "Dangerous Dan").

const BIJVOEGLIJK = [
  'Quiet', 'Mighty', 'Golden', 'Steady', 'Flying', 'Iron', 'Silent', 'Lucky', 'Dangerous', 'Brave', 'Cool', 'Wild',
  'Clever', 'Fearless', 'Bold', 'Swift', 'Sharp', 'Happy', 'Magic', 'Thunder', 'Electric', 'Crafty', 'Royal', 'Fiery',
  'Gentle', 'Noble', 'Rapid', 'Smooth', 'Turbo', 'Jolly', 'Kind', 'Zen', 'Epic', 'Nimble', 'Precise', 'Rocket',
];

const ZELFSTANDIG = [
  'Storm', 'Hammer', 'Iceman', 'Arrow', 'Eagle', 'Wizard', 'Hawk', 'Falcon', 'Bullseye', 'Viking', 'Tiger', 'Comet',
  'Machine', 'Cannon', 'Ninja', 'Dragon', 'Fox', 'Wolf', 'Sniper', 'Rocket', 'Breeze', 'Legend', 'Captain', 'Knight',
  'Ace', 'Thunder', 'Flash', 'Bear', 'Phoenix', 'Maverick',
];

export type Toeval = () => number;

function kies<T>(lijst: T[], toeval: Toeval): T {
  return lijst[Math.floor(toeval() * lijst.length) % lijst.length];
}

/** Verzint een bijnaam. Past de voornaam bij een bijvoeglijk naamwoord (zelfde letter), dan is er een kans op een woordspeling. */
export function bedenkBijnaam(voornaam = '', toeval: Toeval = Math.random, vorige?: string): string {
  const letter = voornaam.trim().charAt(0).toUpperCase();
  const alliteratie = letter ? BIJVOEGLIJK.filter((b) => b.startsWith(letter)) : [];
  for (let poging = 0; poging < 10; poging++) {
    let uitkomst: string;
    if (alliteratie.length && toeval() < 0.35) uitkomst = `${kies(alliteratie, toeval)} ${voornaam.trim()}`;
    else uitkomst = `The ${kies(BIJVOEGLIJK, toeval)} ${kies(ZELFSTANDIG, toeval)}`;
    if (uitkomst !== vorige) return uitkomst;
  }
  return `The ${kies(BIJVOEGLIJK, toeval)} ${kies(ZELFSTANDIG, toeval)}`;
}
