// Kleine hulp om de gekozen back-upmap te onthouden tussen twee starts.
// Dit is alleen voor de proef; de echte opslag komt in stap 1.

const DB = 'oche-proef';
const STORE = 'instellingen';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function bewaar(sleutel: string, waarde: unknown) {
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(waarde, sleutel);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function lees<T>(sleutel: string): Promise<T | undefined> {
  const db = await open();
  const waarde = await new Promise<T | undefined>((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(sleutel);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return waarde;
}
