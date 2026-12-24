import type { CSSProperties, ReactNode } from 'react';
import { FORMATEN, type Concept, type Formaat, type KaartCel, type KaartData } from '../../kern/kaart';
import './fonts';

// De drie kaarten uit ontwerp 14 (Raampje, Stralen, Ticket) in vier formaten. Alles staat op 540 px breed;
// de export maakt er met een pixelRatio de echte afmeting van (story 1080 × 1920, post 1080 × 1350, A4 voor print).

const CG = "'Cormorant Garamond', serif";
const INTER = 'Inter, sans-serif';
const LIMELIGHT = "'Limelight', serif";
const POIRET = "'Poiret One', sans-serif";
const GROTESK = "'Space Grotesk', sans-serif";

export interface KaartProps {
  concept: Concept;
  formaat: Formaat;
  data: KaartData;
}

export function Kaart({ concept, formaat, data }: KaartProps) {
  const f = FORMATEN[formaat];
  const basis: CSSProperties = { width: f.w, height: f.h, boxSizing: 'border-box', overflow: 'hidden', position: 'relative', fontFamily: INTER };
  if (concept === 'raampje') return <Raampje f={formaat} h={f.h} data={data} basis={basis} />;
  if (concept === 'stralen') return <Stralen f={formaat} h={f.h} data={data} basis={basis} />;
  return <Ticket f={formaat} h={f.h} data={data} basis={basis} />;
}

interface Binnen {
  f: Formaat;
  h: number;
  data: KaartData;
  basis: CSSProperties;
}

/** Zet "Tim 47,0" om in het vak: inline achter de waarde, of (story) eronder. */
function Waarde({ cel, stijl, naast, kleurWaarde, kleurTegen, fontWaarde, fontLabel, zwaarte = 700 }: {
  cel: KaartCel;
  stijl: CSSProperties;
  naast: boolean;
  kleurWaarde: string;
  kleurTegen: string;
  fontWaarde: { fam: string; size: number };
  fontLabel: string;
  zwaarte?: number;
}) {
  return (
    <div style={stijl}>
      <div style={{ fontSize: 11, letterSpacing: 2, color: fontLabel, fontFamily: INTER }}>{cel.label}</div>
      <div style={{ fontFamily: fontWaarde.fam, fontWeight: zwaarte, fontSize: fontWaarde.size, color: kleurWaarde, lineHeight: 1.15, marginTop: 2 }}>
        {cel.waarde}
        {naast && <span style={{ fontFamily: INTER, fontWeight: 400, fontSize: 11, color: kleurTegen, marginLeft: 7, whiteSpace: 'nowrap' }}>{cel.tegen}</span>}
      </div>
      {!naast && <div style={{ fontSize: 11, color: kleurTegen, marginTop: 2 }}>{cel.tegen}</div>}
    </div>
  );
}

/** Raster van zes cijfers met lijntjes ertussen. `kolommen` 1 of 2. */
function Raster({ cellen, kolommen, rand, pad, naast, waardeFont, kleurWaarde, kleurLabel, kleurTegen, fam, kader, radius }: {
  cellen: KaartCel[];
  kolommen: 1 | 2;
  rand: string;
  pad: string;
  naast: boolean;
  waardeFont: number;
  kleurWaarde: string;
  kleurLabel: string;
  kleurTegen: string;
  fam: string;
  kader: CSSProperties;
  radius: number;
}) {
  return (
    <div style={{ border: `1px solid ${rand}`, borderRadius: radius, display: 'grid', gridTemplateColumns: kolommen === 2 ? '1fr 1fr' : '1fr', overflow: 'hidden', fontFamily: INTER, ...kader }}>
      {cellen.map((c, i) => {
        const links = kolommen === 2 && i % 2 === 1;
        const boven = kolommen === 2 ? i >= 2 : i >= 1;
        const stijl: CSSProperties = {
          padding: pad,
          borderLeft: links ? `1px solid ${rand}` : undefined,
          borderTop: boven ? `1px solid ${rand}` : undefined,
        };
        return (
          <Waarde key={c.label} cel={c} stijl={stijl} naast={naast} kleurWaarde={kleurWaarde} kleurTegen={kleurTegen} fontWaarde={{ fam, size: waardeFont }} fontLabel={kleurLabel} />
        );
      })}
    </div>
  );
}

// ======================================================================================
// A · Raampje (terracotta oorkonde)
// ======================================================================================

const RA = {
  post: { kopTop: 20, kopF: 13, top: 106, bottom: 40, padTop: 98, padBot: 22, score: 112, naam: 15, sub: 21, mt: 16, pad: '6px 16px', val: 28, naast: true, datum: 18, tijd: 13, medal: { w: 132, left: 204, top: 52, f: 76, k: 11, o: 9, ring: 6 }, cy: 186 },
  a4: { kopTop: 20, kopF: 13, top: 137, bottom: 50, padTop: 114, padBot: 22, score: 118, naam: 15, sub: 21, mt: 16, pad: '9px 16px', val: 28, naast: true, datum: 18, tijd: 13, medal: { w: 150, left: 195, top: 74, f: 88, k: 11, o: 9, ring: 6 }, cy: 217 },
  story: { kopTop: 34, kopF: 13, top: 250, bottom: 70, padTop: 92, padBot: 30, score: 140, naam: 15, sub: 22, mt: 18, pad: '11px 18px', val: 30, naast: false, datum: 19, tijd: 13, medal: { w: 168, left: 186, top: 150, f: 84, k: 12, o: 10, ring: 7 }, cy: 300 },
} as const;

function Raampje({ f, h, data, basis }: Binnen) {
  const kleur = '#9A3F2E';
  const donker = '#3b2a20';
  const lijn = '#CDB79A';
  if (f === 'vierkant') return <RaampjeVierkant data={data} basis={basis} />;
  const p = RA[f];
  const ringen = Array.from({ length: 17 }, (_, i) => 70 + i * 34);
  const naamKop = data.team ? `TEAM · ${data.naam.toUpperCase()}` : data.naam.toUpperCase();
  const sub = `${data.gewonnen ? 'gewonnen' : 'verloren'} van ${data.tegen}`;
  return (
    <div style={{ ...basis, background: '#F3EADA' }}>
      <svg width={540} height={h} style={{ position: 'absolute', left: 0, top: 0 }} aria-hidden="true">
        {ringen.map((r) => (
          <circle key={r} cx={270} cy={p.cy} r={r} fill="none" stroke="#D9C7A9" strokeWidth={1.3} opacity={0.55} />
        ))}
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: p.kopTop, textAlign: 'center', fontFamily: CG, fontSize: p.kopF, letterSpacing: 6, color: kleur }}>OCHE · OORKONDE</div>
      <div style={{ position: 'absolute', left: 52, right: 52, top: p.top, bottom: p.bottom, background: '#FBF6EC', border: `2px solid ${kleur}`, borderRadius: '240px 240px 14px 14px', outline: `1px solid ${kleur}`, outlineOffset: -9, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: `${p.padTop}px 26px ${p.padBot}px`, color: donker }}>
        <div style={{ fontFamily: CG, fontSize: p.naam, letterSpacing: 5, color: kleur }}>{naamKop}</div>
        <div style={{ fontFamily: CG, fontWeight: 700, fontSize: p.score, lineHeight: 1.05, letterSpacing: -2 }}>{data.uitslag}</div>
        <div style={{ fontFamily: CG, fontStyle: 'italic', fontSize: p.sub, marginTop: 2 }}>{sub}</div>
        {data.team && data.leden.length > 0 && <LedenRaampje data={data} lijn={lijn} kleur={kleur} />}
        <div style={{ marginTop: p.mt, width: '100%' }}>
          <Raster cellen={data.cellen} kolommen={2} rand={lijn} pad={p.pad} naast={p.naast} waardeFont={p.val} kleurWaarde={donker} kleurLabel={kleur} kleurTegen={kleur} fam={CG} kader={{ background: 'transparent' }} radius={8} />
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ fontFamily: CG, fontStyle: 'italic', fontSize: p.datum }}>{data.datum}</div>
        <div style={{ fontFamily: INTER, fontSize: p.tijd, letterSpacing: 1, marginTop: 2, opacity: 0.8 }}>{data.tijd.regel}</div>
      </div>
      <Medaille klein={data.moment.links} groot={data.moment.groot} onder={data.momentLabel} m={p.medal} />
    </div>
  );
}

function LedenRaampje({ data, lijn, kleur }: { data: KaartData; lijn: string; kleur: string }) {
  return (
    <div style={{ display: 'flex', width: '100%', marginTop: 12, borderTop: `1px solid ${lijn}`, borderBottom: `1px solid ${lijn}`, padding: '6px 0' }}>
      {data.leden.map((l, i) => (
        <div key={l.naam} style={{ flex: 1, textAlign: 'center', borderLeft: i ? `1px solid ${lijn}` : undefined }}>
          <div style={{ fontSize: 10, letterSpacing: 2, color: kleur }}>{l.naam.toUpperCase()}</div>
          <div style={{ fontFamily: CG, fontWeight: 700, fontSize: 24, lineHeight: 1.15 }}>{l.gemiddelde}</div>
          <div style={{ fontSize: 11, color: kleur }}>{l.honderdTachtig} × 180</div>
        </div>
      ))}
    </div>
  );
}

function Medaille({ klein, groot, onder, m }: { klein: string; groot: string; onder: string; m: { w: number; left: number; top: number; f: number; k: number; o: number; ring: number } }) {
  const kleur = '#9A3F2E';
  const lang = klein.length > 9;
  return (
    <div style={{ position: 'absolute', left: m.left, top: m.top, width: m.w, height: m.w, borderRadius: '50%', background: kleur, border: `3px solid ${kleur}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#FBF6EC', boxShadow: `0 0 0 ${m.ring}px #F3EADA, 0 0 0 ${m.ring + 2}px ${kleur}` }}>
      <div style={{ fontFamily: CG, fontSize: lang ? m.k - 1 : m.k, letterSpacing: lang ? 2 : 4, textAlign: 'center', maxWidth: m.w - 24 }}>{klein}</div>
      <div style={{ fontFamily: CG, fontWeight: 700, fontSize: groot.length > 3 ? m.f * 0.75 : lang ? m.f * 0.85 : m.f, lineHeight: 1.05, margin: '2px 0 4px' }}>{groot}</div>
      <div style={{ fontFamily: INTER, fontSize: m.o, letterSpacing: 3 }}>{onder}</div>
    </div>
  );
}

function RaampjeVierkant({ data, basis }: { data: KaartData; basis: CSSProperties }) {
  const kleur = '#9A3F2E';
  const donker = '#3b2a20';
  const lijn = '#CDB79A';
  const ringen = Array.from({ length: 16 }, (_, i) => 60 + i * 32);
  return (
    <div style={{ ...basis, background: '#F3EADA' }}>
      <svg width={540} height={540} style={{ position: 'absolute', left: 0, top: 0 }} aria-hidden="true">
        {ringen.map((r) => (
          <circle key={r} cx={160} cy={280} r={r} fill="none" stroke="#D9C7A9" strokeWidth={1.3} opacity={0.55} />
        ))}
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 16, textAlign: 'right', paddingRight: 32, fontFamily: CG, fontSize: 12, letterSpacing: 6, color: kleur }}>OCHE · OORKONDE</div>
      <div style={{ position: 'absolute', boxSizing: 'border-box', left: 32, width: 262, top: 80, bottom: 26, background: '#FBF6EC', border: `2px solid ${kleur}`, borderRadius: '129px 129px 12px 12px', outline: `1px solid ${kleur}`, outlineOffset: -8, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '78px 16px 18px', color: donker }}>
        <div style={{ fontFamily: CG, fontSize: 14, letterSpacing: 5, color: kleur }}>{data.team ? `TEAM · ${data.naam.toUpperCase()}` : data.naam.toUpperCase()}</div>
        <div style={{ fontFamily: CG, fontWeight: 700, fontSize: 100, lineHeight: 1.05, letterSpacing: -2 }}>{data.uitslag}</div>
        <div style={{ fontFamily: CG, fontStyle: 'italic', fontSize: 20 }}>{data.gewonnen ? 'gewonnen' : 'verloren'} van {data.tegen}</div>
        <div style={{ flex: 1 }} />
        <div style={{ fontFamily: CG, fontStyle: 'italic', fontSize: 17 }}>{data.datum}</div>
        <div style={{ fontFamily: INTER, fontSize: 12, marginTop: 2, opacity: 0.8 }}>{data.tijd.regel}</div>
      </div>
      <Medaille klein={data.moment.links} groot={data.moment.groot} onder={data.momentLabel} m={{ w: 120, left: 101, top: 16, f: 64, k: 11, o: 9, ring: 6 }} />
      <div style={{ position: 'absolute', left: 314, right: 24, top: 80, color: donker }}>
        <Raster cellen={data.cellen} kolommen={1} rand={lijn} pad="8px 16px" naast waardeFont={24} kleurWaarde={donker} kleurLabel={kleur} kleurTegen={kleur} fam={CG} kader={{ background: '#FBF6EC' }} radius={10} />
      </div>
    </div>
  );
}

// ======================================================================================
// B · Stralen (petrol en geel)
// ======================================================================================

const ST = {
  post: { pad: '24px 30px 30px', oche: 14, mtWint: 20, wint: 18, score: 124, banner: 11, bigB: 60, smallB: 18, gap: 14, mtStats: 26, cel: '12px 16px', val: 28, naast: true, datum: 16, tijd: 13, mtTijd: 3, cy: 330, svgH: 675 },
  a4: { pad: '34px 30px 40px', oche: 14, mtWint: 34, wint: 18, score: 168, banner: 14, bigB: 72, smallB: 18, gap: 14, mtStats: 34, cel: '13px 16px', val: 32, naast: true, datum: 16, tijd: 13, mtTijd: 3, cy: 370, svgH: 764 },
  story: { pad: '38px 30px 30px', oche: 15, mtWint: 44, wint: 20, score: 200, banner: 16, bigB: 78, smallB: 20, gap: 16, mtStats: 44, cel: '20px 18px', val: 36, naast: false, datum: 17, tijd: 13, mtTijd: 4, cy: 470, svgH: 520 },
  vierkant: { pad: '20px 30px 22px', oche: 14, mtWint: 14, wint: 18, score: 98, banner: 8, bigB: 50, smallB: 18, gap: 14, mtStats: 26, cel: '7px 16px', val: 22, naast: true, datum: 16, tijd: 13, mtTijd: 3, cy: 270, svgH: 540 },
} as const;

function Stralen({ f, h, data, basis }: Binnen) {
  const p = ST[f];
  const stralen = Array.from({ length: 51 }, (_, k) => {
    const hoek = ((2 + (k * 360) / 51) * Math.PI) / 180;
    return [270, p.cy, 270 + 900 * Math.cos(hoek), p.cy - 900 * Math.sin(hoek)] as const;
  });
  const kop = data.team ? `${data.naam.toUpperCase()} ${data.gewonnen ? 'WINNEN' : 'VERLIEZEN'}` : `${data.naam.toUpperCase()} ${data.gewonnen ? 'WINT VAN' : 'VERLIEST VAN'} ${data.tegen.toUpperCase()}`;
  const score = data.team && f === 'story' ? 170 : p.score;
  const smalB = data.moment.links.length > 10 ? p.smallB - 5 : p.smallB;
  return (
    <div style={{ ...basis, background: '#1F8A84' }}>
      <svg width={540} height={Math.min(h, p.svgH)} style={{ position: 'absolute', left: 0, top: 0 }} aria-hidden="true">
        {stralen.map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#5FB5AE" strokeWidth={2.2} opacity={0.5} />
        ))}
      </svg>
      <div style={{ position: 'absolute', inset: 0, padding: p.pad, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', color: '#FFF7E0' }}>
        <div style={{ fontFamily: POIRET, fontWeight: 700, fontSize: p.oche, letterSpacing: 9 }}>OCHE</div>
        <div style={{ marginTop: p.mtWint, fontFamily: POIRET, fontWeight: 700, fontSize: p.wint, letterSpacing: 6 }}>{kop}</div>
        <div style={{ fontFamily: LIMELIGHT, fontSize: score, lineHeight: f === 'story' ? 1 : 1.02, marginTop: f === 'story' ? 4 : 2 }}>{data.uitslag}</div>
        <div style={{ margin: `${f === 'story' ? 10 : 8}px -30px 0`, width: 'calc(100% + 60px)', background: '#F6D45E', color: '#10312F', padding: `${p.banner}px 0`, transform: 'skewY(-3deg)', display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: p.gap }}>
          <span style={{ fontFamily: POIRET, fontWeight: 700, fontSize: smalB, letterSpacing: data.moment.links.length > 10 ? 2 : 5 }}>{data.moment.links}</span>
          <span style={{ fontFamily: LIMELIGHT, fontSize: p.bigB, lineHeight: 1 }}>{data.moment.groot}</span>
          <span style={{ fontFamily: POIRET, fontWeight: 700, fontSize: smalB, letterSpacing: data.moment.links.length > 10 ? 2 : 5 }}>{data.moment.rechts || (data.momentLabel === 'STERKSTE MOMENT' ? '' : data.momentLabel)}</span>
        </div>
        {data.team && data.leden.length > 0 && (
          <div style={{ display: 'flex', width: '100%', marginTop: 14, borderTop: '1px solid #86CBC4', borderBottom: '1px solid #86CBC4', padding: '10px 0' }}>
            {data.leden.map((l, i) => (
              <div key={l.naam} style={{ flex: 1, textAlign: 'center', borderLeft: i ? '1px solid #86CBC4' : undefined }}>
                <div style={{ fontSize: 10, letterSpacing: 2, color: '#F6D45E' }}>{l.naam.toUpperCase()}</div>
                <div style={{ fontFamily: LIMELIGHT, fontSize: 26, color: '#FFF7E0', lineHeight: 1.15 }}>{l.gemiddelde}</div>
                <div style={{ fontSize: 11, color: '#F6D45E' }}>{l.honderdTachtig} × 180</div>
              </div>
            ))}
          </div>
        )}
        <div style={{ marginTop: data.team && data.leden.length ? 14 : p.mtStats, width: '100%' }}>
          <Raster cellen={data.cellen} kolommen={2} rand="#86CBC4" pad={p.cel} naast={p.naast} waardeFont={p.val} kleurWaarde="#FFF7E0" kleurLabel="#FFF7E0" kleurTegen="#FFF7E0" fam={LIMELIGHT} kader={{ background: 'rgba(16,49,47,.38)' }} radius={0} />
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ fontFamily: POIRET, fontWeight: 700, fontSize: p.datum, letterSpacing: 4 }}>{data.datumHoofd}</div>
        <div style={{ fontFamily: INTER, fontSize: p.tijd, marginTop: p.mtTijd, opacity: 0.85 }}>{data.tijd.regel}</div>
      </div>
    </div>
  );
}

// ======================================================================================
// C · Ticket (lila wedstrijdticket)
// ======================================================================================

const TI = {
  post: { pad: '24px 28px 28px', mt: 12, naam: 46, tegen: 23, padNaam: '16px 28px 0 42px', score: 90, ls: -4, ptScore: 8, bmt: 8, bpad: '10px 20px', btitel: 24, bgroot: 54, tmt: 14, tf: 13, tpad: '10px 0 22px', cel: '7px 16px', val: 22, naast: true, bar: 34 },
  a4: { pad: '30px 28px 28px', mt: 16, naam: 60, tegen: 30, padNaam: '22px 28px 0 42px', score: 112, ls: -5, ptScore: 10, bmt: 10, bpad: '14px 20px', btitel: 30, bgroot: 70, tmt: 18, tf: 13, tpad: '10px 0 22px', cel: '10px 16px', val: 26, naast: true, bar: 44 },
  story: { pad: '34px 28px 28px', mt: 18, naam: 76, tegen: 38, padNaam: '26px 28px 0 42px', score: 168, ls: -7, ptScore: 12, bmt: 12, bpad: '18px 20px', btitel: 34, bgroot: 84, tmt: 22, tf: 14, tpad: '12px 0 24px', cel: '13px 16px', val: 28, naast: false, bar: 50 },
} as const;

const PAARS = '#2B1B4D';
const GEDEMPT = '#7B6AA0';
const LIJN = '#D6CBEE';
const ACCENT = '#6B3FD1';

/** Streepjescode: vaste, uit het nummer afgeleide balkjes. */
function Streepjes({ nummer, hoogte, breedte }: { nummer: string; hoogte: number; breedte?: number }) {
  let zaad = 0;
  for (const ch of nummer) zaad = (zaad * 31 + ch.charCodeAt(0)) % 9973;
  const balken: ReactNode[] = [];
  let breedtes = 0;
  for (let i = 0; i < 40; i++) {
    zaad = (zaad * 7 + 13) % 9973;
    const b = 1 + (zaad % 4);
    const gat = 2 + ((zaad >> 3) % 3);
    balken.push(<div key={`b${i}`} style={{ width: b, height: hoogte, background: PAARS, flexShrink: 0 }} />, <div key={`g${i}`} style={{ width: gat, flexShrink: 0 }} />);
    breedtes += b + gat;
    if (breedte && breedtes > breedte) break;
  }
  return <div style={{ display: 'flex', height: hoogte, alignItems: 'flex-end', overflow: 'hidden', width: breedte ?? 200 }}>{balken}</div>;
}

function Ticket({ f, data, basis }: Binnen) {
  if (f === 'vierkant') return <TicketVierkant data={data} basis={basis} />;
  const p = TI[f];
  return (
    <div style={{ ...basis, background: '#CBBBE8' }}>
      <div style={{ position: 'absolute', inset: 0, padding: p.pad, display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontFamily: GROTESK, fontWeight: 700, fontSize: 12, letterSpacing: 6, color: PAARS }}>OCHE · WEDSTRIJDTICKET</div>
        <div style={{ marginTop: p.mt, flex: 1, background: '#FFFFFF', borderRadius: 20, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', color: PAARS }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 14, background: ACCENT }} />
          <Kop data={data} p={p} />
          <div style={{ padding: `${p.ptScore}px 28px 0 42px` }}>
            <div style={{ fontSize: 10, letterSpacing: 3, color: GEDEMPT }}>UITSLAG</div>
            <div style={{ fontFamily: GROTESK, fontWeight: 700, fontSize: p.score, lineHeight: 0.95, letterSpacing: p.ls }}>{data.uitslag}</div>
          </div>
          <Banner data={data} p={p} />
          <div style={{ margin: `${p.tmt}px 28px 0 42px`, display: 'flex', alignItems: 'center', gap: 10, fontSize: p.tf, borderTop: `1px solid ${LIJN}`, borderBottom: `1px solid ${LIJN}`, padding: p.tpad }}>
            <b>START {data.tijd.start}</b>
            <div style={{ flex: 1, position: 'relative', height: 18 }}>
              <div style={{ position: 'absolute', left: 0, right: 0, top: 8, borderTop: `2px dotted ${PAARS}` }} />
              <span style={{ position: 'absolute', left: 0, right: 0, top: 20, textAlign: 'center', fontSize: 10, letterSpacing: 2, color: GEDEMPT }}>{data.tijd.minuten} MIN</span>
            </div>
            <b>EINDE {data.tijd.einde}</b>
          </div>
          <div style={{ height: 12 }} />
          <div style={{ flex: 1 }} />
          <div style={{ position: 'relative', margin: '2px 0' }}>
            <div style={{ borderTop: `2px dashed ${LIJN}` }} />
            <div style={{ position: 'absolute', left: -14, top: -14, width: 28, height: 28, borderRadius: '50%', background: '#CBBBE8' }} />
            <div style={{ position: 'absolute', right: -14, top: -14, width: 28, height: 28, borderRadius: '50%', background: '#CBBBE8' }} />
          </div>
          <div style={{ padding: '6px 28px 0 42px' }}>
            <Raster cellen={data.cellen} kolommen={2} rand={LIJN} pad={p.cel} naast={p.naast} waardeFont={p.val} kleurWaarde={PAARS} kleurLabel={GEDEMPT} kleurTegen={GEDEMPT} fam={GROTESK} kader={{ background: 'transparent' }} radius={10} />
          </div>
          <div style={{ padding: '10px 28px 18px 42px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <Streepjes nummer={data.nummer} hoogte={p.bar} />
            <div style={{ textAlign: 'right', fontSize: 11, letterSpacing: 2, color: GEDEMPT }}>
              {data.datumHoofd}
              <br />
              {data.nummer}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Kop({ data, p }: { data: KaartData; p: { naam: number; tegen: number; padNaam: string } }) {
  return (
    <div style={{ padding: p.padNaam, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 10, letterSpacing: 3, color: GEDEMPT }}>SPELER</div>
        <div style={{ fontFamily: GROTESK, fontWeight: 700, fontSize: data.naam.length > 9 ? p.naam * 0.6 : p.naam, lineHeight: 1, whiteSpace: 'nowrap' }}>{data.naam.toUpperCase()}</div>
      </div>
      <div style={{ textAlign: 'right', minWidth: 0 }}>
        <div style={{ fontSize: 10, letterSpacing: 3, color: GEDEMPT }}>TEGEN</div>
        <div style={{ fontFamily: GROTESK, fontWeight: 700, fontSize: data.tegen.length > 9 ? p.tegen * 0.7 : p.tegen, lineHeight: 1.1, whiteSpace: 'nowrap' }}>{data.tegen.toUpperCase()}</div>
      </div>
    </div>
  );
}

function Banner({ data, p }: { data: KaartData; p: { bmt: number; bpad: string; btitel: number; bgroot: number } }) {
  const titel = `${data.moment.links}${data.moment.rechts ? ' ' + data.moment.rechts : ''}`;
  return (
    <div style={{ margin: `${p.bmt}px 28px 0 42px`, background: ACCENT, color: '#FFFFFF', borderRadius: 12, padding: p.bpad, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 10, letterSpacing: 3, opacity: 0.85 }}>{data.momentLabel}</div>
        <div style={{ fontFamily: GROTESK, fontWeight: 700, fontSize: titel.length > 14 ? p.btitel * 0.75 : p.btitel, letterSpacing: 1, lineHeight: 1.1 }}>{titel}</div>
      </div>
      <div style={{ fontFamily: GROTESK, fontWeight: 700, fontSize: p.bgroot, lineHeight: 1 }}>{data.moment.groot}</div>
    </div>
  );
}

function TicketVierkant({ data, basis }: { data: KaartData; basis: CSSProperties }) {
  const titel = `${data.moment.links}${data.moment.rechts ? ' ' + data.moment.rechts : ''}`;
  return (
    <div style={{ ...basis, background: '#CBBBE8' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 20, paddingLeft: 28, fontFamily: GROTESK, fontWeight: 700, fontSize: 12, letterSpacing: 6, color: PAARS }}>OCHE · WEDSTRIJDTICKET</div>
      <div style={{ position: 'absolute', left: 24, right: 24, top: 48, bottom: 24, background: '#FFFFFF', borderRadius: 20, overflow: 'hidden', display: 'flex', color: PAARS }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 12, background: ACCENT }} />
        <div style={{ flex: 1, minWidth: 0, padding: '20px 20px 16px 30px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10, letterSpacing: 3, color: GEDEMPT }}>SPELER</div>
              <div style={{ fontFamily: GROTESK, fontWeight: 700, fontSize: data.naam.length > 8 ? 30 : 46, lineHeight: 1, whiteSpace: 'nowrap' }}>{data.naam.toUpperCase()}</div>
            </div>
            <div style={{ textAlign: 'right', minWidth: 0 }}>
              <div style={{ fontSize: 10, letterSpacing: 3, color: GEDEMPT }}>TEGEN</div>
              <div style={{ fontFamily: GROTESK, fontWeight: 700, fontSize: data.tegen.length > 8 ? 17 : 24, lineHeight: 1.1, whiteSpace: 'nowrap' }}>{data.tegen.toUpperCase()}</div>
            </div>
          </div>
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 10, letterSpacing: 3, color: GEDEMPT }}>UITSLAG</div>
            <div style={{ fontFamily: GROTESK, fontWeight: 700, fontSize: 104, lineHeight: 0.95, letterSpacing: -4 }}>{data.uitslag}</div>
          </div>
          <div style={{ marginTop: 8, background: ACCENT, color: '#FFFFFF', borderRadius: 12, padding: '9px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 9, letterSpacing: 3, opacity: 0.85 }}>{data.momentLabel}</div>
              <div style={{ fontFamily: GROTESK, fontWeight: 700, fontSize: 19, lineHeight: 1.1, whiteSpace: 'nowrap' }}>{titel}</div>
            </div>
            <div style={{ fontFamily: GROTESK, fontWeight: 700, fontSize: 40, lineHeight: 1 }}>{data.moment.groot}</div>
          </div>
          <div style={{ margin: '14px 0 0 0', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, borderTop: `1px solid ${LIJN}`, borderBottom: `1px solid ${LIJN}`, padding: '8px 0 20px' }}>
            <b>{data.tijd.start}</b>
            <div style={{ flex: 1, position: 'relative', height: 18 }}>
              <div style={{ position: 'absolute', left: 0, right: 0, top: 8, borderTop: `2px dotted ${PAARS}` }} />
              <span style={{ position: 'absolute', left: 0, right: 0, top: 20, textAlign: 'center', fontSize: 10, letterSpacing: 2, color: GEDEMPT }}>{data.tijd.minuten} MIN</span>
            </div>
            <b>{data.tijd.einde}</b>
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ fontSize: 11, letterSpacing: 2, color: GEDEMPT }}>{data.datumHoofd}</div>
        </div>
        <div style={{ position: 'relative', width: 0, borderLeft: `2px dashed ${LIJN}` }}>
          <div style={{ position: 'absolute', left: -14, top: -14, width: 28, height: 28, borderRadius: '50%', background: '#CBBBE8' }} />
          <div style={{ position: 'absolute', left: -14, bottom: -14, width: 28, height: 28, borderRadius: '50%', background: '#CBBBE8' }} />
        </div>
        <div style={{ width: 188, padding: '18px 16px 14px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Raster cellen={data.cellen} kolommen={1} rand={LIJN} pad="5px 16px" naast waardeFont={19} kleurWaarde={PAARS} kleurLabel={GEDEMPT} kleurTegen={GEDEMPT} fam={GROTESK} kader={{ background: 'transparent' }} radius={10} />
          <div style={{ flex: 1 }} />
          <Streepjes nummer={data.nummer} hoogte={30} breedte={150} />
          <div style={{ fontSize: 10, letterSpacing: 2, color: GEDEMPT }}>{data.nummer}</div>
        </div>
      </div>
    </div>
  );
}
