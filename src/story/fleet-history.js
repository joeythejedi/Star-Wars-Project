// The live fleet stays in localStorage. Keep older revisions outside its quota.
let opening;
async function revisions(owner, entry) {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('outer-rim-fleet-history', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('players');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const db = await opening;
  return new Promise((resolve, reject) => {
    const tx = db.transaction('players', entry ? 'readwrite' : 'readonly');
    const store = tx.objectStore('players'),
      request = store.get(owner);
    let list;
    request.onsuccess = () => {
      list = request.result || [];
      if (entry) {
        list.unshift(entry);
        store.put(list.slice(0, 4), owner);
      }
    };
    tx.oncomplete = () => resolve(list);
    tx.onabort = () => reject(tx.error);
  });
}
export function recordRevision(previous) {
  if (!globalThis.indexedDB) return;
  try {
    const owner = JSON.parse(localStorage.getItem('outer-rim-player-slots-v1'))?.active;
    if (!owner) return;
    const time = Date.now();
    localStorage.setItem('outer-rim-fleet-time', String(time));
    if (previous)
      revisions(owner, { time, previous }).catch(() => console.warn('Fleet backup unavailable'));
  } catch {
    /* History is optional even if the live save succeeded. */
  }
}
export const fleetHistory = (owner) => revisions(owner);
