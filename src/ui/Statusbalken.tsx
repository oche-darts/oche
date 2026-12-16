import { useEffect, useState } from 'react';
import { staMapToe, volgStatus, type BackupStatus } from '../kern/backupDienst';
import { modus } from '../kern/systeem';

/** Meldingen bovenaan het startscherm: testmodus en alles wat met back-ups misgaat. */
export function Statusbalken() {
  const [s, setS] = useState<BackupStatus | null>(null);
  useEffect(() => volgStatus(setS), []);
  if (!s) return null;
  return (
    <div className="statusbalken" role="status">
      {modus() === 'test' && (
        <div className="balk balk-blauw">
          <p>
            <strong>Testmodus.</strong> Je werkt met Test Bas en Test Din. Je echte gegevens blijven onaangeroerd.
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
      {s.herinnering && !s.laatsteFout && (
        <div className="balk balk-amber">
          <p>Er is al 7 dagen geen back-up gemaakt.</p>
          <a className="knop" href="#/instellingen">
            Maak een back-up
          </a>
        </div>
      )}
    </div>
  );
}
