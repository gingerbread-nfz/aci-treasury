// IndexedDB storage. "records", "events" and "settings" will sync later;
// "local" (the PIN) stays on this device only.
const NAME = 'aci-treasury';
const VERSION = 1;
let db;

export function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(NAME, VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      d.createObjectStore('records', { keyPath: 'id' });
      d.createObjectStore('events', { keyPath: 'id' });
      d.createObjectStore('settings');
      d.createObjectStore('local');
    };
    req.onsuccess = () => {
      db = req.result;
      db.onversionchange = () => { db.close(); location.reload(); };
      resolve();
    };
    req.onerror = () => reject(req.error);
  });
}

function run(store, mode, action) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = action(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const getAll = store => run(store, 'readonly', s => s.getAll());
export const get = (store, key) => run(store, 'readonly', s => s.get(key));

export async function put(store, value, key) {
  await run(store, 'readwrite', s => s.put(value, key));
  if (store !== 'local') dispatchEvent(new Event('data-changed'));
}

// Several reads and writes that succeed or fail together. Does not signal a change.
export function transaction(stores, action) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
    action(tx);
  });
}
