import { VERSIE } from '../version';
import { Statusbalken } from '../ui/Statusbalken';
import './start.css';

export function Start({ meldBug }: { meldBug: () => void }) {
  return (
    <main className="start">
      <Statusbalken />
      <div className="start-midden">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={96} height={96} />
        <h1 className="kop start-titel">Oche</h1>
        <nav className="start-knoppen" aria-label="Hoofdmenu">
          <a className="knop start-knop start-knop-hoofd kop" href="#/nieuw">
            Nieuw spel
          </a>
          <a className="knop start-knop kop" href="#/spelers">
            Spelers
          </a>
          <a className="knop start-knop kop" href="#/instellingen">
            Instellingen
          </a>
          <a className="knop start-knop kop" href="#/meldingen">
            Mijn meldingen
          </a>
          <button type="button" className="knop start-knop kop" onClick={meldBug}>
            Bug melden
          </button>
          <a className="knop start-knop kop" href="#/apparaat">
            Apparaat controleren
          </a>
        </nav>
        <p className="start-hint">Ctrl+B = bug melden, overal in Oche</p>
      </div>
      <footer className="start-versie">{VERSIE}</footer>
    </main>
  );
}
