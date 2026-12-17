import { useEffect, useState } from 'react';
import { spreek } from '../../kern/caller';
import { heeftNaam, luisterNaarNamen, modelIsGeladen, zorgVoorNamen } from '../../kern/naamStem';
import { benodigdeNamen, omroepNaBeurt } from '../../kern/omroepen';
import { actieveSpelers } from '../../kern/spel';
import type { CallerStand } from '../../kern/stemzinnen';
import { bewaarVoorkeuren, luisterNaarVoorkeuren, voorkeuren, type Voorkeuren } from '../../kern/voorkeuren';
import { IcoAfspelen } from '../../ui/iconen';
import { Keuze, Rij, Schakelaar } from './Rij';

// Caller en Oche (ontwerp Instellingenscherm 1; tab 6 en 11): stem, volume, snelheid en hoeveel Oche zegt.

const STANDEN: { id: CallerStand; naam: string }[] = [
  { id: 'scores', naam: 'Alleen scores' },
  { id: 'hoogtepunten', naam: 'Hoogtepunten' },
  { id: 'praatgraag', naam: 'Praatgraag' },
];

const geeftVoorbeeld = (stand: CallerStand) =>
  omroepNaBeurt({ totaal: 140, bust: false, uitgegooid: false, speler: { naam: 'Bas' }, volgende: { naam: 'Bas' }, requireRest: 141, stand, sindsAanmoediging: 0, toeval: () => 0 });

function beschrijf(s: SpeechSynthesisVoice) {
  const land = /GB/i.test(s.lang) ? 'Brits' : /US/i.test(s.lang) ? 'Amerikaans' : s.lang;
  return `${land}${s.localService ? ' · offline' : ' · internet'}`;
}

export function Caller() {
  const [v, setV] = useState<Voorkeuren>(voorkeuren());
  const [bezig, setBezig] = useState(false);
  const [procent, setProcent] = useState<number | null>(null);
  const [bericht, setBericht] = useState('');
  const [namen, setNamen] = useState({ klaar: 0, totaal: 0 });
  const [stemmen, setStemmen] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => luisterNaarVoorkeuren(setV), []);

  async function telNamen() {
    const lijst = benodigdeNamen(await actieveSpelers());
    const klaar = (await Promise.all(lijst.map(heeftNaam))).filter(Boolean).length;
    setNamen({ klaar, totaal: lijst.length });
  }
  useEffect(() => {
    void telNamen();
    return luisterNaarNamen(() => void telNamen());
  }, []);

  useEffect(() => {
    const laad = () => setStemmen((window.speechSynthesis?.getVoices() ?? []).filter((s) => /^en/i.test(s.lang)));
    laad();
    window.speechSynthesis?.addEventListener?.('voiceschanged', laad);
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', laad);
  }, []);

  async function maakKlaar() {
    setBezig(true);
    setBericht('');
    setProcent(0);
    try {
      const spelers = await actieveSpelers();
      const uit = await zorgVoorNamen(benodigdeNamen(spelers.length ? spelers : [{ naam: 'Bas' }]), setProcent);
      setBericht(
        uit.mislukt.length
          ? 'De stem kon niet worden geladen. Controleer of je internet hebt en probeer het nog eens.'
          : uit.gemaakt
            ? `Klaar: ${uit.gemaakt} naam${uit.gemaakt === 1 ? '' : 'en'} gemaakt. Dit werkt nu ook zonder internet.`
            : 'Alle namen waren al klaar.',
      );
    } finally {
      setBezig(false);
      setProcent(null);
      void telNamen();
    }
  }

  async function laatHoren() {
    const g = await spreek(geeftVoorbeeld(v.stand).onderdelen);
    setBericht(g.bron === 'stil' ? 'De caller staat uit of is stil gezet (toets M in het spel).' : g.bron === 'browser' ? 'Dit is de browserstem. De stem Michael is nog niet klaar voor deze naam.' : '');
  }

  function luister(s: SpeechSynthesisVoice) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance('Bas, you require one hundred and forty-one.');
    u.voice = s;
    u.volume = v.volume;
    u.rate = v.snelheid;
    window.speechSynthesis.speak(u);
  }

  const aan = v.stem !== 'uit';
  const kies = (wijziging: Partial<Voorkeuren>) => void bewaarVoorkeuren(wijziging);

  return (
    <>
      <p className="inst-uitleg">Oche is de caller. Tijdens het spel praat hij Engels; overal elders Nederlands.</p>
      <Rij titel="Caller aan" uitleg="Oche roept scores en beurten om. Sneltoets M zet hem tijdelijk stil.">
        <Schakelaar aan={aan} zet={(a) => kies({ stem: a ? 'michael' : 'uit' })} label="Caller aan" />
      </Rij>

      {aan && (
        <div className="inst-rij">
          <p className="inst-rijkop">
            <b>Stem</b> <span className="gedempt">· Engelse stemmen: Michael van Oche en de stemmen die op dit apparaat staan</span>
          </p>
          <div className="inst-stemmen" role="radiogroup" aria-label="Stem">
            <div className={`inst-stem ${v.stem === 'michael' ? 'inst-stem-aan' : ''}`}>
              <button type="button" role="radio" aria-checked={v.stem === 'michael'} className="inst-stem-knop" onClick={() => kies({ stem: 'michael' })}>
                <span className="inst-radio" />
                <b>Michael</b> <span className="tag tag-amber">Standaard</span>
                <span className="gedempt inst-stem-sub">Amerikaans, man · neurale stem · offline</span>
              </button>
              <button type="button" className="inst-speel" aria-label="Laat Michael horen" onClick={() => void laatHoren()}>
                <IcoAfspelen />
              </button>
            </div>
            {stemmen.map((s) => {
              const actief = v.stem === 'browser' && v.browserStem === s.name;
              return (
                <div key={s.name} className={`inst-stem ${actief ? 'inst-stem-aan' : ''}`}>
                  <button type="button" role="radio" aria-checked={actief} className="inst-stem-knop" onClick={() => kies({ stem: 'browser', browserStem: s.name })}>
                    <span className="inst-radio" />
                    <b>{s.name.replace(/ - .*/, '')}</b>
                    <span className="gedempt inst-stem-sub">{beschrijf(s)}</span>
                  </button>
                  <button type="button" className="inst-speel" aria-label={`Laat ${s.name} horen`} onClick={() => luister(s)}>
                    <IcoAfspelen />
                  </button>
                </div>
              );
            })}
          </div>
          {v.stem === 'michael' && (
            <div className="inst-namen">
              <span className="gedempt">
                Scores en vaste zinnen zitten bij Oche en werken altijd, ook zonder internet. Namen en bijnamen maakt Oche één keer zelf met de stem Michael; tot die klaar zijn spreekt een stem van Chrome ze uit.
                {' '}Namen klaar: {namen.klaar} van {namen.totaal}.
              </span>
              {(!modelIsGeladen() || namen.klaar < namen.totaal) && (
                <button type="button" className="ok" disabled={bezig} onClick={() => void maakKlaar()}>
                  {modelIsGeladen() ? 'Ontbrekende namen klaarmaken' : 'Stem Michael klaarmaken (ongeveer 90 MB, eenmalig, internet nodig)'}
                </button>
              )}
              {procent !== null && <span role="status">{procent < 100 ? `Stem laden… ${procent}%` : 'Namen maken…'}</span>}
            </div>
          )}
          {bericht && <p role="status" className="inst-bericht">{bericht}</p>}
        </div>
      )}

      {aan && (
        <div className="inst-sliders">
          <label className="inst-slider">
            <span className="inst-slider-kop">
              <b>Volume</b>
              <b className="cijfer">{Math.round(v.volume * 100)}%</b>
            </span>
            <input type="range" min={0} max={100} value={Math.round(v.volume * 100)} onChange={(e) => kies({ volume: Number(e.target.value) / 100 })} />
          </label>
          <label className="inst-slider">
            <span className="inst-slider-kop">
              <b>Snelheid</b>
              <b className="cijfer">{v.snelheid.toFixed(1).replace('.', ',')}×</b>
            </span>
            <input type="range" min={8} max={13} value={Math.round(v.snelheid * 10)} onChange={(e) => kies({ snelheid: Number(e.target.value) / 10 })} />
          </label>
        </div>
      )}

      <Rij titel="Oche praat" uitleg="Hoeveel Oche er tijdens het spel zegt.">
        <span />
      </Rij>
      <Keuze label="Oche praat" opties={STANDEN} waarde={v.stand} zet={(stand) => kies({ stand })} />
    </>
  );
}
