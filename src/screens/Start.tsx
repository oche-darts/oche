import { VERSIE } from '../version';
import './start.css';

export function Start() {
  return (
    <main className="start">
      <div className="start-logo" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={96} height={96} />
      </div>
      <h1 className="kop start-titel">Oche</h1>
      <p className="start-uitleg">
        Dit is de proefversie van stap 0. Je kunt het spelscherm uitproberen aan het bord en de techniek testen. Er wordt
        nog niets bewaard.
      </p>
      <nav className="start-knoppen" aria-label="Kies een scherm">
        <a className="knop knop-hoofd start-knop kop" href="#/spel">
          Prototype: 501 tegen Tim
        </a>
        <a className="knop start-knop kop" href="#/proef">
          Techniek testen
        </a>
      </nav>
      <footer className="start-versie">{VERSIE}</footer>
    </main>
  );
}
