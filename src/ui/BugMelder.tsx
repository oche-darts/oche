import { useEffect, useRef, useState } from 'react';
import { bewaarMelding, exporteerMeldingen, laatsteActies } from '../kern/meldingen';
import { meldingenDb } from '../kern/systeem';
import type { Melding } from '../kern/typen';
import './bugmelder.css';

// Bugmelder (ontwerp "Bugmelder"): links een ticket schrijven, rechts de bewaarde tickets met export voor Claude.

const SOORT_TEKST: Record<string, string> = { bug: 'Bug', idee: 'Idee', 'fout getal': 'Bug', scherm: 'Bug', crasht: 'Bug' };

function naarDataUrl(bestand: File): Promise<string> {
  return new Promise((ok, fout) => {
    const lezer = new FileReader();
    lezer.onload = () => ok(String(lezer.result));
    lezer.onerror = () => fout(lezer.error);
    lezer.readAsDataURL(bestand);
  });
}

export function BugMelder({ schermafbeelding, scherm, sluit }: { schermafbeelding?: string; scherm: string; sluit: (gelukt: boolean) => void }) {
  const venster = useRef<HTMLDialogElement>(null);
  const [tekst, setTekst] = useState('');
  const [soort, setSoort] = useState<'bug' | 'idee'>('bug');
  const [beeld, setBeeld] = useState<string | undefined>(schermafbeelding);
  const [tickets, setTickets] = useState<Melding[]>([]);
  const [bewaard, setBewaard] = useState(0);
  const [bericht, setBericht] = useState('');
  const [acties] = useState(laatsteActies);

  async function laad() {
    setTickets((await meldingenDb().meldingen.where('status').equals('open').sortBy('nummer')).reverse());
  }
  useEffect(() => {
    venster.current?.showModal();
    void laad();
  }, []);

  async function opslaan(e?: React.FormEvent) {
    e?.preventDefault();
    if (!tekst.trim()) return;
    await bewaarMelding({ tekst: tekst.trim(), soort, ernst: 'hinderlijk', wanneer: 'net nu', scherm, acties, schermafbeelding: beeld });
    window.dispatchEvent(new Event('oche-melding'));
    setTekst('');
    setBewaard(bewaard + 1);
    setBericht('Ticket bewaard op dit apparaat.');
    await laad();
  }

  async function exporteer() {
    try {
      const u = await exporteerMeldingen();
      await laad();
      setBericht(u.plek === 'map' ? `${u.aantal} tickets staan in ${u.naam} in je back-upmap. Voeg dat bestand toe aan de chat met Claude. De tickets staan niet meer in de lijst.` : `${u.aantal} tickets zijn gedownload als ${u.naam}. Voeg dat bestand toe aan de chat met Claude. De tickets staan niet meer in de lijst.`);
    } catch (e) {
      setBericht(`Exporteren lukte niet: ${(e as Error).message}`);
    }
  }

  async function eigenBeeld(bestand: File | undefined | null) {
    if (bestand && bestand.type.startsWith('image/')) setBeeld(await naarDataUrl(bestand));
  }

  const sluitEnMeld = () => sluit(bewaard > 0);

  return (
    <dialog
      ref={venster}
      className="bugmelder"
      aria-labelledby="bug-titel"
      onCancel={(e) => {
        e.preventDefault();
        sluitEnMeld();
      }}
      onPaste={(e) => void eigenBeeld(Array.from(e.clipboardData.files)[0])}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void eigenBeeld(e.dataTransfer.files[0]);
      }}
    >
      <header className="bm-kop">
        <h2 id="bug-titel" className="kop">
          <span className="bm-oche">Oche</span> Bugmelder
        </h2>
        <button type="button" className="ok" onClick={sluitEnMeld}>
          <span className="bm-lang">Terug naar wedstrijd</span>
          <span className="bm-kort">Sluit</span>
        </button>
      </header>
      <div className="bm-raster">
        <form className="os-kaart bm-form" onSubmit={opslaan}>
          <span className="os-label">Soort</span>
          <div className="bm-soort" role="group" aria-label="Soort">
            {(['bug', 'idee'] as const).map((s) => (
              <button key={s} type="button" className="bm-soort-knop kop" aria-pressed={soort === s} onClick={() => setSoort(s)}>
                {SOORT_TEKST[s]}
              </button>
            ))}
          </div>
          <label className="bm-veldlabel">
            <span className="os-label">Omschrijving</span>
            <textarea className="bm-tekst" autoFocus rows={4} maxLength={300} value={tekst} onChange={(e) => setTekst(e.target.value)} placeholder={soort === 'bug' ? 'Wat ging er mis?' : 'Wat zou je graag willen?'} onKeyDown={(e) => e.key === 'Enter' && (e.ctrlKey || e.metaKey) && void opslaan()} />
          </label>
          <span className="os-label">Schermafbeelding</span>
          <div className="bm-beeld">
            {beeld ? (
              <div className="bm-beeld-kolom">
                <img className="bm-miniatuur" src={beeld} alt="Schermafbeelding bij dit ticket" />
                <button type="button" className="ok" onClick={() => setBeeld(undefined)}>
                  Verwijder afbeelding
                </button>
              </div>
            ) : (
              <div className="bm-geen">Geen afbeelding</div>
            )}
            <div className="bm-beeld-kolom">
              <button type="button" className="ok bm-huidig" disabled={!schermafbeelding} onClick={() => setBeeld(schermafbeelding)}>
                Voeg huidig scherm toe
              </button>
              <small className="os-hint">Of plak of sleep een eigen afbeelding hierheen.</small>
            </div>
          </div>
          <div className="bm-voet">
            <button type="submit" className="ok ok-hoofd ok-groot" disabled={!tekst.trim()}>
              Bewaar ticket
            </button>
            <small className="os-hint">Bewaard op dit apparaat · Ctrl+Enter</small>
          </div>
        </form>

        <aside className="os-kaart bm-tickets" aria-label="Tickets">
          <div className="bm-tickets-kop">
            <h3 className="kop">Tickets</h3>
            <span className="os-hint">{tickets.length} bewaard</span>
          </div>
          <ul className="bm-lijst">
            {tickets.length === 0 && <li className="os-hint">Nog geen tickets.</li>}
            {tickets.map((t) => (
              <li key={t.id} className="bm-ticket">
                <span className="bm-ticket-kop">
                  <b className="kop">{t.soort === 'idee' ? 'Idee' : 'Bug'}</b>
                  <small>#{t.nummer} · {new Date(t.aangemaaktOp).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small>
                </span>
                <span>{t.tekst}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="ok bm-export" disabled={tickets.length === 0} onClick={() => void exporteer()}>
            Exporteer voor Claude ({tickets.length})
          </button>
          <small className="os-hint" role="status">{bericht || 'Tickets blijven op dit apparaat tot je ze exporteert; daarna verdwijnen ze uit de lijst.'}</small>
          <a className="os-hint" href="#/meldingen" onClick={sluitEnMeld}>Alle meldingen bekijken</a>
        </aside>
      </div>
    </dialog>
  );
}
