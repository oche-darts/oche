import { useState } from 'react';
import { markeerGewijzigd } from '../../kern/backupDienst';
import { spreek } from '../../kern/caller';
import { nieuwId } from '../../kern/db';
import { KLEUREN } from '../../kern/kleuren';
import { maakNamenOpAchtergrond } from '../../kern/naamStem';
import { spreekNaam } from '../../kern/omroepen';
import { db } from '../../kern/systeem';
import type { Speler } from '../../kern/typen';
import { Oche } from '../../oche/Oche';
import { IcoGeluid, IcoTerug, IcoVinkje } from '../../ui/iconen';
import { DoubleKeuze, KleurKeuze, STANDAARD_DOUBLE } from './Keuzes';

// Nieuw profiel aanmaken (ontwerp "Spelersprofiel B"): Oche stelt één vraag per scherm; alleen de naam is verplicht.

const STAPPEN = ['Naam', 'Uitspraak', 'Kleur', 'Invoer', 'Double'] as const;

/** Een paar manieren waarop de naam ook klinkt, om uit te proberen ("Bas", "Bus", "Bahs"). */
function alternatieven(naam: string): string[] {
  const n = naam.trim();
  const lijst = [n, n.replace(/a/i, 'u'), n.replace(/a/i, 'ah'), n.replace(/e/i, 'eh'), n.replace(/i/i, 'ie'), n.replace(/o/i, 'oh')];
  return [...new Set(lijst.filter(Boolean))].slice(0, 3);
}

export function Wizard({ spelers }: { spelers: Speler[] }) {
  const [stap, setStap] = useState(0);
  const [gedaan, setGedaan] = useState<boolean[]>([false, false, false, false, false]);
  const [naam, setNaam] = useState('');
  const [uitspraak, setUitspraak] = useState('');
  const [kleur, setKleur] = useState(KLEUREN[spelers.length % KLEUREN.length].id);
  const [double, setDouble] = useState<string | undefined>(STANDAARD_DOUBLE);
  const [invoer, setInvoer] = useState<'beurt' | 'pijl'>('beurt');
  const [melding, setMelding] = useState('');
  const [bezig, setBezig] = useState(false);
  const n = naam.trim();
  const bestaat = spelers.some((s) => s.naam.trim().toLowerCase() === n.toLowerCase());
  const laatste = stap === STAPPEN.length - 1;

  const vraag = [
    'Hoe heet je?',
    `Hoe spreek ik “${n}” goed uit?`,
    `Welke kleur hoort bij jou, ${n}? Die zie je op het scorebord.`,
    'Hoe voer je het liefst je score in?',
    'Op welke double gooi jij het liefst uit?',
  ][stap];

  async function opslaan() {
    if (!n || bestaat || bezig) return;
    setBezig(true);
    const uitspraakOpgeschoond = uitspraak.trim() && uitspraak.trim() !== n ? uitspraak.trim() : undefined;
    await db().spelers.add({
      id: nieuwId(),
      naam: n,
      uitspraak: uitspraakOpgeschoond,
      kleur,
      invoerX01: invoer,
      voorkeursdouble: double,
      status: 'actief',
      gamification: true,
      aangemaaktOp: new Date().toISOString(),
    });
    maakNamenOpAchtergrond([uitspraakOpgeschoond ?? n]);
    void markeerGewijzigd();
    window.location.hash = '#/spelers';
  }

  function verder() {
    if (stap === 0 && (!n || bestaat)) return;
    setGedaan((g) => g.map((x, i) => (i === stap ? true : x)));
    if (laatste) void opslaan();
    else setStap(stap + 1);
  }

  async function luister(tekst: string) {
    const g = await spreek([spreekNaam({ naam: n, uitspraak: tekst })]);
    setMelding(g.bron === 'stil' ? 'De caller staat uit of stil. Zet hem aan bij Instellingen.' : g.bron === 'browser' ? 'Dit is de tijdelijke browserstem; zodra Oche de stem Michael heeft geladen, klinkt de naam zoals in het spel.' : '');
  }

  const samenvatting: [string, string][] = [
    ['Naam', n || '—'],
    ['Uitspraak', uitspraak.trim() || n || '—'],
    ['Kleur', KLEUREN.find((k) => k.id === kleur)?.naam ?? ''],
    ['Invoer', 'Per beurt'],
    ['Double', double ?? 'Geen voorkeur'],
  ];

  return (
    <main className="os sp-wiz">
      <header className="sp-wiz-kop">
        <a className="sp-terug-link" href="#/spelers">
          <IcoTerug /> <span className="sp-wiz-terug-woord">Spelers</span>
        </a>
        <span className="os-label">
          Nieuw profiel · stap {stap + 1} van {STAPPEN.length}
        </span>
      </header>
      <div className="sp-voortgang" aria-hidden="true">
        {STAPPEN.map((s, i) => (
          <span key={s} className={i <= stap ? 'sp-voortgang-aan' : ''} />
        ))}
      </div>

      <div className="sp-wiz-raster">
        <nav className="sp-stappen" aria-label="Stappen">
          <span className="os-label">Nieuw profiel</span>
          {STAPPEN.map((s, i) => (
            <button key={s} type="button" disabled={i > 0 && !n} className={`sp-stap ${i === stap ? 'sp-stap-nu' : ''}`} onClick={() => setStap(i)}>
              <span className={`sp-stap-nr ${gedaan[i] ? 'sp-stap-klaar' : ''}`}>{gedaan[i] ? <IcoVinkje grootte={16} /> : i + 1}</span>
              <span className="sp-stap-tekst">
                <small>{s}</small>
                <b className="kop">{samenvatting[i][1]}</b>
              </span>
              <span className="sp-stap-actie">{i === stap ? 'nu' : gedaan[i] ? 'Wijzig' : ''}</span>
            </button>
          ))}
          <p className="os-hint sp-stappen-hint">Alleen de naam is verplicht. Je kunt later alles wijzigen via het profiel.</p>
        </nav>

        <section className="sp-wiz-midden">
          <div className="sp-oche-rij">
            <span className="sp-oche" aria-hidden="true">
              <Oche uitdrukking={stap === 1 ? 'nadenkend' : 'blij'} beweeg={stap} />
            </span>
            <p className="sp-ballon" role="status">
              {vraag}
            </p>
          </div>

          <div className="os-kaart sp-wiz-kaart">
            {stap === 0 && (
              <>
                <h2 className="kop sp-kaartkop">Jouw naam</h2>
                <input className="sp-veld" autoFocus maxLength={24} autoComplete="off" value={naam} onChange={(e) => setNaam(e.target.value)} placeholder="Naam" aria-label="Naam" onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), verder())} />
                {bestaat && <p className="balk balk-amber">Er is al een speler die {n} heet.</p>}
              </>
            )}
            {stap === 1 && (
              <>
                <h2 className="kop sp-kaartkop">Uitspraak voor Oche</h2>
                <span className="os-label">Zoals het klinkt</span>
                <input className="sp-veld" maxLength={30} value={uitspraak} onChange={(e) => setUitspraak(e.target.value)} placeholder={n} aria-label="Uitspraak" />
                <button type="button" className="ok sp-luister" onClick={() => void luister(uitspraak)}>
                  <IcoGeluid /> Luister hoe Oche het zegt
                </button>
                <span className="os-hint">Probeer ook:</span>
                <div className="sp-alt">
                  {alternatieven(n).map((a) => (
                    <button key={a} type="button" className={`sp-alt-knop ${(uitspraak || n) === a ? 'sp-alt-aan' : ''}`} onClick={() => { setUitspraak(a); void luister(a); }}>
                      {a}
                    </button>
                  ))}
                </div>
                <p className="os-hint">Niet verplicht. Laat leeg als Oche je naam al goed zegt.</p>
                {melding && <p className="os-hint" role="status">{melding}</p>}
              </>
            )}
            {stap === 2 && (
              <>
                <h2 className="kop sp-kaartkop">Kies je kleur</h2>
                <KleurKeuze waarde={kleur} zet={setKleur} anderen={spelers} naam={n} />
                <p className="os-hint">Een rondje met letters betekent dat die speler de kleur ook heeft. In één spel krijgen twee spelers nooit dezelfde kleur; Oche wisselt dan zelf.</p>
              </>
            )}
            {stap === 3 && (
              <>
                <h2 className="kop sp-kaartkop">Standaard invoer</h2>
                <div className="seg seg-zacht" role="group" aria-label="Standaard invoer">
                  <button type="button" aria-pressed={invoer === 'beurt'} onClick={() => setInvoer('beurt')}>Per beurt</button>
                  <button type="button" aria-pressed={invoer === 'pijl'} onClick={() => setInvoer('pijl')}>Per pijl</button>
                </div>
                <p className="os-hint">Per beurt typ je de score van drie pijlen. Per pijl typ je elke pijl met een code, zoals *20 voor triple 20. Je kunt dit tijdens het spel per beurt wisselen met de + toets.</p>
              </>
            )}
            {stap === 4 && (
              <>
                <h2 className="kop sp-kaartkop">Voorkeursdouble</h2>
                <DoubleKeuze waarde={double} zet={setDouble} />
                <p className="os-hint">Oche gebruikt deze double in de checkout-tips. Standaard staat hij op D16; niet verplicht.</p>
                <span>
                  <button type="button" className="ok" onClick={() => setDouble(undefined)}>Geen voorkeur</button>
                </span>
              </>
            )}
          </div>

          <div className="sp-wiz-voet">
            <button type="button" className="ok" disabled={stap === 0} onClick={() => setStap(stap - 1)}>
              Terug
            </button>
            <span className="sp-wiz-rechts">
              {stap > 0 && !laatste && (
                <button type="button" className="ok ok-link" onClick={() => setStap(stap + 1)}>
                  Overslaan
                </button>
              )}
              <button type="button" className="ok ok-hoofd ok-groot" disabled={(stap === 0 && (!n || bestaat)) || bezig} onClick={verder}>
                {laatste ? 'Opslaan' : 'Verder'}
              </button>
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
