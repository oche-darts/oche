import { useEffect, useState } from 'react';
import { handmatigeBackup, staMapToe, volgStatus, type BackupStatus } from '../kern/backupDienst';
import { IcoDownload } from './iconen';
import './stijl.css';
import { modus } from '../kern/systeem';

/** Meldingen bovenaan het startscherm: testmodus en alles wat met back-ups misgaat. */
const LATER_SLEUTEL = 'oche-herinnering-later';
const vandaag = () => new Date().toISOString().slice(0, 10);

export function Statusbalken() {
  const [s, setS] = useState<BackupStatus | null>(null);
  const [later, setLater] = useState(() => localStorage.getItem(LATER_SLEUTEL) === vandaag());
  const [bezig, setBezig] = useState(false);
  useEffect(() => volgStatus(setS), []);
  if (!s) return null;
  const dagen = s.laatsteGeslaagd ? Math.floor((Date.now() - new Date(s.laatsteGeslaagd).getTime()) / 86400000) : undefined;
  return (
    <div className="statusbalken" role="status">
      {modus() === 'test' && (
        <div className="balk balk-blauw">
          <p>
            <strong>Testmodus.</strong> <span className="balk-meer">Je werkt met Test Bas en Test Din. Je echte gegevens blijven onaangeroerd.</span>
          </p>
          <a className="knop" href="#/instellingen">
            Naar instellingen
          </a>
        </div>
      )}
      {s.map === 'vraag' && (
        <div className="balk balk-amber">
          <p>Chrome vraagt opnieuw toestemming voor je back-upmap "{s.mapNaam}".</p>
          <button type="button" className="knop knop-hoofd" onClick={() => void staMapToe()}>
            Back-upmap toestaan
          </button>
        </div>
      )}
      {s.laatsteFout && (
        <div className="balk balk-rood">
          <p>
            <strong>De laatste back-up is mislukt.</strong> {s.laatsteFout}
          </p>
          <a className="knop" href="#/instellingen">
            Bekijk back-ups
          </a>
        </div>
      )}
      {s.herinnering && !s.laatsteFout && !later && (
        <div className="balk balk-amber herinnering">
          <span className="herinnering-icoon">
            <IcoDownload />
          </span>
          <p>
            <strong>{dagen === undefined ? 'Je hebt nog geen back-up gemaakt.' : `Je laatste back-up is ${dagen} dagen oud.`}</strong>{' '}
            <span className="gedempt balk-meer">Bewaar je spellen en spelers veilig.</span>
          </p>
          <span className="rij">
            <button
              type="button"
              className="ok ok-amber"
              disabled={bezig}
              onClick={async () => {
                setBezig(true);
                try {
                  await handmatigeBackup();
                } finally {
                  setBezig(false);
                }
              }}
            >
              Back-up maken
            </button>
            <button
              type="button"
              className="ok ok-link"
              onClick={() => {
                localStorage.setItem(LATER_SLEUTEL, vandaag());
                setLater(true);
              }}
            >
              Later
            </button>
          </span>
        </div>
      )}
    </div>
  );
}
