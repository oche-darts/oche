import { useCallback, useEffect, useMemo, useState } from 'react';
import { initialen } from '../kern/kleuren';
import { bewaarXp, bouwSessie, maakGastVast, type Hoogtepunt, type Kerncijfers, type Sessie as SessieData, type SessieEenheid, type SessieXp } from '../kern/sessie';
import { revanche } from '../kern/spel';
import { vormTekst } from '../kern/wedstrijd';
import { niveauVan } from '../kern/xp';
import { Oche } from '../oche/Oche';
import '../ui/stijl.css';
import './sessie.css';

const SOORT: Record<Hoogtepunt['soort'], string> = {
  'beste-leg': 'Beste leg',
  hoog: 'Hoogtepunt',
  nieuw: 'Nieuw',
  record: 'Record',
  beslissend: 'Beslissend',
};

const komma = (x: number | undefined, d = 1) => (x === undefined ? '–' : x.toFixed(d).replace('.', ','));
const getal = (x: number | undefined) => (x === undefined ? '–' : String(x));
const checkout = (c: Kerncijfers) => (c.dubbelPijlen ? `${Math.round((c.uitgooien / c.dubbelPijlen) * 100)}% · ${c.uitgooien}/${c.dubbelPijlen}` : '–');
const checkoutDeel = (c: Kerncijfers) => (c.dubbelPijlen ? c.uitgooien / c.dubbelPijlen : undefined);
const plekTekst = (h: Pick<Hoogtepunt, 'set' | 'legInSet'>, metSets: boolean) => (metSets ? `Set ${h.set} · leg ${h.legInSet}` : `Leg ${h.legInSet}`);

/** Sessieoverzicht na een wedstrijd (ontwerp 13, Wedstrijdlijn): uitslag, lijn met vlaggen, kerncijfers, XP en knoppen. */
export function Sessie({ id }: { id: string }) {
  const [sessie, setSessie] = useState<SessieData | null | undefined>(undefined);
  const [alle, setAlle] = useState(false);
  const [paneel, setPaneel] = useState<'tabel' | 'radar'>('tabel');
  const [gastPaneel, setGastPaneel] = useState<number | null>(null);
  const [balk, setBalk] = useState(false);

  const laad = useCallback(async () => {
    const s = await bouwSessie(id);
    setSessie(s ?? null);
    if (s) await bewaarXp(s);
  }, [id]);

  useEffect(() => {
    void laad();
  }, [laad]);

  useEffect(() => {
    if (!sessie) return;
    const t = setTimeout(() => setBalk(true), 600);
    return () => clearTimeout(t);
  }, [sessie]);

  useEffect(() => {
    const opToets = (e: KeyboardEvent) => {
      const invoerveld = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (invoerveld && e.key !== 'Escape') return;
      if (e.key === 'Escape') {
        if (gastPaneel !== null) setGastPaneel(null);
        else if (alle) setAlle(false);
      } else if (e.key === 'Enter' && gastPaneel === null && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLAnchorElement)) {
        window.location.hash = '#/';
      }
    };
    window.addEventListener('keydown', opToets);
    return () => window.removeEventListener('keydown', opToets);
  }, [alle, gastPaneel]);

  if (sessie === undefined) return null;
  if (sessie === null)
    return (
      <main className="pagina">
        <h1 className="kop">Deze wedstrijd bestaat niet</h1>
        <a href="#/">Terug naar start</a>
      </main>
    );

  const { spel, eenheden, score } = sessie;
  const metSets = !!spel.vorm.sets;
  const datum = new Date(spel.wedstrijd.start).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' });
  const winnaar = sessie.winnaar;
  const viertal = eenheden.length > 2;

  async function opRevanche() {
    window.location.hash = `#/spel/${await revanche(spel)}`;
  }

  return (
    <main className="se" aria-labelledby="se-titel">
      <header className="se-kop">
        <span className="se-tag kop">
          <span id="se-titel">Sessie klaar</span>
        </span>
        <span className="se-meta">
          X01 · {spel.inst.start} · {eenheden.length > 2 ? `${eenheden.length} ${spel.eenheden.some((x) => x.team) ? 'teams' : 'spelers'} · ` : ''}
          {vormTekst(spel.vorm)} · {datum}
        </span>
      </header>

      <Uitslag sessie={sessie} winnaar={winnaar} />

      <div className="se-midden">
        <section className="se-kaart se-lijn" aria-label="Gemiddelde tijdens de wedstrijd">
          <div className="se-kaartkop">
            <h2 className="kop">Gemiddelde tijdens de wedstrijd</h2>
            <span className="se-klein">per leg · vlaggen zijn de hoogtepunten</span>
            <ul className="se-legenda">
              {eenheden.map((e) => (
                <li key={e.id} style={{ ['--kleur' as string]: e.kleur }}>
                  <span className="se-punt" /> {e.naam}
                </li>
              ))}
            </ul>
          </div>
          <Lijn sessie={sessie} />
        </section>

        {alle ? (
          <AlleCijfers sessie={sessie} paneel={paneel} setPaneel={setPaneel} sluit={() => setAlle(false)} />
        ) : (
          <section className="se-kaart se-kern" aria-label="Kerncijfers">
            <div className="se-kaartkop">
              <h2 className="kop">Kerncijfers</h2>
              <button type="button" className="se-knopje" onClick={() => setAlle(true)} aria-expanded={false}>
                Alle cijfers ▸
              </button>
            </div>
            {viertal ? <KernTabel sessie={sessie} /> : <KernDuel sessie={sessie} />}
          </section>
        )}
        <section className="se-kaart se-hoogblok">
          <h2 className="se-hoog-kop-h kop">Hoogtepunten</h2>
          <ol className="se-hoogtepunten" aria-label="Hoogtepunten">
              {sessie.hoogtepunten.map((h, i) => (
                <li key={h.nummer} className={`se-hoog se-hoog-${h.soort}`} style={{ ['--kleur' as string]: eenheden[h.eenheid].kleur, ['--i' as string]: i }}>
                  <span className="se-nr kop">{h.nummer}</span>
                  <span className="se-hoog-tekst">
                    <span className="se-hoog-kop">
                      <b className="kop">{SOORT[h.soort]}</b> {plekTekst(h, metSets)}
                    </span>
                    <span className="se-hoog-titel">{h.titel}</span>
                    {h.detail && <span className="se-klein">{h.detail}</span>}
                    <span className="se-hoog-naam">{eenheden[h.eenheid].naam}</span>
                  </span>
                </li>
              ))}
              {sessie.hoogtepunten.length === 0 && <li className="se-klein">Geen hoogtepunten in deze wedstrijd.</li>}
            </ol>
        </section>
      </div>

      <footer className="se-voet">
        <div className={`se-xp ${viertal ? 'se-xp-veel' : ''}`}>
          {eenheden.flatMap((eh, i) => {
            const rij = sessie.xp[i]
              ? [{ sleutel: eh.id, e: eh, x: sessie.xp[i]!, gastKnop: true }]
              : sessie.ledenXp[i].map((l) => ({ sleutel: l.id, e: { ...eh, naam: l.naam, gast: l.gast }, x: l as SessieXp, gastKnop: false }));
            return rij.map(({ sleutel, e, x, gastKnop }) => {
            const omhoog = x.naar.niveau > x.van.niveau;
            const van = omhoog ? 0 : x.van.deel;
            return (
              <div key={sleutel} className="se-xp-speler" style={{ ['--kleur' as string]: e.kleur }}>
                <div className="se-xp-naam">
                  <span className="se-punt" /> {e.naam}
                  {e.gast && <span className="se-gast">Gast</span>}
                </div>
                {e.gast ? (
                  <p className="se-klein se-xp-gast">
                    Als vast profiel: +{x.nieuw} XP, direct niveau {x.naar.niveau}
                  </p>
                ) : (
                  <div className="se-xp-kop">
                    <b className="cijfer se-xp-plus">+{x.nieuw} XP</b>
                    {omhoog ? (
                      <>
                        <span className="se-niveau kop">Niveau omhoog</span>
                        <span className="cijfer se-xp-nivs">
                          {x.van.niveau} → {x.naar.niveau}
                        </span>
                      </>
                    ) : (
                      <span className="se-klein">Niveau {x.naar.niveau}</span>
                    )}
                  </div>
                )}
                <div className="se-balk" role="progressbar" aria-valuenow={Math.round(x.naar.deel * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`XP-balk van ${e.naam}`}>
                  <span className="se-balk-oud" style={{ width: `${van * 100}%` }} />
                  <span className="se-balk-nieuw" style={{ left: `${van * 100}%`, width: balk ? `${Math.max(0, x.naar.deel - van) * 100}%` : '0%' }} />
                </div>
                {e.gast && !gastKnop ? null : e.gast ? (
                  <button type="button" className="se-knopje se-knopje-groen" onClick={() => setGastPaneel(i)}>
                    Maak vast profiel
                  </button>
                ) : (
                  !viertal && (
                    <ul className="se-chips">
                      {x.regels.map((r) => (
                        <li key={r.sleutel}>
                          {r.tekst} <b>+{r.xp}</b>
                        </li>
                      ))}
                    </ul>
                  )
                )}
              </div>
            );
            });
          })}
        </div>
        <div className="se-acties">
        <a className="se-kaartje" href={`#/kaart/${spel.wedstrijd.id}`}>
          <span className="se-kaartje-plaatje kop">{score.join('–')}</span>
          <small>Wedstrijdkaart</small>
        </a>
        <div className="se-knoppen">
          <button type="button" className="se-revanche kop" onClick={() => void opRevanche()}>
            Revanche
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 12a8 8 0 1 1-2.4-5.7" />
              <path d="M20 3v5h-5" />
            </svg>
          </button>
          <a className="se-klaar kop" href="#/">
            Klaar
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 5v7H5" />
              <path d="M10 7l-5 5 5 5" />
            </svg>
          </a>
        </div>
        </div>
      </footer>

      {gastPaneel !== null && (
        <GastPaneel
          sessie={sessie}
          plek={gastPaneel}
          sluit={() => setGastPaneel(null)}
          gemaakt={() => {
            setGastPaneel(null);
            void laad();
          }}
        />
      )}
    </main>
  );
}

function Rondje({ e, klein = false }: { e: SessieEenheid; klein?: boolean }) {
  return (
    <span className={`se-rondje kop ${klein ? 'se-rondje-klein' : ''}`} style={{ background: e.kleur }} aria-hidden="true">
      {initialen(e.naam)}
    </span>
  );
}

function Uitslag({ sessie, winnaar }: { sessie: SessieData; winnaar: number | undefined }) {
  const { eenheden, score, sets, spel } = sessie;
  const metSets = !!spel.vorm.sets;
  return (
    <section className="se-uitslag" aria-label="Uitslag">
      <Oche className="se-oche" uitdrukking="extatisch" beweeg={1} />
      <div className="se-wint">
        {winnaar !== undefined && <span className="se-wint-tag kop">{eenheden[winnaar].naam} wint</span>}
        <small>{vormTekst(spel.vorm)}</small>
      </div>
      <div className="se-score">
        {eenheden.map((e, i) => (
          <span key={e.id} className="se-score-speler">
            {i > 0 && <span className="se-streep cijfer">–</span>}
            <Rondje e={e} />
            {eenheden.length <= 2 && <span className="se-score-naam kop">{e.naam}</span>}
            <b className={`cijfer se-score-getal ${i === winnaar ? 'se-score-win' : ''}`}>{score[i]}</b>
            {e.gast && eenheden.length <= 2 && <span className="se-gast">Gast</span>}
          </span>
        ))}
      </div>
      {!metSets && sessie.legWinnaars.length > 0 && (
        <div className="se-sets">
          <ul>
            {sessie.legWinnaars.map((w, i) => (
              <li key={i} className="cijfer" style={{ ['--kleur' as string]: eenheden[w].kleur }}>
                <span className="se-setnr">{i + 1}</span> {eenheden[w].naam}
              </li>
            ))}
          </ul>
          <small>Winnaar per leg</small>
        </div>
      )}
      {metSets && (
        <div className="se-sets">
          <ul>
            {sets.map((s) => (
              <li key={s.set} className="cijfer" style={{ ['--kleur' as string]: eenheden[s.winnaar].kleur }}>
                <span className="se-setnr">{s.set}</span> {s.legs.join('–')}
              </li>
            ))}
          </ul>
          <small>Sets · legs {sessie.legsTotaal.join(' – ')}</small>
        </div>
      )}
    </section>
  );
}

// ---------- De lijn ----------

function useSmal(): boolean {
  const [smal, setSmal] = useState(() => window.matchMedia('(max-width: 600px)').matches);
  useEffect(() => {
    const m = window.matchMedia('(max-width: 600px)');
    const op = () => setSmal(m.matches);
    m.addEventListener('change', op);
    return () => m.removeEventListener('change', op);
  }, []);
  return smal;
}

function Lijn({ sessie }: { sessie: SessieData }) {
  const { lijn, eenheden, hoogtepunten, spel } = sessie;
  const metSets = !!spel.vorm.sets;
  const smal = useSmal();
  const B = smal ? 340 : 600;
  const H = smal ? 230 : 190;
  const links = 36;
  const rechts = 46;
  const boven = 34;
  const onder = 24;
  const alleWaarden = lijn.flatMap((p) => p.waarden).filter((w): w is number => w !== undefined);
  const lo = Math.floor(((alleWaarden.length ? Math.min(...alleWaarden) : 40) - 2) / 10) * 10;
  const hi = Math.max(lo + 20, Math.ceil(((alleWaarden.length ? Math.max(...alleWaarden) : 60) + 2) / 10) * 10);
  const n = lijn.length;
  const x = (i: number) => (n <= 1 ? (links + B - rechts) / 2 : links + (i / (n - 1)) * (B - links - rechts));
  const y = (w: number) => boven + (1 - (w - lo) / (hi - lo)) * (H - boven - onder);
  // Hulplijnen: minimaal 2, maximaal 5. Bij een groot bereik wordt de stap groter.
  const ticks: number[] = [];
  for (const stap of [10, 20, 25, 50, 100, 200, 500]) {
    ticks.length = 0;
    for (let t = Math.ceil(lo / stap) * stap; t <= hi; t += stap) ticks.push(t);
    if (ticks.length <= 5) break;
  }
  if (ticks.length < 2) ticks.splice(0, ticks.length, lo, hi);

  // Banden per set, met de naam eronder.
  // Zonder sets en met weinig legs (een fijne lijn met meer punten per leg) zijn de banden de legs zelf.
  const fijn = lijn.length > new Set(lijn.map((p) => p.leg)).size;
  const metBanden = metSets || fijn;
  const sleutel = (p: (typeof lijn)[number]) => (metSets ? p.set : p.leg + 1);
  const groepen: { set: number; van: number; tot: number }[] = [];
  lijn.forEach((p, i) => {
    const laatste = groepen[groepen.length - 1];
    if (laatste && laatste.set === sleutel(p)) laatste.tot = i;
    else groepen.push({ set: sleutel(p), van: i, tot: i });
  });
  /** Plek in de lijn van het laatste punt van een leg: daar hoort de vlag. */
  const vlagPlek = (leg: number) => {
    const plek = lijn.findIndex((p) => p.leg === leg && p.legEinde);
    return plek < 0 ? leg : plek;
  };
  const kant = (i: number, richting: -1 | 1) => (n <= 1 ? (richting < 0 ? links : B - rechts) : x(i) + richting * ((B - links - rechts) / (n - 1) / 2));

  return (
    <svg className="se-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Lijn van het gemiddelde per leg van ${eenheden.map((e) => e.naam).join(', ')}`}>
      {metBanden &&
        groepen.map((g, k) => (
          <rect key={g.set} x={kant(g.van, -1)} y={boven - 6} width={kant(g.tot, 1) - kant(g.van, -1)} height={H - boven - onder + 6} fill={k % 2 ? 'rgba(255,255,255,0.0)' : 'rgba(255,255,255,0.045)'} />
        ))}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={links} x2={B - rechts} y1={y(t)} y2={y(t)} stroke="#26304a" strokeDasharray="2 4" />
          <text x={links - 8} y={y(t) + 4} textAnchor="end" className="se-as">
            {t}
          </text>
        </g>
      ))}
      {metBanden
        ? groepen.map((g) => (
            <text key={g.set} x={(kant(g.van, -1) + kant(g.tot, 1)) / 2} y={H - 6} textAnchor="middle" className="se-as">
              {metSets ? 'set' : 'leg'} {g.set}
            </text>
          ))
        : n <= 12 &&
          lijn.map((_, i) => (
            <text key={i} x={x(i)} y={H - 6} textAnchor="middle" className="se-as">
              leg {i + 1}
            </text>
          ))}
      {(() => {
        // De eindcijfers komen naast elkaar te staan als de lijnen dicht bij elkaar eindigen: schuif ze uit elkaar.
        const eindY = eenheden.map((_, k) => {
          const w = lijn[lijn.length - 1].waarden[k];
          return w === undefined ? undefined : y(w);
        });
        const volgorde = eindY.map((v, k) => ({ v, k })).filter((o): o is { v: number; k: number } => o.v !== undefined).sort((a, b) => a.v - b.v);
        const label: Record<number, number> = {};
        volgorde.forEach((o, i) => {
          label[o.k] = i > 0 && o.v - label[volgorde[i - 1].k] < 14 ? label[volgorde[i - 1].k] + 14 : o.v;
        });
        return eenheden.map((e, k) => {
          const punten = lijn.map((p, i) => (p.waarden[k] === undefined ? null : [x(i), y(p.waarden[k]!)] as const)).filter((p): p is readonly [number, number] => p !== null);
          if (!punten.length) return null;
          const einde = punten[punten.length - 1];
          const slot = lijn[lijn.length - 1].waarden[k]!;
          return (
            <g key={e.id} className="se-lijntje" style={{ ['--kleur' as string]: e.kleur }}>
              <polyline points={punten.map((p) => p.join(',')).join(' ')} fill="none" stroke={e.kleur} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" pathLength={1} />
              <circle cx={einde[0]} cy={einde[1]} r="4" fill={e.kleur} />
              <text x={einde[0] + 8} y={(label[k] ?? einde[1]) + 4} fill={e.kleur} className="se-eind">
                {komma(slot)}
              </text>
            </g>
          );
        });
      })()}
      {hoogtepunten.map((h, i) => {
        const plek = vlagPlek(h.leg);
        const w = lijn[plek]?.waarden[h.eenheid];
        if (w === undefined) return null;
        const kleur = eenheden[h.eenheid].kleur;
        // Vlaggen op dezelfde leg staan naast elkaar, zodat er geen onder een ander verdwijnt.
        const zelfde = hoogtepunten.filter((o) => o.leg === h.leg);
        const vx = x(plek) + (zelfde.indexOf(h) - (zelfde.length - 1) / 2) * 22;
        return (
          <g key={h.nummer} className="se-vlag" style={{ ['--i' as string]: i }}>
            <line x1={vx} x2={x(plek)} y1={boven - 8} y2={y(w)} stroke={kleur} strokeWidth="1.5" strokeDasharray="1.5 3" strokeLinecap="round" />
            {/* Het punt zoals ontworpen: een lichte ring, de spelerskleur en een donkere kern. */}
            <circle cx={x(plek)} cy={y(w)} r="8" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" />
            <circle cx={x(plek)} cy={y(w)} r="6" fill={kleur} />
            <circle cx={x(plek)} cy={y(w)} r="3.2" fill="#0b0f1a" />
            <circle cx={vx} cy={boven - 14} r="10" fill={kleur} stroke="#0b0f1a" strokeWidth="2.5" />
            <text x={vx} y={boven - 10.2} textAnchor="middle" className="se-vlagnr">
              {h.nummer}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ---------- Kerncijfers ----------

function KernDuel({ sessie }: { sessie: SessieData }) {
  const { cijfers, eenheden } = sessie;
  const rijen: { naam: string; links: string; rechts: string; beste?: 0 | 1 }[] = [
    { naam: 'Gemiddelde', links: komma(cijfers[0].gemiddelde), rechts: komma(cijfers[1].gemiddelde), beste: beter(cijfers[0].gemiddelde, cijfers[1].gemiddelde) },
    { naam: 'First-9', links: komma(cijfers[0].first9), rechts: komma(cijfers[1].first9), beste: beter(cijfers[0].first9, cijfers[1].first9) },
    { naam: 'Checkout', links: checkout(cijfers[0]), rechts: checkout(cijfers[1]), beste: beter(checkoutDeel(cijfers[0]), checkoutDeel(cijfers[1])) },
    { naam: 'Hoogste finish', links: getal(cijfers[0].hoogsteFinish), rechts: getal(cijfers[1].hoogsteFinish), beste: beter(cijfers[0].hoogsteFinish, cijfers[1].hoogsteFinish) },
  ];
  return (
    <div className="se-duel">
      <div className="se-duel-namen">
        {eenheden.map((e, i) => (
          <span key={e.id} className={i ? 'se-rechts' : ''} style={{ ['--kleur' as string]: e.kleur }}>
            <span className="se-punt" /> {e.naam}
          </span>
        ))}
      </div>
      {rijen.map((r) => (
        <div key={r.naam} className="se-duel-rij">
          <b className={`cijfer ${r.beste === 0 ? 'se-beste' : ''}`}>{r.links}</b>
          <span className="se-duel-label">{r.naam}</span>
          <b className={`cijfer se-rechts ${r.beste === 1 ? 'se-beste' : ''}`}>{r.rechts}</b>
        </div>
      ))}
    </div>
  );
}

function beter(a?: number, b?: number): 0 | 1 | undefined {
  if (a === undefined || b === undefined || a === b) return undefined;
  return a > b ? 0 : 1;
}

function KernTabel({ sessie }: { sessie: SessieData }) {
  const { cijfers, eenheden } = sessie;
  const rijen: { naam: string; waarde: (c: Kerncijfers) => string; getal: (c: Kerncijfers) => number | undefined }[] = [
    { naam: 'Gemiddelde', waarde: (c) => komma(c.gemiddelde), getal: (c) => c.gemiddelde },
    { naam: 'First-9', waarde: (c) => komma(c.first9), getal: (c) => c.first9 },
    { naam: 'Checkout', waarde: (c) => (c.dubbelPijlen ? `${Math.round((c.uitgooien / c.dubbelPijlen) * 100)}%` : '–'), getal: checkoutDeel },
    { naam: 'Hoogste finish', waarde: (c) => getal(c.hoogsteFinish), getal: (c) => c.hoogsteFinish },
  ];
  return <Tabel eenheden={eenheden} cijfers={cijfers} rijen={rijen} />;
}

function Tabel({
  eenheden,
  cijfers,
  rijen,
}: {
  eenheden: SessieEenheid[];
  cijfers: Kerncijfers[];
  rijen: { naam: string; waarde: (c: Kerncijfers) => string; getal?: (c: Kerncijfers) => number | undefined }[];
}) {
  return (
    <table className="se-tabel">
      <thead>
        <tr>
          <td />
          {eenheden.map((e) => (
            <th key={e.id} scope="col">
              <Rondje e={e} klein />
              <span className="se-tabel-naam kop">{eenheden.length <= 4 ? e.naam : ''}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rijen.map((r) => {
          const w = r.getal ? cijfers.map(r.getal) : [];
          const top = w.filter((x): x is number => x !== undefined);
          const max = top.length ? Math.max(...top) : undefined;
          return (
            <tr key={r.naam}>
              <th scope="row">{r.naam}</th>
              {cijfers.map((c, i) => (
                <td key={eenheden[i].id} className={`cijfer ${max !== undefined && w[i] === max && new Set(top).size > 1 ? 'se-beste' : ''}`}>
                  {r.waarde(c)}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function AlleCijfers({ sessie, paneel, setPaneel, sluit }: { sessie: SessieData; paneel: 'tabel' | 'radar'; setPaneel: (p: 'tabel' | 'radar') => void; sluit: () => void }) {
  const { cijfers, eenheden } = sessie;
  const [keuze, setKeuze] = useState<number | null>(null);
  const rijen = [
    { naam: '3-dart-gemiddelde', waarde: (c: Kerncijfers) => komma(c.gemiddelde), getal: (c: Kerncijfers) => c.gemiddelde },
    { naam: 'First-9', waarde: (c: Kerncijfers) => komma(c.first9), getal: (c: Kerncijfers) => c.first9 },
    { naam: 'Checkout', waarde: (c: Kerncijfers) => (c.dubbelPijlen ? `${Math.round((c.uitgooien / c.dubbelPijlen) * 100)}%` : '–'), getal: checkoutDeel },
    { naam: 'Hoogste beurt', waarde: (c: Kerncijfers) => getal(c.hoogsteBeurt), getal: (c: Kerncijfers) => c.hoogsteBeurt },
    { naam: 'Hoogste finish', waarde: (c: Kerncijfers) => getal(c.hoogsteFinish), getal: (c: Kerncijfers) => c.hoogsteFinish },
    { naam: '100+ · 140+ · 180', waarde: (c: Kerncijfers) => `${c.honderdPlus}·${c.honderdVeertigPlus}·${c.honderdTachtig}`, getal: undefined },
    { naam: 'Pijlen per gewonnen leg', waarde: (c: Kerncijfers) => komma(c.pijlenPerGewonnenLeg), getal: (c: Kerncijfers) => (c.pijlenPerGewonnenLeg === undefined ? undefined : -c.pijlenPerGewonnenLeg) },
    { naam: 'Legs gewonnen', waarde: (c: Kerncijfers) => String(c.legsGewonnen), getal: (c: Kerncijfers) => c.legsGewonnen },
  ];
  return (
    <section className="se-kaart se-kern se-alle" aria-label="Alle cijfers">
      <div className="se-kaartkop">
        <h2 className="kop">Alle cijfers</h2>
        <span className="se-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={paneel === 'tabel'} className={paneel === 'tabel' ? 'se-tab-aan' : ''} onClick={() => setPaneel('tabel')}>
            Tabel
          </button>
          <button type="button" role="tab" aria-selected={paneel === 'radar'} className={paneel === 'radar' ? 'se-tab-aan' : ''} onClick={() => setPaneel('radar')}>
            Radar
          </button>
        </span>
        <button type="button" className="se-knopje" onClick={sluit}>
          Sluiten ✕
        </button>
      </div>
      {paneel === 'tabel' ? (
        <Tabel eenheden={eenheden} cijfers={cijfers} rijen={rijen} />
      ) : (
        <>
          <div className="se-spelerkeuze" role="group" aria-label="Spelers in de radar">
            <button type="button" className={keuze === null ? 'se-keuze-aan' : ''} onClick={() => setKeuze(null)}>
              Iedereen
            </button>
            {eenheden.map((e, i) => (
              <button key={e.id} type="button" className={keuze === i ? 'se-keuze-aan' : ''} style={{ ['--kleur' as string]: e.kleur }} onClick={() => setKeuze(i)}>
                <span className="se-punt" /> {e.naam}
              </button>
            ))}
          </div>
          <Radar sessie={sessie} keuze={keuze} />
        </>
      )}
    </section>
  );
}

function Radar({ sessie, keuze }: { sessie: SessieData; keuze: number | null }) {
  const { cijfers, eenheden } = sessie;
  const assen: { naam: string; waarde: (c: Kerncijfers) => number }[] = [
    { naam: 'Gemiddelde', waarde: (c) => c.gemiddelde ?? 0 },
    { naam: 'First-9', waarde: (c) => c.first9 ?? 0 },
    { naam: 'Checkout', waarde: (c) => checkoutDeel(c) ?? 0 },
    { naam: 'Hoogste finish', waarde: (c) => c.hoogsteFinish ?? 0 },
    { naam: '100+', waarde: (c) => c.honderdPlus + c.honderdVeertigPlus + c.honderdTachtig },
  ];
  const maxen = useMemo(() => assen.map((a) => Math.max(0.0001, ...cijfers.map(a.waarde))), [cijfers]); // eslint-disable-line react-hooks/exhaustive-deps
  const M = 130;
  const R = 90;
  const punt = (a: number, deel: number) => {
    const hoek = -Math.PI / 2 + (a / assen.length) * 2 * Math.PI;
    return [M + Math.cos(hoek) * R * deel, M + Math.sin(hoek) * R * deel] as const;
  };
  return (
    <svg className="se-radar" viewBox={`0 0 ${M * 2} ${M * 2}`} role="img" aria-label="Radar met gemiddelde, first-9, checkout, hoogste finish en 100+">
      {[0.25, 0.5, 0.75, 1].map((r) => (
        <polygon key={r} points={assen.map((_, a) => punt(a, r).join(',')).join(' ')} fill="none" stroke="#26304a" />
      ))}
      {assen.map((a, i) => {
        const [px, py] = punt(i, 1);
        const [tx, ty] = punt(i, 1.2);
        return (
          <g key={a.naam}>
            <line x1={M} y1={M} x2={px} y2={py} stroke="#26304a" />
            <text x={tx} y={ty + 3} textAnchor={Math.abs(tx - M) < 6 ? 'middle' : tx > M ? 'start' : 'end'} className="se-as">
              {a.naam}
            </text>
          </g>
        );
      })}
      {eenheden.map((e, k) => {
        const aan = keuze === null || keuze === k;
        return (
          <polygon
            key={e.id}
            points={assen.map((a, i) => punt(i, a.waarde(cijfers[k]) / maxen[i]).join(',')).join(' ')}
            fill={e.kleur}
            fillOpacity={aan ? 0.2 : 0.03}
            stroke={e.kleur}
            strokeWidth={keuze === k ? 3 : 2}
            strokeOpacity={aan ? 1 : 0.25}
          />
        );
      })}
    </svg>
  );
}

// ---------- Gast omzetten ----------

function GastPaneel({ sessie, plek, sluit, gemaakt }: { sessie: SessieData; plek: number; sluit: () => void; gemaakt: () => void }) {
  const e = sessie.eenheden[plek];
  const x = sessie.xp[plek];
  const [naam, setNaam] = useState(e.naam);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState('');
  const niveau = x ? niveauVan(x.nieuw) : undefined;

  async function maak() {
    if (!naam.trim()) {
      setFout('Geef de speler een naam.');
      return;
    }
    setBezig(true);
    try {
      await maakGastVast(sessie.spel.wedstrijd.id, e.id, naam);
      gemaakt();
    } catch (err) {
      setFout((err as Error).message);
      setBezig(false);
    }
  }

  return (
    <aside className="se-zij" role="dialog" aria-labelledby="se-zij-titel" style={{ ['--kleur' as string]: e.kleur }}>
      <span className="se-zij-tag kop">Gast wordt speler</span>
      <h2 className="kop" id="se-zij-titel">
        Vast profiel maken
      </h2>
      <form
        className="se-zij-kaart"
        onSubmit={(ev) => {
          ev.preventDefault();
          void maak();
        }}
      >
        <div className="se-zij-rij">
          <Rondje e={e} />
          <b className="kop">{e.naam}</b>
          <span className="se-gast">Gast</span>
        </div>
        <label htmlFor="se-naam" className="se-klein">
          Naam
        </label>
        <input id="se-naam" value={naam} onChange={(ev) => setNaam(ev.target.value)} autoFocus maxLength={40} />
        {fout && <p className="se-fout">{fout}</p>}
        <p className="se-klein">
          Mee naar het profiel: {x?.onderdelen.legs ?? 0} legs, alle beurten, alle kerncijfers en {x?.nieuw ?? 0} XP, direct niveau {niveau?.niveau ?? 1}.
        </p>
      </form>
      <div className="se-zij-kaart se-zij-straks">
        <div className="se-zij-rij">
          <Rondje e={e} />
          <div>
            <b className="kop">{naam || e.naam}</b>
            <small className="se-klein">Straks op zijn profiel</small>
          </div>
          <span className="se-niveau kop">Niveau {niveau?.niveau ?? 1}</span>
        </div>
        <div className="se-zij-xp">
          <span className="se-klein">XP</span>
          <b className="cijfer">
            0 → {x?.nieuw ?? 0}
          </b>
        </div>
        <div className="se-balk">
          <span className="se-balk-nieuw" style={{ left: 0, width: `${(niveau?.deel ?? 0) * 100}%` }} />
        </div>
      </div>
      <div className="se-zij-knoppen">
        <button type="button" className="se-klaar kop" disabled={bezig} onClick={() => void maak()}>
          Profiel maken
        </button>
        <button type="button" className="se-knopje" onClick={sluit}>
          Gast blijven
        </button>
      </div>
    </aside>
  );
}
