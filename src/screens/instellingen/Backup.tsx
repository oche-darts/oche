import { useEffect, useRef, useState } from 'react';
import { backupNaarMap, controleerBestand, handmatigeBackup, kiesMap, staMapToe, terugzetten, volgStatus, type BackupStatus } from '../../kern/backupDienst';
import type { Controle } from '../../kern/backup';
import { voerOpruimenUit, telOpruimen, type Opruimactie, type Opruimtelling } from '../../kern/opruimen';
import { bewaarVoorkeuren, luisterNaarVoorkeuren, voorkeuren, type Voorkeuren } from '../../kern/voorkeuren';
import { db, modus } from '../../kern/systeem';
import type { BackupLogRegel } from '../../kern/typen';
import { IcoMap } from '../../ui/iconen';
import { Rij, Schakelaar } from './Rij';

// Back-up en opruimen (ontwerp Instellingenscherm 2): back-ups maken, terugzetten en opruimen.

const SOORT: Record<BackupLogRegel['soort'], string> = {
  automatisch: 'Automatisch',
  handmatig: 'Handmatig',
  'voor-terugzetten': 'Voor terugzetten',
  'nieuwe-versie': 'Nieuwe versie',
};

const datumTijd = (iso?: string) => (iso ? new Date(iso).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–');

const OPRUIM_TEKST: Record<Opruimactie, { knop: string; vraag: string }> = {
  wedstrijden: { knop: 'Wedstrijden verwijderen', vraag: 'Alle wedstrijden, legs en beurten worden verwijderd. Spelers en instellingen blijven.' },
  gasten: { knop: 'Gasten opruimen', vraag: 'Alle wedstrijden waarin een gast meespeelde worden verwijderd. Gasten hebben geen profiel, dus hun spel is anders niet meer te vinden.' },
  cache: { knop: 'Cache legen', vraag: 'Berekende cijfers worden gewist en opnieuw berekend. Er gaat geen spel verloren.' },
};

export function Backup() {
  const [s, setS] = useState<BackupStatus | null>(null);
  const [log, setLog] = useState<BackupLogRegel[]>([]);
  const [v, setV] = useState<Voorkeuren>(voorkeuren());
  const [bericht, setBericht] = useState('');
  const [controle, setControle] = useState<Controle | null>(null);
  const [bezig, setBezig] = useState(false);
  const [opruim, setOpruim] = useState<{ actie: Opruimactie; telling: Opruimtelling } | null>(null);
  const bestandVeld = useRef<HTMLInputElement>(null);

  async function laadLog() {
    setLog(await db().backuplog.orderBy('tijdstip').reverse().limit(3).toArray());
  }
  useEffect(() => {
    const stop = volgStatus((st) => {
      setS(st);
      void laadLog();
    });
    const stop2 = luisterNaarVoorkeuren(setV);
    return () => {
      stop();
      stop2();
    };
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

  async function vraagOpruimen(actie: Opruimactie) {
    setOpruim({ actie, telling: await telOpruimen(actie) });
  }

  /** Eerst een back-up, dan pas opruimen; lukt de back-up niet, dan gebeurt er niets. */
  async function ruimOp(actie: Opruimactie) {
    await doe(async () => {
      if (actie !== 'cache') {
        const gelukt = s?.map === 'toegestaan' ? await backupNaarMap('handmatig') : (await handmatigeBackup()) !== null;
        if (!gelukt) return 'Opruimen is gestopt: er is geen back-up gemaakt.';
      }
      await voerOpruimenUit(actie);
      setOpruim(null);
      return `${OPRUIM_TEKST[actie].knop}: klaar.`;
    });
  }

  const laatste = log.find((r) => r.gelukt);
  return (
    <>
      <p className="inst-uitleg">Alle gegevens staan op dit apparaat. Een back-up is de enige kopie buiten Chrome.</p>
      {bericht && (
        <p className="balk balk-blauw" role="status">
          {bericht}
        </p>
      )}
      <div className="inst-map">
        <IcoMap />
        <div>
          <b>{s?.mapNaam ? `Map: ${s.mapNaam}` : s?.map === 'niet-ondersteund' ? 'Geen map op dit apparaat' : 'Nog geen map gekozen'}</b>
          <br />
          <span className="gedempt">
            Laatste back-up: {laatste ? `${datumTijd(laatste.tijdstip)} · gelukt (${Math.max(1, Math.round(laatste.grootte / 1024))} kB)` : 'nog geen'}
          </span>
        </div>
      </div>
      <div className="rij inst-knoppen">
        {s?.map === 'vraag' && (
          <button type="button" className="ok ok-hoofd-vlak" onClick={() => doe(staMapToe)}>
            Back-upmap toestaan
          </button>
        )}
        <button
          type="button"
          className="ok ok-hoofd-vlak"
          disabled={bezig}
          onClick={() =>
            doe(async () => {
              if (s?.map === 'toegestaan') return (await backupNaarMap('handmatig')) ? 'Back-up staat in je back-upmap.' : 'De back-up is mislukt.';
              const naam = await handmatigeBackup();
              return naam ? `Back-up opgeslagen als ${naam}.` : undefined;
            })
          }
        >
          Nu back-up maken
        </button>
        {s && s.map !== 'niet-ondersteund' && (
          <button type="button" className="ok" disabled={bezig} onClick={() => doe(kiesMap)}>
            {s.map === 'geen' ? 'Kies back-upmap' : 'Andere map kiezen'}
          </button>
        )}
        <button type="button" className="ok" disabled={bezig} onClick={() => bestandVeld.current?.click()}>
          Back-up terugzetten
        </button>
        <input ref={bestandVeld} type="file" accept=".json,application/json" hidden onChange={kiesBestand} />
      </div>

      {controle && !controle.geldig && <p className="balk balk-rood">{controle.fout}</p>}
      {controle?.geldig && controle.samenvatting && (
        <div className="balk balk-amber">
          <div>
            <p>
              <strong>Deze back-up terugzetten?</strong> Hij is gemaakt op {datumTijd(controle.samenvatting.datum)} en bevat {controle.samenvatting.spelers} spelers, {controle.samenvatting.wedstrijden} wedstrijden en {controle.samenvatting.legs} legs.
              {controle.samenvatting.testgegevens && ' Let op: dit zijn testgegevens.'}
            </p>
            <p className="gedempt">Al je huidige {modus() === 'test' ? 'testgegevens' : 'gegevens'} worden vervangen. Oche maakt eerst een back-up van de huidige stand.</p>
          </div>
          <div className="rij">
            <button
              type="button"
              className="ok ok-hoofd-vlak"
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
            <button type="button" className="ok" onClick={() => setControle(null)}>
              Annuleren
            </button>
          </div>
        </div>
      )}

      <Rij titel="Automatisch na elke sessie" uitleg="Na de laatste wedstrijd van de avond en bij het sluiten van de app (alleen met een gekozen map).">
        <Schakelaar aan={v.backupAuto} zet={(backupAuto) => void bewaarVoorkeuren({ backupAuto })} label="Automatisch na elke sessie" />
      </Rij>
      <Rij titel="Herinnering na 7 dagen" uitleg="Een melding op het startscherm als er een week geen back-up is gemaakt.">
        <Schakelaar aan={v.backupHerinnering} zet={(backupHerinnering) => void bewaarVoorkeuren({ backupHerinnering })} label="Herinnering na 7 dagen" />
      </Rij>

      <h3 className="kop inst-tussenkop">Recente back-ups</h3>
      {log.length === 0 ? (
        <p className="gedempt">Nog geen back-ups.</p>
      ) : (
        <table className="inst-tabel">
          <tbody>
            {log.map((r) => (
              <tr key={r.id}>
                <td>{datumTijd(r.tijdstip)}</td>
                <td>{SOORT[r.soort]}</td>
                <td className="inst-bestand">{r.bestandsnaam}</td>
                <td className={r.gelukt ? 'inst-gelukt' : 'inst-mislukt'}>{r.gelukt ? 'Gelukt' : `Mislukt: ${r.fout}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3 className="kop inst-tussenkop">Opruimen</h3>
      <p className="gedempt">Oche maakt eerst een back-up en vraagt om bevestiging.</p>
      <div className="rij inst-knoppen">
        <button type="button" className="ok ok-rood" disabled={bezig} onClick={() => void vraagOpruimen('wedstrijden')}>
          Wedstrijden verwijderen
        </button>
        <button type="button" className="ok ok-rood" disabled={bezig} onClick={() => void vraagOpruimen('gasten')}>
          Gasten opruimen
        </button>
        <button type="button" className="ok" disabled={bezig} onClick={() => void vraagOpruimen('cache')}>
          Cache legen
        </button>
      </div>
      {opruim && (
        <div className="balk balk-rood" role="alertdialog" aria-label="Opruimen bevestigen">
          <div>
            <p>
              <strong>{OPRUIM_TEKST[opruim.actie].knop}?</strong> {OPRUIM_TEKST[opruim.actie].vraag}
            </p>
            <p className="gedempt">
              {opruim.actie === 'cache'
                ? `${opruim.telling.beurten} regels in de cache.`
                : `Dit betreft ${opruim.telling.wedstrijden} wedstrijden, ${opruim.telling.legs} legs en ${opruim.telling.beurten} beurten. Dit kan niet ongedaan worden gemaakt, behalve met de back-up die Oche eerst maakt.`}
            </p>
          </div>
          <div className="rij">
            <button type="button" className="ok ok-gevaar-vol" disabled={bezig || (opruim.actie !== 'cache' && opruim.telling.wedstrijden === 0)} onClick={() => void ruimOp(opruim.actie)}>
              Ja, opruimen
            </button>
            <button type="button" className="ok" onClick={() => setOpruim(null)}>
              Annuleren
            </button>
          </div>
        </div>
      )}
    </>
  );
}
