import { useEffect, useState } from 'react';
import { Oche } from '../oche/Oche';
import { begroeting, dagNaam, laadStartgegevens, type SpelRegel, type Startgegevens } from '../kern/startgegevens';
import { initialen, kleurVoor } from '../kern/kleuren';
import { Statusbalken } from '../ui/Statusbalken';
import { IcoDoel, IcoInstellingen, IcoSpelers, IcoStatistieken } from '../ui/iconen';
import { VERSIE } from '../version';
import '../ui/stijl.css';
import './start.css';

const getal = (x: number | undefined) => (x === undefined ? '–' : x.toLocaleString('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

function Doelcirkels({ kleur }: { kleur: string }) {
  return (
    <svg className="start-cirkels" viewBox="0 0 400 400" aria-hidden="true">
      <circle cx="200" cy="200" r="190" fill="none" stroke={kleur} strokeWidth="10" />
      <circle cx="200" cy="200" r="130" fill="none" stroke={kleur} strokeWidth="22" />
      <circle cx="200" cy="200" r="70" fill="none" stroke={kleur} strokeWidth="16" />
      <circle cx="200" cy="200" r="16" fill={kleur} />
    </svg>
  );
}

function SpelKaart({ s }: { s: SpelRegel }) {
  return (
    <li className="start-spel">
      <span className="start-spel-titel kop">{s.titel}</span>
      {s.uitslag && <span className="start-spel-uitslag kop">{s.uitslag.wie}</span>}
      <span className="start-spel-sub">
        {s.sub} · {dagNaam(s.start)}
      </span>
      {s.uitslag && <span className="start-spel-status">{s.uitslag.tekst}</span>}
    </li>
  );
}

export function Start({ meldBug }: { meldBug: () => void }) {
  const [g, setG] = useState<Startgegevens | null>(null);
  useEffect(() => {
    void laadStartgegevens().then(setG);
  }, []);
  const hervat = g?.hervatten[0];

  return (
    <main className="start">
      <header className="start-kop">
        <span className="start-merk">
          <span className="start-stip" />
          <span className="kop start-merknaam">Oche</span>
        </span>
        <nav className="start-nav" aria-label="Hoofdmenu">
          <a className="start-navknop" href="#/spelers">
            <IcoSpelers />
            <span>Spelers</span>
          </a>
          <span className="start-navknop start-navknop-uit" aria-disabled="true" title="Komt in een volgende versie">
            <IcoStatistieken />
            <span>Statistieken</span>
          </span>
          <a className="start-navknop" href="#/instellingen">
            <IcoInstellingen />
            <span>Instellingen</span>
          </a>
        </nav>
      </header>

      <Statusbalken />

      <div className="start-raster">
        <section className="start-paneel start-links" aria-label="Begin een spel">
          <div className="start-groet">
            <span className="start-oche" aria-hidden="true">
              <Oche uitdrukking="blij" />
            </span>
            <div className="start-groettekst">
              <span className="start-klein">{begroeting()}</span>
              <h1 className="kop start-hoi">{g?.speler ? `Hoi ${g.speler.naam}.` : 'Hoi!'}</h1>
              {g?.gemiddelde !== undefined ? (
                <span>Je gemiddelde staat op {getal(g.gemiddelde)}.</span>
              ) : (
                <span>Zin in een potje?</span>
              )}
            </div>
          </div>
          <div className="start-tegels">
            <a className="start-tegel start-tegel-blauw" href="#/nieuw">
              <Doelcirkels kleur="#0B0F1A" />
              <span className="start-tegel-icoon">
                <IcoSpelers grootte={24} />
              </span>
              <span className="start-tegel-tekst">
                <span className="kop start-tegel-titel">Nieuwe wedstrijd</span>
                <span className="start-tegel-sub">Tegen een tegenstander</span>
              </span>
            </a>
            <span className="start-tegel start-tegel-amber start-tegel-uit" aria-disabled="true" title="Training komt in een volgende versie">
              <Doelcirkels kleur="#1A1200" />
              <span className="start-tegel-icoon">
                <IcoDoel />
              </span>
              <span className="start-tegel-tekst">
                <span className="kop start-tegel-titel">Start training</span>
                <span className="start-tegel-sub">Binnenkort · stap 8</span>
              </span>
            </span>
          </div>
          {hervat ? (
            <a className="start-hervat start-hervat-actief" href={`#/spel/${hervat.id}`}>
              <span className="start-hervat-tekst">
                <b>Hervat opgeslagen spel</b>
                <span className="gedempt">
                  {' '}
                  · {hervat.titel.replace('X01 · ', '')} · {hervat.sub}
                </span>
              </span>
              <span className="start-hervat-tag kop">{g!.hervatten.length > 1 ? `${g!.hervatten.length} spellen` : 'Verder'}</span>
            </a>
          ) : (
            <span className="start-hervat" aria-disabled="true">
              <span className="start-hervat-tekst">
                <b>Hervat opgeslagen spel</b>
                <span className="gedempt"> · geen opgeslagen spel</span>
              </span>
            </span>
          )}
          {g && g.hervatten.length > 1 && (
            <ul className="start-meer" aria-label="Meer opgeslagen spellen">
              {g.hervatten.slice(1, 4).map((s) => (
                <li key={s.id}>
                  <a href={`#/spel/${s.id}`}>
                    {s.titel} · {s.sub} · {dagNaam(s.start)}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="start-rechts">
          <section className="start-paneel start-recent" aria-label="Recente spellen en spelers">
            <div className="start-recent-lijst">
              <h2 className="kop start-kopje">Recente spellen</h2>
              {g && g.recent.length === 0 ? (
                <p className="gedempt">Nog geen afgeronde spellen. Je eerste wedstrijd verschijnt hier.</p>
              ) : (
                <ul className="start-spellen">{g?.recent.map((s) => <SpelKaart key={s.id} s={s} />)}</ul>
              )}
            </div>
            <div className="start-spelers">
              <h2 className="kop start-kopje">Spelers</h2>
              {g && g.spelers.length === 0 ? (
                <a href="#/spelers">Maak je eerste speler</a>
              ) : (
                <ul className="start-spelerslijst">
                  {g?.spelers.slice(0, 6).map((s, i) => (
                    <li key={s.id}>
                      <span className="avatar" style={{ background: kleurVoor(s.kleur, i) }}>
                        {initialen(s.naam)}
                      </span>
                      {s.naam}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          <section className="start-paneel start-vanavond" aria-label="Vanavond">
            <h2 className="kop start-kopje">Vanavond</h2>
            <span className="start-klein">Lopend gemiddelde</span>
            <span className="cijfer start-groot">{getal(g?.vanavond.gemiddelde)}</span>
            <div className="start-vakjes">
              <span>
                <small>Potjes</small>
                <b className="cijfer">{g?.vanavond.potjes ?? 0}</b>
              </span>
              <span>
                <small>Sinds</small>
                <b className="cijfer">{g?.vanavond.sinds ?? '–'}</b>
              </span>
            </div>
          </section>
        </div>
      </div>

      <nav className="start-onder" aria-label="Hoofdmenu (telefoon)">
        <a href="#/spelers">
          <IcoSpelers />
          <span>Spelers</span>
        </a>
        <span className="start-navknop-uit" aria-disabled="true">
          <IcoStatistieken />
          <span>Statistieken</span>
        </span>
        <a href="#/instellingen">
          <IcoInstellingen />
          <span>Instellingen</span>
        </a>
      </nav>
      <footer className="start-versie">
        <button type="button" className="ok-link" onClick={meldBug}>
          Bug melden (Ctrl+B)
        </button>{' '}
        · {VERSIE}
      </footer>
    </main>
  );
}
