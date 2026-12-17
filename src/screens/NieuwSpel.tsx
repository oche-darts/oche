import { useEffect, useState } from 'react';
import { nieuwId } from '../kern/db';
import { actieveSpelers, LAATSTE_X01, MAX_SPELERS_TEAMS, maakSpel, type SpelDeelnemer, type TeamKeuze } from '../kern/spel';
import { db } from '../kern/systeem';
import type { Speler } from '../kern/typen';
import { REGEL_NAMEN, STANDAARD_X01, type Regel, type X01Instellingen } from '../kern/x01';
import '../ui/pagina.css';

// Spel kiezen (tab 3, Spelverloop stap 1). X01, één leg: 1 of 2 spelers, of 2 tot 4 teams met samen maximaal 8 spelers (tab 4).

const MAX_SPELERS = 2;
const STARTSCORES = [301, 501, 701];
const TEAMLETTERS = ['A', 'B', 'C', 'D'];

export function NieuwSpel() {
  const [spelers, setSpelers] = useState<Speler[]>([]);
  const [gekozen, setGekozen] = useState<SpelDeelnemer[]>([]);
  const [gastNaam, setGastNaam] = useState('');
  const [inst, setInst] = useState<X01Instellingen>(STANDAARD_X01);
  const [eigen, setEigen] = useState('');
  const [melding, setMelding] = useState('');
  const [bezig, setBezig] = useState(false);
  const [metTeams, setMetTeams] = useState(false);
  const [aantalTeams, setAantalTeams] = useState(2);
  const [teamNamen, setTeamNamen] = useState<string[]>(TEAMLETTERS.map((l) => `Team ${l}`));
  /** Per deelnemer (id): in welk team, 0 t/m 3. */
  const [teamVan, setTeamVan] = useState<Record<string, number>>({});
  const [beginTeam, setBeginTeam] = useState(0);
  const maxSpelers = metTeams ? MAX_SPELERS_TEAMS : MAX_SPELERS;

  useEffect(() => {
    void (async () => {
      const actief = await actieveSpelers();
      setSpelers(actief);
      const laatste = (await db().instellingen.get(LAATSTE_X01))?.waarde as
        | { inst: X01Instellingen; deelnemers: SpelDeelnemer[]; teams?: TeamKeuze[] }
        | undefined;
      if (laatste) {
        setInst(laatste.inst);
        if (!STARTSCORES.includes(laatste.inst.start)) setEigen(String(laatste.inst.start));
        // Vorige spelers opnieuw kiezen, als ze nog actief zijn; gasten niet.
        const vorige = laatste.deelnemers
          .filter((d) => d.soort === 'speler' && actief.some((s) => s.id === d.id))
          .map((d) => kiesSpeler(actief.find((s) => s.id === d.id)!));
        setGekozen(vorige);
        if (laatste.teams?.length) {
          setMetTeams(true);
          setAantalTeams(laatste.teams.length);
          setTeamNamen(TEAMLETTERS.map((l, i) => laatste.teams![i]?.naam ?? `Team ${l}`));
          const van: Record<string, number> = {};
          laatste.teams.forEach((t, i) => t.leden.forEach((id) => (van[id] = i)));
          setTeamVan(van);
        }
      }
    })();
  }, []);

  function kiesSpeler(s: Speler): SpelDeelnemer {
    return { id: s.id, naam: s.naam, soort: 'speler', uitspraak: s.uitspraak, bijnaam: s.bijnaam };
  }

  /** Nieuwe deelnemer in het team met de minste spelers. */
  function kleinsteTeam(huidig: SpelDeelnemer[], van: Record<string, number>, aantal: number) {
    const telling = Array.from({ length: aantal }, (_, t) => huidig.filter((d) => (van[d.id] ?? 0) === t).length);
    return telling.indexOf(Math.min(...telling));
  }

  function voegDeelnemerToe(d: SpelDeelnemer) {
    setTeamVan({ ...teamVan, [d.id]: kleinsteTeam(gekozen, teamVan, aantalTeams) });
    setGekozen([...gekozen, d]);
  }

  function zetTeams(aan: boolean) {
    setMetTeams(aan);
    setMelding('');
    if (aan) {
      const van: Record<string, number> = {};
      gekozen.forEach((d, i) => (van[d.id] = i % aantalTeams));
      setTeamVan(van);
    } else if (gekozen.length > MAX_SPELERS) {
      setGekozen(gekozen.slice(0, MAX_SPELERS));
      setMelding(`Zonder teams spelen maximaal ${MAX_SPELERS} spelers; de eerste twee blijven staan.`);
    }
  }

  function wisselAantalTeams(aantal: number) {
    setAantalTeams(aantal);
    setBeginTeam(0);
    const van: Record<string, number> = {};
    // Alle spelers opnieuw netjes verdelen over de teams (A, B, C, D, A, B, ...); daarna kun je ze nog verplaatsen.
    gekozen.forEach((d, i) => (van[d.id] = i % aantal));
    setTeamVan(van);
  }

  function wissel(s: Speler) {
    if (gekozen.some((g) => g.id === s.id)) {
      setGekozen(gekozen.filter((g) => g.id !== s.id));
      return;
    }
    if (gekozen.length >= maxSpelers) {
      setMelding(
        metTeams
          ? `In een teamspel spelen maximaal ${MAX_SPELERS_TEAMS} spelers. Haal eerst iemand weg.`
          : `Zonder teams spelen maximaal ${MAX_SPELERS} spelers. Haal eerst iemand weg, of kies Teams.`,
      );
      return;
    }
    setMelding('');
    voegDeelnemerToe(kiesSpeler(s));
  }

  function voegGastToe(e: React.FormEvent) {
    e.preventDefault();
    const n = gastNaam.trim();
    if (!n) return;
    if (gekozen.length >= maxSpelers) {
      setMelding(`Er spelen al ${maxSpelers} spelers. Haal eerst iemand weg.`);
      return;
    }
    voegDeelnemerToe({ id: `gast-${nieuwId()}`, naam: n, soort: 'gast' });
    setGastNaam('');
    setMelding('');
  }

  const startscore = eigen ? Number(eigen) : inst.start;
  const eigenFout = eigen !== '' && (!Number.isInteger(startscore) || startscore < 2 || startscore > 9999);

  const teamLeden = (t: number) => gekozen.filter((d) => (teamVan[d.id] ?? 0) === t);
  const teamsOk = !metTeams || (gekozen.length >= 2 && Array.from({ length: aantalTeams }, (_, t) => teamLeden(t).length).every((x) => x > 0));
  const teamFout = metTeams && !teamsOk ? 'Elk team heeft minstens één speler nodig.' : '';

  async function start() {
    if (gekozen.length === 0 || eigenFout || bezig || !teamsOk) return;
    setBezig(true);
    let teams: TeamKeuze[] | undefined;
    if (metTeams) {
      teams = Array.from({ length: aantalTeams }, (_, t) => ({
        id: `team-${nieuwId()}`,
        naam: teamNamen[t].trim() || `Team ${TEAMLETTERS[t]}`,
        leden: teamLeden(t).map((d) => d.id),
      }));
    }
    const id = await maakSpel({ ...inst, start: startscore }, gekozen, metTeams ? beginTeam : 0, teams);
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
      <p className="pagina-uitleg">
        X01, één leg. Speel alleen, tegen elkaar of in teams. Wedstrijden met meer legs en sets komen in een volgende versie.
      </p>
      {melding && (
        <p className="balk balk-amber" role="status">
          {melding}
        </p>
      )}

      <section className="blok">
        <fieldset className="keuzes">
          <legend>Hoe spelen jullie?</legend>
          <label className="keuze">
            <input type="radio" name="vorm" checked={!metTeams} onChange={() => zetTeams(false)} />
            <span>Zelf (1 of 2 spelers)</span>
          </label>
          <label className="keuze">
            <input type="radio" name="vorm" checked={metTeams} onChange={() => zetTeams(true)} />
            <span>Teams (2 tot 4 teams, samen maximaal 8 spelers)</span>
          </label>
        </fieldset>
        <h2 className="kop">Spelers</h2>
        {spelers.length === 0 ? (
          <p className="gedempt">
            Nog geen spelers. <a href="#/spelers">Maak een speler aan</a> of speel hieronder als gast.
          </p>
        ) : (
          <div className="keuzes" role="group" aria-label={metTeams ? 'Kies spelers, maximaal 8' : 'Kies 1 of 2 spelers'}>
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
        {metTeams && gekozen.length > 0 && (
          <>
            <fieldset className="keuzes">
              <legend>Aantal teams</legend>
              {[2, 3, 4].map((a) => (
                <label key={a} className="keuze">
                  <input type="radio" name="aantalTeams" checked={aantalTeams === a} onChange={() => wisselAantalTeams(a)} />
                  <span>{a}</span>
                </label>
              ))}
            </fieldset>
            <p className="gedempt">
              Elk team heeft één gezamenlijke score. De spelers van een team gooien om en om: eerst het eerste lid van elk
              team, dan het tweede, enzovoort.
            </p>
            {Array.from({ length: aantalTeams }, (_, t) => (
              <div key={t} className="blok-team">
                <label className="label" htmlFor={`team-${t}`}>
                  <span className="verborgen">Naam van team {TEAMLETTERS[t]}</span>
                </label>
                <input
                  id={`team-${t}`}
                  className="veld"
                  maxLength={20}
                  value={teamNamen[t]}
                  onChange={(e) => setTeamNamen(teamNamen.map((x, i) => (i === t ? e.target.value : x)))}
                />
                <ul className="lijst">
                  {teamLeden(t).map((d) => (
                    <li key={d.id}>
                      <span className="rij">
                        <strong>{d.naam}</strong>
                        {d.soort === 'gast' && <span className="gedempt">gast</span>}
                        <label className="label">
                          <span className="verborgen">Team van {d.naam}</span>
                          <select
                            className="veld"
                            value={teamVan[d.id] ?? 0}
                            onChange={(e) => setTeamVan({ ...teamVan, [d.id]: Number(e.target.value) })}
                          >
                            {Array.from({ length: aantalTeams }, (_, x) => (
                              <option key={x} value={x}>
                                {teamNamen[x] || `Team ${TEAMLETTERS[x]}`}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button type="button" className="knop" onClick={() => setGekozen(gekozen.filter((x) => x.id !== d.id))} aria-label={`${d.naam} weghalen`}>
                          Weghalen
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <label className="label">
              <span>Dit team begint: </span>
              <select className="veld" value={beginTeam} onChange={(e) => setBeginTeam(Number(e.target.value))}>
                {Array.from({ length: aantalTeams }, (_, x) => (
                  <option key={x} value={x}>
                    {teamNamen[x] || `Team ${TEAMLETTERS[x]}`}
                  </option>
                ))}
              </select>
            </label>
            {teamFout && <p className="gedempt">{teamFout}</p>}
          </>
        )}
        {!metTeams && gekozen.length > 0 && (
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
        disabled={gekozen.length === 0 || eigenFout || bezig || !teamsOk}
        onClick={start}
      >
        Start {startscore}
      </button>
    </main>
  );
}
