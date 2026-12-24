// Separate from fleet/player saves. Commit the entire edit, including shot and cast overrides.
function database() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('outer-rim-films', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('films', { keyPath: 'id' });
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
}
async function operation(mode, run) {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('films', mode);
      const request = run(tx.objectStore('films'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export const saveFilm = (film) => operation('readwrite', (store) => store.put(film));
export const removeFilm = (id) => operation('readwrite', (store) => store.delete(id));
export const films = () => operation('readonly', (store) => store.getAll());
