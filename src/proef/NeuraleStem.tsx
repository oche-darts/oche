import { useRef, useState } from 'react';
import type { KokoroTTS } from 'kokoro-js';

// Proef met Kokoro, een open neurale stem (Apache-2.0) die in de browser draait.
// Het model (ongeveer 90 MB) wordt één keer gedownload en daarna door Chrome bewaard.

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';

const STEMMEN = [
  { id: 'bm_george', naam: 'George (Brits, man)' },
  { id: 'bm_fable', naam: 'Fable (Brits, man)' },
  { id: 'bm_lewis', naam: 'Lewis (Brits, man)' },
  { id: 'am_fenrir', naam: 'Fenrir (Amerikaans, man)' },
  { id: 'am_michael', naam: 'Michael (Amerikaans, man)' },
  { id: 'am_puck', naam: 'Puck (Amerikaans, man)' },
  { id: 'af_heart', naam: 'Heart (Amerikaans, vrouw)' },
  { id: 'bf_emma', naam: 'Emma (Brits, vrouw)' },
];

const ZINNEN = [
  'One hundred and eighty!',
  'Game shot, and the first leg, Bas!',
  'Bas, you require one hundred and forty one.',
  'Tim "The Hammer", to throw first. Game on!',
  'Sixty.',
  'No score.',
];

type Status = 'leeg' | 'laden' | 'klaar' | 'fout';

export function NeuraleStem({ onUitslag }: { onUitslag: (tekst: string, gelukt: boolean) => void }) {
  const [status, setStatus] = useState<Status>('leeg');
  const [voortgang, setVoortgang] = useState(0);
  const [stem, setStem] = useState(STEMMEN[0].id);
  const [tempo, setTempo] = useState(1);
  const [eigenZin, setEigenZin] = useState('');
  const [bezig, setBezig] = useState(false);
  const [meting, setMeting] = useState('');
  const tts = useRef<KokoroTTS | null>(null);
  const geluid = useRef<HTMLAudioElement | null>(null);
  const tijden = useRef<number[]>([]);

  async function laad() {
    setStatus('laden');
    const start = performance.now();
    try {
      const { KokoroTTS } = await import('kokoro-js');
      const bestanden = new Map<string, { loaded: number; total: number }>();
      tts.current = await KokoroTTS.from_pretrained(MODEL, {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: (info: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (info.status === 'progress' && info.file && info.total) {
            bestanden.set(info.file, { loaded: info.loaded ?? 0, total: info.total });
            let geladen = 0;
            let totaal = 0;
            bestanden.forEach((b) => {
              geladen += b.loaded;
              totaal += b.total;
            });
            setVoortgang(Math.round((geladen / totaal) * 100));
          }
        },
      });
      const sec = ((performance.now() - start) / 1000).toFixed(1).replace('.', ',');
      setStatus('klaar');
      setMeting(`Stem geladen in ${sec} s.`);
      onUitslag(`Neurale stem geladen in ${sec} s.`, true);
    } catch (e) {
      setStatus('fout');
      onUitslag(`Neurale stem laden mislukt: ${(e as Error).message}`, false);
    }
  }

  async function spreek(tekst: string) {
    if (!tts.current || !tekst.trim()) return;
    setBezig(true);
    const start = performance.now();
    try {
      const audio = await tts.current.generate(tekst, { voice: stem as 'af_heart', speed: tempo });
      const ms = performance.now() - start;
      tijden.current.push(ms);
      const gem = tijden.current.reduce((t, x) => t + x, 0) / tijden.current.length;
      const sec = (ms / 1000).toFixed(1).replace('.', ',');
      const gemSec = (gem / 1000).toFixed(1).replace('.', ',');
      setMeting(`Klaar om af te spelen na ${sec} s (gemiddeld ${gemSec} s over ${tijden.current.length} zinnen).`);
      onUitslag(
        `Neurale stem werkt. Laatste stem ${stem}; tijd tot geluid gemiddeld ${gemSec} s over ${tijden.current.length} zinnen.`,
        true,
      );
      const url = URL.createObjectURL(audio.toBlob());
      geluid.current?.pause();
      geluid.current = new Audio(url);
      geluid.current.onended = () => URL.revokeObjectURL(url);
      await geluid.current.play();
    } catch (e) {
      onUitslag(`Spreken mislukt: ${(e as Error).message}`, false);
    } finally {
      setBezig(false);
    }
  }

  if (status === 'leeg' || status === 'fout') {
    return (
      <button type="button" className="knop" onClick={laad}>
        {status === 'fout' ? 'Opnieuw proberen' : 'Download de stem (ongeveer 90 MB, eenmalig)'}
      </button>
    );
  }
  if (status === 'laden') {
    return (
      <span className="proef-tekst" role="status">
        Bezig met downloaden en klaarzetten… {voortgang}%
      </span>
    );
  }
  return (
    <div className="stem-proef">
      <span className="proef-rij">
        <label className="verborgen" htmlFor="neuraal">
          Kies een neurale stem
        </label>
        <select id="neuraal" className="knop" value={stem} onChange={(e) => setStem(e.target.value)}>
          {STEMMEN.map((s) => (
            <option key={s.id} value={s.id}>
              {s.naam}
            </option>
          ))}
        </select>
        <label className="verborgen" htmlFor="tempo">
          Tempo
        </label>
        <select id="tempo" className="knop" value={tempo} onChange={(e) => setTempo(Number(e.target.value))}>
          <option value={0.85}>Rustig</option>
          <option value={1}>Normaal</option>
          <option value={1.15}>Vlot</option>
        </select>
      </span>
      <span className="proef-rij">
        {ZINNEN.map((z) => (
          <button key={z} type="button" className="knop" disabled={bezig} onClick={() => spreek(z)}>
            {z}
          </button>
        ))}
      </span>
      <span className="proef-rij">
        <label className="verborgen" htmlFor="eigen">
          Eigen zin
        </label>
        <input
          id="eigen"
          className="knop stem-invoer"
          placeholder="Typ een eigen zin, bijvoorbeeld een bijnaam"
          value={eigenZin}
          onChange={(e) => setEigenZin(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && spreek(eigenZin)}
        />
        <button type="button" className="knop" disabled={bezig || !eigenZin.trim()} onClick={() => spreek(eigenZin)}>
          Spreek uit
        </button>
      </span>
      <span className="proef-tekst" aria-live="polite">
        {bezig ? 'Oche bereidt de zin voor…' : meting}
      </span>
    </div>
  );
}
