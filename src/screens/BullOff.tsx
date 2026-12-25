import { useEffect, useState } from 'react';
import { onderlingeStand, zetBeginner } from '../kern/bulloff';
import { laadSpel, type Spel } from '../kern/spel';
import { beginnerVan, nodig, vormTekst } from '../kern/wedstrijd';
import { eenheidKleuren } from '../kern/kleuren';
import { Dartbord } from '../ui/Dartbord';
import { Oche } from '../oche/Oche';
import '../ui/stijl.css';
import './bulloff.css';

/** Bull-off (ontwerp "Bull-off · afgewerkt"): tik op de speler die het dichtst bij de bull zat; die begint leg 1 en daarna wisselt de beginner. */
export function BullOff({ id }: { id: string }) {
  const [spel, setSpel] = useState<Spel | null | undefined>(undefined);
  const [keuze, setKeuze] = useState<number | null>(null);
  const [toetsen, setToetsen] = useState(false);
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
  const veel = n >= 5;

  async function start(zonder = false) {
    if (!zonder && keuze === null) return;
    if (!zonder) {
      const profielen = spel!.eenheden.filter((e) => !e.team && spel!.deelnemers[e.leden[0]].soort === 'speler').map((e) => e.id);
      const bulloff = profielen.length === n && keuze !== null ? { deelnemers: profielen, winnaar: spel!.eenheden[keuze].id } : undefined;
      await zetBeginner(id, keuze!, bulloff);
    }
    window.location.hash = `#/spel/${id}`;
  }

  // Het schema van beginners: wie begint welke leg.
  const aantalLegs = spel.vorm.sets ? 2 * nodig(spel.vorm.formaat, spel.vorm.legs) - 1 : Math.min(2 * nodig(spel.vorm.formaat, spel.vorm.legs) - 1, 9);
  const schema = Array.from({ length: Math.max(1, Math.min(aantalLegs, 9)) }, (_, i) => (keuze === null ? null : beginnerVan(keuze, n, 1, i + 1)));
  const daarna = schema.slice(1).map((b, i) => `Leg ${i + 2} ${b === null ? '' : spel.eenheden[b].naam}`);

  const opToets = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') void start();
    else if (e.key === 'Backspace' && keuze !== null) setKeuze(null);
    else if (e.key === '?') setToetsen((t) => !t);
    else if (e.key === 'Escape') setToetsen(false);
    else if (/^[1-8]$/.test(e.key) && Number(e.key) <= n) setKeuze(Number(e.key) - 1);
  };

  const duel = heeftStand && n === 2;
  const koptekst = keuze === null ? 'Wie zat het dichtst bij de bull?' : `${spel.eenheden[keuze].naam} begint leg 1`;
  const uitleg = n === 2 ? 'Gooi allebei één pijl op de bull. Wie het dichtst zat, begint leg 1; daarna wisselt de beginner elke leg.' : `Gooi allemaal één pijl op de bull. Wie het dichtst zat, begint leg 1; daarna begint de volgende speler in de volgorde.`;
  const oche = keuze === null ? 'Kies de speler die het dichtst bij de bull zat.' : `${spel.eenheden[keuze].naam} begint. Succes!`;

  return (
    <main className="bo" onKeyDown={opToets} tabIndex={-1} ref={(el) => el?.focus()}>
      <div className="bo-balk">
        <a className="bo-terug" href="#/nieuw/x01">
          ‹ <span className="bo-terug-lang">Terug naar </span>instellingen
        </a>
        <span className="bo-vorm">
          <span className="bo-vorm-in kop">{spel.inst.start} · {vormTekst(spel.vorm)}{!spel.vorm.sets && spel.vorm.legs > 1 ? ' legs' : ''}</span>
        </span>
        <span className="bo-stap">
          Stap 2 van 3
          <span className="bo-stappen" aria-hidden="true">
            <i style={{ background: '#4C8DFF' }} />
            <i style={{ background: '#FFB020' }} />
            <i />
          </span>
        </span>
      </div>

      <header className="bo-kop">
        <span className="bo-oche-mob">
          <Oche uitdrukking="blij" className="bo-oche-fig" />
        </span>
        <div className="bo-kop-tekst">
          <h1 className="kop bo-titel">{koptekst}</h1>
          {keuze === null ? (
            <p className="bo-uitleg">{uitleg}</p>
          ) : (
            <>
              <p className="bo-daarna-tel">Daarna: {daarna.join(' · ')}</p>
              <div className="bo-daarna">
                <span>Daarna wisselt de beginner:</span>
                <ol className="bo-schema" aria-label="Schema van beginners">
                  {schema.map((b, i) => (
                    <li key={i} style={{ ['--kleur' as string]: b === null ? '#3a4560' : kleuren[b] }}>
                      <b className="kop">Leg {i + 1} · {b === null ? '?' : spel.eenheden[b].naam}</b>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          )}
        </div>
        <div className="bo-onderling">
          <Dartbord grootte={92} />
          {duel && (
            <div>
              <span className="bo-onderling-kop kop">Bull-off onderling</span>
              <b className="cijfer">
                {spel.eenheden[0].naam} {stand[spel.eenheden[0].id].won} – {stand[spel.eenheden[1].id].won} {spel.eenheden[1].naam}
              </b>
              <small>{stand[spel.eenheden[0].id].van} keer gegooid</small>
            </div>
          )}
        </div>
      </header>

      <ul className={`bo-kaarten ${veel ? 'bo-twee' : ''}`} style={{ ['--aantal' as string]: n }}>
        {spel.eenheden.map((e, i) => {
          const aan = keuze === i;
          const uit = keuze !== null && !aan;
          const volgorde = schema.findIndex((b) => b === i);
          return (
            <li key={e.id} className={aan ? 'bo-li-aan' : uit ? 'bo-li-uit' : ''}>
              <div className={`bo-kaart ${aan ? 'bo-kaart-aan' : ''} ${uit ? 'bo-kaart-uit' : ''}`} style={{ ['--kleur' as string]: kleuren[i] }}>
                <svg className="bo-bordje" viewBox="0 0 400 400" aria-hidden="true">
                  <circle cx="200" cy="200" r="190" fill="none" stroke="#fff" strokeWidth="3" />
                  <circle cx="200" cy="200" r="160" fill="none" stroke="#fff" strokeWidth="12" />
                  <circle cx="200" cy="200" r="100" fill="none" stroke="#fff" strokeWidth="10" />
                  <circle cx="200" cy="200" r="28" fill="none" stroke="#fff" strokeWidth="3" />
                  <circle cx="200" cy="200" r="11" fill="#fff" />
                </svg>
                <span className="bo-streep" />
                {aan && <span className="bo-hoek kop">Begint</span>}
                <span className="bo-toets">
                  <span className="bo-nr cijfer">{i + 1}</span>
                  <small>toets</small>
                </span>
                <span className="kop bo-naam">{e.naam}</span>
                {heeftStand ? (
                  <span className="bo-won">
                    <span className="bo-won-lang">
                      Won <b>{stand[e.id].won}</b> van {stand[e.id].van} bull-offs onderling
                    </span>
                    <span className="bo-won-kort">Won {stand[e.id].won} van {stand[e.id].van}</span>
                  </span>
                ) : (
                  <span className="bo-won">&nbsp;</span>
                )}
                {aan ? (
                  <span className="bo-begint">
                    <span className="bo-vink">✓</span>
                    <b className="kop">Begint leg 1</b>
                  </span>
                ) : uit ? (
                  <span className="bo-won bo-begint-later">Begint leg {volgorde + 1 > 0 ? volgorde + 1 : 2}</span>
                ) : (
                  <button type="button" className="bo-zatdichtst" onClick={() => setKeuze(i)}>
                    Zat het dichtst bij de bull
                  </button>
                )}
                {keuze === null && <button type="button" className="bo-hele-kaart" aria-label={`${e.naam} zat het dichtst bij de bull`} onClick={() => setKeuze(i)} />}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="bo-onder">
        <Oche uitdrukking={keuze === null ? 'blij' : 'trots'} className="bo-oche-fig" />
        <p className="bo-zin">{oche}</p>
        {keuze === null ? (
          <button type="button" className="bo-zonder" onClick={() => void start(true)}>
            Zonder bull-off beginnen
          </button>
        ) : (
          <div className="bo-knoppen">
            <button type="button" className="bo-andere" onClick={() => setKeuze(null)}>
              Andere kiezen
            </button>
            <button type="button" className="bo-start kop" onClick={() => void start()}>
              Start leg 1 <span className="bo-enter">· Enter</span>
            </button>
          </div>
        )}
      </div>
      {keuze !== null && (
        <div className="bo-zonder-rij">
          <button type="button" className="bo-zonder" onClick={() => void start(true)}>
            Zonder bull-off beginnen
          </button>
        </div>
      )}
      <p className="bo-hint">
        {keuze === null
          ? `${spel.eenheden.map((e, i) => `${i + 1} = ${e.naam}`).join(' · ')} · Enter = bevestigen`
          : 'Enter = start leg 1 · Backspace = andere kiezen'}
        {' · ? = sneltoetsen'}
      </p>
      {toetsen && (
        <div className="bo-toetsen" role="dialog" aria-label="Sneltoetsen">
          <b className="kop">Sneltoetsen</b>
          <ul>
            <li><kbd>1</kbd>–<kbd>{n}</kbd> kies wie het dichtst zat</li>
            <li><kbd>Enter</kbd> start leg 1</li>
            <li><kbd>Backspace</kbd> andere kiezen</li>
            <li><kbd>?</kbd> of <kbd>Esc</kbd> sluit dit venster</li>
          </ul>
        </div>
      )}
    </main>
  );
}
