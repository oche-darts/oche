import { useEffect, useRef, useState } from 'react';
import { MAX_SPELERS_ZONDER_TEAMS, TEAMLETTERS, concept, conceptVan, laatsteSpel, useConcept, zetConcept, type Concept } from '../../kern/concept';
import { nieuwId } from '../../kern/db';
import { gastKleur, initialen, KLEUREN, spelerKleuren } from '../../kern/kleuren';
import { actieveSpelers, MAX_SPELERS_TEAMS, type SpelDeelnemer } from '../../kern/spel';
import type { Speler } from '../../kern/typen';
import { Oche } from '../../oche/Oche';
import { IcoKlok, IcoOmhoog, IcoOmlaag, IcoTerug, IcoVinkje, IcoWissel } from '../../ui/iconen';
import { useFlip } from '../../ui/useFlip';
import '../../ui/stijl.css';
import './nieuw.css';

// Spelers kiezen (ontwerp "Spelers kiezen"): vaste spelers en gasten, individueel of in teams, speelvolgorde en invoer.
// ELO en winkans en de bot komen met hun eigen stappen en staan hier nog niet.

const teamNaamVoor = (c: Concept, t: number) => c.teamNamen[t].trim() || `Team ${TEAMLETTERS[t]}`;

export function SpelersKiezen() {
  const c = useConcept();
  const [spelers, setSpelers] = useState<Speler[]>([]);
  const [gastNaam, setGastNaam] = useState('');
  const [melding, setMelding] = useState('');
  const [laatste, setLaatste] = useState<string[]>([]);
  const kleuren = spelerKleuren(spelers);
  const hoofd = useRef<HTMLElement>(null);
  useFlip(hoofd, `${c.deelnemers.map((d) => d.id).join()}|${JSON.stringify(c.teamVan)}`);
  const max = c.metTeams ? MAX_SPELERS_TEAMS : MAX_SPELERS_ZONDER_TEAMS;

  useEffect(() => {
    void (async () => {
      const actief = await actieveSpelers();
      setSpelers(actief);
      const l = await laatsteSpel();
      if (l) setLaatste(l.deelnemers.filter((d) => d.soort === 'speler' && actief.some((s) => s.id === d.id)).map((d) => d.naam));
      // Nog niets gekozen? Begin met de spelers van de vorige keer.
      if (l && concept().deelnemers.length === 0) {
        const nogActief = (id: string) => actief.some((s) => s.id === id);
        const van = conceptVan(l, nogActief);
        zetConcept({ deelnemers: van.deelnemers, metTeams: van.metTeams, aantalTeams: van.aantalTeams, teamNamen: van.teamNamen, teamVan: van.teamVan });
      }
    })();
  }, []);

  const kleurVan = (d: SpelDeelnemer, _plek = 0) => (d.soort === 'speler' ? (kleuren.get(d.id) ?? KLEUREN[0].hex) : gastKleur(c.deelnemers, d.id));
  const gekozen = (id: string) => c.deelnemers.some((d) => d.id === id);
  const kleinsteTeam = (huidig: SpelDeelnemer[], van: Record<string, number>, aantal: number) => {
    const telling = Array.from({ length: aantal }, (_, t) => huidig.filter((d) => (van[d.id] ?? 0) === t).length);
    return telling.indexOf(Math.min(...telling));
  };

  function voegToe(d: SpelDeelnemer) {
    if (c.deelnemers.length >= max) {
      setMelding(c.metTeams ? `In een teamspel spelen maximaal ${MAX_SPELERS_TEAMS} spelers.` : `Zonder teams spelen maximaal ${MAX_SPELERS_ZONDER_TEAMS} spelers. Kies In teams voor meer.`);
      return;
    }
    setMelding('');
    zetConcept({ deelnemers: [...c.deelnemers, d], teamVan: { ...c.teamVan, [d.id]: kleinsteTeam(c.deelnemers, c.teamVan, c.aantalTeams) } });
  }

  function wissel(s: Speler) {
    if (gekozen(s.id)) {
      setMelding('');
      zetConcept({ deelnemers: c.deelnemers.filter((d) => d.id !== s.id) });
    } else voegToe({ id: s.id, naam: s.naam, soort: 'speler', uitspraak: s.uitspraak, bijnaam: s.bijnaam, invoer: s.invoerX01 ?? 'beurt' });
  }

  function zetInvoer(id: string, invoer: 'beurt' | 'pijl') {
    zetConcept({ deelnemers: c.deelnemers.map((d) => (d.id === id ? { ...d, invoer } : d)) });
  }

  function voegGastToe(e: React.FormEvent) {
    e.preventDefault();
    const n = gastNaam.trim();
    if (!n) return;
    voegToe({ id: `gast-${nieuwId()}`, naam: n, soort: 'gast' });
    setGastNaam('');
  }

  function laatstSamen() {
    const l = spelers.filter((s) => laatste.includes(s.naam));
    zetConcept({
      deelnemers: l.map((s) => ({ id: s.id, naam: s.naam, soort: 'speler', uitspraak: s.uitspraak, bijnaam: s.bijnaam, invoer: s.invoerX01 ?? 'beurt' })),
      teamVan: Object.fromEntries(l.map((s, i) => [s.id, i % c.aantalTeams])),
    });
  }

  function zetTeams(aan: boolean) {
    setMelding('');
    if (aan) zetConcept({ metTeams: true, aantalTeams: 2, teamVan: Object.fromEntries(c.deelnemers.map((d, i) => [d.id, i % 2])) });
    else zetConcept({ metTeams: false, deelnemers: c.deelnemers.slice(0, MAX_SPELERS_ZONDER_TEAMS) });
  }

  function wisselAantalTeams(aantal: number) {
    zetConcept({ aantalTeams: aantal, teamVan: Object.fromEntries(c.deelnemers.map((d, i) => [d.id, i % aantal])) });
  }

  function verplaats(i: number, richting: -1 | 1) {
    const j = i + richting;
    if (j < 0 || j >= c.deelnemers.length) return;
    const lijst = [...c.deelnemers];
    [lijst[i], lijst[j]] = [lijst[j], lijst[i]];
    zetConcept({ deelnemers: lijst });
  }

  function willekeurig() {
    const lijst = [...c.deelnemers];
    for (let i = lijst.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lijst[i], lijst[j]] = [lijst[j], lijst[i]];
    }
    zetConcept({ deelnemers: lijst });
  }

  const teamLeden = (t: number) => c.deelnemers.filter((d) => (c.teamVan[d.id] ?? 0) === t);
  const teamsOk = !c.metTeams || (c.deelnemers.length >= 2 && Array.from({ length: c.aantalTeams }, (_, t) => teamLeden(t).length).every((x) => x > 0));
  const kanVerder = c.deelnemers.length >= 1 && teamsOk && (c.metTeams || c.deelnemers.length >= 1);
  const aantalTekst = c.metTeams ? `${c.deelnemers.length} spelers · ${c.aantalTeams} teams` : `${c.deelnemers.length} ${c.deelnemers.length === 1 ? 'speler' : 'spelers'}`;
  const heeftGast = c.deelnemers.some((d) => d.soort === 'gast');

  return (
    <main className="os kiezen" ref={hoofd}>
      <header className="kiezen-kop">
        <div>
          <h1 className="kop os-titel">Wie doet er mee?</h1>
          <p className="os-sub">{c.metTeams ? 'Verdeel de spelers over teams. Teamleden gooien om en om.' : 'Kies vaste spelers, voeg een gast toe en bepaal de volgorde.'}</p>
        </div>
        <span className="kiezen-chips">
          <span className="kiezen-chip kop">X01 · {c.inst.start}</span>
          <span className="kiezen-chip kiezen-chip-zacht kop">{aantalTekst}</span>
        </span>
      </header>

      {melding && (
        <p className="balk balk-amber" role="status">
          {melding}
        </p>
      )}

      <div className="kiezen-raster">
        <section className="kiezen-links" aria-label="Vaste spelers">
          <div className="kiezen-kopje">
            <h2 className="kop kiezen-h2">Vaste spelers</h2>
            {laatste.length > 1 && (
              <button type="button" className="ok kiezen-laatst" onClick={laatstSamen}>
                <IcoKlok /> Laatst samen: {laatste.join(' + ')}
              </button>
            )}
          </div>
          {spelers.length === 0 && (
            <p className="os-kaart gedempt">
              Er zijn nog geen spelers. <a href="#/spelers">Maak een speler</a> of voeg hieronder een gast toe.
            </p>
          )}
          <ul className="kiezen-lijst">
            {spelers.map((s) => {
              const aan = gekozen(s.id);
              const kleur = kleuren.get(s.id) ?? KLEUREN[0].hex;
              return (
                <li key={s.id}>
                  <button type="button" className={`kiezen-speler ${aan ? 'kiezen-speler-aan' : ''}`} style={{ ['--kleur' as string]: kleur }} aria-pressed={aan} onClick={() => wissel(s)}>
                    <span className="avatar" style={{ background: kleur }}>{initialen(s.naam)}</span>
                    <b className="kop kiezen-naam">{s.naam}</b>
                    {s.bijnaam && <span className="gedempt kiezen-bijnaam">{s.bijnaam}</span>}
                    <span className="kiezen-vink">{aan && <IcoVinkje />}</span>
                  </button>
                </li>
              );
            })}
            {c.deelnemers
              .filter((d) => d.soort === 'gast')
              .map((d, i) => (
                <li key={d.id}>
                  <button type="button" className="kiezen-speler kiezen-speler-aan" style={{ ['--kleur' as string]: kleurVan(d, i) }} aria-pressed onClick={() => zetConcept({ deelnemers: c.deelnemers.filter((x) => x.id !== d.id) })}>
                    <span className="avatar" style={{ background: kleurVan(d, i) }}>{initialen(d.naam)}</span>
                    <b className="kop kiezen-naam">{d.naam}</b>
                    <span className="tag">Gast</span>
                    <span className="kiezen-vink"><IcoVinkje /></span>
                  </button>
                </li>
              ))}
          </ul>

          <form className="kiezen-doos" onSubmit={voegGastToe}>
            <h3 className="os-label">Gast toevoegen</h3>
            <div className="kiezen-gast">
              <input className="kiezen-invoer" value={gastNaam} onChange={(e) => setGastNaam(e.target.value)} placeholder="Alleen een naam" aria-label="Naam van de gast" maxLength={30} />
              <button type="submit" className="ok ok-blauwrand" disabled={!gastNaam.trim()}>
                Toevoegen
              </button>
            </div>
            <p className="os-hint">Een gast krijgt automatisch een kleur. Na het spel kun je hem een vast profiel geven (komt later).</p>
          </form>
          <div className="kiezen-doos kiezen-doos-uit">
            <h3 className="os-label">Bot toevoegen</h3>
            <p className="os-hint">Spelen tegen de computer komt met de bot (stap 10).</p>
          </div>
        </section>

        <section className="kiezen-rechts" aria-label="Speelvolgorde en invoer">
          <div className="kiezen-kopje">
            <span className="os-label">Spelen als</span>
            <div className="seg seg-zacht kiezen-vorm" role="group" aria-label="Spelen als">
              <button type="button" aria-pressed={!c.metTeams} onClick={() => zetTeams(false)}>
                Individueel
              </button>
              <button type="button" aria-pressed={c.metTeams} onClick={() => zetTeams(true)}>
                In teams
              </button>
            </div>
          </div>
          <div className="kiezen-kopje">
            <h2 className="kop kiezen-h2">{c.metTeams ? 'Teams en invoer' : 'Speelvolgorde en invoer'}</h2>
            {c.deelnemers.length > 1 && (
              <button type="button" className="ok" onClick={willekeurig}>
                Willekeurig
              </button>
            )}
          </div>

          {!c.metTeams && (
            <ol className="kiezen-volgorde">
              {c.deelnemers.map((d, i) => (
                <li key={d.id} data-flip={d.id} className="kiezen-rij" style={{ ['--kleur' as string]: kleurVan(d, i) }}>
                  <span className="cijfer kiezen-nr">{i + 1}</span>
                  <span className="avatar" style={{ background: kleurVan(d, i) }}>{initialen(d.naam)}</span>
                  <b className="kop kiezen-naam">{d.naam}</b>
                  {d.soort === 'gast' && <span className="tag">Gast</span>}
                  <span className="kiezen-spacer" />
                  <div className="seg seg-zacht kiezen-invoerkeuze" role="group" aria-label={`Invoer van ${d.naam}`}>
                    <button type="button" aria-pressed={(d.invoer ?? 'beurt') === 'beurt'} onClick={() => zetInvoer(d.id, 'beurt')}>Per beurt</button>
                    <button type="button" aria-pressed={d.invoer === 'pijl'} onClick={() => zetInvoer(d.id, 'pijl')}>Per pijl</button>
                  </div>
                  <button type="button" className="kiezen-pijl" disabled={i === 0} onClick={() => verplaats(i, -1)} aria-label={`${d.naam} eerder`}>
                    <IcoOmhoog />
                  </button>
                  <button type="button" className="kiezen-pijl" disabled={i === c.deelnemers.length - 1} onClick={() => verplaats(i, 1)} aria-label={`${d.naam} later`}>
                    <IcoOmlaag />
                  </button>
                </li>
              ))}
            </ol>
          )}

          {c.metTeams && (
            <div className="kiezen-teams">
              {Array.from({ length: c.aantalTeams }, (_, t) => (
                <section key={t} className="kiezen-team" aria-label={`Team ${t + 1}`}>
                  <div className="kiezen-team-kop">
                    <span className="kop kiezen-team-nr">Team {t + 1}</span>
                    <input
                      className="kiezen-invoer"
                      value={c.teamNamen[t]}
                      onChange={(e) => zetConcept({ teamNamen: c.teamNamen.map((n, i) => (i === t ? e.target.value : n)) })}
                      placeholder={teamLeden(t).map((d) => d.naam).join(' & ') || `Team ${t + 1}`}
                      aria-label={`Naam van team ${t + 1}`}
                      maxLength={30}
                    />
                  </div>
                  {teamLeden(t).length === 0 && <p className="os-hint">Nog niemand in dit team.</p>}
                  {teamLeden(t).map((d) => (
                    <div key={d.id} data-flip={d.id} className="kiezen-rij kiezen-rij-team" style={{ ['--kleur' as string]: kleurVan(d, c.deelnemers.indexOf(d)) }}>
                      <span className="avatar" style={{ background: kleurVan(d, c.deelnemers.indexOf(d)) }}>{initialen(d.naam)}</span>
                      <b className="kop kiezen-naam">{d.naam}</b>
                      {d.soort === 'gast' && <span className="tag">Gast</span>}
                      <span className="kiezen-spacer" />
                      <div className="seg seg-zacht kiezen-invoerkeuze" role="group" aria-label={`Invoer van ${d.naam}`}>
                        <button type="button" aria-pressed={(d.invoer ?? 'beurt') === 'beurt'} onClick={() => zetInvoer(d.id, 'beurt')}>Per beurt</button>
                        <button type="button" aria-pressed={d.invoer === 'pijl'} onClick={() => zetInvoer(d.id, 'pijl')}>Per pijl</button>
                      </div>
                      <button type="button" className="kiezen-pijl" onClick={() => zetConcept({ teamVan: { ...c.teamVan, [d.id]: (t + 1) % c.aantalTeams } })} aria-label={`${d.naam} naar een ander team`}>
                        <IcoWissel />
                      </button>
                    </div>
                  ))}
                </section>
              ))}
              {c.aantalTeams < 4 && (
                <button type="button" className="kiezen-leeg" onClick={() => wisselAantalTeams(c.aantalTeams + 1)}>
                  + Team toevoegen (2 tot 4 teams, maximaal 8 spelers)
                </button>
              )}
              {c.aantalTeams > 2 && (
                <button type="button" className="ok ok-link" onClick={() => wisselAantalTeams(c.aantalTeams - 1)}>
                  Laatste team weghalen
                </button>
              )}
              {c.deelnemers.length >= 2 && teamsOk && (
                <p className="kiezen-gooi">
                  Gooivolgorde: de teams gooien om en om; de leden van een team wisselen elkaar af.{' '}
                  {Array.from({ length: c.aantalTeams }, (_, t) => teamNaamVoor(c, t)).join(' → ')}
                </p>
              )}
            </div>
          )}

          {c.deelnemers.length < max && !c.metTeams && (
            <p className="kiezen-leeg kiezen-leeg-tekst">
              {c.deelnemers.length === 0 ? 'Kies een speler of voeg een gast toe.' : `Kies nog een speler, voeg een gast toe (maximaal ${MAX_SPELERS_ZONDER_TEAMS}).`}
            </p>
          )}
          {c.metTeams && !teamsOk && c.deelnemers.length > 0 && <p className="balk balk-amber">Elk team heeft minstens één speler nodig.</p>}
          {heeftGast && <p className="os-hint">Een gast heeft nog geen ELO of statistieken en telt niet mee in de rating.</p>}
        </section>
      </div>

      <footer className="kiezen-voet">
        <a className="ok" href="#/nieuw">
          <IcoTerug grootte={16} /> Terug
        </a>
        <span className="kiezen-voet-rechts">
          <span className="kiezen-oche" aria-hidden="true">
            <Oche uitdrukking={kanVerder ? 'blij' : 'nadenkend'} />
          </span>
          <button
            type="button"
            className="ok ok-hoofd ok-groot"
            disabled={!kanVerder}
            onClick={() => {
              window.location.hash = '#/nieuw/x01';
            }}
          >
            Verder
          </button>
        </span>
      </footer>
    </main>
  );
}
