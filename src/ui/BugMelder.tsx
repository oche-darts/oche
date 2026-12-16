import { useEffect, useRef, useState } from 'react';
import { bewaarMelding, laatsteActies } from '../kern/meldingen';
import type { Melding } from '../kern/typen';
import './bugmelder.css';

const SOORTEN: Melding['soort'][] = ['fout getal', 'scherm', 'crasht', 'idee'];
const SOORT_TEKST: Record<Melding['soort'], string> = {
  'fout getal': 'Fout getal',
  scherm: 'Scherm ziet er raar uit',
  crasht: 'Crasht',
  idee: 'Idee',
};
const ERNST: Melding['ernst'][] = ['blokkeert', 'hinderlijk', 'klein'];
const ERNST_TEKST: Record<Melding['ernst'], string> = { blokkeert: 'Blokkeert spelen', hinderlijk: 'Hinderlijk', klein: 'Klein' };
const WANNEER: Melding['wanneer'][] = ['net nu', 'al vaker'];

export function BugMelder({ schermafbeelding, scherm, sluit }: { schermafbeelding?: string; scherm: string; sluit: (gelukt: boolean) => void }) {
  const venster = useRef<HTMLDialogElement>(null);
  const [tekst, setTekst] = useState('');
  const [soort, setSoort] = useState<Melding['soort']>('fout getal');
  const [ernst, setErnst] = useState<Melding['ernst']>('hinderlijk');
  const [wanneer, setWanneer] = useState<Melding['wanneer']>('net nu');
  const [acties] = useState(laatsteActies);

  useEffect(() => {
    venster.current?.showModal();
  }, []);

  async function opslaan(e: React.FormEvent) {
    e.preventDefault();
    if (!tekst.trim()) return;
    await bewaarMelding({ tekst: tekst.trim(), soort, ernst, wanneer, scherm, acties, schermafbeelding });
    window.dispatchEvent(new Event('oche-melding'));
    sluit(true);
  }

  return (
    <dialog ref={venster} className="bugmelder" aria-labelledby="bug-titel" onCancel={() => sluit(false)}>
      <form onSubmit={opslaan} className="bugmelder-form">
        <h2 id="bug-titel" className="kop">
          Bug melden
        </h2>
        <label className="label">
          Wat ging er mis?
          <input className="veld" autoFocus value={tekst} onChange={(e) => setTekst(e.target.value)} maxLength={300} />
        </label>
        <Keuzes titel="Soort" opties={SOORTEN} tekst={SOORT_TEKST} waarde={soort} zet={setSoort} />
        <Keuzes titel="Ernst" opties={ERNST} tekst={ERNST_TEKST} waarde={ernst} zet={setErnst} />
        <Keuzes
          titel="Wanneer"
          opties={WANNEER}
          tekst={{ 'net nu': 'Net nu', 'al vaker': 'Al vaker' }}
          waarde={wanneer}
          zet={setWanneer}
        />
        <p className="gedempt bugmelder-klein">
          {schermafbeelding ? 'Er is een schermafbeelding gemaakt.' : 'Er kon geen schermafbeelding worden gemaakt.'} Oche
          noteert ook het scherm ({scherm}) en {acties.length === 1 ? 'je laatste actie' : `je laatste ${acties.length} acties`}.
        </p>
        <div className="rij">
          <button type="submit" className="knop knop-hoofd" disabled={!tekst.trim()}>
            Opslaan (Enter)
          </button>
          <button type="button" className="knop" onClick={() => sluit(false)}>
            Annuleren (Esc)
          </button>
        </div>
      </form>
    </dialog>
  );
}

function Keuzes<T extends string>({
  titel, opties, tekst, waarde, zet,
}: { titel: string; opties: T[]; tekst: Record<T, string>; waarde: T; zet: (w: T) => void }) {
  return (
    <fieldset className="keuzes">
      <legend>{titel}</legend>
      {opties.map((o) => (
        <label key={o} className="keuze">
          <input type="radio" name={titel} value={o} checked={waarde === o} onChange={() => zet(o)} />
          <span>{tekst[o]}</span>
        </label>
      ))}
    </fieldset>
  );
}
