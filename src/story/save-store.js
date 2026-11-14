import { assertPlayerSession } from './player-saves.js';
const mainKey = 'outer-rim-campaign-v2',
  backupKey = mainKey + '-latest-backup';
function parse(raw) {
  if (!raw) return null;
  const value = JSON.parse(raw);
  if (
    !value ||
    typeof value !== 'object' ||
    !Array.isArray(value.completed) ||
    !value.levels ||
    typeof value.levels !== 'object'
  )
    throw new Error('Invalid chronicle');
  return value;
}
export function loadChronicle(storage) {
  try {
    const raw = storage.getItem(mainKey);
    if (raw) {
      try {
        return { value: parse(raw), recovered: false };
      } catch {
        const backup = parse(storage.getItem(backupKey));
        return { value: backup, recovered: !!backup };
      }
    }
    const backup = parse(storage.getItem(backupKey));
    return { value: backup, recovered: !!backup };
  } catch {
    return { value: null, recovered: false };
  }
}
export function storeChronicle(storage, value) {
  if (storage === globalThis.localStorage) assertPlayerSession();
  const raw = JSON.stringify(value);
  storage.setItem(mainKey, raw);
  storage.setItem(backupKey, raw);
}
