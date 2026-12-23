// Datamodel van Oche (tab 8 van het ontwerpdocument).
// Oche bewaart ruwe gebeurtenissen; statistieken worden later berekend.

export type Id = string;

export interface Speler {
  id: Id;
  naam: string;
  uitspraak?: string;
  bijnaam?: string;
  kleur?: string;
  avatar?: unknown;
  invoerX01?: 'beurt' | 'pijl';
  voorkeursdouble?: string;
  scoringsdoel?: number;
  status: 'actief' | 'gearchiveerd';
  uitgelichteBadges?: Id[];
  gamification?: boolean;
  aangemaaktOp: string;
}

export interface Team {
  id: Id;
  naam: string;
  spelerIds: Id[];
}

export interface Deelnemer {
  soort: 'speler' | 'gast' | 'bot';
  spelerId?: Id;
  naam?: string;
  botNiveau?: number;
  teamId?: Id;
  handicap?: number;
}

export interface Wedstrijd {
  id: Id;
  spelvorm: string;
  instellingen: Record<string, unknown>;
  deelnemers: Deelnemer[];
  /** Zoeksleutel: id's van alle spelers met een profiel. */
  deelnemerIds: Id[];
  start: string;
  einde?: string;
  status: 'bezig' | 'klaar' | 'afgebroken';
  winnaar?: Id;
  tags?: string[];
  notitie?: string;
}

export interface Leg {
  id: Id;
  wedstrijd: Id;
  set: number;
  leg: number;
  beginner: Id;
  winnaar?: Id;
  start: string;
  einde?: string;
}

export interface Beurt {
  id: Id;
  leg: Id;
  wedstrijd: Id;
  speler: Id;
  volgnummer: number;
  invoermodus: 'beurt' | 'pijl';
  /** Bij een teamspel: het team waarvoor deze beurt telt. */
  team?: Id;
  totaal: number;
  restVoor: number;
  restNa: number;
  bust: boolean;
  pijlen: number;
  pijlenOpDouble: number;
  tijdstip: string;
}

export interface Pijl {
  id: Id;
  beurt: Id;
  speler: Id;
  volgnummer: 1 | 2 | 3;
  segment: string;
  waarde: number;
  gekozenDoel?: string;
  tijdstip: string;
}

export interface Spelgebeurtenis {
  id: Id;
  wedstrijd: Id;
  soort: string;
  gegevens: unknown;
  tijdstip: string;
}

export interface Badge {
  id: Id;
  speler: Id;
  badge: string;
  niveau: 'brons' | 'zilver' | 'goud' | 'diamant';
  behaaldOp: string;
  wedstrijd?: Id;
}

export interface Doel {
  id: Id;
  speler: Id;
  statistiek: string;
  startwaarde: number;
  doelwaarde: number;
  startdatum: string;
  einddatum: string;
  status: 'lopend' | 'gehaald' | 'verlopen';
}

export interface Uitdaging {
  id: Id;
  speler: Id;
  periodeSoort: 'dag' | 'week';
  soort: string;
  parameters: unknown;
  periode: string;
  gehaaldOp?: string;
}

export interface Preset {
  id: Id;
  spelvorm: string;
  naam: string;
  instellingen: Record<string, unknown>;
}

/** Een uitgesproken naam (WAV) voor de caller. */
export interface Geluid {
  sleutel: string;
  tekst: string;
  wav: Blob;
  duur: number;
  gemaaktOp: string;
}

export interface Instelling {
  sleutel: string;
  waarde: unknown;
}

export interface CacheRegel {
  sleutel: string;
  waarde: unknown;
  berekendOp: string;
}

export interface BackupLogRegel {
  id: Id;
  tijdstip: string;
  soort: 'automatisch' | 'handmatig' | 'voor-terugzetten' | 'nieuwe-versie';
  bestandsnaam: string;
  grootte: number;
  gelukt: boolean;
  fout?: string;
}

/** Bugmelding (tab 9, Bug melden). */
export interface Melding {
  id: Id;
  nummer: number;
  tekst: string;
  soort: 'bug' | 'fout getal' | 'scherm' | 'crasht' | 'idee';
  ernst: 'blokkeert' | 'hinderlijk' | 'klein';
  wanneer: 'net nu' | 'al vaker';
  status: 'open' | 'geëxporteerd' | 'opgelost';
  versie: string;
  scherm: string;
  acties: string[];
  schermafbeelding?: string;
  aangemaaktOp: string;
  opgelostIn?: string;
  /** Wanneer dit ticket is geëxporteerd; daarna staat het niet meer in de lijst en niet meer in de volgende export. */
  geexporteerdOp?: string;
}
