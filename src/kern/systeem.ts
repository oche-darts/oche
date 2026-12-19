import Dexie, { type EntityTable } from 'dexie';
import { DB_ECHT, DB_TEST, OcheDb } from './db';

// Gegevens over het apparaat zelf, los van echte en testgegevens:
// de gekozen back-upmap, de modus en de laatst gestarte versie.

interface Regel {
  sleutel: string;
  waarde: unknown;
}

class SysteemDb extends Dexie {
  regels!: EntityTable<Regel, 'sleutel'>;
  constructor() {
    super('oche-systeem');
    this.version(1).stores({ regels: 'sleutel' });
  }
}

const systeem = new SysteemDb();

export async function leesSysteem<T>(sleutel: string): Promise<T | undefined> {
  return (await systeem.regels.get(sleutel))?.waarde as T | undefined;
}

export async function bewaarSysteem(sleutel: string, waarde: unknown) {
  await systeem.regels.put({ sleutel, waarde });
}

export type Modus = 'echt' | 'test';

let huidigeModus: Modus = 'echt';
let huidigeDb: OcheDb | null = null;

export async function startOpslag(): Promise<OcheDb> {
  huidigeModus = (await leesSysteem<Modus>('modus')) ?? 'echt';
  huidigeDb = new OcheDb(huidigeModus === 'test' ? DB_TEST : DB_ECHT);
  await huidigeDb.open();
  return huidigeDb;
}

export function db(): OcheDb {
  if (!huidigeDb) throw new Error('Opslag is nog niet gestart');
  return huidigeDb;
}

let echteDb: OcheDb | null = null;

/** De echte gegevens, ook als de testmodus aanstaat: meldingen horen niet bij testgegevens en mogen niet zoekraken. */
export function meldingenDb(): OcheDb {
  if (huidigeModus === 'echt') return db();
  echteDb ??= new OcheDb(DB_ECHT);
  return echteDb;
}

export function modus(): Modus {
  return huidigeModus;
}

export async function wisselModus(nieuw: Modus) {
  await bewaarSysteem('modus', nieuw);
}
