import { useEffect, useRef, useState } from 'react';
import { VERSIE } from '../version';
import { bewaarSysteem as bewaar, leesSysteem as lees } from '../kern/systeem';
import { NeuraleStem } from './NeuraleStem';
import './proef.css';

// De zeven testpunten uit tab 9 van het ontwerpdocument.

type Status = 'ok' | 'fout' | 'open';
type Uitslag = { status: Status; tekst: string };

const PAGES_HOST = 'oche-darts.github.io';
const STATUS_TEKST: Record<Status, string> = { ok: 'Geslaagd', fout: 'Lukt niet', open: 'Nog testen' };

export function Proef() {
  const [adres, setAdres] = useState<Uitslag>({ status: 'open', tekst: '' });
  const [install, setInstall] = useState<Uitslag>({ status: 'open', tekst: '' });
  const [opslag, setOpslag] = useState<Uitslag>({ status: 'open', tekst: '' });
  const [stem, setStem] = useState<Uitslag>({ status: 'open', tekst: '' });
  const [backup, setBackup] = useState<Uitslag>({ status: 'open', tekst: '' });
  const [scherm, setScherm] = useState<Uitslag>({ status: 'open', tekst: '' });
  const [offline, setOffline] = useState<Uitslag>({ status: 'open', tekst: '' });
  const [neuraal, setNeuraal] = useState<Uitslag>({
    status: 'open',
    tekst: 'Een natuurlijkere stem voor Oche. Na de eenmalige download werkt hij ook zonder internet.',
  });

  const [installVraag, setInstallVraag] = useState<BeforeInstallPromptEvent | null>(null);
  const [stemmen, setStemmen] = useState<SpeechSynthesisVoice[]>([]);
  const [stemKeuze, setStemKeuze] = useState('');
  const [map, setMap] = useState<FileSystemDirectoryHandle | null>(null);
  const wakeLock = useRef<WakeLockSentinel | null>(null);
  const [schermGevraagd, setSchermGevraagd] = useState(false);
  const [gekopieerd, setGekopieerd] = useState(false);

  // 1. Adres
  useEffect(() => {
    const host = window.location.host;
    if (host === PAGES_HOST && window.isSecureContext) {
      setAdres({ status: 'ok', tekst: `Oche opent op ${window.location.href} (beveiligd, https).` });
    } else {
      setAdres({
        status: 'open',
        tekst: `Je opent Oche nu via ${host}. Open https://${PAGES_HOST}/oche/ om dit punt te testen.`,
      });
    }
  }, []);

  // 2. Installeren
  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)');
    const bepaal = () => {
      if (standalone.matches) {
        setInstall({ status: 'ok', tekst: 'Oche draait nu als geïnstalleerde app, in een eigen venster.' });
      }
    };
    bepaal();
    if (!standalone.matches) {
      setInstall({
        status: 'open',
        tekst: 'Nog niet geïnstalleerd. Klik op Installeer Oche, of op het installeericoon rechts in de adresbalk van Chrome.',
      });
    }
    const opVraag = (e: Event) => {
      e.preventDefault();
      setInstallVraag(e as BeforeInstallPromptEvent);
    };
    const opGeinstalleerd = () =>
      setInstall({ status: 'ok', tekst: 'Oche is geïnstalleerd. Open hem nu via het icoon en kijk hier opnieuw.' });
    window.addEventListener('beforeinstallprompt', opVraag);
    window.addEventListener('appinstalled', opGeinstalleerd);
    standalone.addEventListener('change', bepaal);
    return () => {
      window.removeEventListener('beforeinstallprompt', opVraag);
      window.removeEventListener('appinstalled', opGeinstalleerd);
      standalone.removeEventListener('change', bepaal);
    };
  }, []);

  async function installeer() {
    if (!installVraag) return;
    await installVraag.prompt();
    const { outcome } = await installVraag.userChoice;
    if (outcome === 'dismissed') setInstall({ status: 'open', tekst: 'Installeren is geannuleerd.' });
    setInstallVraag(null);
  }

  // 3. Blijvende opslag
  async function controleerOpslag(vraag: boolean) {
    if (!navigator.storage?.persist) {
      setOpslag({ status: 'fout', tekst: 'Deze browser kent geen blijvende opslag.' });
      return;
    }
    const blijvend = vraag ? await navigator.storage.persist() : await navigator.storage.persisted();
    const schatting = await navigator.storage.estimate();
    const ruimte = schatting.quota ? ` Beschikbare ruimte: ongeveer ${Math.round(schatting.quota / 1e9)} GB.` : '';
    if (blijvend) {
      setOpslag({ status: 'ok', tekst: `Chrome bewaart de gegevens van Oche blijvend.${ruimte}` });
    } else {
      setOpslag({
        status: vraag ? 'fout' : 'open',
        tekst: vraag
          ? `Chrome gaf nog geen blijvende opslag. Na installeren als app lukt dit meestal wel.${ruimte}`
          : `Nog niet gevraagd.${ruimte}`,
      });
    }
  }
  useEffect(() => {
    void controleerOpslag(false);
  }, []);

  // 4. Engelse stem
  useEffect(() => {
    if (!('speechSynthesis' in window)) {
      setStem({ status: 'fout', tekst: 'Deze browser kan niet spreken.' });
      return;
    }
    const laad = () => {
      const engels = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
      setStemmen(engels);
      const lokaal = engels.filter((v) => v.localService);
      if (lokaal.length > 0) {
        setStemKeuze((k) => k || lokaal[0].voiceURI);
        setStem({
          status: 'ok',
          tekst: `${lokaal.length} Engelse stem(men) op dit apparaat, die werken zonder internet. Speel er een af om te horen of hij goed klinkt.`,
        });
      } else if (engels.length > 0) {
        setStemKeuze((k) => k || engels[0].voiceURI);
        setStem({
          status: 'fout',
          tekst: 'Er zijn alleen online Engelse stemmen. Zonder internet zwijgt de caller dan.',
        });
      } else {
        setStem({ status: 'fout', tekst: 'Er is geen Engelse stem gevonden.' });
      }
    };
    laad();
    speechSynthesis.addEventListener('voiceschanged', laad);
    return () => speechSynthesis.removeEventListener('voiceschanged', laad);
  }, []);

  function spreek() {
    const zin = new SpeechSynthesisUtterance('One hundred and eighty! Bas, you require one hundred and forty one.');
    const v = stemmen.find((s) => s.voiceURI === stemKeuze);
    if (v) {
      zin.voice = v;
      zin.lang = v.lang;
    }
    speechSynthesis.cancel();
    speechSynthesis.speak(zin);
  }

  // 5. Back-upmap
  useEffect(() => {
    if (!window.showDirectoryPicker) {
      setBackup({ status: 'fout', tekst: 'Deze browser kan geen map kiezen. Op de telefoon is dat normaal; daar komt in stap 13 een andere manier.' });
      return;
    }
    void (async () => {
      const bewaard = await lees<FileSystemDirectoryHandle>('backupmap');
      if (!bewaard) {
        setBackup({ status: 'open', tekst: 'Nog geen map gekozen.' });
        return;
      }
      setMap(bewaard);
      const toestemming = await bewaard.queryPermission({ mode: 'readwrite' });
      setBackup({
        status: toestemming === 'granted' ? 'ok' : 'open',
        tekst:
          toestemming === 'granted'
            ? `Map "${bewaard.name}" is onthouden en Oche mag er nog steeds in schrijven.`
            : `Map "${bewaard.name}" is onthouden, maar Chrome vraagt opnieuw toestemming. Klik op Schrijf testbestand.`,
      });
    })();
  }, []);

  async function schrijfTest(handle: FileSystemDirectoryHandle) {
    const toestemming = await handle.requestPermission({ mode: 'readwrite' });
    if (toestemming !== 'granted') {
      setBackup({ status: 'fout', tekst: 'Geen toestemming om in de map te schrijven.' });
      return;
    }
    const bestand = await handle.getFileHandle('oche-proef.json', { create: true });
    const schrijver = await bestand.createWritable();
    await schrijver.write(JSON.stringify({ app: 'Oche', proef: true, tijd: new Date().toISOString() }, null, 2));
    await schrijver.close();
    setBackup({
      status: 'ok',
      tekst: `Testbestand oche-proef.json staat in de map "${handle.name}". Sluit Oche, open hem opnieuw en kijk of de map onthouden is.`,
    });
  }

  async function kiesMap() {
    try {
      const handle = await window.showDirectoryPicker!({ id: 'oche-backup', mode: 'readwrite' });
      await bewaar('backupmap', handle);
      setMap(handle);
      await schrijfTest(handle);
    } catch (e) {
      if ((e as DOMException).name !== 'AbortError') {
        setBackup({ status: 'fout', tekst: `Schrijven mislukte: ${(e as Error).message}` });
      }
    }
  }

  // 6. Scherm aan
  useEffect(() => {
    if (!('wakeLock' in navigator)) {
      setScherm({ status: 'fout', tekst: 'Deze browser kan het scherm niet aan houden.' });
      return;
    }
    setScherm({ status: 'open', tekst: 'Klik op Scherm aan houden en wacht langer dan je schermbeveiliging.' });
    const terug = async () => {
      if (schermGevraagd && document.visibilityState === 'visible' && !wakeLock.current) await houdSchermAan();
    };
    document.addEventListener('visibilitychange', terug);
    return () => document.removeEventListener('visibilitychange', terug);
  }, [schermGevraagd]);

  async function houdSchermAan() {
    try {
      const slot = await navigator.wakeLock.request('screen');
      wakeLock.current = slot;
      setSchermGevraagd(true);
      setScherm({
        status: 'ok',
        tekst: 'Het scherm blijft aan zolang deze pagina openstaat. Wacht even af om het zeker te weten.',
      });
      slot.addEventListener('release', () => {
        wakeLock.current = null;
      });
    } catch (e) {
      setScherm({ status: 'fout', tekst: `Lukt niet: ${(e as Error).message}` });
    }
  }

  // 7. Offline
  useEffect(() => {
    const bepaal = () => {
      const klaar = !!navigator.serviceWorker?.controller;
      if (!navigator.onLine && klaar) {
        setOffline({ status: 'ok', tekst: 'Je hebt geen internet en Oche werkt toch.' });
      } else if (klaar) {
        setOffline({
          status: 'open',
          tekst: 'Oche is klaar voor offline gebruik. Zet nu wifi uit, sluit Oche en open hem opnieuw via het icoon.',
        });
      } else {
        setOffline({
          status: 'open',
          tekst: 'Oche wordt nog klaargezet voor offline gebruik. Herlaad de pagina één keer.',
        });
      }
    };
    bepaal();
    window.addEventListener('online', bepaal);
    window.addEventListener('offline', bepaal);
    navigator.serviceWorker?.addEventListener('controllerchange', bepaal);
    return () => {
      window.removeEventListener('online', bepaal);
      window.removeEventListener('offline', bepaal);
      navigator.serviceWorker?.removeEventListener('controllerchange', bepaal);
    };
  }, []);

  const punten: { titel: string; uitslag: Uitslag; actie?: React.ReactNode }[] = [
    { titel: 'Staat Oche online op het GitHub Pages-adres?', uitslag: adres },
    {
      titel: 'Is Oche vanaf dat adres als app te installeren?',
      uitslag: install,
      actie: installVraag && (
        <button type="button" className="knop knop-hoofd" onClick={installeer}>
          Installeer Oche
        </button>
      ),
    },
    {
      titel: 'Geeft Chrome blijvende opslag?',
      uitslag: opslag,
      actie: opslag.status !== 'ok' && (
        <button type="button" className="knop" onClick={() => controleerOpslag(true)}>
          Vraag blijvende opslag
        </button>
      ),
    },
    {
      titel: 'Is er een Engelse stem voor de caller, ook zonder internet?',
      uitslag: stem,
      actie: stemmen.length > 0 && (
        <span className="proef-rij">
          <label className="verborgen" htmlFor="stem">
            Kies een stem
          </label>
          <select id="stem" className="knop" value={stemKeuze} onChange={(e) => setStemKeuze(e.target.value)}>
            {stemmen.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang}){v.localService ? ' · offline' : ' · online'}
              </option>
            ))}
          </select>
          <button type="button" className="knop" onClick={spreek}>
            Speel af
          </button>
        </span>
      ),
    },
    {
      titel: 'Werkt de back-up naar een gekozen map?',
      uitslag: backup,
      actie: window.showDirectoryPicker && (
        <span className="proef-rij">
          <button type="button" className="knop" onClick={kiesMap}>
            {map ? 'Kies andere map' : 'Kies back-upmap'}
          </button>
          {map && (
            <button type="button" className="knop" onClick={() => schrijfTest(map)}>
              Schrijf testbestand
            </button>
          )}
        </span>
      ),
    },
    {
      titel: 'Blijft het scherm aan tijdens een spel?',
      uitslag: scherm,
      actie: 'wakeLock' in navigator && scherm.status !== 'ok' && (
        <button type="button" className="knop" onClick={houdSchermAan}>
          Scherm aan houden
        </button>
      ),
    },
    { titel: 'Opent de geïnstalleerde app ook zonder internet?', uitslag: offline },
    {
      titel: 'Extra: klinkt de neurale stem goed, en snel genoeg?',
      uitslag: neuraal,
      actie: <NeuraleStem onUitslag={(tekst, gelukt) => setNeuraal({ status: gelukt ? 'ok' : 'fout', tekst })} />,
    },
  ];

  async function kopieer() {
    const regels = [
      `Oche apparaatcontrole · ${VERSIE} · ${new Date().toLocaleString('nl-NL')}`,
      `Apparaat: ${navigator.userAgent}`,
      ...punten.map((p, i) => `${i + 1}. ${p.titel} ${STATUS_TEKST[p.uitslag.status]}. ${p.uitslag.tekst}`),
    ];
    await navigator.clipboard.writeText(regels.join('\n'));
    setGekopieerd(true);
  }

  return (
    <main className="proef">
      <a className="proef-terug" href="#/instellingen">
        ← Terug naar instellingen
      </a>
      <h1 className="kop proef-titel">Apparaat controleren</h1>
      <p className="proef-uitleg">
        Loop de punten langs op de laptop waarmee je aan het bord speelt. Sommige punten test je pas nadat Oche
        geïnstalleerd is. Klik onderaan op Kopieer resultaat en plak dat in de chat met Claude.
      </p>
      <ol className="proef-lijst">
        {punten.map((p, i) => (
          <li key={i} className="proef-punt">
            <div className="proef-kop">
              <span className="cijfer proef-nummer">{i + 1}</span>
              <h2 className="proef-vraag">{p.titel}</h2>
              <span className={`proef-status proef-${p.uitslag.status}`}>{STATUS_TEKST[p.uitslag.status]}</span>
            </div>
            <p className="proef-tekst">{p.uitslag.tekst}</p>
            {p.actie && <div className="proef-actie">{p.actie}</div>}
          </li>
        ))}
      </ol>
      <div className="proef-rij">
        <button type="button" className="knop knop-hoofd" onClick={kopieer}>
          Kopieer resultaat
        </button>
        {gekopieerd && <span className="proef-tekst">Gekopieerd. Plak het in de chat met Claude.</span>}
      </div>
      <p className="proef-versie">{VERSIE}</p>
    </main>
  );
}
