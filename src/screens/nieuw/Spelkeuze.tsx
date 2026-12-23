import { useEffect, useState } from 'react';
import { concept, conceptVan, laatsteSpel, wisConcept, zetConcept, type LaatsteSpel } from '../../kern/concept';
import { actieveSpelers, maakSpel, type TeamKeuze } from '../../kern/spel';
import { nieuwId } from '../../kern/db';
import { REGEL_NAMEN } from '../../kern/x01';
import { IcoAanpassen, IcoAfspelen, IcoDoel, IcoTerug } from '../../ui/iconen';
import '../../ui/stijl.css';
import './nieuw.css';

// Nieuw spel: spelkeuze (ontwerp "Nieuw spel: spelkeuze", versie D). In deze stap is alleen X01 te spelen.
const STARTSCORES = [301, 501, 701];

const ANDERE: { naam: string; sub: string; kleur: string }[] = [
  { naam: 'Cricket', sub: 'Sluit 15 t/m met bull', kleur: 'var(--speler2)' },
  { naam: 'Party', sub: 'Gewoon voor de lol', kleur: 'var(--speler1)' },
  { naam: 'Training', sub: 'Oefen alleen of samen', kleur: 'var(--amber)' },
];

export function Spelkeuze() {
  const [laatste, setLaatste] = useState<LaatsteSpel | undefined>();
  const [bezig, setBezig] = useState(false);
  const [actief, setActief] = useState<Set<string>>(new Set());
  const start = concept().inst.start;

  useEffect(() => {
    void (async () => {
      setLaatste(await laatsteSpel());
      setActief(new Set((await actieveSpelers()).map((s) => s.id)));
    })();
  }, []);

  function kiesStart(waarde: number) {
    zetConcept({ inst: { ...concept().inst, start: waarde } });
    window.location.hash = '#/nieuw/spelers';
  }

  /** Dezelfde instellingen en spelers als de vorige keer, direct beginnen. Is een speler inmiddels gearchiveerd, dan eerst aanpassen. */
  async function speelOpnieuw() {
    if (!laatste || bezig) return;
    if (laatste.deelnemers.some((d) => d.soort === 'speler' && !actief.has(d.id))) {
      aanpassen();
      return;
    }
    setBezig(true);
    const teams: TeamKeuze[] | undefined = laatste.teams?.map((t) => ({ ...t, id: `team-${nieuwId()}` }));
    const id = await maakSpel(laatste.inst, laatste.deelnemers, 0, teams, laatste.vorm);
    wisConcept();
    window.location.hash = `#/bulloff/${id}`;
  }

  function aanpassen() {
    if (!laatste) return;
    zetConcept(conceptVan(laatste, (id) => actief.has(id)));
    window.location.hash = '#/nieuw/x01';
  }

  return (
    <main className="os nieuw">
      <header className="nieuw-kop">
        <a className="os-terug" href="#/">
          <IcoTerug /> Terug
        </a>
        <div>
          <h1 className="kop os-titel">Nieuw spel</h1>
          <p className="os-sub">Welk spel ga je spelen?</p>
        </div>
      </header>

      <div className="nieuw-families">
        <section className="nieuw-x01" aria-label="X01">
          <svg className="nieuw-cirkels" viewBox="0 0 400 400" aria-hidden="true">
            <circle cx="200" cy="200" r="190" fill="none" stroke="#0B0F1A" strokeWidth="10" />
            <circle cx="200" cy="200" r="130" fill="none" stroke="#0B0F1A" strokeWidth="22" />
            <circle cx="200" cy="200" r="70" fill="none" stroke="#0B0F1A" strokeWidth="16" />
          </svg>
          <span className="nieuw-icoon">
            <IcoDoel grootte={28} />
          </span>
          <div className="nieuw-x01-onder">
            <h2 className="kop nieuw-familie-naam">X01</h2>
            <p className="nieuw-familie-sub">Aftellen naar nul: 301, 501 of 701</p>
            <span className="os-label nieuw-startlabel">Startscore</span>
            <div className="nieuw-starts" role="group" aria-label="Startscore">
              {STARTSCORES.map((s) => (
                <button key={s} type="button" className={`cijfer ${start === s ? 'nieuw-start-aan' : ''}`} onClick={() => kiesStart(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </section>
        {ANDERE.map((a) => (
          <section key={a.naam} className="nieuw-andere" aria-label={a.naam} style={{ ['--familie' as string]: a.kleur }}>
            <div className="nieuw-andere-kop">
              <span className="nieuw-icoon nieuw-icoon-klein" />
              <span className="tag">Binnenkort</span>
            </div>
            <div>
              <h2 className="kop nieuw-familie-naam">{a.naam}</h2>
              <p className="nieuw-familie-sub">{a.sub}</p>
            </div>
          </section>
        ))}
      </div>

      <section className="nieuw-laatst os-kaart" aria-label="Laatst gebruikt">
        <div className="nieuw-laatst-tekst">
          <span className="os-label">Laatst gebruikt</span>
          {laatste ? (
            <div className="nieuw-laatst-rij">
              <b className="kop nieuw-laatst-naam">X01</b>
              <span className="nieuw-chip">{laatste.inst.start}</span>
              <span className="nieuw-chip">Eén leg</span>
              <span className="nieuw-chip">
                {REGEL_NAMEN[laatste.inst.in]} / {REGEL_NAMEN[laatste.inst.uit]}
              </span>
              <span className="nieuw-chip">
                {laatste.teams?.length ? laatste.teams.map((t) => t.naam).join(' – ') : laatste.deelnemers.map((d) => d.naam).join(' – ')}
              </span>
            </div>
          ) : (
            <p className="gedempt">Nog geen eerder spel. Kies hierboven een startscore.</p>
          )}
        </div>
        {laatste && (
          <div className="rij">
            <button type="button" className="ok" onClick={aanpassen}>
              <IcoAanpassen /> Aanpassen
            </button>
            <button type="button" className="ok ok-hoofd" disabled={bezig} onClick={() => void speelOpnieuw()}>
              <IcoAfspelen /> Speel opnieuw
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
