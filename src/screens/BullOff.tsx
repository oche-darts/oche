import { useEffect, useState } from 'react';
import { onderlingeStand, zetBeginner } from '../kern/bulloff';
import { laadSpel, type Spel } from '../kern/spel';
import { beginnerVan, nodig, vormTekst } from '../kern/wedstrijd';
import { eenheidKleuren } from '../kern/kleuren';
import '../ui/stijl.css';
import './bulloff.css';

/** Bull-off (ontwerp 11, route Duel): tik op de speler die het dichtst bij de bull zat; die begint leg 1 en daarna wisselt de beginner. */
export function BullOff({ id }: { id: string }) {
  const [spel, setSpel] = useState<Spel | null | undefined>(undefined);
  const [keuze, setKeuze] = useState<number | null>(null);
  const [stand, setStand] = useState<Record<string, { won: number; van: number }>>({});

  useEffect(() => {
    void laadSpel(id).then(async (s) => {
      setSpel(s ?? null);
      if (!s) return;
      const profielen = s.eenheden.filter((e) => !e.team && s.deelnemers[e.leden[0]].soort === 'speler').map((e) => e.id);
      if (profielen.length >= 2 && profielen.length === s.eenheden.length) setStand(await onderlingeStand(profielen));
    });
  }, [id]);

  if (spel === undefined) return null;
  if (spel === null) return <main className="pagina"><h1 className="kop">Dit spel bestaat niet</h1><a href="#/">Terug naar start</a></main>;

  const n = spel.eenheden.length;
  const kleuren = eenheidKleuren(spel.eenheden, spel.deelnemers);
  const heeftStand = Object.keys(stand).length === n && n >= 2;

  async function start(zonder = false) {
    if (!zonder && keuze === null) return;
    if (!zonder) {
      const profielen = spel!.eenheden.filter((e) => !e.team && spel!.deelnemers[e.leden[0]].soort === 'speler').map((e) => e.id);
      const bulloff = profielen.length === n && keuze !== null ? { deelnemers: profielen, winnaar: spel!.eenheden[keuze].id } : undefined;
      await zetBeginner(id, keuze!, bulloff);
    }
    window.location.hash = `#/spel/${id}`;
  }

  // Het schema van beginners: één regel met chips, "Leg 1 Bas · Leg 2 Tim …".
  const aantalLegs = spel.vorm.sets ? 2 * nodig(spel.vorm.formaat, spel.vorm.legs) - 1 : Math.min(2 * nodig(spel.vorm.formaat, spel.vorm.legs) - 1, 9);
  const schema = Array.from({ length: Math.max(1, Math.min(aantalLegs, 9)) }, (_, i) => (keuze === null ? null : beginnerVan(keuze, n, 1, i + 1)));

  const opToets = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') void start();
    else if (/^[1-8]$/.test(e.key) && Number(e.key) <= n) setKeuze(Number(e.key) - 1);
  };

  return (
    <main className="bo" onKeyDown={opToets} tabIndex={-1} ref={(el) => el?.focus()}>
      <header className="bo-kop">
        <div>
          <p className="os-label">Stap 2 van 3 · {vormTekst(spel.vorm)}</p>
          <h1 className="kop bo-titel">Wie zat het dichtst bij de bull?</h1>
          <p className="os-sub">Iedereen gooit één pijl op de bull. Wie het dichtst zat, begint leg 1; daarna wisselt de beginner.</p>
          {heeftStand && n === 2 && (
            <p className="bo-onderling">
              {spel.eenheden[0].naam} {stand[spel.eenheden[0].id].won} – {stand[spel.eenheden[1].id].won} {spel.eenheden[1].naam} <span>onderlinge bull-offs</span>
            </p>
          )}
        </div>
        <svg className="bo-bord" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="56" fill="#0b0f1a" stroke="#2a3550" strokeWidth="3" />
          <circle cx="60" cy="60" r="36" fill="none" stroke="#2a3550" strokeWidth="10" />
          <circle cx="60" cy="60" r="14" fill="#2f9e5b" />
          <circle cx="60" cy="60" r="6" fill="#ff5a5a" className="bo-bull" />
        </svg>
      </header>

      <ul className={`bo-kaarten ${n >= 5 ? 'bo-twee' : ''}`} style={{ ['--aantal' as string]: n }}>
        {spel.eenheden.map((e, i) => (
          <li key={e.id}>
            <button
              type="button"
              className={`bo-kaart ${keuze === i ? 'bo-kaart-aan' : keuze !== null ? 'bo-kaart-uit' : ''}`}
              style={{ ['--kleur' as string]: kleuren[i] }}
              aria-pressed={keuze === i}
              onClick={() => setKeuze(i)}
            >
              <span className="bo-nr cijfer">{i + 1}</span>
              <span className="kop bo-naam">{e.naam}</span>
              {heeftStand && <span className="bo-won">Won {stand[e.id].won} van {stand[e.id].van}</span>}
              {keuze === i && <span className="bo-begint kop">Begint leg 1</span>}
            </button>
          </li>
        ))}
      </ul>

      <ol className="bo-schema" aria-label="Schema van beginners">
        {schema.map((b, i) => (
          <li key={i} className="bo-chip" style={{ ['--kleur' as string]: b === null ? '#3a4560' : kleuren[b] }}>
            <small>Leg {i + 1}</small>
            <b>{b === null ? '?' : spel.eenheden[b].naam}</b>
          </li>
        ))}
      </ol>

      <footer className="bo-voet">
        <button type="button" className="ok ok-hoofd ok-groot" disabled={keuze === null} onClick={() => void start()}>
          Start {keuze !== null ? `· ${spel.eenheden[keuze].naam} begint` : ''}
        </button>
        {keuze !== null && (
          <button type="button" className="knop" onClick={() => setKeuze(null)}>
            Andere kiezen
          </button>
        )}
        <button type="button" className="bo-zonder" onClick={() => void start(true)}>
          Zonder bull-off beginnen
        </button>
        <p className="bo-hint">Tik op een speler of toets 1{n > 1 ? ` tot ${n}` : ''} · Enter = start</p>
      </footer>
    </main>
  );
}
