import { useEffect, useState } from 'react';
import { TEAMLETTERS, concept, useConcept, wisConcept, zetConcept } from '../../kern/concept';
import { nieuwId } from '../../kern/db';
import { gastKleur, initialen, KLEUREN, spelerKleuren } from '../../kern/kleuren';
import { actieveSpelers, maakSpel, type TeamKeuze } from '../../kern/spel';
import type { Speler } from '../../kern/typen';
import { nodig, vormTekst, type Telling, type Vorm } from '../../kern/wedstrijd';
import { REGEL_NAMEN, type Regel } from '../../kern/x01';
import { IcoAfspelen, IcoTerug, IcoVinkje } from '../../ui/iconen';
import '../../ui/stijl.css';
import './nieuw.css';

// X01 instellen (ontwerp "X01-instellingen", route A afgewerkt): alles op één scherm, met "Jouw potje" ernaast.
// Wedstrijdvorm (stap 4): First to of Best of, met of zonder sets.

const STARTSCORES: { w: number; sub: string }[] = [
  { w: 301, sub: 'Kort' },
  { w: 501, sub: 'Standaard' },
  { w: 701, sub: 'Lang' },
];

const UITLEG_IN: Record<Regel, string> = {
  straight: 'Elke pijl telt direct.',
  double: 'Je score telt pas nadat je een double hebt geraakt.',
  master: 'Je score telt pas nadat je een double, triple of de bullseye hebt geraakt.',
};
const UITLEG_UIT: Record<Regel, string> = {
  straight: 'Je mag uitgooien met elke pijl.',
  double: 'Je laatste pijl is een double of de bullseye.',
  master: 'Je laatste pijl is een double, triple of de bullseye.',
};
const REGELS: Regel[] = ['straight', 'double', 'master'];
const AANTALLEN: Record<Telling, number[]> = { first: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], best: [1, 3, 5, 7, 9, 11] };

/** Kies bij een ander telwoord een aantal dat daarbij past: Best of is altijd oneven. */
function pasAan(formaat: Telling, aantal: number): number {
  if (formaat === 'first') return Math.min(aantal, 10);
  return aantal % 2 === 0 ? aantal + 1 : aantal;
}

function Aantalkeuze({ titel, formaat, aantal, op }: { titel: string; formaat: Telling; aantal: number; op: (f: Telling, n: number) => void }) {
  // "Anders": een eigen aantal, naast de vaste keuzes. Best of blijft oneven; dat regelen we als het veld loslaat.
  const eigenWaarde = AANTALLEN[formaat].includes(aantal) ? '' : String(aantal);
  const [tekst, setTekst] = useState(eigenWaarde);
  useEffect(() => setTekst(eigenWaarde), [eigenWaarde]);
  const klaarMet = () => {
    const n = Number(tekst);
    if (!Number.isInteger(n) || n < 1) return setTekst(eigenWaarde);
    const nieuw = pasAan(formaat, Math.min(n, 99));
    op(formaat, nieuw);
    // Past het getal bij een vaste tegel (bijvoorbeeld 8 wordt bij Best of 9), dan licht die tegel op en blijft het veld leeg.
    setTekst(AANTALLEN[formaat].includes(nieuw) ? '' : String(nieuw));
  };
  return (
    <div className="x01-legs-blok" role="group" aria-label={titel}>
      <span className="os-hint x01-legs-titel">{titel}</span>
      <div className="x01-legs">
        {(['best', 'first'] as Telling[]).map((f) => (
          <button key={f} type="button" className={`x01-tegel x01-tegel-regel kop ${formaat === f ? 'x01-tegel-aan' : ''}`} aria-pressed={formaat === f} onClick={() => op(f, pasAan(f, aantal))}>
            {f === 'best' ? 'Best of' : 'First to'}
          </button>
        ))}
        {AANTALLEN[formaat].map((n) => (
          <button key={n} type="button" className={`x01-tegel x01-tegel-getal cijfer ${aantal === n ? 'x01-tegel-aan' : ''}`} aria-pressed={aantal === n} onClick={() => op(formaat, n)}>
            {n}
          </button>
        ))}
        <label className={`x01-tegel x01-tegel-getal x01-tegel-anders ${eigenWaarde ? 'x01-tegel-aan' : ''}`}>
          <small>Anders</small>
          <input
            className="cijfer"
            inputMode="numeric"
            value={tekst}
            placeholder="Eigen"
            aria-label={`${titel}: eigen aantal`}
            onChange={(e) => setTekst(e.target.value.replace(/\D/g, '').slice(0, 2))}
            onBlur={klaarMet}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())}
          />
        </label>
      </div>
    </div>
  );
}

/** Uitleg bij de gekozen vorm, zoals een speler hem zegt. */
function vormUitleg(v: Vorm): string {
  const legs = nodig(v.formaat, v.legs);
  if (!v.sets) return legs === 1 && v.formaat === 'first' ? 'Je speelt één leg.' : `Wie als eerste ${legs} ${legs === 1 ? 'leg' : 'legs'} wint, wint de wedstrijd.`;
  const sets = nodig(v.sets.formaat, v.sets.aantal);
  return `Wie ${legs} ${legs === 1 ? 'leg' : 'legs'} wint, wint de set. Wie als eerste ${sets} ${sets === 1 ? 'set' : 'sets'} wint, wint de wedstrijd. De beginner wisselt elke leg en elke set.`;
}

export function X01Instellen() {
  const c = useConcept();
  const [spelers, setSpelers] = useState<Speler[]>([]);
  const [eigen, setEigen] = useState(() => (STARTSCORES.some((s) => s.w === concept().inst.start) ? '' : String(concept().inst.start)));
  const [bezig, setBezig] = useState(false);
  const kleuren = spelerKleuren(spelers);

  useEffect(() => {
    void actieveSpelers().then(setSpelers);
  }, []);
  useEffect(() => {
    if (c.deelnemers.length === 0) window.location.hash = '#/nieuw/spelers';
  }, [c.deelnemers.length]);

  const anders = eigen !== '';
  const startscore = anders ? Number(eigen) : c.inst.start;
  const eigenFout = anders && (!Number.isInteger(startscore) || startscore < 2 || startscore > 9999);
  const zet = (w: Partial<typeof c.inst>) => zetConcept({ inst: { ...c.inst, ...w } });
  const zetVorm = (w: Partial<Vorm>) => zetConcept({ vorm: { ...c.vorm, ...w } });

  const teamNaam = (t: number) => c.teamNamen[t].trim() || teamLedenNamen(t) || `Team ${TEAMLETTERS[t]}`;
  const teamLedenNamen = (t: number) => c.deelnemers.filter((d) => (c.teamVan[d.id] ?? 0) === t).map((d) => d.naam).join(' & ');

  async function start() {
    if (eigenFout || bezig || c.deelnemers.length === 0) return;
    setBezig(true);
    let teams: TeamKeuze[] | undefined;
    if (c.metTeams) {
      teams = Array.from({ length: c.aantalTeams }, (_, t) => ({
        id: `team-${nieuwId()}`,
        naam: teamNaam(t),
        leden: c.deelnemers.filter((d) => (c.teamVan[d.id] ?? 0) === t).map((d) => d.id),
      }));
    }
    const id = await maakSpel({ ...c.inst, start: startscore }, c.deelnemers, 0, teams, c.vorm);
    wisConcept();
    window.location.hash = `#/bulloff/${id}`;
  }

  const kleurVan = (i: number) => {
    const d = c.deelnemers[i];
    return d.soort === 'speler' ? (kleuren.get(d.id) ?? KLEUREN[0].hex) : gastKleur(c.deelnemers, d.id);
  };
  const Regelgroep = ({ wat }: { wat: 'in' | 'uit' }) => (
    <>
      <h2 className="os-label x01-label">{wat === 'in' ? 'Ingooien' : 'Uitgooien'}</h2>
      <div className="x01-tegels x01-tegels-3" role="group" aria-label={wat === 'in' ? 'Ingooien' : 'Uitgooien'}>
        {REGELS.map((r) => (
          <button key={r} type="button" className={`x01-tegel x01-tegel-regel kop ${c.inst[wat] === r ? 'x01-tegel-aan' : ''}`} aria-pressed={c.inst[wat] === r} onClick={() => zet({ [wat]: r })}>
            {REGEL_NAMEN[r]} {wat === 'in' ? 'in' : 'uit'}
            {c.inst[wat] === r && <IcoVinkje grootte={14} />}
          </button>
        ))}
      </div>
      <p className="os-hint">{(wat === 'in' ? UITLEG_IN : UITLEG_UIT)[c.inst[wat]]}</p>
    </>
  );

  return (
    <main className="os x01">
      <div className="x01-links">
        <header className="nieuw-kop">
          <a className="os-terug" href="#/nieuw/spelers">
            <IcoTerug /> Terug
          </a>
          <div>
            <h1 className="kop os-titel">X01 instellen</h1>
            <p className="os-sub">Alles op één scherm: pas aan wat je wilt, de rest staat al goed.</p>
          </div>
        </header>

        <h2 className="os-label x01-label">Startscore</h2>
        <div className="x01-tegels x01-tegels-4" role="group" aria-label="Startscore">
          {STARTSCORES.map((s) => (
            <button key={s.w} type="button" className={`x01-tegel x01-tegel-score ${!anders && c.inst.start === s.w ? 'x01-tegel-aan' : ''}`} aria-pressed={!anders && c.inst.start === s.w} onClick={() => { setEigen(''); zet({ start: s.w }); }}>
              <b className="cijfer">{s.w}</b>
              <small>{s.sub}</small>
            </button>
          ))}
          <label className={`x01-tegel x01-tegel-score x01-anders ${anders ? 'x01-tegel-aan' : ''}`}>
            <small>Anders</small>
            <input className="cijfer" inputMode="numeric" value={eigen} onChange={(e) => setEigen(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="Eigen" aria-label="Eigen startscore" />
          </label>
        </div>
        {eigenFout && <p className="balk balk-amber">Kies een startscore van 2 tot en met 9999.</p>}

        <Regelgroep wat="in" />
        <Regelgroep wat="uit" />

        <h2 className="os-label x01-label">Wedstrijdvorm</h2>
        <div className="x01-tegels x01-tegels-2" role="group" aria-label="Wedstrijdvorm">
          <button type="button" className={`x01-tegel x01-tegel-regel kop ${!c.vorm.sets ? 'x01-tegel-aan' : ''}`} aria-pressed={!c.vorm.sets} onClick={() => zetVorm({ sets: undefined })}>
            Alleen legs {!c.vorm.sets && <IcoVinkje grootte={14} />}
          </button>
          <button type="button" className={`x01-tegel x01-tegel-regel kop ${c.vorm.sets ? 'x01-tegel-aan' : ''}`} aria-pressed={!!c.vorm.sets} onClick={() => zetVorm({ sets: c.vorm.sets ?? { formaat: 'best', aantal: 3 } })}>
            Met sets {c.vorm.sets && <IcoVinkje grootte={14} />}
          </button>
        </div>
        {c.vorm.sets && <Aantalkeuze titel="Aantal sets" formaat={c.vorm.sets.formaat} aantal={c.vorm.sets.aantal} op={(formaat, aantal) => zetVorm({ sets: { formaat, aantal } })} />}
        <Aantalkeuze titel={c.vorm.sets ? 'Legs per set' : 'Aantal legs'} formaat={c.vorm.formaat} aantal={c.vorm.legs} op={(formaat, legs) => zetVorm({ formaat, legs })} />
        <p className="os-hint">{vormUitleg(c.vorm)}</p>
      </div>

      <aside className="x01-potje" aria-label="Jouw potje">
        <span className="os-label">Jouw potje</span>
        <h2 className="kop x01-groot">
          X01 <span className="x01-groot-blauw">{eigenFout ? '–' : startscore}</span>
        </h2>
        <dl className="x01-samen">
          <div>
            <dt>Ingooien</dt>
            <dd className="kop">{REGEL_NAMEN[c.inst.in]} in</dd>
          </div>
          <div>
            <dt>Uitgooien</dt>
            <dd className="kop">{REGEL_NAMEN[c.inst.uit]} uit</dd>
          </div>
          <div>
            <dt>Wedstrijdvorm</dt>
            <dd className="kop">{vormTekst(c.vorm)}</dd>
          </div>
        </dl>
        <span className="os-hint">Spelers</span>
        <ul className="x01-spelers">
          {c.metTeams
            ? Array.from({ length: c.aantalTeams }, (_, t) => (
                <li key={t} style={{ ['--kleur' as string]: [KLEUREN[0].hex, KLEUREN[1].hex, KLEUREN[2].hex, KLEUREN[3].hex][t] }}>
                  <span className="x01-stip" /> <b className="kop">{teamNaam(t)}</b>
                </li>
              ))
            : c.deelnemers.map((d, i) => (
                <li key={d.id} style={{ ['--kleur' as string]: kleurVan(i) }}>
                  <span className="x01-stip" /> <b className="kop">{d.naam}</b>
                  <span className="avatar avatar-klein x01-ini" style={{ background: kleurVan(i) }}>{initialen(d.naam)}</span>
                </li>
              ))}
        </ul>
        <button type="button" className="ok ok-hoofd ok-groot x01-start" disabled={eigenFout || bezig} onClick={() => void start()}>
          <IcoAfspelen /> Start potje
        </button>
      </aside>

      {/* Alleen op de telefoon: de startknop blijft onderaan in beeld, met in één regel wat je gaat starten. */}
      <div className="x01-balk">
        <span className="kop x01-balk-tekst">
          {eigenFout ? '–' : startscore} · {REGEL_NAMEN[c.inst.uit]} uit · {vormTekst(c.vorm)}
        </span>
        <button type="button" className="ok ok-hoofd x01-balk-start" disabled={eigenFout || bezig} onClick={() => void start()}>
          <IcoAfspelen /> Start potje
        </button>
      </div>
    </main>
  );
}
