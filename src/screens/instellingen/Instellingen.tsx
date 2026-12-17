import type React from 'react';
import { useEffect, useState } from 'react';
import { IcoTerug, IcoVerder } from '../../ui/iconen';
import '../../ui/stijl.css';
import { ApparaatEnTest } from './Apparaat';
import { Backup } from './Backup';
import { Caller } from './Caller';
import './instellingen.css';
import { OverOche } from './Over';
import { SpelEnWeergave } from './Spel';
import { Sneltoetsen } from './Toetsen';

// Instellingen (ontwerp Instellingenscherm): links de groepen, rechts de instellingen van de gekozen groep.
// Op de telefoon eerst een lijst met groepen, daarna één groep per scherm. Alles wordt direct opgeslagen.

interface Groep {
  id: string;
  naam: string;
  sub: string;
  titel?: string;
  alleenLaptop?: boolean;
  scherm: () => React.ReactElement;
}

const GROEPEN: Groep[] = [
  { id: 'caller', naam: 'Caller en Oche', sub: 'Stem, Oche praat', scherm: Caller },
  { id: 'spel', naam: 'Spel en weergave', sub: 'Hulpregel, beweging', scherm: SpelEnWeergave },
  { id: 'backup', naam: 'Back-up en opruimen', sub: 'Back-ups, opruimen', scherm: Backup },
  { id: 'toetsen', naam: 'Sneltoetsen', sub: 'Alleen laptop', alleenLaptop: true, scherm: Sneltoetsen },
  { id: 'apparaat', naam: 'Apparaat en test', sub: 'Opslag, testmodus', scherm: ApparaatEnTest },
  { id: 'over', naam: 'Over Oche', sub: 'Versie en nieuws', scherm: OverOche },
];

const LAPTOP = '(min-width: 760px) and (orientation: landscape)';

export function Instellingen({ meldBug, groep }: { meldBug: () => void; groep?: string }) {
  const [laptop, setLaptop] = useState(() => window.matchMedia(LAPTOP).matches);
  useEffect(() => {
    const m = window.matchMedia(LAPTOP);
    const zet = () => setLaptop(m.matches);
    m.addEventListener('change', zet);
    return () => m.removeEventListener('change', zet);
  }, []);

  const zichtbaar = GROEPEN.filter((g) => laptop || !g.alleenLaptop);
  const gekozen = zichtbaar.find((g) => g.id === groep) ?? (laptop ? zichtbaar[0] : undefined);

  useEffect(() => {
    const opToets = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
      window.location.hash = !laptop && gekozen ? '#/instellingen' : '#/';
    };
    window.addEventListener('keydown', opToets);
    return () => window.removeEventListener('keydown', opToets);
  }, [laptop, gekozen]);

  const Scherm = gekozen?.scherm;
  const terug = !laptop && gekozen ? '#/instellingen' : '#/';
  return (
    <main className="os inst">
      <header className="inst-kop">
        {!laptop && (
          <a className="inst-ronde-terug" href={terug} aria-label="Terug">
            <IcoTerug />
          </a>
        )}
        <div className="inst-titelblok">
          <h1 className="kop os-titel">{!laptop && gekozen ? gekozen.naam : 'Instellingen'}</h1>
          {!laptop && gekozen && <span className="os-hint">Instellingen</span>}
          {!laptop && !gekozen && <span className="os-hint">Terug naar start</span>}
        </div>
        {laptop && (
          <span className="inst-kop-rechts">
            <span className="os-hint">Esc = terug</span>
            <a className="os-terug" href="#/">
              <IcoTerug /> Terug naar start
            </a>
          </span>
        )}
      </header>

      <div className="inst-raster">
        {(laptop || !gekozen) && (
          <nav className="inst-groepen" aria-label="Groepen">
            {zichtbaar.map((g) => (
              <a key={g.id} href={`#/instellingen/${g.id}`} className={`inst-groep ${gekozen?.id === g.id ? 'inst-groep-aan' : ''}`} aria-current={gekozen?.id === g.id ? 'page' : undefined}>
                <span>
                  <b>{g.naam}</b>
                  {!laptop && <small>{g.sub}</small>}
                </span>
                {!laptop && <IcoVerder />}
              </a>
            ))}
            <div className="inst-hulp">
              <span className="os-hint">{laptop ? 'Iets stuk of onhandig?' : 'Sneltoetsen staan alleen op de laptop.'}</span>
              <button type="button" className="ok" onClick={meldBug}>
                Bug melden{laptop ? ' · Ctrl+B' : ''}
              </button>
            </div>
          </nav>
        )}
        {Scherm && gekozen && (
          <section className="inst-kaart" aria-labelledby="inst-groepnaam">
            <span className="inst-opgeslagen kop">Direct opgeslagen</span>
            {laptop && (
              <h2 id="inst-groepnaam" className="kop inst-groepkop">
                {gekozen.naam}
              </h2>
            )}
            {!laptop && <span id="inst-groepnaam" className="verborgen">{gekozen.naam}</span>}
            <Scherm />
          </section>
        )}
      </div>
    </main>
  );
}
