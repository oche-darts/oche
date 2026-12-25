import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { nieuwId } from '../kern/db';
import { noteerActie } from '../kern/meldingen';
import { isStilGezet, spreek, stopOmroep, voorladen, zetStil } from '../kern/caller';
import { benodigdeNamen, omroepBijStart, omroepNaBeurt, type Genoemd, type Omroep } from '../kern/omroepen';
import { maakNamenOpAchtergrond } from '../kern/naamStem';
import { podiumNaBeurt, telBeurt, wisSessieTellers, type Podium } from '../kern/podium';
import { bewaarLeg, laadSpel, standVan, stopSpel, volgendeLeg, werperVan, type IngevoerdeBeurt, type Spel as SpelData } from '../kern/spel';
import { beginnerVan, nodig, vormTekst, type MatchStand } from '../kern/wedstrijd';
import { useSchermAan } from '../kern/schermAan';
import { voorkeuren } from '../kern/voorkeuren';
import { eenheidKleuren } from '../kern/kleuren';
import { beoordeel, cijfers, cijfersOverLegs, maxPijlenOpDouble, minPijlen, speelLeg, type Invoer, type Stand } from '../kern/x01';
import { isAfgeweken, routeWeergave } from '../kern/checkout';
import { pijlenNaarBeurt } from '../kern/beurtPijlen';
import { leesPijl, waardeVan } from '../kern/pijlen';
import { Oche } from '../oche/Oche';
import { KlikBord, PijlenRij, PijlKnoppen, RouteBlok, RoutesVenster, ToetsenVenster, type PijlToets } from './PijlPaneel';
import type { Uitdrukking } from '../oche/uitdrukkingen';
import './spel.css';

// X01-wedstrijdscherm volgens ontwerp D3 (tab 7), invoer per beurt (tab 3).

const WISSEL_MS = 900;
/** Een kort Podium (180 of mijlpaal-ton) sluit vanzelf na 2,5 seconde. */
const PODIUM_MS = 2500;

function getal(x: number | undefined) {
  return x === undefined ? '–' : x.toFixed(1).replace('.', ',');
}

/** Vraag na een uitgooi: eerst het aantal pijlen, dan de pijlen op een double (tab 3). */
type Vraag =
  | { stap: 'pijlen'; totaal: number; min: number; index?: number; speler: number; restVoor: number }
  | { stap: 'double'; totaal: number; pijlen: number; index?: number }
  /** Beurt zonder uitgooi bij een rest van 50 of lager: hoeveel pijlen gingen er op een double? */
  | { stap: 'dubbel'; totaal: number; tekst: string; index?: number; max: number; speler: number; restVoor: number; bust: boolean; uitBust?: boolean };

type Venster = null | 'pauze' | 'stoppen' | 'hulp' | 'heropen' | 'routes';

/** Wat Oche tijdens een omroepmoment laat zien: groot in beeld, met tekstballon en een uitdrukking. */
interface OmroepToon {
  regels: string[];
  uitdrukking: Uitdrukking;
  teller: number;
  /** Alleen bij een 180 of een mijlpaal-ton: Oche groot over het scherm. Anders blijft het bij een kleine regel. */
  podium?: Podium & { getal: number };
}

export function Spel({ id }: { id: string }) {
  // Het scherm blijft aan zolang dit wedstrijdscherm open staat.
  useSchermAan(true);
  const [spel, setSpel] = useState<SpelData | null | undefined>(undefined);
  const [invoer, setInvoer] = useState<IngevoerdeBeurt[]>([]);
  const [veldWaarde, setVeldWaarde] = useState('');
  const [melding, setMelding] = useState('');
  /** Restscore die even rood kleurt na een bust of ongeldige invoer; teller herstart de animatie. */
  const [rood, setRood] = useState<{ speler: number; teller: number } | null>(null);
  const [omroep, setOmroep] = useState<OmroepToon | null>(null);
  const [vraag, setVraag] = useState<Vraag | null>(null);
  const [bewerk, setBewerk] = useState<number | null>(null);
  const [venster, setVenster] = useState<Venster>(null);
  /** Pijlen van de beurt die nu bezig is (invoer per pijl). Ze worden pas een beurt na de derde pijl, een uitgooi of een bust. */
  const [pijlNu, setPijlNu] = useState<string[]>([]);
  /** Beurtnummer waarvoor je met + de andere invoerwijze koos dan de standaard van de speler. */
  const [wissel, setWissel] = useState<number | null>(null);
  /** Klikbaar dartbord in plaats van de statistieken (concept A). */
  const [bord, setBord] = useState(false);
  /** Teruggezette beurten, om opnieuw te kunnen doen. Leeg zodra je iets nieuws invoert of bewerkt. */
  const [opnieuwLijst, setOpnieuwLijst] = useState<IngevoerdeBeurt[]>([]);
  /** Eerste Backspace op een leeg veld: het vak kleurt rood en wacht op een tweede Backspace. */
  const [terugOp, setTerugOp] = useState(false);
  const terugTimer = useRef<number | undefined>(undefined);
  const veld = useRef<HTMLInputElement>(null);
  const omroepTimer = useRef<number | undefined>(undefined);
  const omroepTeller = useRef(0);
  /** Wat de caller de vorige keer koos, zodat dezelfde zin niet twee keer achter elkaar komt. */
  const vorigeZinnen = useRef<Partial<Record<'ton' | 'ton40' | 'max' | 'tonfinish' | 'bust' | 'gewoon', number>>>({});
  const sindsAanmoediging = useRef(0);
  const startGemeld = useRef<string | null>(null);

  useEffect(() => {
    setSpel(undefined);
    setOpnieuwLijst([]);
    setPijlNu([]);
    setWissel(null);
    setTerugOp(false);
    void laadSpel(id).then((s) => {
      setSpel(s ?? null);
      setInvoer(s?.invoer ?? []);
    });
    return () => {
      window.clearTimeout(omroepTimer.current);
      stopOmroep();
    };
  }, [id]);

  // De caller zet alle scores klaar, zodat de omroep direct na Enter klinkt; namen die nog geen geluid hebben worden gemaakt.
  useEffect(() => {
    voorladen();
    if (spel) maakNamenOpAchtergrond(benodigdeNamen(spel.deelnemers));
  }, [spel]);

  // Aan het begin van een leg: "Bas, to throw first. Game on!"
  useEffect(() => {
    if (!spel || startGemeld.current === spel.leg.id) return;
    startGemeld.current = spel.leg.id;
    if (spel.invoer.length > 0) return;
    const d = spel.deelnemers[werperVan(spel.eenheden[spel.beginner], 0, spel.eenheden.length)];
    speel(omroepBijStart({ naam: d.naam, uitspraak: d.uitspraak, bijnaam: d.bijnaam }));
  }, [spel]);

  // Scherm blijft aan tijdens het spel (tab 3, Overige bediening).
  useEffect(() => {
    let slot: WakeLockSentinel | undefined;
    const vraagAan = async () => {
      try {
        if (document.visibilityState === 'visible') slot = await navigator.wakeLock?.request('screen');
      } catch {
        /* niet ondersteund of geweigerd: het spel werkt gewoon door */
      }
    };
    void vraagAan();
    document.addEventListener('visibilitychange', vraagAan);
    return () => {
      document.removeEventListener('visibilitychange', vraagAan);
      void slot?.release();
    };
  }, []);

  const stand = useMemo(
    () => (spel ? speelLeg(spel.inst, spel.eenheden.length, invoer, spel.beginner) : undefined),
    [spel, invoer],
  );

  // De Podium-tellers gelden per wedstrijd: bij het openen van een spel tellen we de beurten die er al in staan opnieuw mee.
  useEffect(() => {
    wisSessieTellers();
    if (!spel) return;
    const al = speelLeg(spel.inst, spel.eenheden.length, spel.invoer, spel.beginner);
    al.beurten.forEach((b, i) => {
      const d = spel.deelnemers[werperVan(spel.eenheden[b.speler], i, spel.eenheden.length)];
      telBeurt({ naam: d.naam, totaal: b.totaal, bust: b.bust, uitgegooid: b.uit }, 1);
    });
  }, [spel]);

  // De rode kleur na een bust of foute invoer verdwijnt na de animatie; zo komt hij niet terug als de kaart later opnieuw wordt getekend.
  useEffect(() => {
    if (!rood) return;
    const t = window.setTimeout(() => setRood(null), 4000);
    return () => window.clearTimeout(t);
  }, [rood]);

  const focus = useCallback(() => window.setTimeout(() => veld.current?.focus(), 0), []);
  useEffect(() => {
    if (!venster) focus();
  }, [venster, invoer, vraag, bewerk, focus]);

  if (spel === undefined || !stand) return null;
  if (spel === null) {
    return (
      <main className="pagina">
        <h1 className="kop">Dit spel bestaat niet</h1>
        <a href="#/">Terug naar start</a>
      </main>
    );
  }
  const huidig = spel;
  const huidigeStand = stand;
  const n = huidig.eenheden.length;
  /** Kleur per speler of team: de profielkleur, zodat Bas altijd dezelfde kleur heeft. */
  const kleuren = eenheidKleuren(huidig.eenheden, huidig.deelnemers);
  const winnaar = huidigeStand.winnaar;
  const klaar = winnaar !== undefined;
  /** Stand van de wedstrijd: legs en sets, met de leg die nu is afgerond erbij. */
  const ms = standVan(huidig, winnaar);
  const wedstrijdKlaar = ms.winnaar !== undefined;
  const aanBeurt = huidigeStand.aanBeurt;
  /** Naam van een speler of team. */
  const naam = (i: number) => huidig.eenheden[i].naam;
  /** Wie er in beurt nummer `beurtNr` gooit voor deze speler of dit team. */
  const werper = (eenheid: number, beurtNr: number) =>
    huidig.deelnemers[werperVan(huidig.eenheden[eenheid], beurtNr, n)];
  const genoemd = (d: { naam: string; uitspraak?: string; bijnaam?: string }): Genoemd => ({
    naam: d.naam,
    uitspraak: d.uitspraak,
    bijnaam: d.bijnaam,
  });
  /** "Bas" bij een speler, "Bas (Team A)" bij een team. */
  const wie = (eenheid: number, beurtNr: number) =>
    huidig.eenheden[eenheid].team ? `${werper(eenheid, beurtNr).naam} (${naam(eenheid)})` : naam(eenheid);

  /** Toont het omroepmoment en laat de caller praten; het verdwijnt als de omroep klaar is. */
  function speel(o: Omroep, podium?: OmroepToon['podium']) {
    const nr = ++omroepTeller.current;
    setOmroep({ regels: o.regels, uitdrukking: o.uitdrukking, teller: nr, podium });
    window.clearTimeout(omroepTimer.current);
    const verberg = (ms: number) => {
      window.clearTimeout(omroepTimer.current);
      omroepTimer.current = window.setTimeout(() => setOmroep((huidigeToon) => (huidigeToon?.teller === nr ? null : huidigeToon)), ms);
    };
    verberg(PODIUM_MS);
    void spreek(o.onderdelen).then((g) => {
      // Een Podium sluit na 2,5 seconde, ook als de caller nog even doorpraat; de kleine regel blijft zolang de caller praat.
      if (omroepTeller.current === nr && !podium) verberg(Math.max(WISSEL_MS, g.duur * 1000 + 500));
    });
  }

  function slaOmroepOver() {
    window.clearTimeout(omroepTimer.current);
    stopOmroep();
    setOmroep(null);
  }

  async function bewaar(nieuw: IngevoerdeBeurt[], toon?: Omroep, tekst = '', podium?: OmroepToon['podium']) {
    const s = await bewaarLeg(huidig, nieuw);
    const vervallen = s.overbodig;
    const opgeschoond = vervallen ? nieuw.slice(0, nieuw.length - vervallen) : nieuw;
    if (vervallen) await bewaarLeg(huidig, opgeschoond);
    setInvoer(opgeschoond);
    setVeldWaarde('');
    setMelding(vervallen ? `${vervallen} beurt${vervallen > 1 ? 'en' : ''} na de uitgooi ${vervallen > 1 ? 'zijn' : 'is'} vervallen.` : tekst);
    if (toon) speel(toon, podium);
  }

  /** Houdt de Podium-tellers kloppend als een beurt terugkomt (+1) of weggaat (-1), zonder Podium te tonen. */
  function telUitkomst(u: (typeof huidigeStand.beurten)[number] | undefined, index: number, delta: 1 | -1) {
    if (!u) return;
    telBeurt({ naam: werper(u.speler, index).naam, totaal: u.totaal, bust: u.bust, uitgegooid: u.uit }, delta);
  }

  /** Zet een beurt in de lijst: aan het eind, of op de plek die je bewerkt. */
  function zetBeurt(beurt: Invoer & { pijlCodes?: string[] }, index?: number, tekst = '') {
    setOpnieuwLijst([]);
    ontwapen();
    if (index === undefined) {
      const nieuw = { ...beurt, id: nieuwId(), tijdstip: new Date().toISOString() };
      const s = speelLeg(huidig.inst, n, [...invoer, nieuw], huidig.beginner);
      const laatste = s.beurten[s.beurten.length - 1];
      if (laatste.bust) setRood((r) => ({ speler: laatste.speler, teller: (r?.teller ?? 0) + 1 }));
      noteerActie(`beurt ${naam(laatste.speler)}: ${beurt.totaal}`);
      const volgendeEenheid = s.aanBeurt;
      const volgendeKanUit = !s.winnaar && s.binnen[volgendeEenheid] && minPijlen(s.rest[volgendeEenheid], huidig.inst.uit) !== undefined;
      const aantal = invoer.length + 1;
      const moment = omroepNaBeurt({
        totaal: laatste.totaal,
        bust: laatste.bust,
        uitgegooid: laatste.uit,
        wedstrijd: s.winnaar !== undefined && standVan(huidig, s.winnaar).winnaar !== undefined, // alleen de beslissende leg is "the match"
        speler: genoemd(werper(laatste.speler, aantal - 1)),
        volgende: s.winnaar === undefined ? genoemd(werper(volgendeEenheid, aantal)) : undefined,
        requireRest: volgendeKanUit ? s.rest[volgendeEenheid] : undefined,
        stand: voorkeuren().stand,
        sindsAanmoediging: sindsAanmoediging.current,
        vorige: vorigeZinnen.current,
      });
      sindsAanmoediging.current = moment.moment ? 0 : sindsAanmoediging.current + 1;
      if (moment.moment) vorigeZinnen.current[moment.moment.moment] = moment.moment.variant;
      const podiumBeurt = podiumNaBeurt({
        naam: werper(laatste.speler, aantal - 1).naam,
        totaal: laatste.totaal,
        bust: laatste.bust,
        uitgegooid: laatste.uit,
        rest: s.winnaar === undefined ? s.rest[laatste.speler] : undefined,
      });
      void bewaar([...invoer, nieuw], moment, tekst, podiumBeurt && { ...podiumBeurt, getal: laatste.totaal });
    } else {
      const nieuw = invoer.map((b, i) =>
        i === index ? { id: b.id, tijdstip: b.tijdstip, ...beurt } : b,
      );
      telUitkomst(huidigeStand.beurten[index], index, -1);
      telUitkomst(speelLeg(huidig.inst, n, nieuw, huidig.beginner).beurten[index], index, 1);
      noteerActie(`beurt ${index + 1} bewerkt: ${beurt.totaal}`);
      setBewerk(null);
      void bewaar(nieuw, undefined, tekst);
    }
  }

  function bevestig() {
    if (veldWaarde === '') {
      setMelding('Typ eerst een score.');
      return;
    }
    const totaal = Number(veldWaarde);
    const index = bewerk ?? undefined;
    if (index === undefined && klaar) return;
    // Bij bewerken: de stand van vlak voor die beurt.
    const voor = index === undefined ? huidigeStand : speelLeg(huidig.inst, n, invoer.slice(0, index), huidig.beginner);
    const speler = index === undefined ? aanBeurt : huidigeStand.beurten[index].speler;
    const oordeel = beoordeel(huidig.inst, voor.rest[speler], voor.binnen[speler], totaal);
    if (oordeel.soort === 'fout') {
      setMelding(oordeel.melding);
      setRood((r) => ({ speler, teller: (r?.teller ?? 0) + 1 }));
      setVeldWaarde('');
      return;
    }
    if (oordeel.soort === 'uitgooi') {
      setVeldWaarde('');
      setMelding('');
      if (oordeel.minPijlen === 3 && huidig.inst.uit === 'straight') zetBeurt({ totaal, pijlen: 3 }, index);
      else setVraag({ stap: 'pijlen', totaal, min: oordeel.minPijlen, index, speler, restVoor: voor.rest[speler] });
      return;
    }
    const tekst = oordeel.soort === 'bust' ? `Bust: ${oordeel.reden.charAt(0).toLowerCase()}${oordeel.reden.slice(1)}` : '';
    const bust = oordeel.soort === 'bust';
    const max = huidig.inst.uit === 'double' && voor.binnen[speler] ? maxPijlenOpDouble(voor.rest[speler], totaal, bust) : 0;
    if (max > 0) {
      setVeldWaarde('');
      setMelding('');
      setVraag({ stap: 'dubbel', totaal, tekst, index, max, speler, restVoor: voor.rest[speler], bust });
      return;
    }
    zetBeurt({ totaal }, index, tekst);
  }

  function beantwoord(cijfer: number) {
    if (!vraag) return;
    if (vraag.stap === 'dubbel') {
      if (cijfer < (vraag.uitBust ? 1 : 0) || cijfer > vraag.max) return;
      setVraag(null);
      if (vraag.uitBust) {
        zetBeurt({ totaal: vraag.totaal, uitgegooid: false, pijlenOpDouble: cijfer }, vraag.index, vraag.tekst);
        return;
      }
      zetBeurt({ totaal: vraag.totaal, pijlenOpDouble: cijfer }, vraag.index, vraag.tekst);
      return;
    }
    if (vraag.stap === 'pijlen') {
      if (cijfer === 0 && huidig.inst.uit !== 'straight') {
        // De rest was met deze score precies uit te gooien, maar de laatste pijl ging niet op een double: vraag hoeveel pijlen op een double gingen.
        setVraag({ stap: 'dubbel', totaal: vraag.totaal, tekst: 'Bust: niet op een double geëindigd.', index: vraag.index, max: 3, speler: vraag.speler, restVoor: vraag.restVoor, bust: true, uitBust: true });
        return;
      }
      if (cijfer < vraag.min || cijfer > 3) return;
      if (huidig.inst.uit === 'straight' || cijfer === 1) {
        setVraag(null);
        zetBeurt({ totaal: vraag.totaal, pijlen: cijfer, pijlenOpDouble: huidig.inst.uit === 'straight' ? 0 : 1 }, vraag.index);
        return;
      }
      setVraag({ stap: 'double', totaal: vraag.totaal, pijlen: cijfer, index: vraag.index });
      return;
    }
    if (cijfer < 1 || cijfer > vraag.pijlen) return;
    setVraag(null);
    zetBeurt({ totaal: vraag.totaal, pijlen: vraag.pijlen, pijlenOpDouble: cijfer }, vraag.index);
  }

  function ontwapen() {
    window.clearTimeout(terugTimer.current);
    setTerugOp(false);
  }

  /** Terug: eerst het veld leegmaken; daarna vraagt Oche één keer bevestiging (nog een keer Backspace) voor de laatste beurt. */
  function terug() {
    if (vraag) {
      setVraag(null);
      return;
    }
    if (bewerk !== null) {
      setBewerk(null);
      setVeldWaarde('');
      return;
    }
    if (veldWaarde !== '') {
      setVeldWaarde(veldWaarde.slice(0, -1));
      return;
    }
    if (pijlNu.length > 0) {
      setPijlNu(pijlNu.slice(0, -1));
      setMelding('');
      return;
    }
    if (invoer.length === 0) return;
    if (klaar) {
      setVenster('heropen');
      return;
    }
    if (!terugOp) {
      setTerugOp(true);
      window.clearTimeout(terugTimer.current);
      terugTimer.current = window.setTimeout(() => setTerugOp(false), 4000);
      return;
    }
    ontwapen();
    noteerActie('beurt ongedaan gemaakt');
    slaOmroepOver();
    telUitkomst(huidigeStand.beurten[huidigeStand.beurten.length - 1], huidigeStand.beurten.length - 1, -1);
    setOpnieuwLijst((l) => [...l, invoer[invoer.length - 1]]);
    herstelPijlen(invoer[invoer.length - 1]);
    void bewaar(invoer.slice(0, -1));
  }

  /** Opnieuw: de laatst teruggezette beurt komt terug. Vraagt geen bevestiging, want er gaat niets verloren. */
  function opnieuw() {
    if (opnieuwLijst.length === 0 || veldWaarde !== '' || pijlNu.length > 0 || vraag || bewerk !== null) return;
    ontwapen();
    const beurt = opnieuwLijst[opnieuwLijst.length - 1];
    setOpnieuwLijst(opnieuwLijst.slice(0, -1));
    noteerActie('beurt opnieuw gedaan');
    if (opnieuwBeurt) telUitkomst(opnieuwBeurt, invoer.length, 1);
    void bewaar([...invoer, beurt]);
  }

  const opnieuwBeurt = opnieuwLijst.length
    ? speelLeg(huidig.inst, n, [...invoer, opnieuwLijst[opnieuwLijst.length - 1]], huidig.beginner).beurten[invoer.length]
    : undefined;
  const watKomtTerug = opnieuwBeurt ? `Beurt ${naam(opnieuwBeurt.speler)}: ${opnieuwBeurt.totaal}` : 'Niets om opnieuw te doen';

  function watGaatTerug() {
    const laatste = huidigeStand.beurten[huidigeStand.beurten.length - 1];
    return laatste ? `Beurt ${naam(laatste.speler)}: ${laatste.totaal}` : 'Nog niets om terug te zetten';
  }

  /** Een teruggezette beurt per pijl komt terug zonder haar laatste pijl, zodat je alleen die opnieuw hoeft in te voeren. */
  function herstelPijlen(b: IngevoerdeBeurt | undefined) {
    if (b?.pijlCodes?.length) setPijlNu(b.pijlCodes.slice(0, -1));
  }

  /** Een pijl is ingevoerd: de beurt loopt door, of is klaar na de derde pijl, een uitgooi of een bust. */
  function voegPijl(code: string) {
    if (klaar || bewerk !== null) return;
    ontwapen();
    slaOmroepOver();
    const codes = [...pijlNu, code];
    const b = pijlenNaarBeurt(huidig.inst, restAan, huidigeStand.binnen[aanBeurt], codes);
    setVeldWaarde('');
    setMelding('');
    if (!b.klaar) {
      setPijlNu(codes);
      return;
    }
    setPijlNu([]);
    zetBeurt({ ...b.invoer, pijlCodes: codes }, undefined, b.bust && b.reden ? `Bust: ${b.reden.charAt(0).toLowerCase()}${b.reden.slice(1)}` : '');
  }

  function bevestigPijl() {
    if (veldWaarde === '') {
      setMelding('Typ een pijl, bijvoorbeeld *20, en dan Enter.');
      return;
    }
    const p = leesPijl(veldWaarde);
    if (!p.ok) {
      setMelding(p.melding);
      setVeldWaarde('');
      return;
    }
    voegPijl(p.code);
  }

  /** Met + wissel je voor deze beurt tussen invoer per pijl en per beurt. */
  function wisselInvoer() {
    if (klaar || bewerk !== null || vraag) return;
    if (pijlNu.length > 0) {
      setMelding('Zet eerst de pijlen van deze beurt terug met –.');
      return;
    }
    const nu = wissel === invoer.length ? null : invoer.length;
    setWissel(nu);
    setVeldWaarde('');
    const wordtPijl = (aanWerper_invoer === 'pijl') !== (nu === invoer.length);
    setMelding(wordtPijl ? 'Per pijl: typ elke pijl met een code, bijvoorbeeld *20.' : 'Per beurt: typ de score van drie pijlen.');
  }

  function pijlToets(k: PijlToets) {
    if (k === '+') wisselInvoer();
    else if (k === 'c') setVenster('routes');
    else if (k === '?') setVenster('hulp');
    else if (k === 'b') setBord((b) => !b);
    else if (k === '-') terug();
    else if (k === '0') voegPijl('0');
    else if (k === '.') voegPijl('Bull');
    else typ(k);
  }

  function typ(c: string) {
    if (vraag) {
      beantwoord(Number(c));
      return;
    }
    if (perPijl) {
      ontwapen();
      slaOmroepOver();
      setMelding('');
      if (c === '/' || c === '*') setVeldWaarde(c);
      else if (veldWaarde.replace(/\D/g, '').length < 2) setVeldWaarde(veldWaarde + c);
      return;
    }
    ontwapen();
    slaOmroepOver(); // Oche praat nooit tijdens het invoeren en een Podium sluit zodra je typt
    if (veldWaarde.length < 3) setVeldWaarde(veldWaarde + c);
    setMelding('');
  }

  function volledigScherm() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => setMelding('Volledig scherm lukt hier niet. Probeer F11.'));
  }

  /** Volgende leg in dezelfde wedstrijd; de beginner wisselt. */
  async function nieuweLeg() {
    await volgendeLeg(huidig);
    const s = await laadSpel(huidig.wedstrijd.id);
    setOpnieuwLijst([]);
    setPijlNu([]);
    setWissel(null);
    setMelding('');
    setSpel(s ?? null);
    setInvoer(s?.invoer ?? []);
  }

  /** Enter op het leg-overzicht: de volgende leg, of na de beslissende leg naar het sessieoverzicht. */
  function verder() {
    if (!klaar) return;
    if (wedstrijdKlaar) window.location.hash = `#/sessie/${huidig.wedstrijd.id}`;
    else void nieuweLeg();
  }

  async function stoppen() {
    await stopSpel(huidig);
    window.location.hash = '#/';
  }

  /** Toetsen in een venster (pauze, hulp, leg heropenen); de focus staat dan op een knop. */
  function vensterToets(e: React.KeyboardEvent) {
    const k = e.key;
    if (venster === 'stoppen' && k === 'Escape') {
      e.preventDefault();
      setVenster('pauze');
      return;
    }
    if (k === 'Escape' || (venster === 'hulp' && k === '?') || (venster === 'routes' && (k === 'c' || k === 'C')) || (venster === 'pauze' && (k === 'p' || k === 'P'))) {
      e.preventDefault();
      setVenster(null);
    }
  }

  function heropen() {
    setVenster(null);
    noteerActie('leg heropend');
    setOpnieuwLijst((l) => [...l, invoer[invoer.length - 1]]);
    herstelPijlen(invoer[invoer.length - 1]);
    void bewaar(invoer.slice(0, -1));
  }

  function opToets(e: React.KeyboardEvent<HTMLInputElement>) {
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !venster) {
      const l = k.toLowerCase();
      if (l === 'y' || (l === 'z' && e.shiftKey)) {
        e.preventDefault();
        opnieuw();
      } else if (l === 'z') {
        e.preventDefault();
        terug();
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (terugOp && k === 'Escape') {
      e.preventDefault();
      ontwapen();
      return;
    }
    if (terugOp && k !== 'Backspace' && k !== '-' && k !== 'Subtract' && k !== 'Enter') ontwapen();
    if (vraag) {
      e.preventDefault();
      if (/^[0-3]$/.test(k)) beantwoord(Number(k));
      else if (k === 'Escape' || k === 'Backspace' || k === '-') setVraag(null);
      return;
    }
    if (/^\d$/.test(k)) {
      e.preventDefault();
      if (!klaar || bewerk !== null) typ(k);
      return;
    }
    if (k === 'Enter') {
      e.preventDefault();
      if (omroep && veldWaarde === '' && !(klaar && bewerk === null && !omroep.podium)) {
        slaOmroepOver(); // Enter slaat het omroepmoment over
        return;
      }
      if (klaar && bewerk === null && omroep) slaOmroepOver(); // op het leg-overzicht gaat Enter meteen verder
      if (terugOp) {
        terug();
        return;
      }
      if (klaar && bewerk === null) verder();
      else if (perPijl) bevestigPijl();
      else bevestig();
      return;
    }
    if (k === 'Backspace' || k === '-' || k === 'Subtract') {
      e.preventDefault();
      if (k !== 'Backspace' && veldWaarde !== '') {
        setVeldWaarde('');
        return;
      }
      terug();
      return;
    }
    if (k === '?') {
      e.preventDefault();
      setVenster('hulp');
      return;
    }
    if (perPijl && (k === '/' || k === '*')) {
      e.preventDefault();
      typ(k);
      return;
    }
    if (perPijl && (k === '.' || k === ',' || k === 'Decimal')) {
      e.preventDefault();
      voegPijl('Bull');
      return;
    }
    if (k === '+' || k === 'Add') {
      e.preventDefault();
      wisselInvoer();
      return;
    }
    if (k === 'c' || k === 'C') {
      e.preventDefault();
      if (!klaar) setVenster('routes');
      return;
    }
    if ((k === 'b' || k === 'B') && perPijl) {
      e.preventDefault();
      setBord((b) => !b);
      return;
    }
    if (k === 'f' || k === 'F') {
      e.preventDefault();
      volledigScherm();
      return;
    }
    if (k === 'm' || k === 'M') {
      e.preventDefault();
      zetStil(!isStilGezet());
      setMelding(isStilGezet() ? 'De caller is stil. Toets M om hem weer aan te zetten.' : 'De caller praat weer mee.');
      return;
    }
    if (k === 'Escape' || k === 'p' || k === 'P') {
      e.preventDefault();
      if (bewerk !== null) {
        setBewerk(null);
        setVeldWaarde('');
      } else setVenster('pauze');
      return;
    }
    if (k.length === 1) e.preventDefault(); // geen letters in het scoreveld
  }

  // ---------- Wat er op het scherm staat ----------

  const restAan = huidigeStand.rest[aanBeurt];

  // Invoer per pijl: de speler kiest zijn standaard in het profiel, met + wissel je voor deze beurt.
  const aanWerper_invoer = werper(aanBeurt, invoer.length).invoer ?? 'beurt';
  const perPijl = !klaar && bewerk === null && !vraag && (wissel === invoer.length ? aanWerper_invoer !== 'pijl' : aanWerper_invoer === 'pijl');
  const pijlen = perPijl ? pijlNu : [];
  const pijlLive = pijlenNaarBeurt(huidig.inst, restAan, huidigeStand.binnen[aanBeurt], pijlen);
  const restOnderweg = pijlen.length ? pijlLive.rest : restAan;
  const voorkeurDouble = werper(aanBeurt, invoer.length).voorkeursdouble;
  const toonRouteBlok = !klaar && huidig.inst.uit === 'double' && huidigeStand.binnen[aanBeurt];
  const routeNu = toonRouteBlok ? routeWeergave(restOnderweg, 3 - pijlen.length, voorkeurDouble) : { soort: 'niets' as const };
  const afgeweken = isAfgeweken(restAan, pijlen, waardeVan, voorkeurDouble);

  // Voorbeeld van de restscore terwijl je typt; pas bij Enter wordt de beurt opgeslagen.
  let voorbeeld: { speler: number; rest: number; was: number; soort: 'score' | 'uit' | 'bust' | 'fout'; getal: number } | null = null;
  if (pijlen.length > 0) voorbeeld = { speler: aanBeurt, rest: pijlLive.rest, was: restAan, soort: 'score', getal: pijlLive.invoer.totaal };
  else if (veldWaarde !== '' && !vraag && !perPijl && (bewerk !== null || !klaar)) {
    const getal = Number(veldWaarde);
    const voorStand = bewerk === null ? huidigeStand : speelLeg(huidig.inst, n, invoer.slice(0, bewerk), huidig.beginner);
    const sp = bewerk === null ? aanBeurt : huidigeStand.beurten[bewerk].speler;
    const was = voorStand.rest[sp];
    const o = beoordeel(huidig.inst, was, voorStand.binnen[sp], getal);
    const rest = o.soort === 'uitgooi' ? 0 : o.soort === 'score' ? was - getal : was;
    voorbeeld = { speler: sp, rest, was, soort: o.soort === 'uitgooi' ? 'uit' : o.soort, getal };
  }
  // Terwijl Oche naar je pijlen op een double vraagt, staat op het bord al de nieuwe stand.
  if (vraag?.stap === 'dubbel') {
    voorbeeld = { speler: vraag.speler, rest: vraag.bust ? vraag.restVoor : vraag.restVoor - vraag.totaal, was: vraag.restVoor, soort: vraag.bust ? 'bust' : 'score', getal: vraag.totaal };
  }
  const actiefIdx = bewerk !== null ? huidigeStand.beurten[bewerk].speler : klaar ? winnaar! : aanBeurt;
  // Bij twee spelers schuift het invoervak mee naar de actieve kant; bij meer teams staat het links.
  const vakKant = n === 1 ? 0 : n > 2 ? 0 : actiefIdx;
  const aanKanUit = huidigeStand.binnen[aanBeurt] && minPijlen(restAan, huidig.inst.uit) !== undefined;
  const groei = (i: number) => {
    if (n === 1) return 100;
    if (omroep?.podium) return 50;
    const voorop = klaar ? winnaar : aanBeurt;
    const vooropAandeel = n === 2 ? 62 : n === 3 ? 44 : 34;
    return i === voorop ? vooropAandeel : (100 - vooropAandeel) / (n - 1);
  };

  const aanWerper = werper(aanBeurt, invoer.length).naam;
  let ballon: string;
  if (omroep) ballon = omroep.regels[0];
  else if (klaar) ballon = wedstrijdKlaar ? `Game, shot and the match, ${naam(winnaar!)}!` : `Game, shot and the ${ms.setAf ? 'set' : 'leg'}, ${naam(winnaar!)}!`;
  else if (invoer.length === 0) ballon = `Game on! ${aanWerper} to throw`;
  else if (aanKanUit && vraag?.stap !== 'dubbel') ballon = `${aanWerper}, you require ${restAan}`;
  else ballon = `${aanWerper} to throw`;
  const ruststand: Uitdrukking = klaar ? 'juichend' : aanKanUit ? 'focus' : 'blij';

  let hulp: string;
  if (vraag?.stap === 'pijlen')
    hulp = `Toets ${vraag.min === 3 ? '3' : `${vraag.min} tot 3`}${huidig.inst.uit !== 'straight' ? ' · 0 = bust' : ''} · Esc = score opnieuw typen`;
  else if (vraag?.stap === 'dubbel') hulp = `Toets ${vraag.uitBust ? 1 : 0} tot ${vraag.max} · Esc = score opnieuw typen`;
  else if (vraag?.stap === 'double') hulp = `Toets 1${vraag.pijlen > 1 ? ` tot ${vraag.pijlen}` : ''} · Esc = score opnieuw typen`;
  else if (terugOp) hulp = 'Backspace of Enter = ja, terugzetten · Esc = nee';
  else if (bewerk !== null) hulp = 'Typ de nieuwe score · Enter = opslaan · Esc = annuleren';
  else if (klaar) hulp = `Enter = ${wedstrijdKlaar ? 'sessieoverzicht' : 'verder'} · Backspace = leg weer openen · Esc = menu`;
  else if (perPijl) hulp = voorkeuren().hulpregel ? 'Typ een pijl, bijvoorbeeld *20, en Enter' : '';
  else hulp = voorkeuren().hulpregel ? 'Numpad + Enter · ? = sneltoetsen' : '';

  const antwoorden =
    vraag?.stap === 'pijlen'
      ? [...(huidig.inst.uit !== 'straight' ? [0] : []), ...[1, 2, 3].filter((x) => x >= vraag.min)]
      : vraag?.stap === 'double'
        ? Array.from({ length: vraag.pijlen }, (_, i) => i + 1)
        : vraag?.stap === 'dubbel'
          ? Array.from({ length: vraag.max + 1 }, (_, i) => i).filter((i) => i >= (vraag.uitBust ? 1 : 0))
          : [];

  // Beurtgeschiedenis in rondes: één rij per ronde, kolommen per speler.
  const rondes: { index: number; beurt: (typeof huidigeStand.beurten)[number] }[][] = [];
  huidigeStand.beurten.forEach((b, index) => {
    const ronde = Math.floor(index / n);
    (rondes[ronde] ??= [])[b.speler] = { index, beurt: b };
  });
  // De kolommen staan vast in de volgorde van de kaarten (Bas links, Din rechts), ook als Din begint.
  const kolomVolgorde = Array.from({ length: n }, (_, i) => i);

  const leg = klaar ? cijfers(huidigeStand, winnaar!) : undefined;

  return (
    <main className={`spel ${n === 1 ? 'spel-solo' : ''} ${n > 2 ? 'spel-veel' : ''} ${perPijl ? 'spel-pijl' : ''}`} onClick={() => !venster && focus()}>
      <h1 className="verborgen">
        X01 {huidig.inst.start}: {huidig.eenheden.map((d) => d.naam).join(' tegen ')}
      </h1>

      <Strook spel={huidig} ms={ms} kleuren={kleuren} namen klasse="strook-boven" />

      <div className="spel-kaarten">
        {huidig.eenheden.map((d, s) => {
          const actief = !klaar && s === aanBeurt;
          // De gemiddelden lopen door over de hele wedstrijd, ze beginnen niet opnieuw bij elke leg.
          const c = cijfersOverLegs([...huidig.eerderStanden, huidigeStand], s);
          // Groot: de hele wedstrijd. Klein eronder: alleen deze leg.
          const cl = cijfers(huidigeStand, s);
          const tegels = [
            { naam: 'Gem.', waarde: getal(c.gemiddelde), leg: getal(cl.gemiddelde) },
            { naam: 'First-9', waarde: getal(c.first9), leg: getal(cl.first9) },
            { naam: 'Checkout', waarde: c.dubbelPijlen ? `${c.uitgooien}/${c.dubbelPijlen} · ${Math.round((c.uitgooien / c.dubbelPijlen) * 100)}%` : '–', leg: cl.dubbelPijlen ? `${cl.uitgooien}/${cl.dubbelPijlen}` : '–' },
            { naam: 'Hoogste', waarde: c.hoogste === undefined ? '–' : c.hoogste > 0 && c.hoogsteKeer > 1 ? `${c.hoogste} ×${c.hoogsteKeer}` : String(c.hoogste), leg: cl.hoogste === undefined ? '–' : String(cl.hoogste) },
          ];
          const metBord = actief && perPijl && bord;
          return (
            <section
              key={d.id}
              className={`kaart ${actief || (klaar && s === winnaar) ? 'kaart-actief' : 'kaart-wacht'} ${omroep?.podium ? 'kaart-wissel' : ''} ${metBord ? 'kaart-met-bord' : ''}`}
              style={{ ['--kleur' as string]: kleuren[s], order: n > 2 ? s : s === 0 ? 0 : 2, flexGrow: groei(s) }}
              aria-label={`${d.naam}, rest ${huidigeStand.rest[s]}`}
            >
              {(actief || (klaar && s === winnaar)) && <Dartbord />}
              <span className="kaart-balk" />
              {actief && <span className="kaart-label kop">Aan de beurt</span>}
              {klaar && s === winnaar && <span className="kaart-label kop">Winnaar</span>}
              <span className="kop kaart-naam">
                {d.naam}
                {!huidigeStand.binnen[s] && <span className="kaart-nog-niet"> · nog niet ingegooid</span>}
                {(huidig.vorm.sets || huidig.vorm.legs > 1 || huidig.vorm.formaat === 'best') && (
                  <span className="kaart-legs">
                    {huidig.vorm.sets ? `Sets ${ms.sets[s]} · Legs ${ms.legs[s]}` : `Legs ${ms.legs[s]}`}
                  </span>
                )}
                {d.team && (
                  <span className="kaart-leden">
                    {d.leden.map((lid, k) => (
                      <span
                        key={lid}
                        className={actief && huidig.deelnemers[lid] === werper(s, invoer.length) ? 'kaart-lid kaart-lid-aan' : 'kaart-lid'}
                      >
                        {huidig.deelnemers[lid].naam}
                        {k < d.leden.length - 1 ? ' · ' : ''}
                      </span>
                    ))}
                  </span>
                )}
                {voorbeeld?.speler === s && (
                  <span className={`kaart-voorbeeld kaart-voorbeeld-${voorbeeld.soort}`}>
                    {voorbeeld.soort === 'fout'
                      ? ` · ${voorbeeld.getal} kan niet`
                      : voorbeeld.soort === 'bust'
                        ? ' · bust, rest blijft'
                        : voorbeeld.soort === 'uit'
                          ? ` · uitgooi van ${voorbeeld.was}`
                          : ` · was ${voorbeeld.was}`}
                  </span>
                )}
              </span>
              <span
                key={voorbeeld?.speler === s ? 'voorbeeld' : rood?.speler === s ? `rood-${rood.teller}` : 'rest'}
                className={`cijfer kaart-rest ${voorbeeld?.speler === s ? `kaart-rest-voorbeeld kaart-rest-${voorbeeld.soort}` : rood?.speler === s ? 'kaart-rest-rood' : ''}`}
              >
                {voorbeeld?.speler === s ? voorbeeld.rest : huidigeStand.rest[s]}
              </span>
              {actief && (
                <>
                  <RouteBlok weergave={routeNu} afgeweken={afgeweken} />
                  {perPijl && <PijlenRij codes={pijlen} />}
                </>
              )}
              {!actief && !klaar && huidig.inst.uit === 'double' && huidigeStand.binnen[s] && (
                <RouteBlok
                  kort
                  afgeweken={false}
                  weergave={routeWeergave(huidigeStand.rest[s], 3, werper(s, invoer.length + ((s - aanBeurt + n) % n)).voorkeursdouble)}
                />
              )}
              {metBord && (
                <div className="kaart-bordslot">
                  <KlikBord onPijl={voegPijl} />
                </div>
              )}
              <span className={`kaart-cijfers ${actief && perPijl && bord ? 'kaart-cijfers-uit' : ''}`}>
                {tegels.map((t) => (
                  <span key={t.naam} className="tegel">
                    <span className="tegel-naam">{t.naam}</span>
                    <span className="cijfer tegel-waarde">{t.waarde}</span>
                    <span className="tegel-leg">leg {t.leg}</span>
                  </span>
                ))}
              </span>
            </section>
          );
        })}

        <aside className="midden" style={{ order: n > 2 ? n : 1 }}>
          <Strook spel={huidig} ms={ms} kleuren={kleuren} klasse="strook-midden" />
          <span className="kop midden-kop">Beurten</span>
          <div className="beurten-schuif">
            <table className="beurten">
              <thead>
                <tr>
                  {kolomVolgorde.map((s) => (
                    <th key={s} colSpan={2} className="beurten-naam" style={{ color: kleuren[s] }}>
                      {naam(s)}
                    </th>
                  ))}
                </tr>
                <tr className="beurten-pijlen">
                  {kolomVolgorde.map((s) => (
                    <th key={s} colSpan={2} scope="col">
                      {cijfers(huidigeStand, s).pijlen} pijlen
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="beurten-start">
                  {kolomVolgorde.map((s) => (
                    <td key={s} colSpan={2}>
                      {huidig.inst.start}
                    </td>
                  ))}
                </tr>
                {rondes.map((ronde, r) => (
                  <tr key={r}>
                    {kolomVolgorde.map((_, k) => {
                      const vak = ronde[k];
                      if (!vak) return [<td key={`${k}a`} />, <td key={`${k}b`} />];
                      const { index, beurt } = vak;
                      return [
                        <td key={`${k}a`} className="cijfer">
                          <button
                            type="button"
                            className={`beurt-knop ${beurt.bust ? 'beurt-bust' : ''} ${bewerk === index ? 'beurt-bewerk' : ''}`}
                            title={`Beurt ${index + 1} bewerken`}
                            aria-label={`Beurt ${index + 1} van ${naam(beurt.speler)}: ${beurt.totaal}${beurt.bust ? ', bust' : ''}. Klik om te bewerken.`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setVraag(null);
                              setBewerk(index);
                              setVeldWaarde('');
                              setMelding('');
                              focus();
                            }}
                          >
                            {beurt.totaal}
                          </button>
                        </td>,
                        <td key={`${k}b`} className="cijfer">
                          {beurt.restNa}
                        </td>,
                      ];
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <span className="oche-plek" aria-hidden={omroep?.podium ? true : undefined}>
            {!omroep?.podium && <Oche uitdrukking={omroep?.uitdrukking ?? ruststand} />}
          </span>
        </aside>
      </div>

      {klaar && leg && (
        <LegOverzicht
          spel={huidig}
          stand={huidigeStand}
          ms={ms}
          kleuren={kleuren}
          winnaar={winnaar!}
          wedstrijdKlaar={wedstrijdKlaar}
          beginnerVolgende={
            wedstrijdKlaar
              ? undefined
              : beginnerVan(huidig.startBeginner, n, ms.set, ms.leg)
          }
          werper={(e, i) => werper(e, i).naam}
          onVerder={verder}
          onHerstel={heropen}
        />
      )}

      {omroep?.podium && (
        <div className="podium podium-kort" key={omroep.teller} role="status" onClick={slaOmroepOver}>
          <div className="podium-kader">
            <Oche className="podium-oche" uitdrukking={omroep.uitdrukking} beweeg={omroep.teller} />
            <div className="podium-tekst">
              <p className="podium-kop kop">{omroep.podium.soort === 'max' ? 'One hundred and eighty!' : omroep.podium.soort === 'hoog' ? 'Hoge ton!' : 'Ton!'}</p>
              {omroep.podium.badge && <p className="podium-badge">{omroep.podium.badge}</p>}
              <p className="podium-getal kop">{omroep.podium.getal}</p>
              <p className="podium-sub">{omroep.podium.tekst}</p>
              <p className="podium-hint">Enter of tik om door te gaan · sluit vanzelf na 2,5 s</p>
            </div>
          </div>
        </div>
      )}

      <div className="invoer">
        <div className="invoer-balk">
          {/* Het invoervak staat aan de kant van wie gooit; de tekst van Oche aan de kant van de ander. */}
          <div
            className="invoer-slot invoer-slot-vak"
            style={{ flexGrow: n === 1 ? 62 : groei(vakKant), order: vakKant === 0 ? 0 : 2 }}
          >
            <div
              className={`invoer-vak ${bewerk !== null ? 'invoer-vak-bewerk' : ''} ${terugOp ? 'invoer-vak-terug' : ''}`}
              style={{ ['--kleur' as string]: kleuren[actiefIdx] }}
            >
              <div className="invoer-tekst">
                <label className="kop invoer-label" htmlFor="score">
                  {terugOp
                    ? `${watGaatTerug()} terugzetten?`
                    : bewerk !== null
                    ? `Beurt ${bewerk + 1} van ${naam(huidigeStand.beurten[bewerk].speler)} (was ${huidigeStand.beurten[bewerk].totaal})`
                    : klaar
                      ? `${naam(winnaar!)} wint`
                      : (
                          <>
                            {wie(aanBeurt, invoer.length)} gooit
                            {perPijl && <span className="invoer-pijlnr"> · pijl {pijlen.length + 1}</span>}
                          </>
                        )}
                </label>
                <span className="invoer-hulp" id="invoer-hulp">
                  {melding ? <span className="invoer-melding-tekst">{melding}</span> : hulp}
                </span>
              </div>
              <button
              type="button"
              className="terug-knop"
              title={`Terug: ${watGaatTerug()} (Backspace op een leeg veld, twee keer)`}
              aria-label={`Terug: ${watGaatTerug()}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={terug}
            >
              ↶
            </button>
            <button
              type="button"
              className="terug-knop"
              title={opnieuwLijst.length ? `Opnieuw: ${watKomtTerug} (Ctrl+Y)` : 'Niets om opnieuw te doen'}
              aria-label={`Opnieuw: ${watKomtTerug}`}
              disabled={opnieuwLijst.length === 0 || veldWaarde !== '' || !!vraag || bewerk !== null}
              onMouseDown={(e) => e.preventDefault()}
              onClick={opnieuw}
            >
              ↷
            </button>
              <input
                id="score"
                ref={veld}
                className="cijfer invoer-veld"
                inputMode="none"
                autoComplete="off"
                value={veldWaarde}
                onChange={(e) => setVeldWaarde(e.target.value.replace(perPijl ? /[^\d/*]/g : /\D/g, '').slice(0, 3))}
                onKeyDown={opToets}
                aria-describedby="invoer-hulp"
              />
            </div>
          </div>
          <span className="invoer-midden" style={{ order: 1 }} aria-hidden="true" />
          <div
            className="invoer-slot invoer-slot-tekst"
            style={{ flexGrow: n === 1 ? 38 : groei(1 - vakKant), order: vakKant === 0 ? 2 : 0 }}
          >
            <OcheTekst zin={ballon} kant={vakKant === 0 ? 'rechts' : 'links'} />
          </div>
        </div>
        {melding && <p className="invoer-melding">{melding}</p>}
        {!klaar && bewerk === null && !vraag && <PijlKnoppen perPijl={perPijl} bord={bord} optie={pijlToets} />}
        {vraag && (
          <div className="venster-achter vraag-achter">
            <div className="venster vraag-venster" role="dialog" aria-modal="true" aria-labelledby="vraag-titel">
              <h2 className="kop" id="vraag-titel">
                {vraag.stap === 'pijlen' ? 'Uitgegooid! Met hoeveel pijlen?' : 'Hoeveel pijlen gingen op een double?'}
              </h2>
              <p className="gedempt">
                {vraag.stap === 'pijlen'
                  ? `${naam(vraag.index === undefined ? aanBeurt : huidigeStand.beurten[vraag.index].speler)} gooide ${vraag.totaal} uit.`
                  : vraag.stap === 'dubbel'
                    ? vraag.bust
                      ? vraag.uitBust
                        ? `${naam(vraag.speler)} gooide ${vraag.totaal}, maar eindigde niet op een double: bust. De rest blijft ${vraag.restVoor}.`
                        : `${naam(vraag.speler)} gooide ${vraag.totaal} (bust). De rest blijft ${vraag.restVoor}.`
                      : `${naam(vraag.speler)} gooide ${vraag.totaal}: rest ${vraag.restVoor} → ${vraag.restVoor - vraag.totaal}.`
                    : `Van de ${vraag.pijlen} pijlen.`}
              </p>
              <div className="vraag-knoppen">
                {antwoorden.map((a) => (
                  <button
                    key={a}
                    type="button"
                    className={`toets vraag-knop ${a === 0 && vraag.stap === 'pijlen' ? 'vraag-bust kop' : 'cijfer'}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => beantwoord(a)}
                  >
                    {a === 0 && vraag.stap === 'pijlen' ? 'Bust' : a}
                  </button>
                ))}
              </div>
              <p className="gedempt vraag-hulp">{hulp}</p>
              <button
                type="button"
                className="vraag-annuleer"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setVraag(null)}
              >
                Score opnieuw typen
              </button>
            </div>
          </div>
        )}
        {perPijl && bord && !vraag && (
          <div className="invoer-bord">
            <KlikBord onPijl={voegPijl} />
          </div>
        )}
        {!vraag && !(perPijl && bord) && (
          <div className="toetsen" aria-label="Cijfertoetsen">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((c) => (
              <button key={c} type="button" className="toets cijfer" onClick={() => typ(c)}>
                {c}
              </button>
            ))}
            <button type="button" className="toets toets-herstel" onClick={terug} title={watGaatTerug()}>
              ↶ Terug
            </button>
            <button type="button" className="toets cijfer" onClick={() => typ('0')}>
              0
            </button>
            <button
              type="button"
              className="toets toets-enter kop"
              onClick={() => (klaar && bewerk === null ? verder() : perPijl ? bevestigPijl() : bevestig())}
            >
              Enter
            </button>
          </div>
        )}
      </div>
      <button type="button" className="terug menu-knop" onClick={() => setVenster('pauze')}>
        Menu
      </button>

      {venster && (
        <div className={`venster-achter ${venster === 'pauze' || venster === 'stoppen' ? 'venster-achter-pauze' : ''}`} onClick={() => setVenster(null)} onKeyDown={vensterToets}>
          <div
            className={`venster ${venster === 'pauze' || venster === 'stoppen' ? 'venster-pauze' : ''} ${venster === 'stoppen' ? 'venster-stoppen' : ''} ${venster === 'hulp' || venster === 'routes' ? 'venster-breed' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="venster-titel"
            onClick={(e) => e.stopPropagation()}
          >
            {venster === 'pauze' && (
              <div className="pauze">
                <span className="pauze-oche" aria-hidden="true">
                  <Oche uitdrukking="slaperig" />
                </span>
                <h2 className="kop pauze-titel" id="venster-titel">
                  Spel gepauzeerd
                </h2>
                <p className="pauze-stand">
                  {huidig.inst.start} · Leg 1 · {huidig.eenheden.map((_, i) => `${naam(i)} ${huidigeStand.rest[i]}`).join(' – ')}
                </p>
                <button type="button" className="pauze-knop pauze-hoofd kop" autoFocus onClick={() => setVenster(null)}>
                  Doorgaan
                </button>
                {!klaar && (
                  <button type="button" className="pauze-knop kop" onClick={() => (window.location.hash = '#/')}>
                    Opslaan, later verder
                  </button>
                )}
                <button type="button" className="pauze-knop pauze-rood kop" onClick={() => (klaar ? void stoppen() : setVenster('stoppen'))}>
                  {klaar ? 'Terug naar start' : 'Spel stoppen'}
                </button>
                <p className="pauze-hint">F = volledig scherm · ? = sneltoetsen</p>
              </div>
            )}
            {venster === 'stoppen' && (
              <div className="pauze pauze-stop">
                <span className="pauze-oche" aria-hidden="true">
                  <Oche uitdrukking="verbaasd" />
                </span>
                <h2 className="kop pauze-titel" id="venster-titel">
                  Spel stoppen?
                </h2>
                <p className="pauze-uitleg">De stand van Leg 1 gaat verloren. Wil je later verder? Kies dan eerst opslaan.</p>
                <button type="button" className="pauze-knop pauze-rood-vol kop" onClick={() => void stoppen()}>
                  Ja, stoppen
                </button>
                <button type="button" className="pauze-knop kop" autoFocus onClick={() => setVenster('pauze')}>
                  Nee, terug naar pauze
                </button>
              </div>
            )}
            {venster === 'routes' && (
              <RoutesVenster rest={restOnderweg} links={3 - pijlen.length} voorkeursdouble={voorkeurDouble} onSluit={() => setVenster(null)} />
            )}
            {venster === 'hulp' && <ToetsenVenster onSluit={() => setVenster(null)} />}
            {venster === 'heropen' && (
              <>
                <h2 className="kop" id="venster-titel">
                  Leg weer openen?
                </h2>
                <p>De uitgooi van {naam(winnaar!)} wordt teruggezet.</p>
                <span className="rij">
                  <button
                    type="button"
                    className="knop knop-hoofd"
                    autoFocus
                    onClick={heropen}
                  >
                    Ja (Enter)
                  </button>
                  <button type="button" className="knop" onClick={() => setVenster(null)}>
                    Nee (Esc)
                  </button>
                </span>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

interface LegOverzichtProps {
  spel: SpelData;
  stand: Stand;
  ms: MatchStand;
  kleuren: string[];
  winnaar: number;
  wedstrijdKlaar: boolean;
  /** Plek van wie de volgende leg begint; leeg na de beslissende leg. */
  beginnerVolgende?: number;
  werper: (eenheid: number, beurtNr: number) => string;
  onVerder: () => void;
  onHerstel: () => void;
}

/** Leg-overzicht (ontwerp 12): blijft staan tot Enter. Eén scherm met de stand, de cijfers als balken en het scoreblad. */
function LegOverzicht({ spel, stand, ms, kleuren, winnaar, wedstrijdKlaar, beginnerVolgende, onVerder, onHerstel }: LegOverzichtProps) {
  const n = spel.eenheden.length;
  const alle = spel.eenheden.map((_, i) => cijfers(stand, i));
  const rijen: { naam: string; waarden: (number | undefined)[]; hoogGoed: boolean; tekst: (w: number | undefined) => string }[] = [
    { naam: 'Gemiddelde', waarden: alle.map((c) => c.gemiddelde), hoogGoed: true, tekst: (w) => getal(w) },
    { naam: 'First-9', waarden: alle.map((c) => c.first9), hoogGoed: true, tekst: (w) => getal(w) },
    { naam: 'Hoogste beurt', waarden: alle.map((c) => c.hoogste), hoogGoed: true, tekst: (w) => (w === undefined ? '–' : String(w)) },
    { naam: 'Pijlen', waarden: alle.map((c) => c.pijlen), hoogGoed: false, tekst: (w) => (w === undefined ? '–' : String(w)) },
  ];
  const titel = wedstrijdKlaar ? 'Game, shot and the match!' : ms.setAf && spel.vorm.sets ? 'Game, shot and the set!' : 'Game, shot and the leg!';
  const rondes: ((typeof stand.beurten)[number] | undefined)[][] = [];
  stand.beurten.forEach((b, i) => {
    (rondes[Math.floor(i / n)] ??= [])[b.speler] = b;
  });
  const hoogste = alle.map((c) => c.hoogste);
  const stap = wedstrijdKlaar ? undefined : beginnerVolgende;
  const kolommen = `30px repeat(${n * 2}, minmax(0, 1fr))`;
  const vlinder = n === 2;
  const toon = (r: (typeof rijen)[number], i: number) => r.tekst(r.waarden[i]);
  const beste = (r: (typeof rijen)[number]) => {
    const w = r.waarden.filter((x): x is number => x !== undefined);
    return w.length ? (r.hoogGoed ? Math.max(...w) : Math.min(...w)) : undefined;
  };
  return (
    <div className="podium podium-winst" role="dialog" aria-labelledby="lo-titel">
      <div className="lo">
        <header className="lo-kop">
          <div className="lo-kop-links">
            <span className="lo-tag kop">
              <span id="lo-titel">{titel}</span>
            </span>
            <p className="lo-wint kop">
              <span style={{ color: kleuren[winnaar] }}>{spel.eenheden[winnaar].naam}</span> wint leg {spel.leg.leg}
              {spel.vorm.sets ? ` van set ${spel.leg.set}` : ''}
            </p>
          </div>
          <div className="lo-kop-rechts">
            <div className="lo-stand" role="group" aria-label="Stand">
              {spel.eenheden.flatMap((e, i) => [
                i > 0 ? (
                  <span key={`streep${i}`} className="lo-streep cijfer" aria-hidden="true">
                    –
                  </span>
                ) : null,
                <div key={e.id} className="lo-stand-speler">
                  <span className="lo-stand-naam kop" style={{ color: kleuren[i] }}>
                    {e.naam}
                  </span>
                  <span className={`lo-pil ${i === winnaar ? 'lo-pil-win' : ''}`} style={{ ['--kleur' as string]: kleuren[i] }}>
                    <span className="lo-punt" />
                    <b className="cijfer lo-pil-getal">{spel.vorm.sets && !ms.setAf ? ms.legs[i] : spel.vorm.sets ? ms.sets[i] : ms.legsTotaal[i]}</b>
                  </span>
                  {spel.vorm.sets && <small className="lo-pil-legs">{ms.setAf ? 'sets' : 'legs in set'}</small>}
                </div>,
              ])}
            </div>
            <span className="lo-vorm">{vormTekst(spel.vorm)}</span>
          </div>
          <Oche className="lo-oche" uitdrukking="juichend" beweeg={1} />
        </header>

        <div className="lo-midden">
          {vlinder ? (
            <div className="lo-cijfers lo-vlinder" role="table" aria-label="Cijfers van deze leg">
              <div className="lo-vl-namen">
                <span className="lo-vl-links kop" style={{ color: kleuren[0] }}>
                  {spel.eenheden[0].naam}
                </span>
                <span />
                <span className="lo-vl-rechts kop" style={{ color: kleuren[1] }}>
                  {spel.eenheden[1].naam}
                </span>
              </div>
              {rijen.map((r) => {
                const bestw = beste(r);
                const max = Math.max(1, ...r.waarden.filter((x): x is number => x !== undefined));
                const staaf = r.naam !== 'Pijlen';
                const klasse = (i: number) => (r.waarden[i] !== undefined && r.waarden[i] === bestw && r.waarden[0] !== r.waarden[1] ? 'lo-vl-beste' : '');
                return (
                  <div key={r.naam} className="lo-vl-rij" role="row">
                    <div className="lo-vl-getallen">
                      <span className={`cijfer lo-vl-links ${klasse(0)}`} role="cell">
                        {toon(r, 0)}
                      </span>
                      <span className="lo-vl-label" role="rowheader">
                        {r.naam}
                      </span>
                      <span className={`cijfer lo-vl-rechts ${klasse(1)}`} role="cell">
                        {toon(r, 1)}
                      </span>
                    </div>
                    {staaf && (
                      <div className="lo-vl-balken" aria-hidden="true">
                        <div className="lo-vl-kant lo-vl-kant-l">
                          <span
                            className={klasse(0)}
                            style={{ width: `${r.waarden[0] === undefined ? 0 : Math.max(4, (r.waarden[0] / max) * 100)}%`, background: kleuren[0] }}
                          />
                        </div>
                        <div />
                        <div className="lo-vl-kant lo-vl-kant-r">
                          <span
                            className={klasse(1)}
                            style={{ width: `${r.waarden[1] === undefined ? 0 : Math.max(4, (r.waarden[1] / max) * 100)}%`, background: kleuren[1] }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="lo-cijfers" role="table" aria-label="Cijfers van deze leg">
              {rijen.map((r) => {
                const bestw = beste(r);
                const grootste = Math.max(1, ...r.waarden.filter((x): x is number => x !== undefined));
                return (
                  <div key={r.naam} className="lo-rij" role="row">
                    <span className="lo-rij-naam kop" role="rowheader">
                      {r.naam}
                    </span>
                    {r.waarden.map((x, i) => (
                      <span
                        key={i}
                        className={`lo-balk ${x !== undefined && x === bestw && r.waarden.filter((y) => y === bestw).length === 1 ? 'lo-balk-beste' : ''}`}
                        style={{ ['--kleur' as string]: kleuren[i] }}
                        role="cell"
                      >
                        <span className="lo-balk-vul" style={{ width: `${x === undefined ? 0 : Math.max(6, (x / grootste) * 100)}%` }} />
                        <span className="lo-balk-tekst cijfer">{r.tekst(x)}</span>
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          <div className="lo-blad" tabIndex={0} aria-label="Scoreblad van deze leg">
            <div className="lo-blad-kop kop">Scoreblad leg {spel.leg.leg}</div>
            <div className="lo-blad-rij lo-blad-titels" style={{ gridTemplateColumns: kolommen }}>
              <span style={{ textAlign: 'left' }}>#</span>
              {spel.eenheden.flatMap((e, i) => [
                <span key={`${e.id}n`} style={{ color: kleuren[i], fontWeight: 600 }}>
                  {e.naam}
                </span>,
                <span key={`${e.id}r`}>rest</span>,
              ])}
            </div>
            {rondes.map((r, k) => (
              <div key={k} className="lo-blad-rij" style={{ gridTemplateColumns: kolommen }}>
                <span className="lo-nr">{k + 1}</span>
                {spel.eenheden.flatMap((e, i) => {
                  const b = r[i];
                  return [
                    <span key={`${e.id}s`} className={`cijfer ${b && b.totaal === hoogste[i] && b.totaal > 0 ? 'lo-hoogste' : ''} ${b?.bust ? 'lo-bust' : ''}`}>
                      {b ? b.totaal : ''}
                    </span>,
                    <span key={`${e.id}r`} className="cijfer lo-rest">
                      {b ? b.restNa : ''}
                    </span>,
                  ];
                })}
              </div>
            ))}
          </div>
        </div>

        <footer className="lo-voet">
          <button type="button" className="lo-verder" autoFocus onClick={onVerder}>
            <span className="lo-verder-tekst kop">Verder</span>
            <span className="lo-verder-begin kop" style={{ ['--kleur' as string]: stap !== undefined ? kleuren[stap] : '#F59E0B' }}>
              {stap !== undefined ? (
                <>
                  <span className="lo-verder-naam">
                    <span className="lo-punt" />
                    {spel.eenheden[stap].naam}
                  </span>
                  <span>begint {spel.vorm.sets && ms.leg === 1 ? `set ${ms.set}` : `leg ${ms.leg}`}</span>
                </>
              ) : (
                <span>Daarna: wedstrijdwinst</span>
              )}
            </span>
          </button>
          <button type="button" className="knop lo-herstel" onClick={onHerstel}>
            Herstel laatste beurt
          </button>
          <p className="lo-hint">
            Enter of klik{' '}
            <br />= verder
          </p>
        </footer>
      </div>
    </div>
  );
}

function Bolletjes({ aantal, gewonnen }: { aantal: number; gewonnen: number }) {
  return (
    <span className="bolletjes">
      {Array.from({ length: aantal }, (_, i) => (
        <span key={i} className={i < gewonnen ? 'vol' : ''} />
      ))}
    </span>
  );
}

/** De strook uit ontwerp D3: spelerskleur, bolletjes voor wat gewonnen is, in het midden de leg. */
function Strook({ spel, ms, kleuren, namen = false, klasse }: { spel: SpelData; ms: MatchStand; kleuren: string[]; namen?: boolean; klasse: string }) {
  const regels = `${spel.inst.start} · ${spel.inst.in === 'straight' ? '' : spel.inst.in === 'double' ? 'DI · ' : 'MI · '}${
    spel.inst.uit === 'straight' ? 'SO' : spel.inst.uit === 'double' ? 'DO' : 'MO'
  }`;
  const [a, ...rest] = spel.eenheden;
  const vorm = spel.vorm;
  const totaal = vorm.sets ? nodig(vorm.sets.formaat, vorm.sets.aantal) : nodig(vorm.formaat, vorm.legs);
  const gewonnen = (s: number) => (vorm.sets ? ms.sets[s] : ms.legs[s]) ?? 0;
  const metBolletjes = spel.eenheden.length === 2;
  return (
    <div className={`strook ${klasse}`} aria-hidden="true" title={`${regels} · ${vormTekst(vorm)}`}>
      <span className="strook-kleur" style={{ background: kleuren[0] }} />
      <span className="strook-vak">
        {namen && <span className="kop strook-naam">{a.naam}</span>}
        {metBolletjes && <Bolletjes aantal={totaal} gewonnen={gewonnen(0)} />}
      </span>
      <span className="strook-leg kop">{vorm.sets ? `Set ${ms.set} · Leg ${ms.leg}` : `Leg ${ms.leg}`}</span>
      <span className="strook-vak strook-rechts">
        {metBolletjes && <Bolletjes aantal={totaal} gewonnen={gewonnen(1)} />}
        {namen && rest.length > 0 && <span className="kop strook-naam strook-naam-uit">{rest.map((e) => e.naam).join(' · ')}</span>}
      </span>
      {rest.length > 0 && <span className="strook-kleur" style={{ background: kleuren[1] }} />}
    </div>
  );
}

/** Wat Oche zegt, rechtsonder: nieuwe zinnen schuiven van onder in en worden feller, oude schuiven omhoog en vervagen. */
function OcheTekst({ zin, kant }: { zin: string; kant: 'links' | 'rechts' }) {
  const [zinnen, setZinnen] = useState<{ id: number; tekst: string }[]>([]);
  const teller = useRef(0);
  useEffect(() => {
    setZinnen((oud) => (oud.at(-1)?.tekst === zin ? oud : [...oud, { id: ++teller.current, tekst: zin }].slice(-4)));
  }, [zin]);
  const zichtbaar = zinnen.slice(-3);
  return (
    <div className={`oche-tekst oche-tekst-${kant}`} aria-live="polite">
      {zinnen.map((z) => {
        const plek = zichtbaar.indexOf(z);
        const stand = plek === -1 ? 'weg' : plek === zichtbaar.length - 1 ? 'nu' : plek === zichtbaar.length - 2 ? 'vorig' : 'oud';
        const getal = stand === 'nu' ? /^(.*?)(\d+)$/.exec(z.tekst) : null;
        return (
          <div key={z.id} className={`oche-zin oche-zin-${stand}`} aria-hidden={stand !== 'nu'}>
            {getal ? (
              <>
                <span className="kop">{getal[1]}</span> <span className="cijfer oche-getal">{getal[2]}</span>
              </>
            ) : stand === 'nu' ? (
              <span className="kop">{z.tekst}</span>
            ) : (
              z.tekst
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Dartbordsilhouet rechtsonder in de kaart van wie gooit (ontwerp D3). */
function Dartbord() {
  const lijnen = Array.from({ length: 20 }, (_, i) => {
    const hoek = ((i * 18 + 9) * Math.PI) / 180;
    return [200 + 28 * Math.cos(hoek), 200 + 28 * Math.sin(hoek), 200 + 186 * Math.cos(hoek), 200 + 186 * Math.sin(hoek)];
  });
  return (
    <svg className="kaart-bord" viewBox="0 0 400 400" aria-hidden="true">
      <circle cx="200" cy="200" r="190" fill="none" stroke="#fff" strokeWidth="3" />
      <circle cx="200" cy="200" r="160" fill="none" stroke="#fff" strokeWidth="12" />
      <circle cx="200" cy="200" r="100" fill="none" stroke="#fff" strokeWidth="10" />
      {lijnen.map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeWidth="1.5" />
      ))}
      <circle cx="200" cy="200" r="28" fill="none" stroke="#fff" strokeWidth="3" />
      <circle cx="200" cy="200" r="11" fill="#fff" />
    </svg>
  );
}
