import { useEffect, useRef, useState } from 'react';
import {
  backupNaarMap, controleerBestand, handmatigeBackup, kiesMap, staMapToe, terugzetten, volgStatus,
  type BackupStatus,
} from '../kern/backupDienst';
import type { Controle } from '../kern/backup';
import { db, modus, wisselModus } from '../kern/systeem';
import { maakTestgegevens } from '../kern/testdata';
import type { BackupLogRegel } from '../kern/typen';
import { VERSIE } from '../version';
import { CallerInstellingen } from './CallerInstellingen';
import { WIJZIGINGSLOG } from '../wijzigingslog';
import '../ui/pagina.css';

const SOORT: Record<BackupLogRegel['soort'], string> = {
  automatisch: 'Automatisch',
  handmatig: 'Handmatig',
  'voor-terugzetten': 'Voor terugzetten',
  'nieuwe-versie': 'Nieuwe versie',
};

function datumTijd(iso?: string) {
  return iso ? new Date(iso).toLocaleString('nl-NL', { dateStyle: 'medium', timeStyle: 'short' }) : '–';
}

export function Instellingen() {
  const [status, setStatus] = useState<BackupStatus | null>(null);
  const [log, setLog] = useState<BackupLogRegel[]>([]);
  const [bericht, setBericht] = useState('');
  const [controle, setControle] = useState<Controle | null>(null);
  const [bezig, setBezig] = useState(false);
  const [blijvend, setBlijvend] = useState<boolean | null>(null);
  const bestandVeld = useRef<HTMLInputElement>(null);

  async function laadLog() {
    setLog(await db().backuplog.orderBy('tijdstip').reverse().limit(10).toArray());
  }

  useEffect(() => {
    const stop = volgStatus((s) => {
      setStatus(s);
      void laadLog();
    });
    void navigator.storage?.persisted?.().then(setBlijvend);
    return stop;
  }, []);

  async function doe(actie: () => Promise<string | void>) {
    setBezig(true);
    setBericht('');
    try {
      const uit = await actie();
      if (uit) setBericht(uit);
    } catch (e) {
      if ((e as DOMException).name !== 'AbortError') setBericht(`Dat lukte niet: ${(e as Error).message}`);
    } finally {
      setBezig(false);
    }
  }

  async function kiesBestand(e: React.ChangeEvent<HTMLInputElement>) {
    const bestand = e.target.files?.[0];
    e.target.value = '';
    if (bestand) setControle(await controleerBestand(bestand));
  }

  async function wissel() {
    await wisselModus(modus() === 'test' ? 'echt' : 'test');
    window.location.reload();
  }

  const s = status;
  return (
    <main className="pagina">
      <a className="pagina-terug" href="#/">
        ← Terug naar start
      </a>
      <h1 className="kop pagina-titel">Instellingen</h1>
      {bericht && (
        <p className="balk balk-blauw" role="status">
          {bericht}
        </p>
      )}

      <CallerInstellingen />

      <section className="blok" aria-labelledby="kop-backup">
        <h2 id="kop-backup" className="kop">
          Back-ups
        </h2>
        {s?.map === 'niet-ondersteund' && (
          <p className="gedempt">Op dit apparaat kan Oche geen map kiezen. Gebruik Back-up opslaan.</p>
        )}
        {s?.map === 'geen' && <p>Kies een map. Oche zet daar na elke sessie automatisch een back-up in.</p>}
        {(s?.map === 'toegestaan' || s?.map === 'vraag') && (
          <p>
            {s.mapNaam ? <>Automatische back-ups gaan naar de map <strong>{s.mapNaam}</strong>.</> : 'Automatische back-ups gaan naar de gekozen map.'}{' '}
            {s.map === 'vraag' && 'Chrome vraagt opnieuw toestemming.'}
          </p>
        )}
        <p className="gedempt">Laatste geslaagde back-up: {datumTijd(s?.laatsteGeslaagd)}</p>
        <div className="rij">
          {s?.map === 'vraag' && (
            <button type="button" className="knop knop-hoofd" onClick={() => doe(staMapToe)}>
              Back-upmap toestaan
            </button>
          )}
          {s && s.map !== 'niet-ondersteund' && (
            <button type="button" className="knop" disabled={bezig} onClick={() => doe(kiesMap)}>
              {s.map === 'geen' ? 'Kies back-upmap' : 'Andere map kiezen'}
            </button>
          )}
          {s?.map === 'toegestaan' && (
            <button
              type="button"
              className="knop"
              disabled={bezig}
              onClick={() =>
                doe(async () =>
                  (await backupNaarMap('handmatig')) ? 'Back-up staat in je back-upmap.' : 'De back-up is mislukt.',
                )
              }
            >
              Nu back-up maken
            </button>
          )}
          <button
            type="button"
            className="knop"
            disabled={bezig}
            onClick={() =>
              doe(async () => {
                const naam = await handmatigeBackup();
                return naam ? `Back-up opgeslagen als ${naam}.` : undefined;
              })
            }
          >
            Back-up opslaan als…
          </button>
          <button type="button" className="knop" disabled={bezig} onClick={() => bestandVeld.current?.click()}>
            Back-up terugzetten
          </button>
          <input ref={bestandVeld} type="file" accept=".json,application/json" hidden onChange={kiesBestand} />
        </div>

        {controle && !controle.geldig && <p className="balk balk-rood">{controle.fout}</p>}
        {controle?.geldig && controle.samenvatting && (
          <div className="balk balk-amber">
            <div>
              <p>
                <strong>Deze back-up terugzetten?</strong> Hij is gemaakt op {datumTijd(controle.samenvatting.datum)} en
                bevat {controle.samenvatting.spelers} spelers, {controle.samenvatting.wedstrijden} wedstrijden en{' '}
                {controle.samenvatting.legs} legs.
                {controle.samenvatting.testgegevens && ' Let op: dit zijn testgegevens.'}
              </p>
              <p className="gedempt">
                Al je huidige {modus() === 'test' ? 'testgegevens' : 'gegevens'} worden vervangen. Oche maakt eerst een
                back-up van de huidige stand.
              </p>
            </div>
            <div className="rij">
              <button
                type="button"
                className="knop knop-hoofd"
                disabled={bezig}
                onClick={() =>
                  doe(async () => {
                    await terugzetten(controle);
                    setControle(null);
                    return 'De back-up is teruggezet.';
                  })
                }
              >
                Terugzetten
              </button>
              <button type="button" className="knop" onClick={() => setControle(null)}>
                Annuleren
              </button>
            </div>
          </div>
        )}

        {log.length > 0 && (
          <div className="schuif">
            <table className="tabel">
              <caption className="verborgen">Laatste back-ups</caption>
              <thead>
                <tr>
                  <th>Wanneer</th>
                  <th>Soort</th>
                  <th>Bestand</th>
                  <th>Uitkomst</th>
                </tr>
              </thead>
              <tbody>
                {log.map((r) => (
                  <tr key={r.id}>
                    <td>{datumTijd(r.tijdstip)}</td>
                    <td>{SOORT[r.soort]}</td>
                    <td>{r.bestandsnaam}</td>
                    <td>{r.gelukt ? `Gelukt (${Math.max(1, Math.round(r.grootte / 1024))} kB)` : `Mislukt: ${r.fout}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="blok" aria-labelledby="kop-test">
        <h2 id="kop-test" className="kop">
          Testmodus
        </h2>
        <p>
          {modus() === 'test'
            ? 'De testmodus staat aan. Je werkt in een aparte testdatabase met Test Bas en Test Din.'
            : 'In de testmodus werk je in een aparte database met Test Bas, Test Din en 500 kant-en-klare legs. Je echte gegevens blijven onaangeroerd.'}
        </p>
        <div className="rij">
          <button type="button" className="knop" onClick={wissel}>
            {modus() === 'test' ? 'Testmodus uitzetten' : 'Testmodus aanzetten'}
          </button>
          {modus() === 'test' && (
            <button
              type="button"
              className="knop"
              disabled={bezig}
              onClick={() =>
                doe(async () => {
                  const u = await maakTestgegevens(db());
                  return `Testgegevens opnieuw gemaakt: ${u.wedstrijden} wedstrijden, ${u.legs} legs.`;
                })
              }
            >
              Testgegevens opnieuw maken
            </button>
          )}
        </div>
      </section>

      <section className="blok" aria-labelledby="kop-apparaat">
        <h2 id="kop-apparaat" className="kop">
          Apparaat
        </h2>
        <p>
          Blijvende opslag:{' '}
          {blijvend === null ? 'onbekend' : blijvend ? 'ja, Chrome ruimt je gegevens niet zelf op' : 'nog niet toegekend'}
          .
        </p>
        <div className="rij">
          <a className="knop" href="#/apparaat">
            Apparaat controleren
          </a>
        </div>
      </section>

      <section className="blok" aria-labelledby="kop-versie">
        <h2 id="kop-versie" className="kop">
          Over Oche
        </h2>
        <p>
          Versie <strong>{VERSIE}</strong>
        </p>
        {WIJZIGINGSLOG.map((v) => (
          <details key={v.versie} open={v.versie === VERSIE}>
            <summary>
              {v.versie} · {new Date(v.datum).toLocaleDateString('nl-NL', { dateStyle: 'long' })}
            </summary>
            {(['nieuw', 'verbeterd', 'opgelost'] as const).map(
              (k) =>
                v[k].length > 0 && (
                  <div key={k}>
                    <p className="kop gedempt">{k === 'nieuw' ? 'Nieuw' : k === 'verbeterd' ? 'Verbeterd' : 'Opgelost'}</p>
                    <ul className="lijst">
                      {v[k].map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                ),
            )}
          </details>
        ))}
      </section>
    </main>
  );
}
