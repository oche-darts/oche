import { useEffect, useState } from 'react';
import { TEAMLETTERS, concept, useConcept, wisConcept, zetConcept } from '../../kern/concept';
import { nieuwId } from '../../kern/db';
import { gastKleur, initialen, KLEUREN, spelerKleuren } from '../../kern/kleuren';
import { actieveSpelers, maakSpel, type TeamKeuze } from '../../kern/spel';
import type { Speler } from '../../kern/typen';
import { REGEL_NAMEN, type Regel } from '../../kern/x01';
import { IcoAfspelen, IcoTerug, IcoVinkje } from '../../ui/iconen';
import '../../ui/stijl.css';
import './nieuw.css';

// X01 instellen (ontwerp "X01-instellingen", route A afgewerkt): alles op één scherm, met "Jouw potje" ernaast.
// Sets en meer dan één leg komen in stap 4 (Wedstrijd af); dat deel staat er al, maar is nog niet te kiezen.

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
    const id = await maakSpel({ ...c.inst, start: startscore }, c.deelnemers, 0, teams);
    wisConcept();
    window.location.hash = `#/spel/${id}`;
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

        <h2 className="os-label x01-label">Wedstrijdvorm en aantal legs</h2>
        <div className="x01-tegels x01-tegels-2">
          <button type="button" className="x01-tegel x01-tegel-regel x01-tegel-aan kop" aria-pressed="true">
            Alleen legs <IcoVinkje grootte={14} />
          </button>
          <span className="x01-tegel x01-tegel-regel x01-tegel-uit kop" aria-disabled="true">
            Met sets <span className="tag">Binnenkort</span>
          </span>
        </div>
        <div className="x01-legs" aria-label="Aantal legs">
          <span className="x01-tegel x01-tegel-regel x01-tegel-aan kop">Best of</span>
          <span className="x01-tegel x01-tegel-regel x01-tegel-uit kop">First to</span>
          <span className="x01-tegel x01-tegel-getal x01-tegel-aan cijfer">1</span>
          {[3, 5, 7, 9].map((n) => (
            <span key={n} className="x01-tegel x01-tegel-getal x01-tegel-uit cijfer">
              {n}
            </span>
          ))}
        </div>
        <p className="os-hint">Je speelt nu één leg. Meer legs per wedstrijd komen in stap 4 (Wedstrijd af).</p>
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
            <dd className="kop">Legs</dd>
          </div>
          <div>
            <dt>Aantal legs</dt>
            <dd className="kop">Eén leg</dd>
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
    </main>
  );
}
