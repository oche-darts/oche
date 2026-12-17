import { useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { backupAlsGewijzigd } from '../kern/backupDienst';
import { Oche } from '../oche/Oche';
import { IcoVernieuw } from './iconen';
import { VERSIE } from '../version';
import './stijl.css';

/** Meldt een nieuwe versie in een pop-up; één klik laadt hem, Later sluit hem tot het volgende bezoek (ontwerp "Meldingen op het startscherm"). */
export function UpdateMelding() {
  const [later, setLater] = useState(false);
  const {
    needRefresh: [nieuw],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registratie) {
      // Kijk elk uur of er een nieuwe versie is, zolang Oche openstaat.
      if (registratie) setInterval(() => void registratie.update(), 60 * 60 * 1000);
    },
  });
  if (!nieuw || later) return null;
  return (
    <div className="os-pop" role="dialog" aria-modal="true" aria-labelledby="update-titel">
      <div className="os-pop-kaart os-pop-versie">
        <span className="os-pop-oche">
          <Oche uitdrukking="blij" />
        </span>
        <h2 className="kop" id="update-titel">
          Nieuwe versie klaar
        </h2>
        <p>Er is een nieuwe versie van Oche (nu {VERSIE}). Eén klik en je zit erin; je spellen en spelers blijven bewaard.</p>
        <div className="os-pop-knoppen">
          <button
            type="button"
            className="ok ok-hoofd"
            autoFocus
            onClick={async () => {
              await backupAlsGewijzigd();
              await updateServiceWorker(true);
            }}
          >
            <IcoVernieuw /> Nu laden
          </button>
          <button type="button" className="ok" onClick={() => setLater(true)}>
            Later
          </button>
        </div>
      </div>
    </div>
  );
}
