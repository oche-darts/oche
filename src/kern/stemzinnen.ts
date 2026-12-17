// Alle zinnen die de caller (Oche) kan zeggen, tab 6 en 11 van het ontwerpdocument.
// Dit bestand heeft bewust geen imports: het script scripts/maak-stem.mjs leest het ook.

const EENHEDEN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
  'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TIENTALLEN = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** Getal in Engelse woorden, zoals een caller het zegt (bijv. 141 = "one hundred and forty-one"). */
export function getalInWoorden(n: number): string {
  if (n === 0) return 'zero';
  const honderd = Math.floor(n / 100);
  const rest = n % 100;
  const restWoorden =
    rest < 20 ? EENHEDEN[rest] : TIENTALLEN[Math.floor(rest / 10)] + (rest % 10 ? '-' + EENHEDEN[rest % 10] : '');
  if (!honderd) return restWoorden;
  return rest ? `${EENHEDEN[honderd]} hundred and ${restWoorden}` : `${EENHEDEN[honderd]} hundred`;
}

/** Score in Engelse woorden, met hoofdletter ("Sixty", "No score"). */
export function inWoorden(n: number): string {
  const zin = n === 0 ? 'No score' : getalInWoorden(n);
  return zin.charAt(0).toUpperCase() + zin.slice(1);
}

/** Een stukje van een omroep: een meegeleverd geluidsbestand, of een naam die Oche zelf heeft gemaakt. */
export interface Onderdeel {
  /** "z-…" voor een meegeleverd bestand, "naam:…" voor een naam die bij het toevoegen van een speler is gemaakt. */
  id: string;
  tekst: string;
}

export const MIN_REQUIRE = 2;
export const MAX_REQUIRE = 170;

export function slug(tekst: string): string {
  return (
    tekst
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 56) || 'zin'
  );
}

export const scoreOnderdeel = (n: number): Onderdeel => ({ id: `s-${n}`, tekst: n >= 100 ? `${inWoorden(n)}!` : `${inWoorden(n)}.` });
export const requireOnderdeel = (n: number): Onderdeel => ({ id: `r-${n}`, tekst: `You require ${getalInWoorden(n)}.` });
export const naamOnderdeel = (uitspraak: string): Onderdeel => ({ id: `naam:${uitspraak.trim().toLowerCase()}`, tekst: uitspraak.trim() });
export const zinOnderdeel = (tekst: string): Onderdeel => ({ id: `z-${slug(tekst)}`, tekst });

export const VAST = {
  gameOn: zinOnderdeel('Game on!'),
  toThrowFirst: zinOnderdeel('To throw first.'),
  gameShotLeg: zinOnderdeel('Game shot, and the leg!'),
  gameShotMatch: zinOnderdeel('Game shot, and the match!'),
  bust: zinOnderdeel('Bust!'),
} as const;

/** Een Oche-zin kan een naam bevatten: null staat voor de naam van de speler. */
export type ZinDeel = string | null;
export type Zin = ZinDeel[];

export type Moment = 'ton' | 'ton40' | 'max' | 'tonfinish' | 'bust' | 'gewoon';

/** Varianten per moment (tab 11). Oche kiest willekeurig, nooit twee keer dezelfde achter elkaar. */
export const OCHE_ZINNEN: Record<Moment, Zin[]> = {
  ton: [["Ton! Lovely darts."], ["That's a ton!"], ['Nicely done,', null], ['Big score!']],
  ton40: [['Ton-forty! Superb.'], ["Now we're talking!"], ['What a visit!']],
  max: [["Oh, that's beautiful!"], ['Maximum! Unbelievable!'], ['All three in the treble twenty!']],
  tonfinish: [['What a finish!'], ['Huge checkout!'], ["That's how you finish a leg!"]],
  bust: [["Shake it off. Next one's yours!"], ['So close. Go again!'], ['No worries, reset and fire.']],
  gewoon: [['Keep it going!'], ['Nice rhythm.'], ['Steady darts.']],
};

/** Welke moment-zinnen bij welke stand van de caller horen. */
export type CallerStand = 'scores' | 'hoogtepunten' | 'praatgraag';
export const STAND_MOMENTEN: Record<CallerStand, Moment[]> = {
  scores: [],
  hoogtepunten: ['ton', 'ton40', 'max', 'tonfinish'],
  praatgraag: ['ton', 'ton40', 'max', 'tonfinish', 'bust', 'gewoon'],
};

/** Alle meegeleverde geluidsbestanden: id zonder extensie, met de tekst die erin wordt uitgesproken. */
export function alleBestanden(): Onderdeel[] {
  const lijst = new Map<string, Onderdeel>();
  const voeg = (o: Onderdeel) => lijst.set(o.id, o);
  for (let n = 0; n <= 180; n++) voeg(scoreOnderdeel(n));
  for (let n = MIN_REQUIRE; n <= MAX_REQUIRE; n++) voeg(requireOnderdeel(n));
  Object.values(VAST).forEach(voeg);
  for (const zinnen of Object.values(OCHE_ZINNEN))
    for (const zin of zinnen) for (const deel of zin) if (deel) voeg(zinOnderdeel(deel));
  return [...lijst.values()];
}

/** Een Oche-zin als stukjes en als gewone tekst (voor de tekstballon). */
export function zinOnderdelen(zin: Zin, naam: Onderdeel): { onderdelen: Onderdeel[]; tekst: string } {
  const onderdelen = zin.map((d) => (d === null ? naam : zinOnderdeel(d)));
  const tekst = zin.map((d) => d ?? naam.tekst).join(' ') + (zin.at(-1) === null ? '!' : '');
  return { onderdelen, tekst };
}
