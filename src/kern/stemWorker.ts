// Draait de neurale stem (Kokoro, Apache-2.0) los van het scherm, zodat Oche niet vastloopt tijdens het maken van een naam.
/// <reference lib="webworker" />
import type { KokoroTTS } from 'kokoro-js';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
let tts: KokoroTTS | undefined;

export interface WerkerVraag {
  nr: number;
  tekst: string;
}
export type WerkerAntwoord =
  | { soort: 'voortgang'; procent: number }
  | { soort: 'klaar'; nr: number; audio: Float32Array; frequentie: number }
  | { soort: 'fout'; nr: number; bericht: string };

const stuur = (a: WerkerAntwoord, overdracht: Transferable[] = []) => (self as unknown as Worker).postMessage(a, overdracht);

self.onmessage = async (e: MessageEvent<WerkerVraag>) => {
  const { nr, tekst } = e.data;
  try {
    if (!tts) {
      const { KokoroTTS } = await import('kokoro-js');
      const bestanden = new Map<string, { loaded: number; total: number }>();
      tts = await KokoroTTS.from_pretrained(MODEL, {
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
            stuur({ soort: 'voortgang', procent: Math.round((geladen / totaal) * 100) });
          }
        },
      });
    }
    const audio = await tts.generate(tekst, { voice: 'am_michael', speed: 1 });
    stuur({ soort: 'klaar', nr, audio: audio.audio, frequentie: audio.sampling_rate }, [audio.audio.buffer]);
  } catch (fout) {
    stuur({ soort: 'fout', nr, bericht: (fout as Error).message });
  }
};
