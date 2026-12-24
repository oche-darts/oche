// Gegevens voor de wedstrijdkaart (ontwerp 14): wie centraal staat, het sterkste moment en de zes cijfers.
import type { Hoogtepunt, Kerncijfers, Sessie } from './sessie';

export type Concept = 'raampje' | 'stralen' | 'ticket';
export type Formaat = 'story' | 'post' | 'vierkant' | 'a4';

export const FORMATEN: Record<Formaat, { naam: string; w: number; h: number }> = {
  story: { naam: 'Story', w: 540, h: 960 },
  post: { naam: 'Post', w: 540, h: 675 },
  vierkant: { naam: 'Vierkant', w: 540, h: 540 },
  a4: { naam: 'A4', w: 540, h: 764 },
};

export const CONCEPTEN: { id: Concept; naam: string }[] = [
  { id: 'raampje', naam: 'Raampje' },
  { id: 'stralen', naam: 'Stralen' },
  { id: 'ticket', naam: 'Ticket' },
];

export interface KaartCel {
  label: string;
  waarde: string;
  /** Wat de tegenstander haalde, bijvoorbeeld "Tim 47,0". */
  tegen: string;
}

export interface KaartLid {
  naam: string;
  gemiddelde: string;
  honderdTachtig: number;
}

export interface KaartData {
  /** Naam van wie centraal staat (speler of team). */
  naam: string;
  tegen: string;
  team: boolean;
  gewonnen: boolean;
  /** "3–1", altijd met de score van wie centraal staat vooraan. */
  uitslag: string;
  /** Kleine regel boven het moment: "RECORD", of "STERKSTE MOMENT" bij een verlies. */
  momentLabel: string;
  /** Het moment in drie stukken: "EERSTE" · "180" · "RECORD". */
  moment: { links: string; groot: string; rechts: string };
  cellen: KaartCel[];
  leden: KaartLid[];
  datum: string;
  datumHoofd: string;
  tijd: { start: string; einde: string; minuten: number; regel: string };
  nummer: string;
}

const komma = (x: number | undefined, d = 1) => (x === undefined ? '–' : x.toFixed(d).replace('.', ','));
const uur = (iso: string) => new Date(iso).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });

const checkoutPct = (c: Kerncijfers) => (c.dubbelPijlen ? `${Math.round((c.uitgooien / c.dubbelPijlen) * 100)}%` : '–');
const honderd = (c: Kerncijfers) => `${c.honderdPlus} / ${c.honderdVeertigPlus + c.honderdTachtig}`;

const VOORKEUR: Hoogtepunt['soort'][] = ['record', 'nieuw', 'hoog', 'beste-leg', 'beslissend'];

/** Splitst "Eerste 140+: 140" in links, groot en rechts. Zonder getal komt alles links. */
export function splitsMoment(titel: string): { links: string; groot: string; rechts: string } {
  const m = /^(.*?)[:\s]*(\d+)(\D*)$/.exec(titel.trim());
  if (!m) return { links: titel.toUpperCase(), groot: '', rechts: '' };
  return { links: m[1].replace(/:$/, '').trim().toUpperCase(), groot: m[2], rechts: m[3].trim().toUpperCase() };
}

function sterksteMoment(s: Sessie, plek: number, gewonnen: boolean): { label: string; moment: { links: string; groot: string; rechts: string } } {
  const c = s.cijfers[plek];
  if (gewonnen) {
    for (const soort of VOORKEUR) {
      const h = s.hoogtepunten.find((x) => x.eenheid === plek && x.soort === soort);
      if (h) return { label: soort === 'record' ? 'RECORD' : soort === 'nieuw' ? 'NIEUW' : 'HOOGTEPUNT', moment: splitsMoment(h.titel) };
    }
  }
  if (c.hoogsteFinish !== undefined) return { label: gewonnen ? 'HOOGTEPUNT' : 'STERKSTE MOMENT', moment: { links: 'HOOGSTE UITGOOI', groot: String(c.hoogsteFinish), rechts: '' } };
  return { label: gewonnen ? 'HOOGTEPUNT' : 'STERKSTE MOMENT', moment: { links: 'HOOGSTE SCORE', groot: String(c.hoogsteBeurt ?? 0), rechts: '' } };
}

/** Wie er in de keuze staat: elke eenheid, bij een teamwedstrijd ook elk teamlid met profiel is een eenheid-lid (zie `leden`). */
export function maakKaartData(s: Sessie, plek: number): KaartData {
  const n = s.eenheden.length;
  const e = s.eenheden[plek];
  const eenheid = s.spel.eenheden[plek];
  const team = eenheid.team;
  const gewonnen = s.winnaar === plek;
  // De tegenstander: bij twee spelers de ander, anders de sterkste andere eenheid.
  const anderen = s.eenheden.map((_, i) => i).filter((i) => i !== plek);
  const rivaal = anderen.reduce((b, i) => ((s.cijfers[i].gemiddelde ?? 0) > (s.cijfers[b].gemiddelde ?? 0) ? i : b), anderen[0] ?? plek);
  const c = s.cijfers[plek];
  const r = s.cijfers[rivaal];
  const rNaam = n === 2 ? s.eenheden[rivaal].naam : team ? 'Zij' : s.eenheden[rivaal].naam;
  const tegenNaam = anderen.map((i) => s.eenheden[i].naam).join(' en ');
  const cel = (label: string, w: string, t: string): KaartCel => ({ label, waarde: w, tegen: `${rNaam} ${t}` });
  const { label, moment } = sterksteMoment(s, plek, gewonnen);
  const start = new Date(s.spel.wedstrijd.start);
  const einde = s.spel.wedstrijd.einde ? new Date(s.spel.wedstrijd.einde) : start;
  const minuten = Math.max(1, Math.round((einde.getTime() - start.getTime()) / 60000));
  const datum = start.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  return {
    naam: e.naam,
    tegen: tegenNaam,
    team,
    gewonnen,
    uitslag: `${s.score[plek]}–${s.score[rivaal]}`,
    momentLabel: label,
    moment,
    cellen: [
      cel(team ? 'TEAMGEMIDDELDE' : 'GEMIDDELDE', komma(c.gemiddelde), komma(r.gemiddelde)),
      cel('HOOGSTE SCORE', String(c.hoogsteBeurt ?? '–'), String(r.hoogsteBeurt ?? '–')),
      cel('UITGOOI', checkoutPct(c), checkoutPct(r)),
      cel('HOOGSTE UITGOOI', String(c.hoogsteFinish ?? '–'), String(r.hoogsteFinish ?? '–')),
      cel('100+ / 140+', honderd(c), honderd(r)),
      cel('180', String(c.honderdTachtig), String(r.honderdTachtig)),
    ],
    leden: (s.leden[plek] ?? []).map((l) => ({ naam: l.naam, gemiddelde: komma(l.gemiddelde), honderdTachtig: l.honderdTachtig })),
    datum: datum.replace(/^(\d+) (\w+)/, (_, d: string, m: string) => `${d} ${m}`),
    datumHoofd: datum.toUpperCase(),
    tijd: { start: uur(s.spel.wedstrijd.start), einde: uur(einde.toISOString()), minuten, regel: `${uur(s.spel.wedstrijd.start)} – ${uur(einde.toISOString())} · ${minuten} min` },
    nummer: s.nummer,
  };
}
