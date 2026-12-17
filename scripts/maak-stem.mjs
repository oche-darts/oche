// Maakt de vaste geluiden van de caller (stem Michael van Kokoro, Apache-2.0) en zet ze in public/stem/.
// Gebruik: node scripts/maak-stem.mjs   (eenmalig; bestaande bestanden blijven staan)
// Achter een proxy: NODE_USE_ENV_PROXY=1 node scripts/maak-stem.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KokoroTTS } from 'kokoro-js';
import { alleBestanden } from '../src/kern/stemzinnen.ts';

const MAP = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'stem');
const STEM = 'am_michael';
mkdirSync(MAP, { recursive: true });

const duurBestand = join(MAP, 'duur.json');
const duur = existsSync(duurBestand) ? JSON.parse(readFileSync(duurBestand, 'utf8')) : {};
const bestanden = alleBestanden();
const nodig = bestanden.filter((b) => !existsSync(join(MAP, `${b.id}.ogg`)) || duur[b.id] === undefined);
console.log(`${bestanden.length} zinnen, ${nodig.length} nog te maken`);

if (nodig.length) {
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });
  let i = 0;
  for (const b of nodig) {
    const wav = join(MAP, `${b.id}.wav`);
    const ogg = join(MAP, `${b.id}.ogg`);
    const audio = await tts.generate(b.tekst, { voice: STEM, speed: 1 });
    await audio.save(wav);
    // Stilte aan begin en eind weghalen, zodat de stukjes strak achter elkaar klinken; opus, mono.
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-af',
      'silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse',
      '-c:a', 'libopus', '-b:a', '28k', '-ac', '1', ogg]);
    const sec = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ogg]).toString());
    duur[b.id] = Math.round(sec * 1000) / 1000;
    execFileSync('rm', [wav]);
    if (++i % 25 === 0) {
      writeFileSync(duurBestand, JSON.stringify(duur));
      console.log(`${i}/${nodig.length}`);
    }
  }
}
writeFileSync(duurBestand, JSON.stringify(duur));
console.log('klaar');
