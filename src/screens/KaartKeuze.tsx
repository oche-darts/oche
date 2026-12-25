import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CONCEPTEN, FORMATEN, maakKaartData, type Concept, type Formaat } from '../kern/kaart';
import { bouwSessie, type Sessie } from '../kern/sessie';
import { Kaart } from './kaart/Kaarten';
import { bewaarPdf, bewaarPng, deel } from './kaart/exporteer';
import '../ui/stijl.css';
import './kaart/keuze.css';

const FORMAAT_VOLGORDE: Formaat[] = ['story', 'post', 'vierkant', 'a4'];

/** Keuzescherm "Deel je wedstrijd" (ontwerp 14): wie centraal staat, stijl en formaat, en dan delen of opslaan. */
export function KaartKeuze({ id, plekStart }: { id: string; plekStart?: number }) {
  const [sessie, setSessie] = useState<Sessie | null | undefined>(undefined);
  const [plek, setPlek] = useState(0);
  const [concept, setConcept] = useState<Concept>('raampje');
  const [formaat, setFormaat] = useState<Formaat>('story');
  const [bezig, setBezig] = useState('');
  const [melding, setMelding] = useState('');
  const exportRef = useRef<HTMLDivElement>(null);
  const voorbeeldRef = useRef<HTMLDivElement>(null);
  const [schaal, setSchaal] = useState(0.5);

  useEffect(() => {
    void bouwSessie(id).then((s) => {
      setSessie(s ?? null);
      if (plekStart !== undefined && s && plekStart < s.eenheden.length) setPlek(plekStart);
      else if (s?.winnaar !== undefined) setPlek(s.winnaar);
    });
  }, [id, plekStart]);

  const f = FORMATEN[formaat];
  useLayoutEffect(() => {
    const knoop = voorbeeldRef.current;
    if (!knoop) return;
    const meet = () => setSchaal(Math.min((knoop.clientWidth - 24) / f.w, (knoop.clientHeight - 24) / f.h, 1.4));
    meet();
    const ro = new ResizeObserver(meet);
    ro.observe(knoop);
    return () => ro.disconnect();
  }, [f.w, f.h, sessie]);

  const data = useMemo(() => (sessie ? maakKaartData(sessie, plek) : undefined), [sessie, plek]);
  if (sessie === undefined) return null;
  if (sessie === null || !data)
    return (
      <main className="pagina">
        <h1 className="kop">Deze wedstrijd bestaat niet</h1>
        <a href="#/">Terug naar start</a>
      </main>
    );

  const titel = sessie.eenheden.map((e) => e.naam).join(' – ');
  const wie = sessie.eenheden.map((e, i) => {
    const d = maakKaartData(sessie, i);
    const lid = sessie.spel.eenheden[i].team ? `${sessie.leden[i].map((l) => l.naam).join(' en ')} · ` : '';
    return { i, naam: e.naam, regel: `${lid}${d.gewonnen ? `${d.moment.links.charAt(0)}${d.moment.links.slice(1).toLowerCase()} ${d.moment.groot}`.trim() : `Verloren · ${d.moment.links.toLowerCase()} ${d.moment.groot}`}` };
  });

  async function uitvoeren(wat: 'deel' | 'png' | 'pdf') {
    if (!exportRef.current || bezig) return;
    setBezig(wat);
    setMelding('');
    try {
      const naam = data!.naam;
      if (wat === 'png') await bewaarPng(exportRef.current, formaat, naam);
      else if (wat === 'pdf') await bewaarPdf(exportRef.current, formaat, naam);
      else {
        const gedeeld = await deel(exportRef.current, formaat, naam, `${titel} · ${data!.uitslag} · Oche`);
        if (!gedeeld) setMelding('Deelmenu niet beschikbaar, de kaart is opgeslagen.');
      }
    } catch (e) {
      setMelding(`Dat lukte niet: ${(e as Error).message}`);
    } finally {
      setBezig('');
    }
  }

  return (
    <main className="kz">
      <aside className="kz-links">
        <header className="kz-kop">
          <a
            className="kz-terug"
            href={`#/sessie/${id}`}
            aria-label="Terug"
            onClick={(e) => {
              // Je komt uit het sessieoverzicht of uit een profiel: ga terug naar waar je vandaan kwam.
              if (window.history.length > 1) {
                e.preventDefault();
                window.history.back();
              }
            }}
          >
            ‹ <span className="kz-terug-tekst">Terug</span>
          </a>
          <div>
            <h1 className="kop">Deel je wedstrijd</h1>
            <p className="kz-sub">
              {titel} · {data.uitslag} · {data.datum}
            </p>
          </div>
        </header>
        <h2 className="kz-label">Wie staat centraal</h2>
        <div className="kz-wie" role="radiogroup" aria-label="Wie staat centraal">
          {wie.map((w) => (
            <button key={w.i} type="button" role="radio" aria-checked={plek === w.i} className={plek === w.i ? 'kz-wie-aan' : ''} onClick={() => setPlek(w.i)} style={{ ['--kleur' as string]: sessie.eenheden[w.i].kleur }}>
              <b className="kop">{sessie.spel.eenheden[w.i].team ? `Team ${w.naam}` : w.naam}</b>
              <small>{w.regel}</small>
            </button>
          ))}
        </div>
        <div className="kz-tabs-wie" role="radiogroup" aria-label="Wie staat centraal (kort)">
          {wie.map((w) => (
            <button key={w.i} type="button" role="radio" aria-checked={plek === w.i} className={plek === w.i ? 'kz-tab-aan' : ''} onClick={() => setPlek(w.i)}>
              {w.naam}
            </button>
          ))}
        </div>
        <h2 className="kz-label kz-label-formaat">Formaat</h2>
        <div className="kz-formaat" role="radiogroup" aria-label="Formaat">
          {FORMAAT_VOLGORDE.map((x) => (
            <button key={x} type="button" role="radio" aria-checked={formaat === x} className={formaat === x ? 'kz-tab-aan kop' : 'kop'} onClick={() => setFormaat(x)}>
              {FORMATEN[x].naam}
            </button>
          ))}
        </div>
        <div className="kz-vul" />
        {melding && (
          <p className="kz-melding" role="status">
            {melding}
          </p>
        )}
        <div className="kz-knoppen">
          <button type="button" className="kz-deel kop" onClick={() => void uitvoeren('deel')} disabled={!!bezig}>
            {bezig === 'deel' ? 'Bezig…' : 'Deel'}
          </button>
          <button type="button" className="kz-knop kop" onClick={() => void uitvoeren('png')} disabled={!!bezig}>
            {bezig === 'png' ? 'Bezig…' : 'Opslaan als PNG'}
          </button>
          <button type="button" className="kz-knop kop" onClick={() => void uitvoeren('pdf')} disabled={!!bezig}>
            {bezig === 'pdf' ? 'Bezig…' : 'PDF'}
          </button>
        </div>
      </aside>

      <section className="kz-midden" ref={voorbeeldRef} aria-label="Voorbeeld van de kaart">
        <div className="kz-schaal" style={{ width: f.w * schaal, height: f.h * schaal }}>
          <div style={{ width: f.w, height: f.h, transform: `scale(${schaal})`, transformOrigin: 'top left', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
            <Kaart concept={concept} formaat={formaat} data={data} />
          </div>
        </div>
      </section>

      <aside className="kz-rechts">
        <h2 className="kz-label">Kies een stijl</h2>
        <div className="kz-stijlen" role="radiogroup" aria-label="Stijl">
          {CONCEPTEN.map((c) => {
            const w = 100;
            const sch = w / FORMATEN[formaat].w;
            return (
              <button key={c.id} type="button" role="radio" aria-checked={concept === c.id} className={concept === c.id ? 'kz-stijl-aan' : ''} onClick={() => setConcept(c.id)}>
                <span className="kz-mini" style={{ width: w, height: FORMATEN[formaat].h * sch }}>
                  <span style={{ display: 'block', width: FORMATEN[formaat].w, height: FORMATEN[formaat].h, transform: `scale(${sch})`, transformOrigin: 'top left' }}>
                    <Kaart concept={c.id} formaat={formaat} data={data} />
                  </span>
                </span>
                <span className="kop kz-stijl-naam">{c.naam}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Onzichtbare kaart op ware grootte voor de export */}
      <div className="kz-export" aria-hidden="true">
        <div ref={exportRef} style={{ width: f.w, height: f.h }}>
          <Kaart concept={concept} formaat={formaat} data={data} />
        </div>
      </div>
    </main>
  );
}
