// Namen en bijnamen uitspreken met de neurale stem Michael, één keer per naam (tab 10, stap 3).
// Het resultaat staat in de opslag van Oche en werkt daarna ook zonder internet.
import { naamOnderdeel } from './stemzinnen';
import { db } from './systeem';
import type { Geluid } from './typen';
import type { WerkerAntwoord, WerkerVraag } from './stemWorker';

const MODEL_GELADEN = 'oche-stemmodel-geladen';

/** Is het stemmodel (ongeveer 90 MB) al eens opgehaald? Pas dan maakt Oche vanzelf nieuwe namen. */
export function modelIsGeladen(): boolean {
  return localStorage.getItem(MODEL_GELADEN) === '1';
}

export async function heeftNaam(tekst: string): Promise<boolean> {
  return (await db().geluiden.get(naamOnderdeel(tekst).id)) !== undefined;
}

let werker: Worker | undefined;
let teller = 0;
const wacht = new Map<number, { klaar: (a: { audio: Float32Array; frequentie: number }) => void; fout: (e: Error) => void }>();
let opVoortgang: ((procent: number) => void) | undefined;

function startWerker(): Worker {
  if (werker) return werker;
  werker = new Worker(new URL('./stemWorker.ts', import.meta.url), { type: 'module' });
  werker.onmessage = (e: MessageEvent<WerkerAntwoord>) => {
    const a = e.data;
    if (a.soort === 'voortgang') {
      opVoortgang?.(a.procent);
      return;
    }
    const w = wacht.get(a.nr);
    wacht.delete(a.nr);
    if (a.soort === 'klaar') w?.klaar(a);
    else w?.fout(new Error(a.bericht));
  };
  werker.onerror = (e) => {
    wacht.forEach((w) => w.fout(new Error(e.message || 'De stem kon niet starten.')));
    wacht.clear();
    werker = undefined;
  };
  return werker;
}

function genereer(tekst: string): Promise<{ audio: Float32Array; frequentie: number }> {
  return new Promise((klaar, fout) => {
    const nr = ++teller;
    wacht.set(nr, { klaar, fout });
    const vraag: WerkerVraag = { nr, tekst };
    startWerker().postMessage(vraag);
  });
}

/** Haalt stilte aan begin en eind weg en maakt er een WAV-bestand van (16 bit, mono). */
export function naarWav(audio: Float32Array, frequentie: number): { wav: Blob; duur: number } {
  const drempel = 0.008;
  let van = 0;
  let tot = audio.length;
  while (van < tot && Math.abs(audio[van]) < drempel) van++;
  while (tot > van && Math.abs(audio[tot - 1]) < drempel) tot--;
  const marge = Math.round(frequentie * 0.03);
  van = Math.max(0, van - marge);
  tot = Math.min(audio.length, tot + marge);
  const n = tot - van;
  const buffer = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buffer);
  const tekst = (pos: number, s: string) => [...s].forEach((c, i) => v.setUint8(pos + i, c.charCodeAt(0)));
  tekst(0, 'RIFF');
  v.setUint32(4, 36 + n * 2, true);
  tekst(8, 'WAVE');
  tekst(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, frequentie, true);
  v.setUint32(28, frequentie * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  tekst(36, 'data');
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, audio[van + i])) * 0x7fff, true);
  return { wav: new Blob([buffer], { type: 'audio/wav' }), duur: n / frequentie };
}

let rij: Promise<unknown> = Promise.resolve();
const inWacht = new Set<string>();
const luisteraars = new Set<() => void>();
/** Roep aan om te horen wanneer er een naam bij is gekomen. */
export function luisterNaarNamen(f: () => void): () => void {
  luisteraars.add(f);
  return () => luisteraars.delete(f);
}

export interface NamenUitkomst {
  gemaakt: number;
  mislukt: string[];
}

/**
 * Zorgt dat deze namen als geluid bestaan. Maakt ze één voor één; namen die er al zijn worden overgeslagen.
 * Geeft een fout als de stem niet te laden is (bijv. geen internet bij de eerste keer).
 */
export function zorgVoorNamen(teksten: string[], voortgang?: (procent: number) => void): Promise<NamenUitkomst> {
  const uniek = [...new Set(teksten.map((t) => t.trim()).filter(Boolean))];
  const taak = rij.then(async (): Promise<NamenUitkomst> => {
    const uitkomst: NamenUitkomst = { gemaakt: 0, mislukt: [] };
    opVoortgang = voortgang;
    for (const tekst of uniek) {
      if (await heeftNaam(tekst)) continue;
      try {
        const { audio, frequentie } = await genereer(tekst);
        const { wav, duur } = naarWav(audio, frequentie);
        const g: Geluid = { sleutel: naamOnderdeel(tekst).id, tekst, wav, duur, gemaaktOp: new Date().toISOString() };
        await db().geluiden.put(g);
        localStorage.setItem(MODEL_GELADEN, '1');
        uitkomst.gemaakt++;
        luisteraars.forEach((f) => f());
      } catch {
        uitkomst.mislukt.push(tekst);
      }
    }
    opVoortgang = undefined;
    return uitkomst;
  });
  rij = taak.catch(() => undefined);
  return taak;
}

/** Op de achtergrond: maak alleen namen als het model al op dit apparaat staat, zodat er nooit onverwacht 90 MB wordt opgehaald. */
export function maakNamenOpAchtergrond(teksten: string[]) {
  if (!modelIsGeladen()) return;
  const nieuw = teksten.map((t) => t.trim()).filter((t) => t && !inWacht.has(t.toLowerCase()));
  nieuw.forEach((t) => inWacht.add(t.toLowerCase()));
  void zorgVoorNamen(nieuw).finally(() => nieuw.forEach((t) => inWacht.delete(t.toLowerCase())));
}
