import { useEffect, useState } from 'react';
import { bewaarVoorkeuren, luisterNaarVoorkeuren, minderBeweging, voorkeuren, type Voorkeuren } from '../../kern/voorkeuren';
import { Keuze, Rij, Schakelaar } from './Rij';

// Spel en weergave (ontwerp Instellingenscherm 3): wat je tijdens het spel hoort, ziet en voelt.
// "Tempo van de bot" komt met de bot (stap 10) en staat hier nog niet.
export function SpelEnWeergave() {
  const [v, setV] = useState<Voorkeuren>(voorkeuren());
  useEffect(() => luisterNaarVoorkeuren(setV), []);
  const kies = (w: Partial<Voorkeuren>) => void bewaarVoorkeuren(w);
  return (
    <>
      <p className="inst-uitleg">Wat je tijdens het spel hoort, ziet en voelt.</p>
      <Rij titel="Hulpregel bij het invoervak" uitleg={'De kleine regel "Numpad + Enter · ? = sneltoetsen" onder het invoervak.'}>
        <Schakelaar aan={v.hulpregel} zet={(hulpregel) => kies({ hulpregel })} label="Hulpregel bij het invoervak" />
      </Rij>
      <Rij titel="Thema" uitleg="Alle schermen zijn donker; een lichter thema is nog niet ontworpen." onder={<Keuze label="Thema" opties={[{ id: 'donker', naam: 'Donker' }]} waarde="donker" zet={() => undefined} />} />
      <Rij titel="Minder beweging" uitleg="Alleen vervagen; Oche blijft alleen ademen en knipperen.">
        <Schakelaar aan={minderBeweging(v)} zet={(minderBeweging) => kies({ minderBeweging })} label="Minder beweging" />
      </Rij>
      <Rij titel="Leuke animaties" uitleg="Oche huppelt bij een hoge score en het Podium schuift in beeld.">
        <Schakelaar aan={v.leukeAnimaties} zet={(leukeAnimaties) => kies({ leukeAnimaties })} label="Leuke animaties" />
      </Rij>
    </>
  );
}
