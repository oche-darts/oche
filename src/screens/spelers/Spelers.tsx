import { useEffect, useState } from 'react';
import { markeerGewijzigd } from '../../kern/backupDienst';
import { bedenkBijnaam } from '../../kern/bijnamen';
import { spreek } from '../../kern/caller';
import { KLEUREN, initialen, kleurHex } from '../../kern/kleuren';
import { maakNamenOpAchtergrond } from '../../kern/naamStem';
import { benodigdeNamen, spreekNaam } from '../../kern/omroepen';
import { db } from '../../kern/systeem';
import type { Speler } from '../../kern/typen';
import { IcoArchief, IcoGeluid, IcoPotlood, IcoTerug } from '../../ui/iconen';
import { DoubleKeuze, KleurKeuze, STANDAARD_DOUBLE } from './Keuzes';
import { Wizard } from './Wizard';
import './spelers.css';

// Spelersprofielen (ontwerp "Spelersprofiel C"): lijst met spelers links, het profiel als grote kaart rechts.

interface Bewerk {
  naam: string;
  uitspraak: string;
  bijnaam: string;
  kleur: string;
  double: string | undefined;
  invoer: 'beurt' | 'pijl';
}

const naarBewerk = (s: Speler, plek: number): Bewerk => ({
  naam: s.naam,
  uitspraak: s.uitspraak ?? '',
  bijnaam: s.bijnaam ?? '',
  kleur: s.kleur ?? KLEUREN[plek % KLEUREN.length].id,
  double: s.voorkeursdouble ?? STANDAARD_DOUBLE,
  invoer: s.invoerX01 ?? 'beurt',
});

export function Spelers({ deel }: { deel?: string }) {
  const [spelers, setSpelers] = useState<Speler[] | null>(null);
  const [bewerk, setBewerk] = useState<Bewerk | null>(null);
  const [melding, setMelding] = useState('');
  const [archiefOpen, setArchiefOpen] = useState(false);
  const [verwijder, setVerwijder] = useState(false);

  async function laad() {
    const alle = await db().spelers.toArray();
    setSpelers(alle.sort((a, b) => a.aangemaaktOp.localeCompare(b.aangemaaktOp)));
  }
  useEffect(() => {
    void laad();
  }, [deel]);

  const lijst = spelers ?? [];
  const actief = lijst.filter((s) => s.status === 'actief').sort((a, b) => a.naam.localeCompare(b.naam, 'nl'));
  const archief = lijst.filter((s) => s.status === 'gearchiveerd').sort((a, b) => a.naam.localeCompare(b.naam, 'nl'));
  const gekozenId = deel && deel !== 'nieuw' ? deel : undefined;
  const gekozen = gekozenId ? lijst.find((s) => s.id === gekozenId) : undefined;
  // Een tik op een speler opent het profiel; het bewerken (dit scherm met een speler open) bereik je via "Profiel bewerken".
  const toon = gekozen;
  const plek = toon ? lijst.indexOf(toon) : 0;

  useEffect(() => {
    setBewerk(toon ? naarBewerk(toon, plek) : null);
    setMelding('');
    setVerwijder(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toon?.id, spelers === null]);

  if (spelers === null) return null;
  if (deel === 'nieuw') return <Wizard spelers={lijst} />;

  const wijzigingen =
    toon && bewerk
      ? bewerk.naam.trim() !== toon.naam || bewerk.uitspraak.trim() !== (toon.uitspraak ?? '') || bewerk.bijnaam.trim() !== (toon.bijnaam ?? '') || bewerk.kleur !== (toon.kleur ?? KLEUREN[plek % KLEUREN.length].id) || bewerk.double !== (toon.voorkeursdouble ?? STANDAARD_DOUBLE) || bewerk.invoer !== (toon.invoerX01 ?? 'beurt')
      : false;
  const dubbel = toon && bewerk ? lijst.some((s) => s.id !== toon.id && s.naam.trim().toLowerCase() === bewerk.naam.trim().toLowerCase()) : false;

  async function opslaan() {
    if (!toon || !bewerk) return;
    const n = bewerk.naam.trim();
    if (!n || dubbel) return;
    const uitspraak = bewerk.uitspraak.trim() || undefined;
    const bijnaam = bewerk.bijnaam.trim() || undefined;
    await db().spelers.update(toon.id, { naam: n, uitspraak, bijnaam, kleur: bewerk.kleur, voorkeursdouble: bewerk.double, invoerX01: bewerk.invoer });
    maakNamenOpAchtergrond(benodigdeNamen([{ naam: n, uitspraak, bijnaam }]));
    void markeerGewijzigd();
    setMelding(`${n} is opgeslagen.`);
    await laad();
  }

  async function zetStatus(s: Speler, status: Speler['status']) {
    await db().spelers.update(s.id, { status });
    void markeerGewijzigd();
    await laad();
    if (status === 'gearchiveerd') window.location.hash = '#/spelers';
    else setMelding(`${s.naam} is weer actief.`);
  }

  async function verwijderDef(s: Speler) {
    const gespeeld = await db().wedstrijden.toArray();
    const inSpel = gespeeld.some((w) => w.deelnemers.some((d) => d.spelerId === s.id));
    if (inSpel) {
      setMelding(`${s.naam} komt voor in gespeelde spellen en kan daarom niet definitief weg. Archiveren kan wel.`);
      setVerwijder(false);
      return;
    }
    await db().spelers.delete(s.id);
    void markeerGewijzigd();
    window.location.hash = '#/spelers';
    await laad();
  }

  async function laatHoren() {
    if (!bewerk) return;
    const g = await spreek([spreekNaam({ naam: bewerk.naam, uitspraak: bewerk.uitspraak })]);
    if (g.bron === 'stil') setMelding('De caller staat uit of stil. Zet hem aan bij Instellingen.');
    else if (g.bron === 'browser') setMelding('Dit is de tijdelijke browserstem. Zodra Oche de stem Michael heeft geladen, klinkt de naam zoals in het spel.');
    else setMelding('');
  }

  const lijstDeel = (
    <aside className={`sp-lijst ${gekozenId ? 'sp-lijst-weg' : ''}`}>
      <div className="sp-lijst-kop">
        <h1 className="kop os-titel">Spelers</h1>
        <a className="ok ok-hoofd" href="#/spelers/nieuw">
          + Nieuw
        </a>
      </div>
      {actief.length === 0 && <p className="os-hint">Nog geen spelers. Maak je eerste profiel met “+ Nieuw”.</p>}
      <ul className="sp-rijen">
        {actief.map((s) => (
          <li key={s.id}>
            <button type="button" className={`sp-rij ${toon?.id === s.id ? 'sp-rij-nu' : ''}`} onClick={() => { window.location.hash = `#/profiel/${s.id}`; }}>
              <span className="avatar" style={{ background: kleurHex(s.kleur, lijst.indexOf(s)) }}>{initialen(s.naam)}</span>
              <span className="sp-rij-tekst">
                <b className="kop">{s.naam}</b>
                {s.bijnaam && <small>{s.bijnaam}</small>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {archief.length > 0 && (
        <div className="sp-archief">
          <button type="button" className="sp-archief-knop" aria-expanded={archiefOpen} onClick={() => setArchiefOpen(!archiefOpen)}>
            <IcoArchief /> Gearchiveerd · {archief.length}
          </button>
          {archiefOpen && (
            <ul className="sp-rijen">
              {archief.map((s) => (
                <li key={s.id} className="sp-rij sp-rij-archief">
                  <span className="avatar" style={{ background: kleurHex(s.kleur, lijst.indexOf(s)), opacity: 0.5 }}>{initialen(s.naam)}</span>
                  <span className="sp-rij-tekst">
                    <b className="kop">{s.naam}</b>
                  </span>
                  <button type="button" className="ok" onClick={() => void zetStatus(s, 'actief')}>
                    Terugzetten
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </aside>
  );

  return (
    <main className="os sp-pagina">
      <a className="os-terug" href="#/">
        <IcoTerug /> Start
      </a>
      <div className="sp-raster">
        {lijstDeel}
        <section className={`sp-kaart os-kaart ${gekozenId ? '' : 'sp-kaart-weg'}`}>
          {!toon || !bewerk ? (
            <p className="os-hint">{gekozenId ? 'Deze speler bestaat niet (meer).' : 'Kies links een speler om het profiel te openen, of maak een nieuw profiel.'}</p>
          ) : (
            <>
              <a className="sp-kaart-terug os-terug" href={`#/profiel/${toon.id}`}>
                <IcoTerug /> Profiel
              </a>
              <header className="sp-kaart-kop">
                <span className="avatar avatar-groot" style={{ background: kleurHex(bewerk.kleur) }}>{initialen(bewerk.naam)}</span>
                <label className="sp-naam">
                  <span className="verborgen">Naam</span>
                  <input className="sp-veld sp-veld-naam kop" maxLength={24} value={bewerk.naam} onChange={(e) => setBewerk({ ...bewerk, naam: e.target.value })} aria-label="Naam" />
                  <IcoPotlood />
                </label>
              </header>
              {dubbel && <p className="balk balk-amber">Er is al een speler die {bewerk.naam.trim()} heet.</p>}

              <div className="sp-velden">
                <div className="sp-groep">
                  <span className="os-label">Oche zegt</span>
                  <span className="sp-rij-veld">
                    <input className="sp-veld" maxLength={30} placeholder={bewerk.naam} value={bewerk.uitspraak} onChange={(e) => setBewerk({ ...bewerk, uitspraak: e.target.value })} aria-label="Uitspraak, zoals het klinkt" />
                    <button type="button" className="ok" onClick={() => void laatHoren()}>
                      <IcoGeluid /> Laat horen
                    </button>
                  </span>
                  <span className="os-hint">Schrijf het zoals het klinkt, bijvoorbeeld “Bus” voor Bas.</span>
                </div>

                <div className="sp-groep">
                  <span className="os-label">Bijnaam</span>
                  <span className="sp-rij-veld">
                    <input className="sp-veld" maxLength={30} placeholder="The Quiet Storm" value={bewerk.bijnaam} onChange={(e) => setBewerk({ ...bewerk, bijnaam: e.target.value })} aria-label="Bijnaam" />
                    <button type="button" className="ok" onClick={() => setBewerk({ ...bewerk, bijnaam: bedenkBijnaam(bewerk.naam, Math.random, bewerk.bijnaam) })}>
                      Bedenk er een
                    </button>
                  </span>
                  <span className="os-hint">Optioneel. De caller noemt hem bij de opkomst.</span>
                </div>

                <div className="sp-groep">
                  <span className="os-label">Kleur</span>
                  <KleurKeuze waarde={bewerk.kleur} zet={(kleur) => setBewerk({ ...bewerk, kleur })} anderen={lijst.filter((s) => s.id !== toon.id && s.status === 'actief')} naam={bewerk.naam} />
                </div>

                <div className="sp-groep sp-twee">
                  <div>
                    <span className="os-label">Standaard invoer</span>
                    <div className="seg seg-zacht" role="group" aria-label="Standaard invoer">
                      <button type="button" aria-pressed={bewerk.invoer === 'beurt'} onClick={() => setBewerk({ ...bewerk, invoer: 'beurt' })}>Per beurt</button>
                      <button type="button" aria-pressed={bewerk.invoer === 'pijl'} onClick={() => setBewerk({ ...bewerk, invoer: 'pijl' })}>Per pijl</button>
                    </div>
                  </div>
                  <div>
                    <span className="os-label">Voorkeursdouble</span>
                    <DoubleKeuze waarde={bewerk.double} zet={(double) => setBewerk({ ...bewerk, double })} />
                  </div>
                </div>

                <div className="sp-groep sp-gevaar">
                  <span className="os-label">Archiveren</span>
                  <p className="os-hint">Een gearchiveerde speler staat niet meer in de spelerskeuze. Zijn spellen blijven bewaard en je kunt hem terugzetten.</p>
                  {!verwijder ? (
                    <span className="sp-rij-veld">
                      <button type="button" className="ok ok-amber" onClick={() => void zetStatus(toon, 'gearchiveerd')}>
                        <IcoArchief /> {toon.naam} archiveren
                      </button>
                      <button type="button" className="ok ok-link ok-gevaar" onClick={() => setVerwijder(true)}>
                        Definitief verwijderen…
                      </button>
                    </span>
                  ) : (
                    <span className="sp-rij-veld" role="alertdialog" aria-label="Definitief verwijderen">
                      <b>Weg is weg. Zeker weten?</b>
                      <button type="button" className="ok ok-gevaar-vol" onClick={() => void verwijderDef(toon)}>
                        Ja, verwijder {toon.naam}
                      </button>
                      <button type="button" className="ok" onClick={() => setVerwijder(false)}>
                        Nee
                      </button>
                    </span>
                  )}
                </div>
              </div>

              {melding && <p className="balk balk-blauw" role="status">{melding}</p>}
              <footer className="sp-kaart-voet">
                <button type="button" className="ok" disabled={!wijzigingen} onClick={() => { setBewerk(naarBewerk(toon, plek)); setMelding(''); }}>
                  Annuleren
                </button>
                <button type="button" className="ok ok-hoofd ok-groot" disabled={!wijzigingen || !bewerk.naam.trim() || dubbel} onClick={() => void opslaan()}>
                  Opslaan
                </button>
              </footer>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
