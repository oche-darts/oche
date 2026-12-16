import { useEffect, useState } from 'react';
import { nieuwId } from '../kern/db';
import { actieveSpelers, LAATSTE_X01, maakSpel, type SpelDeelnemer } from '../kern/spel';
import { db } from '../kern/systeem';
import type { Speler } from '../kern/typen';
import { REGEL_NAMEN, STANDAARD_X01, type Regel, type X01Instellingen } from '../kern/x01';
import '../ui/pagina.css';

// Spel kiezen (tab 3, Spelverloop stap 1). In stap 2: één X01-leg voor 1 of 2 spelers.

const MAX_SPELERS = 2;
const STARTSCORES = [301, 501, 701];

export function NieuwSpel() {
  const [spelers, setSpelers] = useState<Speler[]>([]);
  const [gekozen, setGekozen] = useState<SpelDeelnemer[]>([]);
  const [gastNaam, setGastNaam] = useState('');
  const [inst, setInst] = useState<X01Instellingen>(STANDAARD_X01);
  const [eigen, setEigen] = useState('');
  const [melding, setMelding] = useState('');
  const [bezig, setBezig] = useState(false);

  useEffect(() => {
    void (async () => {
      const actief = await actieveSpelers();
      setSpelers(actief);
      const laatste = (await db().instellingen.get(LAATSTE_X01))?.waarde as
        | { inst: X01Instellingen; deelnemers: SpelDeelnemer[] }
        | undefined;
      if (laatste) {
        setInst(laatste.inst);
        if (!STARTSCORES.includes(laatste.inst.start)) setEigen(String(laatste.inst.start));
        // Vorige spelers opnieuw kiezen, als ze nog actief zijn; gasten niet.
        setGekozen(laatste.deelnemers.filter((d) => d.soort === 'speler' && actief.some((s) => s.id === d.id)));
      }
    })();
  }, []);

  function wissel(s: Speler) {
    if (gekozen.some((g) => g.id === s.id)) {
      setGekozen(gekozen.filter((g) => g.id !== s.id));
      return;
    }
    if (gekozen.length >= MAX_SPELERS) {
      setMelding(`In deze versie spelen maximaal ${MAX_SPELERS} spelers. Haal eerst iemand weg.`);
      return;
    }
    setMelding('');
    setGekozen([...gekozen, { id: s.id, naam: s.naam, soort: 'speler' }]);
  }

  function voegGastToe(e: React.FormEvent) {
    e.preventDefault();
    const n = gastNaam.trim();
    if (!n) return;
    if (gekozen.length >= MAX_SPELERS) {
      setMelding(`In deze versie spelen maximaal ${MAX_SPELERS} spelers. Haal eerst iemand weg.`);
      return;
    }
    setGekozen([...gekozen, { id: `gast-${nieuwId()}`, naam: n, soort: 'gast' }]);
    setGastNaam('');
    setMelding('');
  }

  const startscore = eigen ? Number(eigen) : inst.start;
  const eigenFout = eigen !== '' && (!Number.isInteger(startscore) || startscore < 2 || startscore > 9999);

  async function start() {
    if (gekozen.length === 0 || eigenFout || bezig) return;
    setBezig(true);
    const id = await maakSpel({ ...inst, start: startscore }, gekozen);
    window.location.hash = `#/spel/${id}`;
  }

  function Regels({ wat }: { wat: 'in' | 'uit' }) {
    return (
      <fieldset className="keuzes">
        <legend>{wat === 'in' ? 'Ingooien' : 'Uitgooien'}</legend>
        {(['straight', 'double', 'master'] as Regel[]).map((r) => (
          <label key={r} className="keuze">
            <input type="radio" name={wat} checked={inst[wat] === r} onChange={() => setInst({ ...inst, [wat]: r })} />
            <span>{REGEL_NAMEN[r]}</span>
          </label>
        ))}
      </fieldset>
    );
  }

  return (
    <main className="pagina">
      <a className="pagina-terug" href="#/">
        ← Terug naar start
      </a>
      <h1 className="kop pagina-titel">Nieuw spel</h1>
      <p className="pagina-uitleg">X01, één leg. Wedstrijden met meer legs en sets komen in een volgende versie.</p>
      {melding && (
        <p className="balk balk-amber" role="status">
          {melding}
        </p>
      )}

      <section className="blok">
        <h2 className="kop">Spelers</h2>
        {spelers.length === 0 ? (
          <p className="gedempt">
            Nog geen spelers. <a href="#/spelers">Maak een speler aan</a> of speel hieronder als gast.
          </p>
        ) : (
          <div className="keuzes" role="group" aria-label="Kies 1 of 2 spelers">
            {spelers.map((s) => (
              <label key={s.id} className="keuze">
                <input type="checkbox" checked={gekozen.some((g) => g.id === s.id)} onChange={() => wissel(s)} />
                <span>{s.naam}</span>
              </label>
            ))}
          </div>
        )}
        <form className="rij" onSubmit={voegGastToe}>
          <label className="verborgen" htmlFor="gast">
            Naam van een gast
          </label>
          <input
            id="gast"
            className="veld"
            placeholder="Gast (wordt niet bewaard)"
            maxLength={24}
            autoComplete="off"
            value={gastNaam}
            onChange={(e) => setGastNaam(e.target.value)}
          />
          <button type="submit" className="knop" disabled={!gastNaam.trim()}>
            Gast toevoegen
          </button>
        </form>
        {gekozen.length > 0 && (
          <>
            <p className="gedempt">Volgorde: wie bovenaan staat, begint.</p>
            <ol className="lijst">
              {gekozen.map((g, i) => (
                <li key={g.id}>
                  <span className="rij">
                    <strong>{g.naam}</strong>
                    {g.soort === 'gast' && <span className="gedempt">gast</span>}
                    {i === 0 && <span className="gedempt">begint</span>}
                    <button
                      type="button"
                      className="knop"
                      onClick={() => setGekozen(gekozen.filter((x) => x.id !== g.id))}
                      aria-label={`${g.naam} weghalen`}
                    >
                      Weghalen
                    </button>
                  </span>
                </li>
              ))}
            </ol>
            {gekozen.length === 2 && (
              <button type="button" className="knop" onClick={() => setGekozen([...gekozen].reverse())}>
                Volgorde omdraaien
              </button>
            )}
          </>
        )}
      </section>

      <section className="blok">
        <h2 className="kop">Regels</h2>
        <fieldset className="keuzes">
          <legend>Startscore</legend>
          {STARTSCORES.map((s) => (
            <label key={s} className="keuze">
              <input
                type="radio"
                name="start"
                checked={!eigen && inst.start === s}
                onChange={() => {
                  setEigen('');
                  setInst({ ...inst, start: s });
                }}
              />
              <span>{s}</span>
            </label>
          ))}
          <label className="label">
            <span className="verborgen">Eigen startscore</span>
            <input
              className="veld"
              inputMode="numeric"
              placeholder="Eigen"
              size={6}
              value={eigen}
              onChange={(e) => setEigen(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
          </label>
        </fieldset>
        {eigenFout && <p className="gedempt">Kies een startscore van 2 tot en met 9999.</p>}
        <Regels wat="in" />
        <Regels wat="uit" />
      </section>

      <button
        type="button"
        className="knop knop-hoofd kop start-spel"
        disabled={gekozen.length === 0 || eigenFout || bezig}
        onClick={start}
      >
        Start {startscore}
      </button>
    </main>
  );
}
