import { BACKUP_TABELLEN, type OcheDb } from './db';
import type { Beurt, Leg, Speler, Wedstrijd } from './typen';

// Vaste testspelers met een kant-en-klare geschiedenis van 500 legs (tab 10, stap 1).
// Alleen voor de testdatabase; de echte gegevens worden nooit aangeraakt.

export const TEST_LEGS = 500;

/** Voorspelbare toevalsgenerator, zodat de testgeschiedenis elke keer hetzelfde is. */
function generator(zaad: number) {
  let s = zaad >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Alle totalen die met drie pijlen te gooien zijn (179, 178, 176, 175, 173, 172, 169, 166, 163 niet). */
export const MOGELIJKE_TOTALEN = (() => {
  const pijl = new Set<number>([0, 25, 50]);
  for (let i = 1; i <= 20; i++) [i, 2 * i, 3 * i].forEach((x) => pijl.add(x));
  const waarden = [...pijl];
  const totalen = new Set<number>();
  for (const a of waarden) for (const b of waarden) for (const c of waarden) totalen.add(a + b + c);
  return totalen;
})();

const SPELERS: { id: string; naam: string; gemiddelde: number; kleur: string }[] = [
  { id: 'test-bas', naam: 'Test Bas', gemiddelde: 46, kleur: '#b57bff' },
  { id: 'test-tim', naam: 'Test Tim', gemiddelde: 39, kleur: '#2ec4b6' },
];

function kansOpUitgooi(rest: number) {
  if (rest > 170 || rest < 2) return 0;
  if (rest <= 40 && rest % 2 === 0) return 0.32;
  if (rest <= 60) return 0.2;
  if (rest <= 100) return 0.12;
  if (rest <= 130) return 0.06;
  return 0.03;
}

export async function maakTestgegevens(db: OcheDb, nu = new Date()) {
  const r = generator(501);
  const normaal = (mu: number, sd: number) => {
    const u = 1 - r();
    const v = r();
    return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const gooi = (gem: number) => {
    let s = Math.round(normaal(gem, gem * 0.45));
    s = Math.max(0, Math.min(180, s));
    while (!MOGELIJKE_TOTALEN.has(s)) s -= 1;
    return s;
  };

  const spelers: Speler[] = SPELERS.map((s) => ({
    id: s.id,
    naam: s.naam,
    kleur: s.kleur,
    invoerX01: 'beurt',
    voorkeursdouble: 'D16',
    status: 'actief',
    gamification: true,
    aangemaaktOp: new Date(nu.getTime() - 200 * 86400000).toISOString(),
  }));

  const wedstrijden: Wedstrijd[] = [];
  const legs: Leg[] = [];
  const beurten: Beurt[] = [];

  let legTeller = 0;
  let w = 0;
  // Ongeveer één avond per twee dagen, terug in de tijd.
  while (legTeller < TEST_LEGS) {
    const dagenTerug = Math.round(((TEST_LEGS - legTeller) / TEST_LEGS) * 180);
    let tijd = new Date(nu.getTime() - dagenTerug * 86400000);
    tijd.setHours(19 + Math.floor(r() * 3), Math.floor(r() * 60), 0, 0);
    const wedstrijdId = `test-w${++w}`;
    const gewonnen: Record<string, number> = { 'test-bas': 0, 'test-tim': 0 };
    const start = tijd.toISOString();
    let legNr = 0;
    while (gewonnen['test-bas'] < 3 && gewonnen['test-tim'] < 3 && legTeller < TEST_LEGS) {
      legNr++;
      legTeller++;
      const beginner = SPELERS[(w + legNr) % 2];
      const legId = `${wedstrijdId}-l${legNr}`;
      const legStart = tijd.toISOString();
      const rest: Record<string, number> = { 'test-bas': 501, 'test-tim': 501 };
      let volgnummer = 0;
      let winnaar: string | undefined;
      let beurt = 0;
      while (!winnaar) {
        const s = SPELERS[(SPELERS.indexOf(beginner) + beurt) % 2];
        beurt++;
        tijd = new Date(tijd.getTime() + (25 + r() * 20) * 1000);
        const voor = rest[s.id];
        let totaal: number;
        let bust = false;
        let pijlen = 3;
        let opDouble = 0;
        if (r() < kansOpUitgooi(voor)) {
          totaal = voor;
          pijlen = 1 + Math.floor(r() * 3);
          opDouble = 1 + Math.floor(r() * pijlen);
          winnaar = s.id;
        } else {
          totaal = gooi(s.gemiddelde);
          if (voor <= 50 && voor % 2 === 0) opDouble = 1 + Math.floor(r() * 3);
          if (totaal >= voor - 1) {
            totaal = 0;
            bust = true;
          }
        }
        rest[s.id] = voor - totaal;
        beurten.push({
          id: `${legId}-b${++volgnummer}`,
          leg: legId,
          wedstrijd: wedstrijdId,
          speler: s.id,
          volgnummer,
          invoermodus: 'beurt',
          totaal,
          restVoor: voor,
          restNa: rest[s.id],
          bust,
          pijlen,
          pijlenOpDouble: opDouble,
          tijdstip: tijd.toISOString(),
        });
      }
      gewonnen[winnaar]++;
      legs.push({ id: legId, wedstrijd: wedstrijdId, set: 1, leg: legNr, beginner: beginner.id, winnaar, start: legStart, einde: tijd.toISOString() });
      tijd = new Date(tijd.getTime() + 60000);
    }
    const wedstrijdWinnaar = gewonnen['test-bas'] > gewonnen['test-tim'] ? 'test-bas' : 'test-tim';
    wedstrijden.push({
      id: wedstrijdId,
      spelvorm: 'x01',
      instellingen: { startscore: 501, in: 'single', uit: 'double', format: 'first-to', legs: 3 },
      deelnemers: SPELERS.map((s) => ({ soort: 'speler' as const, spelerId: s.id })),
      deelnemerIds: SPELERS.map((s) => s.id),
      start,
      einde: tijd.toISOString(),
      status: 'klaar',
      winnaar: wedstrijdWinnaar,
      tags: ['testgegevens'],
    });
  }

  await db.transaction('rw', BACKUP_TABELLEN.map((t) => db.table(t)), async () => {
    for (const t of ['spelers', 'wedstrijden', 'legs', 'beurten', 'pijlen'] as const) await db.table(t).clear();
    await db.spelers.bulkAdd(spelers);
    await db.wedstrijden.bulkAdd(wedstrijden);
    await db.legs.bulkAdd(legs);
    await db.beurten.bulkAdd(beurten);
  });
  return { spelers: spelers.length, wedstrijden: wedstrijden.length, legs: legs.length, beurten: beurten.length };
}
