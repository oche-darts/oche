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
    versie: 'v.1.05.007',
    datum: '2026-12-29',
    nieuw: [],
    verbeterd: [
      'Startscherm op de laptop: de begroeting, de tegels en "Hervat opgeslagen spel" staan nu onder elkaar met vaste ruimte ertussen, en de tegels vullen de vrije hoogte.',
      'Startscherm: de regel "Hervat opgeslagen spel · geen opgeslagen spel" verschijnt alleen nog als er echt een spel te hervatten is.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.05.006',
    datum: '2026-12-27',
    nieuw: [],
    verbeterd: [
      'Spelers: elke speler in de lijst heeft nu een pijltje aan de rechterkant, zodat je ziet dat je erop kunt tikken om het profiel te openen.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.05.005',
    datum: '2026-12-26',
    nieuw: [],
    verbeterd: [
      'Startscherm: de kaartjes bij "Recente spellen" hebben nu allemaal dezelfde breedte en de ontworpen opmaak (ze waren breder en hoger door een verdwaalde stijlregel).',
      'Startscherm op de telefoon: de meldingen over de testmodus en de back-up zijn compacter (kop en knop, zonder de uitleg), zodat "Nieuwe wedstrijd" direct zichtbaar blijft.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.05.004',
    datum: '2026-12-26',
    nieuw: [
      'X01 instellen op de telefoon: onderaan staat een vaste balk met wat je gaat starten (bijvoorbeeld "501 · Double uit · Best of 5") en de knop Start potje, zodat je niet naar beneden hoeft te scrollen.',
    ],
    verbeterd: [
      'Aantal legs op de telefoon: Best of en First to staan samen op één regel en de aantallen eronder, zodat de "1" niet meer bij de keuze lijkt te horen.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.05.003',
    datum: '2026-12-25',
    nieuw: [],
    verbeterd: [
      'Het alternatief staat nu vast onder de route, al vóór je gooit: wat je doet als je de triple van de eerste pijl mist. Bij 78 is dat T18 · D12 met alternatief 18 · 20 · D20; bij 130 is dat 20 · T20 · Bull.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.05.002',
    datum: '2026-12-25',
    nieuw: [
      'De statistiekblokken tonen groot de cijfers van de hele wedstrijd en klein eronder die van de huidige leg.',
      'Ook wie wacht ziet de uitgooiroute onder zijn restscore.',
    ],
    verbeterd: [
      'Klikbaar bord (B) volgt nu het ontwerp: groot rechts in de kaart, de rest en de route links.',
      'Het leg-overzicht na een gewonnen leg is groter op laptop en grote schermen.',
      'Het alternatief is nu een echt andere route: T1 · D16 en 3 · D16 gelden als dezelfde route en komen niet allebei voor.',
    ],
    opgelost: [
      'De restscore van wie niet aan de beurt is kleurde rood terwijl er niets mis was; dat kwam terug na een eerdere bust.',
      'Checkout-percentage bij invoer per pijl: een voorbereidende pijl (bijvoorbeeld bij rest 42) telt niet meer als pijl op een double.',
    ],
  },
  {
    versie: 'v.1.05.001',
    datum: '2026-12-25',
    nieuw: [
      'Invoer per pijl: typ elke pijl met een code (*20 = triple 20, /16 = double 16, 25 = single bull, . = bullseye, 0 = mis) en Enter. Na de derde pijl, een uitgooi of een bust gaat Oche zelf door.',
      'Met + wissel je voor één beurt tussen per pijl en per beurt. Met de knoppen onder het invoervak doe je hetzelfde zonder toetsenbord.',
      'Checkout-route in het groen onder de restscore, met het alternatief kleiner eronder. Na een pijl die niet op de route zat, wordt het alternatief fel; is er dan geen finish meer, dan staat er "Geen finish mogelijk" met de route voor de volgende beurt.',
      'Toets C toont de zes beste uitgooiroutes, met of een misser de finish kost. Toets ? toont alle toetsen in drie groepen.',
      'Klikbaar dartbord (toets B) als alternatief voor de codes. "Per pijl" staat nu aan bij het profiel, het nieuwe profiel en Spelers kiezen.',
      'De routes volgen Bas\' regels: minste pijlen, goede rest bij een misser op elke pijl, voorkeursdouble, grote vakken eerst, geen bull tussendoor. De zeven bogey-getallen (159, 162, 163, 165, 166, 168 en 169) geven "Geen finish mogelijk".',
    ],
    verbeterd: ['Op de telefoon blijft bij invoer per pijl alles in beeld: de spelers die wachten worden smalle rijen en de tekst van Oche staat dan even uit.'],
    opgelost: [],
  },
  {
    versie: 'v.1.04.015',
    datum: '2026-12-25',
    nieuw: [],
    verbeterd: [
      'Kleine teksten (10 en 11 px) in het sessieoverzicht, de beurtentabel, X01 "Anders" en de spelers zijn nu minimaal 12 px.',
      'Uitgeschakelde knoppen en tegels hebben overal dezelfde dekking (één token, 0,5) in plaats van zes verschillende.',
      'Sessieoverzicht: de knoppen (Alle cijfers, gast vastzetten, sluiten) zijn 44 px hoog, zodat ze op een telefoon makkelijker te raken zijn.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.04.014',
    datum: '2026-12-25',
    nieuw: [],
    verbeterd: [],
    opgelost: [
      'Spelers kiezen op de telefoon: bij "Speelvolgorde en invoer" viel "Per pijl" (en bij smalle schermen ook de pijltjes) buiten beeld. De invoerkeuze staat nu op een eigen regel onder de naam.',
    ],
  },
  {
    versie: 'v.1.04.013',
    datum: '2026-12-25',
    nieuw: ['Bull-off: onderaan staat nu "? = sneltoetsen"; met ? open of sluit je een lijstje met de toetsen.'],
    verbeterd: ['Sessieoverzicht: de lijn heeft minimaal 2 en maximaal 5 hulplijnen, zodat de as niet vol staat bij een groot bereik.'],
    opgelost: [],
  },
  {
    versie: 'v.1.04.012',
    datum: '2026-12-25',
    nieuw: [
      'X01 instellen: bij het aantal legs (en sets) staat nu een tegel "Anders" om een eigen aantal in te typen, zoals in het ontwerp. Bij Best of maakt Oche er zelf een oneven aantal van.',
      'Sessieoverzicht: bij een wedstrijd zonder sets staan naast de uitslag nu bolletjes met wie welke leg won, zoals de setbolletjes in het ontwerp.',
    ],
    verbeterd: [
      'Na de beslissende leg ga je met Enter of "Verder" rechtstreeks naar het sessieoverzicht; het tussenscherm "Game, shot and the match" met de vijf knoppen is vervallen, want het leg-overzicht en het sessieoverzicht tonen hetzelfde.',
      'Spelers: een tik op een speler opent nu het profiel. Daar staat "Profiel bewerken" voor naam, uitspraak, bijnaam, kleur en invoer. De knop "Bekijk profiel" is daardoor weg.',
      'Sessieoverzicht: de lijn heeft bij weinig legs (minder dan vijf) een punt na elke ronde in plaats van één per leg, zodat het verloop te volgen is. De punten bij de hoogtepunten zijn nu een lichte ring met de spelerskleur en een donkere kern, en de lijn eindigt in een gevulde stip.',
      'Sessieoverzicht: de knoppen Revanche en Klaar hebben de afgeknipte hoek, de gewijzigde letters en de pictogrammen uit het ontwerp.',
      'Wedstrijdkaart: er staat nu altijd een Terug-knop (ook op de laptop) die terugkeert naar waar je vandaan kwam.',
      'Profiel: Badgekast en Kerncijfers staan boven de wedstrijden, zodat je er niet naar hoeft te scrollen.',
    ],
    opgelost: [
      'De omroeper riep na elke leg "Game, shot and the match". Dat gebeurt nu alleen bij de beslissende leg; anders hoor je "Game, shot and the leg".',
      'De gemiddelden en de First-9 op het spelscherm begonnen na elke leg opnieuw. Ze lopen nu door over de hele wedstrijd; het leg-overzicht blijft de cijfers van die ene leg tonen.',
    ],
  },
  {
    versie: 'v.1.04.011',
    datum: '2026-12-24',
    nieuw: [
      'Spelersprofielpagina (ontwerp D · Combinatie): paneel met avatar, bijnaam, niveau-ring, titel, XP en de volgende titel; filters (Alles, X01, Cricket, Training, Teams) boven een wand met de wedstrijdkaarten van de speler, met uitkomst en XP per wedstrijd. Tik op een kaart om de wedstrijdkaart te openen, delen of op te slaan. Op de telefoon staan de kaarten in een swipe-rij met stippen. Badgekast en Kerncijfers staan er al als vakken met "Komt later". Open het profiel via "Bekijk profiel" bij de spelers.',
      'Titels per vijf niveaus: Rookie, Pijlgooier, Kroegheld, Dubbelaar, Tonjager, Clubspeler, Finisher, Maximumgooier, Kampioen, Meester en Oche-legende.',
    ],
    verbeterd: [],
    opgelost: [],
  },
  {
    versie: 'v.1.04.010',
    datum: '2026-12-24',
    nieuw: [],
    verbeterd: [
      'Bull-off volledig naar het ontwerp: balk met "501 · Best of 5 legs", link terug naar instellingen, stap 2 van 3, dartbord met de onderlinge stand, kaarten met toetsaanduiding en de knop "Zat het dichtst bij de bull", de hoek "Begint" en een groen "Begint leg 1" met vinkje, schema-chips naast de kop (op de telefoon als één zin) en Oche met zijn zin.',
      'Leg-overzicht: de knop "Verder" is gevuld in de kleur van wie de volgende leg begint, met een zwart pilletje; bij de beslissende leg staat "Daarna: wedstrijdwinst" in amber in de knop. Op de telefoon scrollt de inhoud en blijven de knoppen onderin staan.',
      'Sessieoverzicht op de telefoon: eerst de uitslag met Oche, dan de lijn, de kerncijfers en de hoogtepunten, onderin vaste knoppen voor kaart, revanche en klaar.',
    ],
    opgelost: [
      'Oche kon leeg (zonder kleur) getekend worden zodra er twee van hem op de pagina stonden, bijvoorbeeld in het leg-overzicht op de telefoon. Elke tekening heeft nu eigen kleurverlopen.',
    ],
  },
  {
    versie: 'v.1.04.009',
    datum: '2026-12-24',
    nieuw: [
      'Wedstrijdkaart (ontwerp "Deel je wedstrijd"): kies wie centraal staat (speler of team, ook de verliezer), een stijl (Raampje, Stralen of Ticket) en een formaat (Story, Post, Vierkant of A4). Delen via het deelmenu van je apparaat, of opslaan als PNG of PDF. Open hem vanuit het sessieoverzicht.',
      'XP bij teamspel: elk teamlid krijgt XP voor de legs waarin hij zelf gooide en voor zijn eigen records en badges (eigen worpen). De bonus voor een gewonnen leg geldt voor het hele team.',
    ],
    verbeterd: [],
    opgelost: [],
  },
  {
    versie: 'v.1.04.008',
    datum: '2026-12-24',
    nieuw: [
      'Sessieoverzicht na een wedstrijd (ontwerp Wedstrijdlijn): de uitslag in één blok, een lijn met het gemiddelde per leg en genummerde vlaggen voor de hoogtepunten (beste leg, eerste 140+, record, beslissende leg), kerncijfers, en "Alle cijfers" als tabel of radar met spelerskeuze. Enter op de uitslag brengt je er heen; Revanche en Klaar staan onderaan.',
      'XP en niveaus: elke leg is 10 XP, een gewonnen leg 5 erbij, een record en een nieuwe badge elk 25. Van niveau n naar n+1 kost n × 100 XP. Na de wedstrijd loopt de XP-balk op en zie je of je een niveau omhoog gaat.',
      'Gast omzetten naar een vast profiel vanuit het sessieoverzicht (zijpaneel rechts): zijn legs, beurten, cijfers en XP verhuizen met terugwerkende kracht mee.',
    ],
    verbeterd: [],
    opgelost: [],
  },
  {
    versie: 'v.1.04.007',
    datum: '2026-12-23',
    nieuw: [],
    verbeterd: [
      'Leg-overzicht na een leg nu zoals ontworpen: amberkleurig label met "Game, shot and the leg!", de winnaar in spelerskleur, de stand in pillen met kleurpunt, vlinderbalken voor twee spelers (waarden links en rechts, label in het midden) en een volledig scoreblad ernaast zonder schuifbalkjes.',
    ],
    opgelost: [
      'Het amberkleurige blok in het midden is weer leesbaar: het toont alleen "Leg 2" (of "Set 1 · Leg 2"), niet meer de hele wedstrijdvorm.',
      'De gekleurde bolletjes staan weer in het wedstrijdscherm: per speler het aantal legs (of sets) dat nodig is om te winnen, gevuld voor wat al gewonnen is.',
    ],
  },
  {
    versie: 'v.1.04.006',
    datum: '2026-12-23',
    nieuw: [
      'Bull-off bij de start van een wedstrijd: tik op wie het dichtst bij de bull zat, die begint leg 1. Je ziet het schema van beginners, bij twee spelers met profiel de onderlinge stand ("Won 7 van 12"), en je kunt zonder bull-off beginnen. Vanaf 5 spelers staan de namen in twee kolommen.',
    ],
    verbeterd: [],
    opgelost: [],
  },
  {
    versie: 'v.1.04.005',
    datum: '2026-12-23',
    nieuw: [
      'Wedstrijdvorm bij X01 instellen: alleen legs of met sets, First to of Best of (standaard Best of 5). Een wedstrijd blijft nu één wedstrijd over meerdere legs en sets.',
      'De beginner wisselt elke leg en bij sets ook elke set. Op de spelerskaarten staan de gewonnen legs (en sets).',
      'Leg-overzicht na elke leg: de stand in spelerskleur, de vier cijfers als balken (de beste gaat voor), het scoreblad en de knop "Verder" met de naam van wie de volgende leg begint. Het blijft staan tot Enter.',
      'Na de beslissende leg eerst het leg-overzicht, daarna het wedstrijdwinst-Podium met de uitslag en de knop Revanche.',
    ],
    verbeterd: [
      '"Nieuwe leg" na een wedstrijd heet nu Revanche en start een nieuwe wedstrijd met dezelfde spelers en regels; de andere speler begint.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.04.004',
    datum: '2026-12-23',
    nieuw: [
      'Meldingen die je exporteert verdwijnen na een gelukte export uit de lijst en komen niet in de volgende export. Onder Mijn meldingen zie je ze terug met "Ook opgeloste en geëxporteerde tonen". Bij deze update gaan de meldingen die nu openstaan in één keer als geëxporteerd uit de lijst.',
      'Aantal gegooide pijlen per speler in de leg, onder de naam in de beurtentabel (3, 6, 9, ...).',
      'Staat je hoogste score er meer dan één keer, dan komt er een teller bij het vak Hoogste, bijvoorbeeld "100 ×2".',
      'Bij het wijzigen van de speelvolgorde schuiven de spelers soepel naar hun nieuwe plek.',
    ],
    verbeterd: [
      'Bij een bust met precies de restscore (bijvoorbeeld 16 over, 16 gegooid, niet op een double) vraagt Oche hoeveel pijlen op een double gingen (1 tot 3).',
      'De Podium-tellers (ton, hoge ton en 180) tellen per wedstrijd: de eerste in elke wedstrijd krijgt altijd een Podium.',
      'Het label "Direct opgeslagen" in Instellingen loopt aan de linkerkant schuin af zoals in het ontwerp.',
    ],
    opgelost: [
      'Een speler houdt in het wedstrijdscherm zijn eigen profielkleur, ook als hij als tweede op het scherm staat.',
      'De beurtentabel heeft vaste kolommen in dezelfde volgorde als de spelerskaarten, ook als de andere speler de leg begint.',
    ],
  },
  {
    versie: 'v.1.04.003',
    datum: '2026-12-21',
    nieuw: [
      'Het scherm blijft aan zolang het wedstrijdscherm openstaat, zodat je telefoon of tablet niet dimt midden in een leg (waar de browser dat toestaat).',
    ],
    verbeterd: [
      'De cijfertoetsen worden hoger op hoge schermen (52 tot 68 pixels), zodat ze makkelijker te raken zijn.',
      'Kleine knoppen (tekstlinks, keuzeknoppen, invoerkeuze en pijltjes bij het kiezen van spelers) zijn nu minstens 44 pixels hoog.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.04.002',
    datum: '2026-12-19',
    nieuw: [
      'Hover op de menuschermen: het blok onder je muis wordt iets groter en feller, de andere blokken in de groep worden grijzer. Alleen met een muis en niet op het wedstrijdscherm.',
      'Podium met drie tellers per speler: ton (100-139), hoge ton (140-177) en 180. Ton en hoge ton krijgen een Podium bij de eerste, 10e, 25e en 50e; elke 180 krijgt er nog steeds een.',
    ],
    verbeterd: [
      'Oche vraagt nu ook naar je pijlen op een double als je tijdens de beurt onder de 51 komt en de laatste pijl op een double kan zijn gegooid (hooguit 2 pijlen). Bij 230 over en 180 gegooid vraagt hij niets.',
      'Terwijl Oche naar je pijlen op een double vraagt, staat op het bord al je nieuwe score ("rest 22 → 14").',
      'Oche staat op het startscherm zonder blauwe cirkel.',
    ],
    opgelost: [
      'Een beurt ongedaan maken, opnieuw doen of bewerken draait de Podium-teller mee terug, zodat een opnieuw ingevoerde 140 weer als eerste telt.',
      'Meldingen die je in de testmodus maakt, worden bij je echte meldingen bewaard en staan in de lijst en de export.',
    ],
  },
  {
    versie: 'v.1.04.001',
    datum: '2026-12-17',
    nieuw: [
      'Startscherm naar het ontwerp, met "Hervat opgeslagen spel", recente spellen, spelers en een overzicht van vanavond.',
      'Instellingen in zes groepen (Caller, Spel en weergave, Back-up, Toetsen, Apparaat en test, Over Oche) met direct opslaan, opruimen en sneltoetsenlijst.',
      'Nieuw spel in drie schermen: spelkeuze, spelers kiezen (individueel of in teams, met gasten en volgorde) en X01 instellen, plus "Speel opnieuw" met de laatste instellingen.',
      'Pauzescherm met Doorgaan, "Opslaan, later verder" (terug naar het startscherm) en een bevestiging bij Spel stoppen.',
      'Spelersprofielen: lijst met profielkaart (naam, uitspraak, bijnaam, kleur, voorkeursdouble, archiveren of definitief verwijderen) en een nieuw profiel in vijf stappen met Oche.',
      'Bugmelder met Bug of Idee, schermafbeelding (huidig scherm, plakken of slepen) en een lijst met bewaarde tickets en export voor Claude.',
    ],
    verbeterd: [
      'Back-upherinnering en de melding "Nieuwe versie klaar" in de nieuwe stijl, met "Later".',
      'Nieuwe voorkeuren: hulpregel, leuke animaties, automatische back-up en back-upherinnering.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.03.002',
    datum: '2026-12-17',
    nieuw: [
      'Podium: Oche komt alleen groot in beeld bij elke 180 en bij de eerste, 10e, 25e en 50e ton van een speler (geteld per speler, elke sessie opnieuw). Het sluit na 2,5 seconde; Enter of een tik sluit eerder. Bij een mijlpaal staat er een badge bij, bijvoorbeeld "Bas · 10e 180".',
      'Winst: "Game, shot and the match!" blijft in beeld tot je Enter drukt, met de uitgooi, "Bekijk statistieken" en "Herstel laatste beurt" voor een verkeerd ingevoerde finish.',
    ],
    verbeterd: [
      'Gewone scores, tons buiten de mijlpalen en een bust krijgen geen scherm meer; Oche zegt ze hardop en toont alleen een kleine regel naast het invoerveld.',
    ],
    opgelost: [
      'De beschrijving bij de stand van de caller had de verkeerde opmaak in de instellingen.',
    ],
  },
  {
    versie: 'v.1.03.001',
    datum: '2026-12-17',
    nieuw: [
      'Oche is de caller: de Engelse stem Michael roept elke score om (0 t/m 180), "you require" voor wie kan uitgooien, "Bust", "Game shot, and the leg" en bij de start "…, to throw first. Game on!". De vaste zinnen zitten bij Oche en klinken direct, ook zonder internet.',
      'Omroepmoment: bij elke score komt Oche groot in beeld, met een tekstballon en een uitdrukking die bij de score past. Enter slaat het over; zodra je typt stopt Oche. Toets M zet de caller tijdelijk stil.',
      'Oche als tekening (SVG) met tien uitdrukkingen: blij, juichend, extatisch, focus, aanmoedigend, trots, verbaasd, nadenkend, slaperig en feestelijk. Hij ademt, knippert en wiebelt met zijn kuif.',
      'Extra zinnen van Oche (bij Hoogtepunten of Praatgraag), met meerdere varianten per moment en nooit twee keer dezelfde achter elkaar.',
      'Bijnamen met generator ("Bedenk er een") en een uitspraakveld in het spelersprofiel, met "Laat horen". Namen en bijnamen maakt Oche één keer zelf met de stem Michael.',
      'Teams: 2 tot 4 teams, samen maximaal 8 spelers. Elk team heeft één score; de leden gooien om en om. De kaart toont wie van het team gooit.',
      'Instellingen: stemkeuze, hoeveel Oche zegt, volume, snelheid en "Minder beweging".',
    ],
    verbeterd: [],
    opgelost: [],
  },
  {
    versie: 'v.1.02.006',
    datum: '2026-12-17',
    nieuw: [
      'Opnieuw doen: met de knop ↷ naast het invoervak, of met Ctrl+Y of Ctrl+Shift+Z, komt de laatst teruggezette beurt terug. Zodra je iets nieuws invoert of een beurt bewerkt, is er niets meer om opnieuw te doen.',
    ],
    verbeterd: [
      'Backspace op een leeg veld zet de laatste beurt niet meer meteen terug: het invoervak krijgt een rode rand en je bevestigt met nog een keer Backspace (of Enter). Esc, een cijfer typen of 4 seconden wachten annuleert. Ctrl+Z werkt hetzelfde als Backspace.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.02.005',
    datum: '2026-12-16',
    nieuw: [
      'Restscore als voorbeeld: terwijl je een score typt, laat de kaart van wie gooit meteen zien wat je overhoudt. Pas bij Enter wordt de beurt opgeslagen.',
      'Het dartbordsilhouet staat nu in de kaart van wie gooit.',
    ],
    verbeterd: [
      'Nieuw invoervak onderaan: groot, met de kleur van wie gooit, en het schuift mee naar de kant van de actieve speler.',
      'Wat Oche zegt staat aan de kant van de andere speler, zonder tekstballon: nieuwe zinnen schuiven van onder naar boven binnen en worden feller, oude vervagen.',
      'De hulpregel is ingekort tot Numpad + Enter · ? = sneltoetsen. Backspace en de pijl-knop naast het vak maken de laatste beurt ongedaan.',
    ],
    opgelost: [
      'Checkout-statistiek: Oche vraagt bij een rest van 50 of lager hoeveel pijlen er op een double gingen, ook als je niet uitgooit. De checkout toont nu uitgegooid / pijlen op een double, met het percentage.',
    ],
  },
  {
    versie: 'v.1.02.004',
    datum: '2026-12-16',
    nieuw: [],
    verbeterd: [
      'Na een bust of ongeldige invoer kleurt de restscore ruim 2 seconden rood en wordt hij daarna langzaam weer gewoon van kleur.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.02.003',
    datum: '2026-12-16',
    nieuw: [],
    verbeterd: [
      'Na een uitgooi verschijnt een pop-up met de knoppen Bust, 1, 2 en 3. Je ziet alleen de aantallen pijlen die met de rest mogelijk zijn.',
      'Ook de vraag hoeveel pijlen op een double gingen staat in een pop-up met knoppen.',
      'Bij één speler staat de hulpregel naast het invoerveld en loopt hij niet meer buiten beeld.',
    ],
    opgelost: [],
  },
  {
    versie: 'v.1.02.002',
    datum: '2026-12-16',
    nieuw: [],
    verbeterd: ['De testspeler Test Tim heet nu Test Din.'],
    opgelost: [],
  },
  {
    versie: 'v.1.02.001',
    datum: '2026-12-16',
    nieuw: [
      'X01 spelen: 301, 501, 701 of een eigen startscore, met straight, double of master in en uit, en bust.',
      'Spelers: profielen aanmaken, hernoemen en archiveren, plus gasten die niet worden bewaard.',
      'Invoer per beurt met numpad en muis, met een hulpregel. Na een uitgooi vraagt Oche het aantal pijlen en de pijlen op een double.',
      'Terug (knop, Backspace op een leeg veld of – op het numpad) maakt ook de beurt van de vorige speler ongedaan.',
      'Klik op een beurt in de geschiedenis om hem te bewerken; alles daarna wordt opnieuw berekend.',
      'Onmogelijke totalen, zoals 179, worden geweigerd.',
      'Wedstrijdscherm D3 met beurtwissel, volledig scherm (F) en het scherm blijft aan.',
      'Knop Apparaat controleren op het startscherm.',
    ],
    verbeterd: [],
    opgelost: [],
  },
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
