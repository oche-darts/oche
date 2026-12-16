import { useEffect, useState } from 'react';
import { markeerGewijzigd } from '../kern/backupDienst';
import { nieuwId } from '../kern/db';
import { db } from '../kern/systeem';
import type { Speler } from '../kern/typen';
import '../ui/pagina.css';

// Spelersprofielen (tab 4). In stap 2 alleen naam, hernoemen en archiveren.

export function Spelers() {
  const [spelers, setSpelers] = useState<Speler[]>([]);
  const [naam, setNaam] = useState('');
  const [bewerk, setBewerk] = useState<{ id: string; naam: string } | null>(null);
  const [melding, setMelding] = useState('');
  const [toonArchief, setToonArchief] = useState(false);

  async function laad() {
    const alle = await db().spelers.toArray();
    setSpelers(alle.sort((a, b) => a.naam.localeCompare(b.naam, 'nl')));
  }
  useEffect(() => {
    void laad();
  }, []);

  function bestaat(n: string, behalve?: string) {
    return spelers.some((s) => s.id !== behalve && s.naam.trim().toLowerCase() === n.trim().toLowerCase());
  }

  async function voegToe(e: React.FormEvent) {
    e.preventDefault();
    const n = naam.trim();
    if (!n) return;
    if (bestaat(n)) {
      setMelding(`Er is al een speler die ${n} heet.`);
      return;
    }
    await db().spelers.add({
      id: nieuwId(),
      naam: n,
      invoerX01: 'beurt',
      status: 'actief',
      gamification: true,
      aangemaaktOp: new Date().toISOString(),
    });
    void markeerGewijzigd();
    setNaam('');
    setMelding(`${n} is toegevoegd.`);
    await laad();
  }

  async function hernoem(e: React.FormEvent) {
    e.preventDefault();
    if (!bewerk) return;
    const n = bewerk.naam.trim();
    if (!n) return;
    if (bestaat(n, bewerk.id)) {
      setMelding(`Er is al een speler die ${n} heet.`);
      return;
    }
    await db().spelers.update(bewerk.id, { naam: n });
    void markeerGewijzigd();
    setBewerk(null);
    setMelding('');
    await laad();
  }

  async function zetStatus(s: Speler, status: Speler['status']) {
    await db().spelers.update(s.id, { status });
    void markeerGewijzigd();
    setMelding(status === 'gearchiveerd' ? `${s.naam} staat nu in het archief.` : `${s.naam} is weer actief.`);
    await laad();
  }

  const actief = spelers.filter((s) => s.status === 'actief');
  const archief = spelers.filter((s) => s.status === 'gearchiveerd');

  return (
    <main className="pagina">
      <a className="pagina-terug" href="#/">
        ← Terug naar start
      </a>
      <h1 className="kop pagina-titel">Spelers</h1>
      {melding && (
        <p className="balk balk-blauw" role="status">
          {melding}
        </p>
      )}

      <section className="blok">
        <h2 className="kop">Nieuwe speler</h2>
        <form className="rij" onSubmit={voegToe}>
          <label className="verborgen" htmlFor="nieuwe-naam">
            Naam
          </label>
          <input
            id="nieuwe-naam"
            className="veld"
            placeholder="Naam"
            maxLength={24}
            autoComplete="off"
            value={naam}
            onChange={(e) => setNaam(e.target.value)}
          />
          <button type="submit" className="knop" disabled={!naam.trim()}>
            Toevoegen
          </button>
        </form>
      </section>

      <section className="blok">
        <h2 className="kop">Actief ({actief.length})</h2>
        {actief.length === 0 && <p className="gedempt">Nog geen spelers. Voeg er hierboven een toe.</p>}
        <ul className="spelerlijst">
          {actief.map((s) => (
            <li key={s.id}>
              {bewerk?.id === s.id ? (
                <form className="rij" onSubmit={hernoem}>
                  <label className="verborgen" htmlFor={`naam-${s.id}`}>
                    Nieuwe naam voor {s.naam}
                  </label>
                  <input
                    id={`naam-${s.id}`}
                    className="veld"
                    maxLength={24}
                    autoFocus
                    value={bewerk.naam}
                    onChange={(e) => setBewerk({ id: s.id, naam: e.target.value })}
                    onKeyDown={(e) => e.key === 'Escape' && setBewerk(null)}
                  />
                  <button type="submit" className="knop">
                    Opslaan
                  </button>
                  <button type="button" className="knop" onClick={() => setBewerk(null)}>
                    Annuleren
                  </button>
                </form>
              ) : (
                <>
                  <span className="spelerlijst-naam">{s.naam}</span>
                  <span className="rij">
                    <button type="button" className="knop" onClick={() => setBewerk({ id: s.id, naam: s.naam })}>
                      Naam wijzigen
                    </button>
                    <button type="button" className="knop" onClick={() => zetStatus(s, 'gearchiveerd')}>
                      Archiveren
                    </button>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      {archief.length > 0 && (
        <section className="blok">
          <h2 className="kop">Archief ({archief.length})</h2>
          <p className="gedempt">Gearchiveerde spelers en hun spellen blijven bewaard, maar staan niet in de spelerskeuze.</p>
          <button type="button" className="knop" onClick={() => setToonArchief(!toonArchief)}>
            {toonArchief ? 'Archief verbergen' : 'Archief tonen'}
          </button>
          {toonArchief && (
            <ul className="spelerlijst">
              {archief.map((s) => (
                <li key={s.id}>
                  <span className="spelerlijst-naam gedempt">{s.naam}</span>
                  <button type="button" className="knop" onClick={() => zetStatus(s, 'actief')}>
                    Weer actief maken
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
