// Optional, browser-local soundtrack. This never enters campaign saves or leaves the browser.
export function soundtrackStore(value, write = false) {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(Error('Local music storage unavailable'));
      return;
    }
    const opening = indexedDB.open('outer-rim-soundtrack-v1', 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore('tracks');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const transaction = db.transaction('tracks', write ? 'readwrite' : 'readonly');
      const store = transaction.objectStore('tracks');
      const request = write
        ? value
          ? store.put(value, 'custom')
          : store.delete('custom')
        : store.get('custom');
      let result;
      request.onsuccess = () => {
        result = request.result;
      };
      transaction.oncomplete = () => {
        db.close();
        resolve(result);
      };
      transaction.onerror = transaction.onabort = () => {
        db.close();
        reject(transaction.error || Error('Music storage failed'));
      };
    };
  });
}
