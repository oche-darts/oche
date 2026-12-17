// De caller: speelt de omroepen af (tab 6 en 11). Vaste zinnen komen als geluidsbestanden mee met Oche, namen staan in de opslag,
// en tijdens het spel plakt Oche de stukjes strak achter elkaar. Alles werkt zonder internet.
import { maakNamenOpAchtergrond } from './naamStem';
import { alleBestanden, type Onderdeel } from './stemzinnen';
import { db } from './systeem';
import { voorkeuren } from './voorkeuren';

const BASIS = `${import.meta.env.BASE_URL}stem/`;
const PAUZE = 0.05;

let context: AudioContext | undefined;
let volume: GainNode | undefined;
const buffers = new Map<string, AudioBuffer>();
const bezig = new Map<string, Promise<AudioBuffer | null>>();
let stilGezet = false;
let actief: { bronnen: AudioBufferSourceNode[]; stop: () => void } | undefined;

export function isStilGezet() {
  return stilGezet;
}

/** Sneltoets M: de caller tijdelijk stil (of weer aan). */
export function zetStil(stil: boolean) {
  stilGezet = stil;
  if (stil) stopOmroep();
}

function audio(): { ctx: AudioContext; vol: GainNode } {
  if (!context) {
    context = new AudioContext();
    volume = context.createGain();
    volume.connect(context.destination);
  }
  if (context.state === 'suspended') void context.resume();
  volume!.gain.value = voorkeuren().volume;
  return { ctx: context, vol: volume! };
}

async function haalBuffer(o: Onderdeel): Promise<AudioBuffer | null> {
  const bekend = buffers.get(o.id);
  if (bekend) return bekend;
  let gedaan = bezig.get(o.id);
  if (!gedaan) {
    gedaan = (async () => {
      try {
        let data: ArrayBuffer | undefined;
        if (o.id.startsWith('naam:')) data = await (await db().geluiden.get(o.id))?.wav.arrayBuffer();
        else {
          const r = await fetch(`${BASIS}${o.id}.ogg`);
          if (r.ok) data = await r.arrayBuffer();
        }
        if (!data) return null;
        const b = await audio().ctx.decodeAudioData(data);
        buffers.set(o.id, b);
        return b;
      } catch {
        return null;
      } finally {
        bezig.delete(o.id);
      }
    })();
    bezig.set(o.id, gedaan);
  }
  return gedaan;
}

/** Zet alle scores en vaste zinnen alvast klaar, zodat de omroep direct na Enter klinkt. */
export function voorladen() {
  if (voorkeuren().stem !== 'michael') return;
  void (async () => {
    audio();
    for (const o of alleBestanden()) {
      if (o.id.startsWith('s-') || o.id.startsWith('z-')) await haalBuffer(o);
      else if (o.id.startsWith('r-')) void haalBuffer(o);
    }
  })();
}

export interface Gespeeld {
  /** Hoe lang de omroep duurt, in seconden. */
  duur: number;
  /** Klopt het geluid met de gekozen stem, of sprak de browserstem (nood)? */
  bron: 'michael' | 'browser' | 'stil';
}

export function stopOmroep() {
  actief?.stop();
  actief = undefined;
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function browserStem(): SpeechSynthesisVoice | undefined {
  const stemmen = window.speechSynthesis?.getVoices() ?? [];
  const gekozen = voorkeuren().browserStem;
  return (
    stemmen.find((s) => s.name === gekozen) ??
    stemmen.find((s) => /en-GB/i.test(s.lang) && /george|ryan|daniel|male/i.test(s.name)) ??
    stemmen.find((s) => /^en[-_]GB/i.test(s.lang)) ??
    stemmen.find((s) => /^en/i.test(s.lang))
  );
}

function spreekMetBrowser(tekst: string): Gespeeld {
  if (!('speechSynthesis' in window)) return { duur: 0, bron: 'stil' };
  const u = new SpeechSynthesisUtterance(tekst);
  const stem = browserStem();
  if (stem) u.voice = stem;
  u.lang = stem?.lang ?? 'en-GB';
  u.rate = voorkeuren().snelheid;
  u.volume = voorkeuren().volume;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return { duur: Math.max(0.8, (tekst.length * 0.075) / voorkeuren().snelheid), bron: 'browser' };
}

/**
 * Speelt de stukjes achter elkaar af. Ontbreekt een naam als geluid, dan leest de browserstem de hele zin voor
 * en maakt Oche die naam voor de volgende keer klaar.
 */
export async function spreek(onderdelen: Onderdeel[]): Promise<Gespeeld> {
  stopOmroep();
  const { stem, snelheid } = voorkeuren();
  if (stilGezet || stem === 'uit' || onderdelen.length === 0) return { duur: 0, bron: 'stil' };
  const tekst = onderdelen.map((o) => o.tekst).join(' ');
  if (stem === 'browser') return spreekMetBrowser(tekst);

  const gevonden = await Promise.all(onderdelen.map(haalBuffer));
  const mist = onderdelen.filter((_, i) => !gevonden[i]);
  if (mist.length) {
    maakNamenOpAchtergrond(mist.filter((o) => o.id.startsWith('naam:')).map((o) => o.tekst));
    return spreekMetBrowser(tekst);
  }
  const { ctx, vol } = audio();
  let t = ctx.currentTime + 0.02;
  const bronnen: AudioBufferSourceNode[] = [];
  for (const b of gevonden as AudioBuffer[]) {
    const bron = ctx.createBufferSource();
    bron.buffer = b;
    bron.playbackRate.value = snelheid;
    bron.connect(vol);
    bron.start(t);
    bronnen.push(bron);
    t += b.duration / snelheid + PAUZE;
  }
  actief = {
    bronnen,
    stop: () => bronnen.forEach((b) => { try { b.stop(); } catch { /* is al afgelopen */ } }),
  };
  return { duur: t - ctx.currentTime, bron: 'michael' };
}
