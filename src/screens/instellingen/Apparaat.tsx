import { useEffect, useState } from 'react';
import { db, modus, wisselModus } from '../../kern/systeem';
import { maakTestgegevens } from '../../kern/testdata';

// Apparaat en test (ontwerp Instellingenscherm, groep 5): opslag en testmodus.
export function ApparaatEnTest() {
  const [blijvend, setBlijvend] = useState<boolean | null>(null);
  const [bericht, setBericht] = useState('');
  const [bezig, setBezig] = useState(false);
  useEffect(() => {
    void navigator.storage?.persisted?.().then(setBlijvend);
  }, []);
  return (
    <>
      <p className="inst-uitleg">Opslag op dit apparaat en de testmodus.</p>
      {bericht && <p className="balk balk-blauw" role="status">{bericht}</p>}
      <div className="inst-rij">
        <p className="inst-rijkop"><b>Opslag</b></p>
        <p className="gedempt">Blijvende opslag: {blijvend === null ? 'onbekend' : blijvend ? 'ja, Chrome ruimt je gegevens niet zelf op' : 'nog niet toegekend'}.</p>
        <span className="rij">
          <a className="ok" href="#/apparaat">Apparaat controleren</a>
        </span>
      </div>
      <div className="inst-rij">
        <p className="inst-rijkop"><b>Testmodus</b></p>
        <p className="gedempt">
          {modus() === 'test'
            ? 'De testmodus staat aan. Je werkt in een aparte testdatabase met Test Bas en Test Din.'
            : 'In de testmodus werk je in een aparte database met Test Bas, Test Din en 500 kant-en-klare legs. Je echte gegevens blijven onaangeroerd.'}
        </p>
        <span className="rij">
          <button
            type="button"
            className="ok"
            onClick={async () => {
              await wisselModus(modus() === 'test' ? 'echt' : 'test');
              window.location.reload();
            }}
          >
            {modus() === 'test' ? 'Testmodus uitzetten' : 'Testmodus aanzetten'}
          </button>
          {modus() === 'test' && (
            <button
              type="button"
              className="ok"
              disabled={bezig}
              onClick={async () => {
                setBezig(true);
                const u = await maakTestgegevens(db());
                setBericht(`Testgegevens opnieuw gemaakt: ${u.wedstrijden} wedstrijden, ${u.legs} legs.`);
                setBezig(false);
              }}
            >
              Testgegevens opnieuw maken
            </button>
          )}
        </span>
      </div>
    </>
  );
}
