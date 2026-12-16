import { useRegisterSW } from 'virtual:pwa-register/react';
import { backupAlsGewijzigd } from '../kern/backupDienst';

/** Meldt een nieuwe versie; één klik laadt hem (tab 10, stap 1). */
export function UpdateMelding() {
  const {
    needRefresh: [nieuw],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registratie) {
      // Kijk elk uur of er een nieuwe versie is, zolang Oche openstaat.
      if (registratie) setInterval(() => void registratie.update(), 60 * 60 * 1000);
    },
  });
  if (!nieuw) return null;
  return (
    <div className="update balk balk-blauw" role="status">
      <p>Er is een nieuwe versie van Oche.</p>
      <button
        type="button"
        className="knop knop-hoofd"
        onClick={async () => {
          await backupAlsGewijzigd();
          await updateServiceWorker(true);
        }}
      >
        Nu bijwerken
      </button>
    </div>
  );
}
