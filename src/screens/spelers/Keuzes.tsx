import { KLEUREN } from '../../kern/kleuren';
import { initialen } from '../../kern/kleuren';
import type { Speler } from '../../kern/typen';
import { IcoVerder, IcoVinkje } from '../../ui/iconen';

/** De acht spelerskleuren; een klein rondje met letters laat zien welke speler de kleur al heeft. */
export function KleurKeuze({ waarde, zet, anderen, naam }: { waarde: string; zet: (id: string) => void; anderen: Speler[]; naam: string }) {
  return (
    <div className="sp-kleuren" role="radiogroup" aria-label={`Kleur van ${naam}`}>
      {KLEUREN.map((k) => {
        const bezet = anderen.find((s) => s.kleur === k.id);
        return (
          <button key={k.id} type="button" role="radio" aria-checked={waarde === k.id} className={`sp-kleur ${waarde === k.id ? 'sp-kleur-aan' : ''}`} onClick={() => zet(k.id)} title={bezet ? `${k.naam} (${bezet.naam} gebruikt deze ook)` : k.naam}>
            <span className="sp-kleur-rond" style={{ background: k.hex }}>
              {waarde === k.id && <IcoVinkje grootte={22} />}
              {bezet && waarde !== k.id && <span className="sp-kleur-bezet">{initialen(bezet.naam)}</span>}
            </span>
            <span className="sp-kleur-naam">{k.naam}</span>
          </button>
        );
      })}
    </div>
  );
}

export const DOUBLES = [...Array.from({ length: 20 }, (_, i) => `D${i + 1}`), 'Bull'];

/** Voorkeursdouble met pijltjes; standaard D16. */
export function DoubleKeuze({ waarde, zet }: { waarde: string | undefined; zet: (d: string | undefined) => void }) {
  const idx = DOUBLES.indexOf(waarde ?? '');
  const verschuif = (d: number) => zet(DOUBLES[(((idx < 0 ? 15 : idx) + d) % DOUBLES.length + DOUBLES.length) % DOUBLES.length]);
  return (
    <div className="sp-double">
      <button type="button" className="sp-pijl" aria-label="Vorige double" onClick={() => verschuif(-1)}>
        <span style={{ display: 'inline-flex', transform: 'rotate(180deg)' }}>
          <IcoVerder />
        </span>
      </button>
      <b className="kop sp-double-waarde" aria-live="polite">
        {waarde ?? 'Geen'}
      </b>
      <button type="button" className="sp-pijl" aria-label="Volgende double" onClick={() => verschuif(1)}>
        <IcoVerder />
      </button>
    </div>
  );
}

export const STANDAARD_DOUBLE = 'D16';
