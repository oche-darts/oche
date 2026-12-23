import { toJpeg } from 'html-to-image';
import { VERSIE } from '../version';
import { bestandsnaam } from './backup';
import { download, markeerGewijzigd } from './backupDienst';
import { nieuwId } from './db';
import { bewaarSysteem, leesSysteem, meldingenDb } from './systeem';
import type { Melding } from './typen';

// Bugmelder (tab 9, Bug melden): schermafbeelding, laatste 10 acties, export voor Claude.

const acties: string[] = [];

export function noteerActie(tekst: string) {
  const tijd = new Date().toLocaleTimeString('nl-NL');
  acties.push(`${tijd} ${tekst}`);
  if (acties.length > 10) acties.shift();
}

export function laatsteActies() {
  return [...acties];
}

/** Volgt klikken en schermwissels, zodat een melding laat zien wat eraan voorafging. */
export function startActielog() {
  document.addEventListener(
    'click',
    (e) => {
      const el = (e.target as HTMLElement).closest('button, a, [role="button"]');
      if (el) noteerActie(`klik: ${(el.textContent ?? '').trim().slice(0, 40) || el.getAttribute('aria-label') || '?'}`);
    },
    true,
  );
  window.addEventListener('hashchange', () => noteerActie(`scherm: ${window.location.hash || '#/'}`));
}

export async function maakSchermafbeelding(): Promise<string | undefined> {
  try {
    return await toJpeg(document.body, { quality: 0.7, pixelRatio: 1, backgroundColor: '#0b0f1a' });
  } catch {
    return undefined;
  }
}

export async function bewaarMelding(m: Omit<Melding, 'id' | 'nummer' | 'status' | 'versie' | 'aangemaaktOp'>) {
  const laatste = await meldingenDb().meldingen.orderBy('nummer').last();
  const melding: Melding = {
    ...m,
    id: nieuwId(),
    nummer: (laatste?.nummer ?? 0) + 1,
    status: 'open',
    versie: VERSIE,
    aangemaaktOp: new Date().toISOString(),
  };
  await meldingenDb().meldingen.add(melding);
  await markeerGewijzigd();
  return melding;
}

export async function zetStatus(id: string, status: Melding['status']) {
  await meldingenDb().meldingen.update(id, { status, opgelostIn: status === 'opgelost' ? VERSIE : undefined });
  await markeerGewijzigd();
}

/** Eén bestand met alle open meldingen, in de back-upmap of anders als download. */
export async function exporteerMeldingen(): Promise<{ naam: string; aantal: number; plek: 'map' | 'download' }> {
  const open = await meldingenDb().meldingen.where('status').equals('open').sortBy('nummer');
  const nu = new Date();
  const naam = bestandsnaam('handmatig', nu, 'echt').replace('oche-backup-handmatig-', 'oche-meldingen-');
  const tekst = JSON.stringify(
    { app: 'Oche', soort: 'meldingen', versie: VERSIE, geexporteerd: nu.toISOString(), apparaat: navigator.userAgent, meldingen: open },
    null,
    2,
  );
  const map = await leesSysteem<FileSystemDirectoryHandle>('backupmap');
  if (map && (await map.queryPermission({ mode: 'readwrite' })) === 'granted') {
    const bestand = await map.getFileHandle(naam, { create: true });
    const schrijver = await bestand.createWritable();
    await schrijver.write(tekst);
    await schrijver.close();
    await markeerGeexporteerd(open);
    return { naam, aantal: open.length, plek: 'map' };
  }
  download(naam, tekst);
  await markeerGeexporteerd(open);
  return { naam, aantal: open.length, plek: 'download' };
}

/** Na een gelukte export staan de tickets niet meer in de lijst en komen ze niet in de volgende export. */
async function markeerGeexporteerd(tickets: Melding[]) {
  const nu = new Date().toISOString();
  await Promise.all(tickets.map((t) => meldingenDb().meldingen.update(t.id, { status: 'geëxporteerd', geexporteerdOp: nu })));
  await markeerGewijzigd();
}

/** Eenmalig bij de update naar deze versie: tickets die al geëxporteerd zijn (Bas exporteerde alles op 23 december) gaan uit de lijst. */
export async function ruimOudeMeldingenOp() {
  const sleutel = 'meldingen-export-opruiming-1';
  if (await leesSysteem<boolean>(sleutel)) return;
  const open = await meldingenDb().meldingen.where('status').equals('open').toArray();
  await markeerGeexporteerd(open as Melding[]);
  await bewaarSysteem(sleutel, true);
}
