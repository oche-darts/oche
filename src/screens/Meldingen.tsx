import { useEffect, useState } from 'react';
import { exporteerMeldingen, zetStatus } from '../kern/meldingen';
import { meldingenDb } from '../kern/systeem';
import type { Melding } from '../kern/typen';
import '../ui/pagina.css';

export function Meldingen({ meldBug }: { meldBug: () => void }) {
  const [meldingen, setMeldingen] = useState<Melding[]>([]);
  const [alles, setAlles] = useState(false);
  const [bericht, setBericht] = useState('');

  async function laad() {
    setMeldingen((await meldingenDb().meldingen.orderBy('nummer').reverse().toArray()) as Melding[]);
  }
  useEffect(() => {
    void laad();
    window.addEventListener('oche-melding', laad);
    return () => window.removeEventListener('oche-melding', laad);
  }, []);

  const zichtbaar = alles ? meldingen : meldingen.filter((m) => m.status === 'open');
  const aantalOpen = meldingen.filter((m) => m.status === 'open').length;

  async function exporteer() {
    try {
      const u = await exporteerMeldingen();
      await laad();
      setBericht(
        u.plek === 'map'
          ? `${u.aantal} meldingen staan in ${u.naam} in je back-upmap. Voeg dat bestand toe aan de chat met Claude.`
          : `${u.aantal} meldingen zijn gedownload als ${u.naam}. Voeg dat bestand toe aan de chat met Claude.`,
      );
    } catch (e) {
      setBericht(`Exporteren lukte niet: ${(e as Error).message}`);
    }
  }

  return (
    <main className="pagina">
      <a className="pagina-terug" href="#/">
        ← Terug naar start
      </a>
      <h1 className="kop pagina-titel">Mijn meldingen</h1>
      <p className="pagina-uitleg">
        Zie je iets dat niet klopt, druk dan op Ctrl+B. Exporteer de open meldingen één keer per week, of meteen als iets
        het spelen blokkeert. Na een gelukte export verdwijnen ze uit deze lijst.
      </p>
      <div className="rij">
        <button type="button" className="knop knop-hoofd" disabled={aantalOpen === 0} onClick={exporteer}>
          Exporteer voor Claude ({aantalOpen})
        </button>
        <button type="button" className="knop" onClick={meldBug}>
          Bug melden
        </button>
        <label className="rij gedempt">
          <input type="checkbox" checked={alles} onChange={(e) => setAlles(e.target.checked)} /> Ook opgeloste en geëxporteerde tonen
        </label>
      </div>
      {bericht && (
        <p className="balk balk-blauw" role="status">
          {bericht}
        </p>
      )}
      {zichtbaar.length === 0 && <p className="gedempt">Geen {alles ? '' : 'open '}meldingen.</p>}
      {zichtbaar.map((m) => (
        <article key={m.id} className="blok">
          <div className="rij" style={{ justifyContent: 'space-between' }}>
            <h2 className="kop">
              #{m.nummer} · {m.soort}
            </h2>
            <span className="gedempt">
              {new Date(m.aangemaaktOp).toLocaleString('nl-NL', { dateStyle: 'medium', timeStyle: 'short' })} · {m.ernst}
              · {m.status === 'open' ? 'open' : m.status === 'geëxporteerd' ? 'geëxporteerd' : `opgelost in ${m.opgelostIn}`}
            </span>
          </div>
          <p>{m.tekst}</p>
          <p className="gedempt">
            Scherm {m.scherm} · versie {m.versie} · {m.wanneer}
          </p>
          {m.schermafbeelding && (
            <img
              src={m.schermafbeelding}
              alt={`Schermafbeelding bij melding ${m.nummer}`}
              style={{ maxWidth: '100%', maxHeight: 220, objectFit: 'contain', alignSelf: 'flex-start', borderRadius: 6 }}
            />
          )}
          <div className="rij">
            <button
              type="button"
              className="knop"
              onClick={async () => {
                await zetStatus(m.id, m.status === 'open' ? 'opgelost' : 'open');
                await laad();
              }}
            >
              {m.status === 'open' ? 'Zet op opgelost' : 'Weer openzetten'}
            </button>
          </div>
        </article>
      ))}
    </main>
  );
}
