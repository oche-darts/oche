import { useEffect, useRef, useState } from 'react';
import { initialen, kleurHex } from '../kern/kleuren';
import { laadProfiel, type Profiel as ProfielData, type ProfielKaart } from '../kern/profiel';
import { db } from '../kern/systeem';
import { IcoPotlood, IcoTerug } from '../ui/iconen';
import '../ui/stijl.css';
import './profiel.css';

type Filter = 'alles' | 'x01' | 'cricket' | 'training' | 'teams';
const FILTERS: { id: Filter; naam: string }[] = [
  { id: 'alles', naam: 'Alles' },
  { id: 'x01', naam: 'X01' },
  { id: 'cricket', naam: 'Cricket' },
  { id: 'training', naam: 'Training' },
  { id: 'teams', naam: 'Teams' },
];

const passend = (k: ProfielKaart, f: Filter) => f === 'alles' || (f === 'teams' ? k.team : f === 'x01' ? k.soort === 'x01' && !k.team : k.soort === f);

const getal = (n: number) => n.toLocaleString('nl-NL');

/** Spelersprofiel (ontwerp D · Combinatie): zijpaneel met niveau-ring, filters en een wand met wedstrijdkaarten. */
export function Profiel({ id }: { id: string }) {
  const [profiel, setProfiel] = useState<ProfielData | null | undefined>(undefined);
  const [filter, setFilter] = useState<Filter>('alles');
  const [kleurPlek, setKleurPlek] = useState(0);
  const [stip, setStip] = useState(0);
  const rij = useRef<HTMLUListElement>(null);

  useEffect(() => {
    void (async () => {
      const p = await laadProfiel(id);
      setProfiel(p ?? null);
      if (p) setKleurPlek((await db().spelers.toArray()).findIndex((s) => s.id === id));
    })();
  }, [id]);

  if (profiel === undefined) return null;
  if (profiel === null)
    return (
      <main className="os">
        <a className="os-terug" href="#/spelers">
          <IcoTerug /> Spelers
        </a>
        <p className="os-hint">Deze speler bestaat niet (meer).</p>
      </main>
    );

  const { speler, niveau, titel, volgende, xp, kaarten } = profiel;
  const kleur = kleurHex(speler.kleur, Math.max(0, kleurPlek));
  const zichtbaar = kaarten.filter((k) => passend(k, filter));
  const omtrek = 2 * Math.PI * 76;
  const open = (k: ProfielKaart) => {
    window.location.hash = `#/kaart/${k.wedstrijdId}/${k.plek}`;
  };

  return (
    <main className="pf" style={{ ['--kleur' as string]: kleur }}>
      <header className="pf-balk">
        <a className="os-terug" href="#/spelers">
          <IcoTerug /> Spelers
        </a>
        <a className="pf-bewerk" href={`#/spelers/${speler.id}`}>
          <IcoPotlood />
          <span>Profiel bewerken</span>
        </a>
      </header>

      <div className="pf-raster">
        <aside className="pf-paneel" aria-label={`Profiel van ${speler.naam}`}>
          <div className="pf-wie">
            <span className="avatar avatar-groot" style={{ background: kleur }}>
              {initialen(speler.naam)}
            </span>
            <div>
              <h1 className="kop pf-naam">{speler.naam}</h1>
              {speler.bijnaam && <p className="pf-bijnaam">“{speler.bijnaam}”</p>}
            </div>
          </div>
          <div className="pf-niveau">
            <svg className="pf-ring" viewBox="0 0 176 176" role="img" aria-label={`Niveau ${niveau.niveau}, ${Math.round(niveau.deel * 100)} procent naar het volgende niveau`}>
              <circle cx="88" cy="88" r="76" fill="none" stroke="#26304a" strokeWidth="14" />
              <circle cx="88" cy="88" r="76" fill="none" stroke="#6fb0ff" strokeWidth="14" strokeLinecap="round" strokeDasharray={omtrek} strokeDashoffset={omtrek * (1 - niveau.deel)} transform="rotate(-90 88 88)" />
              <text x="88" y="98" textAnchor="middle" className="pf-ring-getal cijfer">
                {niveau.niveau}
              </text>
              <text x="88" y="126" textAnchor="middle" className="pf-ring-label">
                NIVEAU
              </text>
            </svg>
            <div className="pf-niveau-tekst">
              <p className="kop pf-titel">{titel}</p>
              <p className="pf-xp cijfer">
                {getal(niveau.binnen)} / {getal(niveau.duur)} XP
              </p>
              <p className="pf-nog">
                {volgende || niveau.niveau < 50 ? `Nog ${getal(niveau.duur - niveau.binnen)} XP naar niveau ${niveau.niveau + 1}` : 'Hoogste niveau bereikt'}
              </p>
            </div>
          </div>
          {volgende && (
            <div className="pf-volgende">
              <span>Volgende titel</span>
              <b className="kop">{volgende.titel}</b>
              <small>vanaf niveau {volgende.vanaf}</small>
            </div>
          )}
          <p className="pf-totaal">{getal(xp)} XP in totaal</p>
        </aside>

        <section className="pf-wand" aria-label="Wedstrijden">
          <div className="pf-vakken pf-vakken-boven">
            <div className="pf-vak">
              <span className="pf-vak-icoon" aria-hidden="true">🏅</span>
              <div>
                <b className="kop">Badgekast</b> <span className="pf-later">Komt later</span>
                <p>Je uitgelichte badges.</p>
              </div>
            </div>
            <div className="pf-vak">
              <span className="pf-vak-icoon" aria-hidden="true">📈</span>
              <div>
                <b className="kop">Kerncijfers</b> <span className="pf-later">Komt later</span>
                <p>Gemiddelde, checkout-% en meer.</p>
              </div>
            </div>
          </div>
          <div className="pf-filters" role="group" aria-label="Filter op soort wedstrijd">
            {FILTERS.map((f) => (
              <button key={f.id} type="button" className={filter === f.id ? 'pf-chip pf-chip-aan' : 'pf-chip'} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                {f.naam}
                {f.id === 'alles' ? ` · ${kaarten.length}` : ''}
              </button>
            ))}
          </div>

          {zichtbaar.length === 0 ? (
            <p className="pf-leeg">{kaarten.length === 0 ? `${speler.naam} heeft nog geen afgeronde wedstrijden. Na de eerste wedstrijd verschijnt hier de kaart.` : 'Geen wedstrijden van deze soort.'}</p>
          ) : (
            <ul
              className="pf-kaarten"
              ref={rij}
              onScroll={(e) => {
                const r = e.currentTarget;
                setStip(Math.round(r.scrollLeft / Math.max(1, r.firstElementChild?.clientWidth ?? 1)));
              }}
            >
              {zichtbaar.map((k) => (
                <li key={k.wedstrijdId}>
                  <KaartTegel k={k} speler={speler.naam} kleur={kleur} open={() => open(k)} />
                </li>
              ))}
            </ul>
          )}
          {zichtbaar.length > 1 && (
            <div className="pf-stippen" aria-hidden="true">
              {zichtbaar.slice(0, 6).map((_, i) => (
                <i key={i} className={i === Math.min(stip, 5) ? 'aan' : ''} />
              ))}
            </div>
          )}

        </section>
      </div>
    </main>
  );
}

function KaartTegel({ k, speler, kleur, open }: { k: ProfielKaart; speler: string; kleur: string; open: () => void }) {
  const { data, sessie } = k;
  const eigen = sessie.eenheden[k.plek];
  const ander = sessie.eenheden.find((_, i) => i !== k.plek);
  const datum = new Date(k.datum).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }).replace('.', '');
  const [mijn, hun] = data.uitslag.split('–');
  const gem = data.cellen[0];
  const fin = data.cellen[3];
  const uitkomst = k.record ? 'record' : data.gewonnen ? 'gewonnen' : 'verloren';
  return (
    <button type="button" className="pf-tegel" style={{ ['--streep' as string]: eigen?.kleur ?? kleur }} onClick={open} aria-label={`${datum}, ${speler} ${data.uitslag} ${data.tegen}. Open de wedstrijdkaart.`}>
      <span className="pf-tegel-kop">
        <span className="pf-datum">{datum}</span>
        <span className="pf-soort kop">X01 · {sessie.spel.inst.start}</span>
      </span>
      <span className="pf-tegel-score">
        <span className="pf-speler">
          <span className="avatar pf-avatar" style={{ background: eigen?.kleur ?? kleur }}>
            {initialen(eigen?.naam ?? speler)}
          </span>
          <small>{eigen?.naam ?? speler}</small>
        </span>
        <b className="kop pf-uitslag">
          {mijn} – {hun}
        </b>
        <span className="pf-speler">
          <span className="avatar pf-avatar" style={{ background: ander?.kleur ?? '#5b6580' }}>
            {initialen(ander?.naam ?? data.tegen)}
          </span>
          <small>{data.tegen}</small>
        </span>
      </span>
      <span className="pf-regels">
        <span>
          {gem.label === 'GEMIDDELDE' || gem.label === 'TEAMGEMIDDELDE' ? 'Gem.' : gem.label} <b>{gem.waarde}</b>
        </span>
        <span>
          Hoogste finish <b>{fin.waarde}</b>
        </span>
      </span>
      <span className="pf-voet">
        <span className={`pf-uitkomst pf-${uitkomst}`}>
          {uitkomst === 'gewonnen' ? '✓ Gewonnen' : uitkomst === 'verloren' ? '✕ Verloren' : '☆ Persoonlijk record'}
        </span>
        <b className="pf-xp-tegel cijfer">{k.xp > 0 ? `+${k.xp} XP` : ''}</b>
      </span>
    </button>
  );
}
