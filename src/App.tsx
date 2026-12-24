import { useCallback, useEffect, useState } from 'react';
import { bijOpstarten } from './kern/backupDienst';
import { maakSchermafbeelding, startActielog, noteerActie } from './kern/meldingen';
import { ruimOudeMeldingenOp } from './kern/meldingen';
import { db, modus, startOpslag } from './kern/systeem';
import { maakTestgegevens } from './kern/testdata';
import { laadVoorkeuren } from './kern/voorkeuren';
import { Proef } from './proef/Proef';
import { Instellingen } from './screens/instellingen/Instellingen';
import { Meldingen } from './screens/Meldingen';
import { Nieuw } from './screens/nieuw/Nieuw';
import { BullOff } from './screens/BullOff';
import { KaartKeuze } from './screens/KaartKeuze';
import { Profiel } from './screens/Profiel';
import { Sessie } from './screens/Sessie';
import { Spel } from './screens/Spel';
import { Spelers } from './screens/spelers/Spelers';
import { Start } from './screens/Start';
import { BugMelder } from './ui/BugMelder';
import { UpdateMelding } from './ui/UpdateMelding';

function huidigeRoute() {
  return window.location.hash.replace(/^#\/?/, '') || 'start';
}

async function opstarten() {
  await startOpslag();
  await ruimOudeMeldingenOp();
  if (modus() === 'test' && (await db().spelers.count()) === 0) await maakTestgegevens(db());
  // v.1.02.002: testspeler Test Tim heet voortaan Test Din.
  if (modus() === 'test') await db().spelers.where('naam').equals('Test Tim').modify({ naam: 'Test Din' });
  // Vraag Chrome de gegevens blijvend te bewaren (tab 8).
  await navigator.storage?.persist?.();
  await laadVoorkeuren();
  startActielog();
  await bijOpstarten();
}

export function App() {
  const [klaar, setKlaar] = useState(false);
  const [fout, setFout] = useState('');
  const [route, setRoute] = useState(huidigeRoute);
  const [bug, setBug] = useState<{ schermafbeelding?: string; scherm: string } | null>(null);
  const [bevestiging, setBevestiging] = useState('');

  useEffect(() => {
    opstarten()
      .then(() => setKlaar(true))
      .catch((e: Error) => setFout(e.message));
    const opWijziging = () => setRoute(huidigeRoute());
    window.addEventListener('hashchange', opWijziging);
    return () => window.removeEventListener('hashchange', opWijziging);
  }, []);

  const meldBug = useCallback(async () => {
    if (bug) return;
    noteerActie('bugmelder geopend');
    const schermafbeelding = await maakSchermafbeelding();
    setBug({ schermafbeelding, scherm: huidigeRoute() });
  }, [bug]);

  useEffect(() => {
    const opToets = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        void meldBug();
      }
    };
    window.addEventListener('keydown', opToets);
    return () => window.removeEventListener('keydown', opToets);
  }, [meldBug]);

  if (fout) {
    return (
      <main className="pagina">
        <h1 className="kop">Oche kon niet starten</h1>
        <p>{fout}</p>
      </main>
    );
  }
  if (!klaar) return null;

  return (
    <>
      <UpdateMelding />
      {route === 'instellingen' || route.startsWith('instellingen/') ? (
        <Instellingen meldBug={meldBug} groep={route.split('/')[1]} />
      ) : route === 'meldingen' ? (
        <Meldingen meldBug={meldBug} />
      ) : route === 'apparaat' ? (
        <Proef />
      ) : route === 'spelers' || route.startsWith('spelers/') ? (
        <Spelers deel={route.split('/')[1]} />
      ) : route === 'nieuw' || route.startsWith('nieuw/') ? (
        <Nieuw stap={route.split('/')[1]} />
      ) : route.startsWith('bulloff/') ? (
        <BullOff key={route} id={route.slice(8)} />
      ) : route.startsWith('profiel/') ? (
        <Profiel key={route} id={route.slice(8)} />
      ) : route.startsWith('kaart/') ? (
        <KaartKeuze key={route} id={route.split('/')[1]} plekStart={route.split('/')[2] === undefined ? undefined : Number(route.split('/')[2])} />
      ) : route.startsWith('sessie/') ? (
        <Sessie key={route} id={route.slice(7)} />
      ) : route.startsWith('spel/') ? (
        <Spel key={route} id={route.slice(5)} />
      ) : (
        <Start meldBug={meldBug} />
      )}
      {bug && (
        <BugMelder
          {...bug}
          sluit={(gelukt) => {
            setBug(null);
            if (gelukt) {
              setBevestiging('Melding opgeslagen. Je vindt hem onder Mijn meldingen.');
              setTimeout(() => setBevestiging(''), 4000);
            }
          }}
        />
      )}
      {bevestiging && (
        <p className="toast" role="status">
          {bevestiging}
        </p>
      )}
    </>
  );
}
