import Dexie, { type EntityTable } from 'dexie';
import type {
  Badge, BackupLogRegel, Beurt, CacheRegel, Doel, Geluid, Instelling, Leg, Melding, Pijl, Preset, Spelgebeurtenis,
  Speler, Team, Uitdaging, Wedstrijd,
} from './typen';

/** Versie van het datamodel. Verhoog bij elke wijziging en voeg een omzetting toe. */
export const DATAMODEL_VERSIE = 2;

export class OcheDb extends Dexie {
  spelers!: EntityTable<Speler, 'id'>;
  teams!: EntityTable<Team, 'id'>;
  wedstrijden!: EntityTable<Wedstrijd, 'id'>;
  legs!: EntityTable<Leg, 'id'>;
  beurten!: EntityTable<Beurt, 'id'>;
  pijlen!: EntityTable<Pijl, 'id'>;
  spelgebeurtenissen!: EntityTable<Spelgebeurtenis, 'id'>;
  badges!: EntityTable<Badge, 'id'>;
  doelen!: EntityTable<Doel, 'id'>;
  uitdagingen!: EntityTable<Uitdaging, 'id'>;
  presets!: EntityTable<Preset, 'id'>;
  instellingen!: EntityTable<Instelling, 'sleutel'>;
  cache!: EntityTable<CacheRegel, 'sleutel'>;
  backuplog!: EntityTable<BackupLogRegel, 'id'>;
  meldingen!: EntityTable<Melding, 'id'>;
  /** Namen die Oche zelf heeft uitgesproken (stem Michael). Geen onderdeel van een back-up: ze zijn opnieuw te maken. */
  geluiden!: EntityTable<Geluid, 'sleutel'>;

  constructor(naam: string) {
    super(naam);
    this.version(1).stores({
      spelers: 'id, status, naam',
      teams: 'id',
      wedstrijden: 'id, start, spelvorm, status, *deelnemerIds',
      legs: 'id, wedstrijd',
      beurten: 'id, [leg+volgnummer], speler, tijdstip, wedstrijd',
      pijlen: 'id, beurt, speler, segment',
      spelgebeurtenissen: 'id, wedstrijd',
      badges: 'id, speler',
      doelen: 'id, speler',
      uitdagingen: 'id, speler, periode',
      presets: 'id, spelvorm',
      instellingen: 'sleutel',
      cache: 'sleutel',
      backuplog: 'id, tijdstip',
      meldingen: 'id, nummer, status',
    });
    // v2 (stap 3): uitgesproken namen voor de caller.
    this.version(2).stores({ geluiden: 'sleutel' });
  }
}

/** Tabellen die in een back-up komen (alles behalve de cache). */
export const BACKUP_TABELLEN = [
  'spelers', 'teams', 'wedstrijden', 'legs', 'beurten', 'pijlen', 'spelgebeurtenissen', 'badges', 'doelen',
  'uitdagingen', 'presets', 'instellingen', 'backuplog', 'meldingen',
] as const;
export type BackupTabel = (typeof BACKUP_TABELLEN)[number];

export const DB_ECHT = 'oche';
export const DB_TEST = 'oche-test';

export function nieuwId(): string {
  return crypto.randomUUID();
}
