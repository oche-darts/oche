import { useState } from 'react';
import { uitgooiroutes, type RouteWeergave } from '../kern/checkout';
import { toonCode } from '../kern/pijlen';

// Onderdelen van de invoer per pijl in het wedstrijdscherm (ontwerp stap 5): route onder de restscore, pijlenrij,
// toetsenknoppen, klikbaar bord en de vensters met routes (C) en alle toetsen (?).

export const toonRoute = (route: string[]) => route.map(toonCode).join(' · ');

/** De uitgooiroute in het groen onder de restscore, kleiner het alternatief. Voor de eerste misser staat het alternatief gedempt. */
export function RouteBlok({ weergave, afgeweken, kort = false }: { weergave: RouteWeergave; afgeweken: boolean; kort?: boolean }) {
  if (weergave.soort === 'niets') return <div className={`route route-leeg ${kort ? 'route-kort' : ''}`} aria-hidden="true" />;
  if (kort) {
    // Wachtende speler: alleen de route, of niets als er met drie pijlen geen finish is.
    return weergave.soort === 'route' && weergave.route ? (
      <div className="route route-kort">
        <span className="route-hoofd kop">{toonRoute(weergave.route)}</span>
      </div>
    ) : (
      <div className="route route-leeg route-kort" aria-hidden="true" />
    );
  }
  return (
    <div className="route" aria-live="polite">
      {weergave.soort === 'route' && weergave.route && (
        <>
          <span className="route-hoofd kop">{toonRoute(weergave.route)}</span>
          {weergave.alternatief && (
            <span className={`route-alt ${afgeweken ? 'route-alt-fel' : ''}`}>
              Alternatief <b>{toonRoute(weergave.alternatief)}</b>
            </span>
          )}
        </>
      )}
      {weergave.soort === 'geen' && (
        <>
          <span className="route-hoofd route-geen kop">Geen finish mogelijk</span>
          {weergave.volgende && (
            <span className="route-alt route-alt-fel">
              Volgende beurt <b>{toonRoute(weergave.volgende)}</b>
            </span>
          )}
        </>
      )}
    </div>
  );
}

/** De drie pijlen van deze beurt: wat er al ligt en welke nu aan de beurt is. */
export function PijlenRij({ codes }: { codes: string[] }) {
  return (
    <ol className="pijlenrij" aria-label="Pijlen van deze beurt">
      {[0, 1, 2].map((i) => (
        <li key={i} className={`pijlchip ${codes[i] !== undefined ? 'pijlchip-vol' : i === codes.length ? 'pijlchip-nu' : ''} ${codes[i] === '0' ? 'pijlchip-mis' : ''}`}>
          {codes[i] !== undefined ? toonCode(codes[i]) : i === codes.length ? `Pijl ${i + 1}` : ''}
        </li>
      ))}
    </ol>
  );
}

export type PijlToets = '/' | '*' | '.' | '0' | '-' | '+' | 'c' | '?' | 'b';

/** De hulpregel als knoppen: de toetsen die niet cijfers zijn, ook met de muis of het scherm te gebruiken. */
export function PijlKnoppen({ perPijl, bord, optie }: { perPijl: boolean; bord: boolean; optie: (k: PijlToets) => void }) {
  const knop = (k: PijlToets, teken: string, tekst: string, aan = false) => (
    <button key={k} type="button" className={`hk ${aan ? 'hk-aan' : ''}`} aria-pressed={aan || undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => optie(k)} title={`${tekst} (${teken === '–' ? '–' : teken})`}>
      <b>{teken}</b>
      <span>{tekst}</span>
    </button>
  );
  return (
    <div className="hulpknoppen" role="group" aria-label="Toetsen voor invoer per pijl">
      {perPijl && knop('/', '/', 'double')}
      {perPijl && knop('*', '*', 'triple')}
      {perPijl && knop('.', '.', 'bull')}
      {perPijl && knop('0', '0', 'mis')}
      {perPijl && knop('-', '–', 'terug')}
      {knop('+', '+', perPijl ? 'per beurt' : 'per pijl')}
      {knop('c', 'C', 'routes')}
      {perPijl && knop('b', 'B', 'bord', bord)}
      {knop('?', '?', 'alle toetsen')}
    </div>
  );
}

const BORD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

/** Klikbaar dartbord (concept A): tik op het vak dat je raakte. Buiten het bord is een misser. */
export function KlikBord({ onPijl }: { onPijl: (code: string) => void }) {
  const [naam, setNaam] = useState('');
  const punt = (r: number, a: number) => [200 + r * Math.sin(a), 200 - r * Math.cos(a)];
  const ring = (r1: number, r2: number, a1: number, a2: number) => {
    const [ax, ay] = punt(r2, a1);
    const [bx, by] = punt(r2, a2);
    const [cx, cy] = punt(r1, a2);
    const [dx, dy] = punt(r1, a1);
    return `M${ax} ${ay}A${r2} ${r2} 0 0 1 ${bx} ${by}L${cx} ${cy}A${r1} ${r1} 0 0 0 ${dx} ${dy}Z`;
  };
  const delen: [number, number, 'S' | 'D' | 'T'][] = [[100, 118, 'T'], [172, 190, 'D'], [30, 100, 'S'], [118, 172, 'S']];
  const codeVan = (soort: 'S' | 'D' | 'T', n: number) => (soort === 'S' ? String(n) : `${soort}${n}`);
  const toon = (soort: 'S' | 'D' | 'T', n: number) => `${soort === 'S' ? 'Single' : soort === 'D' ? 'Double' : 'Triple'} ${n}`;
  return (
    <div className="klikbord">
      <span className="klikbord-naam" aria-live="polite">{naam || '\u00a0'}</span>
      <svg viewBox="0 0 400 400" role="group" aria-label="Dartbord: tik op het vak dat je raakte">
        <circle cx="200" cy="200" r="198" fill="#0B0F1A" stroke="#26304A" strokeWidth="3" onClick={() => onPijl('0')} onMouseEnter={() => setNaam('Mis')} onMouseLeave={() => setNaam('')} aria-label="Mis" />
        {BORD.map((n, i) => {
          const a1 = ((i - 0.5) * Math.PI) / 10;
          const a2 = ((i + 0.5) * Math.PI) / 10;
          const even = i % 2 === 0;
          const [tx, ty] = punt(181, (i * Math.PI) / 10);
          return (
            <g key={n}>
              {delen.map(([r1, r2, soort]) => (
                <path
                  key={soort + r1}
                  d={ring(r1, r2, a1, a2)}
                  fill={soort === 'S' ? (even ? '#1B2440' : '#10172B') : even ? '#3A6FD8' : '#26304A'}
                  stroke="#0B0F1A"
                  strokeWidth="1"
                  onClick={() => onPijl(codeVan(soort, n))}
                  onMouseEnter={() => setNaam(toon(soort, n))}
                  onMouseLeave={() => setNaam('')}
                  aria-label={toon(soort, n)}
                />
              ))}
              <text x={tx} y={ty + 5} textAnchor="middle" fontSize="15" fill="#a7b0c2" pointerEvents="none">{n}</text>
            </g>
          );
        })}
        <circle cx="200" cy="200" r="30" fill="#2A7F56" onClick={() => onPijl('25')} onMouseEnter={() => setNaam('Single bull (25)')} onMouseLeave={() => setNaam('')} aria-label="Single bull" />
        <circle cx="200" cy="200" r="13" fill="#FFB020" onClick={() => onPijl('Bull')} onMouseEnter={() => setNaam('Bullseye (50)')} onMouseLeave={() => setNaam('')} aria-label="Bullseye" />
      </svg>
    </div>
  );
}

/** Venster C: de beste routes voor deze rest, met wat er na een misser gebeurt. */
export function RoutesVenster({ rest, links, voorkeursdouble, onSluit }: { rest: number; links: number; voorkeursdouble?: string; onSluit: () => void }) {
  const aantal = links > 0 ? links : 3;
  const lijst = rest >= 2 && rest <= 170 ? uitgooiroutes(rest, aantal, voorkeursdouble).slice(0, 6) : [];
  const volgende = !lijst.length && rest >= 2 && rest <= 170 ? uitgooiroutes(rest, 3, voorkeursdouble)[0] : undefined;
  return (
    <>
      <h2 className="kop" id="venster-titel">Uitgooiroutes voor {rest}</h2>
      <p className="gedempt">
        Met {aantal} {aantal === 1 ? 'pijl' : 'pijlen'} · gerangschikt op minste pijlen, goede rest bij een misser en je voorkeursdouble
      </p>
      {lijst.length ? (
        <ol className="routelijst">
          {lijst.map((r, i) => (
            <li key={r.pijlen.join()} className={i === 0 ? 'routelijst-top' : ''}>
              <span className="routelijst-nr cijfer">{i + 1}</span>
              <span className="routelijst-route kop">{toonRoute(r.pijlen)}</span>
              <span className={r.risico === 0 ? 'routelijst-goed' : 'routelijst-slecht'}>
                {r.pijlen.length} {r.pijlen.length === 1 ? 'pijl' : 'pijlen'} · {r.risico === 0 ? 'na een misser nog een finish' : 'een misser kost de finish'}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p>
          Met {aantal === 1 ? 'deze pijl' : 'de pijlen die nog over zijn'} is geen finish mogelijk.
          {volgende ? ` Volgende beurt: ${toonRoute(volgende.pijlen)}.` : ' Ook met drie pijlen is er geen route.'}
        </p>
      )}
      <button type="button" className="knop" autoFocus onClick={onSluit}>
        Sluiten (C of Esc)
      </button>
    </>
  );
}

const GROEPEN: { titel: string; rijen: [string[], string, string?][] }[] = [
  {
    titel: 'Een pijl invoeren',
    rijen: [
      [['5', 'Enter'], 'Single 5'],
      [['*', '2', '0', 'Enter'], 'Triple 20'],
      [['/', '1', '6', 'Enter'], 'Double 16'],
      [['2', '5', 'Enter'], 'Single bull'],
      [['.'], 'Bullseye', 'één toets, zonder Enter'],
      [['0', 'Enter'], 'Mis'],
      [['–'], 'Laatste pijl terug', 'of Backspace op een leeg veld'],
      [['+'], 'Deze beurt per pijl of per beurt invoeren'],
    ],
  },
  {
    titel: 'Tijdens de wedstrijd',
    rijen: [
      [['0–9', 'Enter'], 'Score van de beurt invoeren (per beurt)'],
      [['C'], 'Andere uitgooiroutes'],
      [['B'], 'Klikbaar bord aan of uit (per pijl)'],
      [['Ctrl', 'Z'], 'Laatste beurt terugzetten', 'Ctrl+Y of Ctrl+Shift+Z zet hem terug'],
      [['M'], 'Caller tijdelijk stil of weer aan'],
      [['Esc'], 'Pauzemenu', 'ook P'],
      [['F'], 'Volledig scherm', 'ook F11'],
    ],
  },
  {
    titel: 'Overal en na afloop',
    rijen: [
      [['Klik'], 'Op een beurt om hem te bewerken'],
      [['Enter'], 'Omroep overslaan, of na een leg verder'],
      [['Ctrl', 'B'], 'Bug melden'],
      [['?'], 'Dit scherm'],
      [['Esc'], 'Dit scherm of een melding sluiten'],
    ],
  },
];

/** Venster ?: alle toetsen in drie groepen. */
export function ToetsenVenster({ onSluit }: { onSluit: () => void }) {
  return (
    <>
      <h2 className="kop" id="venster-titel">Alle toetsen</h2>
      <p className="gedempt">Het numpad doet het meeste werk. De letters staan op het gewone toetsenbord en botsen nooit met de invoer.</p>
      <div className="toetsgroepen">
        {GROEPEN.map((g) => (
          <section key={g.titel} className="toetsgroep">
            <h3 className="kop">{g.titel}</h3>
            {g.rijen.map(([toetsen, wat, extra]) => (
              <div key={toetsen.join() + wat} className="toetsrij">
                <span className="toetsrij-toetsen">
                  {toetsen.map((t, i) => (
                    <kbd key={i}>{t}</kbd>
                  ))}
                </span>
                <span>
                  {wat}
                  {extra && <small>{extra}</small>}
                </span>
              </div>
            ))}
          </section>
        ))}
      </div>
      <button type="button" className="knop" autoFocus onClick={onSluit}>
        Sluiten (Esc)
      </button>
    </>
  );
}
