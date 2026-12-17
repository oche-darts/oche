import { useEffect, useState } from 'react';
import { markeerGewijzigd } from '../kern/backupDienst';
import { bedenkBijnaam } from '../kern/bijnamen';
import { spreek } from '../kern/caller';
import { nieuwId } from '../kern/db';
import { maakNamenOpAchtergrond } from '../kern/naamStem';
import { benodigdeNamen, spreekNaam } from '../kern/omroepen';
import { db } from '../kern/systeem';
import type { Speler } from '../kern/typen';
import '../ui/pagina.css';

// Spelersprofielen (tab 4): naam, uitspraak voor de caller, bijnaam, archiveren.

export function Spelers() {
  const [spelers, setSpelers] = useState<Speler[]>([]);
  const [naam, setNaam] = useState('');
  const [bewerk, setBewerk] = useState<{ id: string; naam: string; uitspraak: string; bijnaam: string } | null>(null);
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
    maakNamenOpAchtergrond([n]);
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
    const uitspraak = bewerk.uitspraak.trim() || undefined;
    const bijnaam = bewerk.bijnaam.trim() || undefined;
    await db().spelers.update(bewerk.id, { naam: n, uitspraak, bijnaam });
    maakNamenOpAchtergrond(benodigdeNamen([{ naam: n, uitspraak, bijnaam }]));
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

  async function laatHoren(naam: string, uitspraak: string) {
    const g = await spreek([spreekNaam({ naam, uitspraak })]);
    if (g.bron === 'stil') setMelding('De caller staat uit of stil. Zet hem aan bij Instellingen.');
    else if (g.bron === 'browser') setMelding('Dit is de tijdelijke browserstem. Zodra Oche de stem Michael heeft geladen, klinkt de naam zoals in het spel.');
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
                <form className="profiel-form" onSubmit={hernoem} onKeyDown={(e) => e.key === 'Escape' && setBewerk(null)}>
                  <label className="label" htmlFor={`naam-${s.id}`}>
                    Naam
                    <input
                      id={`naam-${s.id}`}
                      className="veld"
                      maxLength={24}
                      autoFocus
                      value={bewerk.naam}
                      onChange={(e) => setBewerk({ ...bewerk, naam: e.target.value })}
                    />
                  </label>
                  <label className="label" htmlFor={`uitspraak-${s.id}`}>
                    Uitspraak voor de caller (schrijf het zoals het klinkt, bijv. "Bus" voor Bas)
                    <span className="rij">
                      <input
                        id={`uitspraak-${s.id}`}
                        className="veld"
                        maxLength={30}
                        placeholder={bewerk.naam}
                        value={bewerk.uitspraak}
                        onChange={(e) => setBewerk({ ...bewerk, uitspraak: e.target.value })}
                      />
                      <button
                        type="button"
                        className="knop"
                        onClick={() => void laatHoren(bewerk.naam, bewerk.uitspraak)}
                      >
                        Laat horen
                      </button>
                    </span>
                  </label>
                  <label className="label" htmlFor={`bijnaam-${s.id}`}>
                    Bijnaam (optioneel; de caller noemt hem bij de opkomst)
                    <span className="rij">
                      <input
                        id={`bijnaam-${s.id}`}
                        className="veld"
                        maxLength={30}
                        placeholder="The Quiet Storm"
                        value={bewerk.bijnaam}
                        onChange={(e) => setBewerk({ ...bewerk, bijnaam: e.target.value })}
                      />
                      <button
                        type="button"
                        className="knop"
                        onClick={() =>
                          setBewerk({ ...bewerk, bijnaam: bedenkBijnaam(bewerk.naam, Math.random, bewerk.bijnaam) })
                        }
                      >
                        Bedenk er een
                      </button>
                    </span>
                  </label>
                  <span className="rij">
                    <button type="submit" className="knop knop-hoofd">
                      Opslaan
                    </button>
                    <button type="button" className="knop" onClick={() => setBewerk(null)}>
                      Annuleren
                    </button>
                  </span>
                </form>
              ) : (
                <>
                  <span className="spelerlijst-naam">
                    {s.naam}
                    {s.bijnaam && <span className="gedempt"> · {s.bijnaam}</span>}
                  </span>
                  <span className="rij">
                    <button
                      type="button"
                      className="knop"
                      onClick={() => setBewerk({ id: s.id, naam: s.naam, uitspraak: s.uitspraak ?? '', bijnaam: s.bijnaam ?? '' })}
                    >
                      Profiel wijzigen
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
