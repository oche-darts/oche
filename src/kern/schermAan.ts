import { useEffect } from 'react';

/**
 * Houdt het scherm aan zolang `actief` waar is (Screen Wake Lock API).
 * Doet niets in browsers die dit niet kennen. Na een tabwissel wordt de blokkade opnieuw gevraagd,
 * want de browser geeft hem dan vanzelf vrij.
 */
export function useSchermAan(actief: boolean) {
  useEffect(() => {
    if (!actief || !('wakeLock' in navigator)) return;
    let slot: WakeLockSentinel | null = null;
    let weg = false;

    const vraag = async () => {
      if (weg || slot || document.visibilityState !== 'visible') return;
      try {
        const nieuw = await navigator.wakeLock.request('screen');
        if (weg) {
          void nieuw.release();
          return;
        }
        slot = nieuw;
        nieuw.addEventListener('release', () => {
          if (slot === nieuw) slot = null;
        });
      } catch {
        // Geweigerd (bijvoorbeeld bij weinig batterij): dan dimt het scherm gewoon zoals altijd.
      }
    };

    void vraag();
    document.addEventListener('visibilitychange', vraag);
    return () => {
      weg = true;
      document.removeEventListener('visibilitychange', vraag);
      void slot?.release();
      slot = null;
    };
  }, [actief]);
}
