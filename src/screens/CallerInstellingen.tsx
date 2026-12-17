import { useEffect, useState } from 'react';
import { spreek } from '../kern/caller';
import { heeftNaam, luisterNaarNamen, modelIsGeladen, zorgVoorNamen } from '../kern/naamStem';
import { benodigdeNamen, omroepNaBeurt } from '../kern/omroepen';
import { actieveSpelers } from '../kern/spel';
import type { CallerStand } from '../kern/stemzinnen';
import { bewaarVoorkeuren, luisterNaarVoorkeuren, voorkeuren, type StemKeuze, type Voorkeuren } from '../kern/voorkeuren';
import '../ui/pagina.css';

// Caller en Oche (tab 6 en 11): stem, hoeveel Oche zegt, volume, snelheid en beweging.

const STANDEN: { id: CallerStand; naam: string; uitleg: string }[] = [
  { id: 'scores', naam: 'Alleen scores', uitleg: 'Niets extra: alleen de vaste omroepen.' },
  { id: 'hoogtepunten', naam: 'Hoogtepunten (standaard)', uitleg: 'Een korte zin bij 100+, 180 en een ton-finish.' },
  { id: 'praatgraag', naam: 'Praatgraag', uitleg: 'Ook af en toe een aanmoediging (hooguit één per 5 beurten) en een positieve zin na een bust.' },
];

export function CallerInstellingen() {
  const [v, setV] = useState<Voorkeuren>(voorkeuren());
  const [bezig, setBezig] = useState(false);
  const [procent, setProcent] = useState<number | null>(null);
  const [bericht, setBericht] = useState('');
  const [namen, setNamen] = useState<{ klaar: number; totaal: number }>({ klaar: 0, totaal: 0 });
  const [browserStemmen, setBrowserStemmen] = useState<SpeechSynthesisVoice[]>([]);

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
    const laad = () => setBrowserStemmen((window.speechSynthesis?.getVoices() ?? []).filter((s) => /^en/i.test(s.lang)));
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
      const lijst = benodigdeNamen(spelers.length ? spelers : [{ naam: 'Bas' }]);
      const uit = await zorgVoorNamen(lijst, setProcent);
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
    const o = omroepNaBeurt({
      totaal: 140,
      bust: false,
      uitgegooid: false,
      speler: { naam: 'Bas' },
      volgende: { naam: 'Bas' },
      requireRest: 141,
      stand: v.stand,
      sindsAanmoediging: 0,
      toeval: () => 0,
    });
    const g = await spreek(o.onderdelen);
    setBericht(
      g.bron === 'stil'
        ? 'De caller staat uit of is stil gezet (toets M in het spel).'
        : g.bron === 'browser'
          ? 'Dit is de browserstem. De stem Michael is nog niet klaar voor deze naam.'
          : '',
    );
  }

  const kies = (stem: StemKeuze) => void bewaarVoorkeuren({ stem });

  return (
    <section className="blok" aria-labelledby="kop-caller">
      <h2 id="kop-caller" className="kop">
        Caller en Oche
      </h2>

      <fieldset className="keuzes">
        <legend>Stem van de caller</legend>
        <label className="keuze">
          <input type="radio" name="stem" checked={v.stem === 'michael'} onChange={() => kies('michael')} />
          <span>Michael (neurale stem, standaard)</span>
        </label>
        <label className="keuze">
          <input type="radio" name="stem" checked={v.stem === 'browser'} onChange={() => kies('browser')} />
          <span>Stem van Chrome (Engels)</span>
        </label>
        <label className="keuze">
          <input type="radio" name="stem" checked={v.stem === 'uit'} onChange={() => kies('uit')} />
          <span>Geen stem (alleen tekst)</span>
        </label>
      </fieldset>

      {v.stem === 'michael' && (
        <>
          <p className="gedempt">
            Scores en vaste zinnen zitten bij Oche en werken altijd, ook zonder internet. Namen en bijnamen maakt Oche één keer
            zelf met de stem Michael; tot die klaar zijn spreekt de stem van Chrome ze uit.
          </p>
          <p>
            Namen klaar: {namen.klaar} van {namen.totaal}.
          </p>
          {(!modelIsGeladen() || namen.klaar < namen.totaal) && (
            <button type="button" className="knop" disabled={bezig} onClick={() => void maakKlaar()}>
              {modelIsGeladen() ? 'Ontbrekende namen klaarmaken' : 'Stem Michael klaarmaken (ongeveer 90 MB, eenmalig, internet nodig)'}
            </button>
          )}
          {procent !== null && (
            <p role="status">{procent < 100 ? `Stem laden… ${procent}%` : 'Namen maken…'}</p>
          )}
        </>
      )}

      {v.stem === 'browser' && (
        <label className="label">
          Engelse stem
          <select
            className="veld"
            value={v.browserStem ?? ''}
            onChange={(e) => void bewaarVoorkeuren({ browserStem: e.target.value || undefined })}
          >
            <option value="">Automatisch kiezen</option>
            {browserStemmen.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name} ({s.lang})
              </option>
            ))}
          </select>
        </label>
      )}

      <fieldset className="keuzes keuzes-lijst">
        <legend>Wat zegt Oche extra?</legend>
        {STANDEN.map((s) => (
          <label key={s.id} className="keuze">
            <input type="radio" name="stand" checked={v.stand === s.id} onChange={() => void bewaarVoorkeuren({ stand: s.id })} />
            <span>
              {s.naam}
              <small className="gedempt"> – {s.uitleg}</small>
            </span>
          </label>
        ))}
      </fieldset>

      <label className="label">
        Volume: {Math.round(v.volume * 100)}%
        <input type="range" min={0} max={100} value={Math.round(v.volume * 100)} onChange={(e) => void bewaarVoorkeuren({ volume: Number(e.target.value) / 100 })} />
      </label>
      <label className="label">
        Snelheid: {v.snelheid.toFixed(1).replace('.', ',')}×
        <input type="range" min={8} max={13} value={Math.round(v.snelheid * 10)} onChange={(e) => void bewaarVoorkeuren({ snelheid: Number(e.target.value) / 10 })} />
      </label>

      <fieldset className="keuzes">
        <legend>Beweging van Oche</legend>
        <label className="keuze">
          <input type="radio" name="beweging" checked={v.minderBeweging === undefined} onChange={() => void bewaarVoorkeuren({ minderBeweging: undefined })} />
          <span>Zoals ingesteld in Windows en Chrome</span>
        </label>
        <label className="keuze">
          <input type="radio" name="beweging" checked={v.minderBeweging === false} onChange={() => void bewaarVoorkeuren({ minderBeweging: false })} />
          <span>Alle bewegingen</span>
        </label>
        <label className="keuze">
          <input type="radio" name="beweging" checked={v.minderBeweging === true} onChange={() => void bewaarVoorkeuren({ minderBeweging: true })} />
          <span>Minder beweging (alleen ademen en knipperen)</span>
        </label>
      </fieldset>

      <span className="rij">
        <button type="button" className="knop" onClick={() => void laatHoren()}>
          Laat horen
        </button>
      </span>
      {bericht && <p role="status">{bericht}</p>}
      <p className="gedempt">In het spel: Enter slaat de omroep over, M zet de caller tijdelijk stil.</p>
    </section>
  );
}
