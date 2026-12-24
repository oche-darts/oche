import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { OCHE_SVG, type Uitdrukking } from './uitdrukkingen';
import './oche.css';

const NAMEN: Record<Uitdrukking, string> = {
  blij: 'blij', juichend: 'juichend', extatisch: 'extatisch', focus: 'geconcentreerd', aanmoedigend: 'aanmoedigend',
  trots: 'trots', verbaasd: 'verbaasd', nadenkend: 'nadenkend', slaperig: 'slaperig', feestelijk: 'feestelijk',
};

// Uitdrukkingen waarbij Oche een huppeltje maakt (tab 11, Kleine bewegingen: stuiteren).
const HUPPELT: Uitdrukking[] = ['blij', 'juichend', 'extatisch'];

interface Props {
  uitdrukking?: Uitdrukking;
  /** Maakt Oche's kuif wiebelen en laat hem huppelen bij een vrolijke uitdrukking; nieuwe waarde = opnieuw. */
  beweeg?: number;
  className?: string;
}

/**
 * Oche, het perzikvogeltje: een eenvoudige tekening (SVG) die op elke grootte scherp blijft.
 * Hij ademt (elke 3 s), knippert (om de 4 tot 8 s) en wiebelt met zijn kuif als hij beweegt.
 * Bij "Minder beweging" (class op de pagina) blijven alleen ademen en knipperen over.
 */
export function Oche({ uitdrukking = 'blij', beweeg, className = '' }: Props) {
  const [knipper, setKnipper] = useState(0);
  // Elke tekening heeft eigen id's voor zijn kleurverlopen; anders pakt een verborgen kopie op de pagina ze over.
  const uniek = 'o' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const tekening = useMemo(() => OCHE_SVG[uitdrukking].split(`x${uitdrukking}`).join(`${uniek}${uitdrukking}`), [uitdrukking, uniek]);
  const tijd = useRef<number | undefined>(undefined);

  useEffect(() => {
    const plan = () => {
      tijd.current = window.setTimeout(() => {
        setKnipper((k) => k + 1);
        plan();
      }, 4000 + Math.random() * 4000);
    };
    plan();
    return () => window.clearTimeout(tijd.current);
  }, []);

  const huppel = HUPPELT.includes(uitdrukking) && beweeg !== undefined;
  return (
    <svg
      key={beweeg}
      className={`oche-figuur ${beweeg !== undefined ? 'oche-beweegt' : ''} ${huppel ? 'oche-huppelt' : ''} ${className}`}
      viewBox="0 0 200 200"
      role="img"
      aria-label={`Oche, ${NAMEN[uitdrukking]}`}
      data-knipper={knipper}
      dangerouslySetInnerHTML={{ __html: tekening }}
    />
  );
}
