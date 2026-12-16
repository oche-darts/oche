// Wijzigingslog, ook in Oche zelf te lezen (tab 10, Feedback verwerken per versie).

export interface Versie {
  versie: string;
  datum: string;
  nieuw: string[];
  verbeterd: string[];
  opgelost: string[];
}

export const WIJZIGINGSLOG: Versie[] = [
  {
    versie: 'v.1.01.001',
    datum: '2026-12-16',
    nieuw: [
      'Gegevens worden blijvend bewaard in Chrome, met het volledige datamodel.',
      'Automatische back-up naar je eigen map na een sessie en bij het sluiten; oude automatische back-ups worden opgeruimd.',
      'Handmatige back-up en terugzetten, met controle vooraf en eerst een back-up van de huidige stand.',
      'Herinnering als er 7 dagen geen back-up is gemaakt.',
      'Testmodus met Test Bas en Test Tim en 500 kant-en-klare legs.',
      'Bugmelder: Ctrl+B of de knop Bug melden, met schermafbeelding en export voor Claude.',
      'Melding als er een nieuwe versie van Oche is.',
      'Apparaat controleren: de techniektest uit stap 0 staat nu onder Instellingen.',
    ],
    verbeterd: [],
    opgelost: [],
  },
];
