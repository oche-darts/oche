import { useEffect, useRef, useState } from 'react';
import './spel.css';

// Klikbaar prototype van wedstrijdscherm D2. Bewust zonder echte spelregels:
// die komen in stap 2. Alleen aftrekken, beurt wisselen en herstellen.

type Beurt = { speler: 0 | 1; score: number };

const SPELERS = [
  { naam: 'Bas', kleur: 'var(--speler1)' },
  { naam: 'Tim', kleur: 'var(--speler2)' },
] as const;
const START = 501;

function rest(beurten: Beurt[], speler: 0 | 1) {
  return beurten.filter((b) => b.speler === speler).reduce((r, b) => r - b.score, START);
}

function gemiddelde(beurten: Beurt[], speler: 0 | 1) {
  const eigen = beurten.filter((b) => b.speler === speler);
  if (eigen.length === 0) return '–';
  return (eigen.reduce((s, b) => s + b.score, 0) / eigen.length).toFixed(1).replace('.', ',');
}

export function Spel() {
  const [beurten, setBeurten] = useState<Beurt[]>([]);
  const [invoer, setInvoer] = useState('');
  const [melding, setMelding] = useState('');
  const veld = useRef<HTMLInputElement>(null);

  const winnaar = ([0, 1] as const).find((s) => rest(beurten, s) === 0);
  const aanBeurt: 0 | 1 = beurten.length % 2 === 0 ? 0 : 1;

  useEffect(() => {
    veld.current?.focus();
  }, [beurten]);

  function bevestig() {
    if (winnaar !== undefined) return;
    const score = Number(invoer);
    if (invoer === '' || !Number.isInteger(score) || score > 180) {
      setMelding('Typ een score van 0 tot en met 180.');
      return;
    }
    if (score > rest(beurten, aanBeurt)) {
      setMelding('Hoger dan de rest. In dit prototype telt dat niet.');
      return;
    }
    setBeurten([...beurten, { speler: aanBeurt, score }]);
    setInvoer('');
    setMelding('');
  }

  function herstel() {
    if (invoer !== '') {
      setInvoer(invoer.slice(0, -1));
      return;
    }
    setBeurten(beurten.slice(0, -1));
    setMelding('');
  }

  function typ(cijfer: string) {
    if (invoer.length < 3) setInvoer(invoer + cijfer);
  }

  function opToets(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      bevestig();
    } else if (e.key === 'Backspace' && invoer === '') {
      e.preventDefault();
      herstel();
    } else if (e.key === 'Escape') {
      window.location.hash = '#/';
    }
  }

  const restAan = rest(beurten, aanBeurt);
  const zin =
    winnaar !== undefined
      ? `Game shot! ${SPELERS[winnaar].naam} wint de leg.`
      : restAan <= 170
        ? `${SPELERS[aanBeurt].naam}, you require ${restAan}`
        : `${SPELERS[aanBeurt].naam} to throw`;

  const rijen: { bas?: Beurt; tim?: Beurt; restBas: number; restTim: number }[] = [];
  for (let i = 0; i < beurten.length; i += 2) {
    const tot = beurten.slice(0, i + 2);
    rijen.push({ bas: beurten[i], tim: beurten[i + 1], restBas: rest(tot, 0), restTim: rest(tot, 1) });
  }

  return (
    <main className="spel">
      <h1 className="verborgen">Prototype wedstrijdscherm</h1>

      <Strook namen klasse="strook-boven" />

      <div className="spel-kaarten">
        {([0, 1] as const).map((s) => {
          const actief = s === aanBeurt && winnaar === undefined;
          return (
            <section
              key={s}
              className={`kaart ${actief ? 'kaart-actief' : 'kaart-wacht'}`}
              style={{ ['--kleur' as string]: SPELERS[s].kleur, order: s === 0 ? 0 : 2 }}
              aria-label={`${SPELERS[s].naam}, rest ${rest(beurten, s)}`}
            >
              <span className="kaart-balk" />
              {actief && <span className="kaart-label kop">Aan de beurt</span>}
              <span className="kop kaart-naam">{SPELERS[s].naam}</span>
              <span className="cijfer kaart-rest">{rest(beurten, s)}</span>
              <span className="kaart-cijfers">
                <span>Gem. {gemiddelde(beurten, s)}</span>
                <span>Laatste {beurten.filter((b) => b.speler === s).at(-1)?.score ?? '–'}</span>
              </span>
            </section>
          );
        })}

        <aside className="midden" style={{ order: 1 }}>
          <Strook klasse="strook-midden" />
          <div className="midden-oche">
            <span className="oche-plek" aria-hidden="true" />
            <span className="oche-zin" aria-live="polite">
              {zin}
            </span>
          </div>
          <span className="kop midden-kop">Beurten</span>
          <table className="beurten">
            <thead>
              <tr>
                <th>Bas</th>
                <th>Rest</th>
                <th>Tim</th>
                <th>Rest</th>
              </tr>
            </thead>
            <tbody>
              <tr className="beurten-start">
                <td />
                <td>{START}</td>
                <td />
                <td>{START}</td>
              </tr>
              {rijen.slice(-12).map((r, i) => (
                <tr key={i}>
                  <td className="cijfer">{r.bas?.score}</td>
                  <td className="cijfer">{r.restBas}</td>
                  <td className="cijfer">{r.tim?.score ?? ''}</td>
                  <td className="cijfer">{r.tim ? r.restTim : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </aside>
      </div>

      <div className="invoer">
        <label className="verborgen" htmlFor="score">
          Score van {SPELERS[aanBeurt].naam}
        </label>
        <input
          id="score"
          ref={veld}
          className="cijfer invoer-veld"
          inputMode="none"
          autoComplete="off"
          value={invoer}
          onChange={(e) => setInvoer(e.target.value.replace(/\D/g, '').slice(0, 3))}
          onKeyDown={opToets}
        />
        <p className="invoer-hulp">
          {melding ||
            (winnaar !== undefined
              ? 'Backspace = laatste beurt terug · Esc = terug naar start'
              : 'Typ de score met het numpad en druk op Enter · Backspace op een leeg veld = herstel · Esc = terug')}
        </p>
        <div className="toetsen" aria-label="Cijfertoetsen">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((c) => (
            <button key={c} type="button" className="toets cijfer" onClick={() => typ(c)}>
              {c}
            </button>
          ))}
          <button type="button" className="toets toets-herstel" onClick={herstel}>
            Herstel
          </button>
          <button type="button" className="toets cijfer" onClick={() => typ('0')}>
            0
          </button>
          <button type="button" className="toets toets-enter kop" onClick={bevestig}>
            Enter
          </button>
        </div>
      </div>
      <a className="terug" href="#/">
        Terug naar start
      </a>
    </main>
  );
}

function Strook({ namen = false, klasse }: { namen?: boolean; klasse: string }) {
  return (
    <div className={`strook ${klasse}`} aria-label="Stand in legs: 0 tegen 0, leg 1">
      <span className="strook-kleur" style={{ background: SPELERS[0].kleur }} />
      <span className="strook-vak">
        {namen && <span className="kop strook-naam">Bas</span>}
        <Bolletjes />
      </span>
      <span className="strook-leg kop">Leg 1</span>
      <span className="strook-vak strook-rechts">
        <Bolletjes />
        {namen && <span className="kop strook-naam strook-naam-uit">Tim</span>}
      </span>
      <span className="strook-kleur" style={{ background: SPELERS[1].kleur }} />
    </div>
  );
}

function Bolletjes() {
  return (
    <span className="bolletjes" aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  );
}
