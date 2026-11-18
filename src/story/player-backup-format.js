export const playerRegistryKey = 'outer-rim-player-slots-v1';
export const maxPlayerBackupBytes = 8 * 1024 * 1024;
const backupFormat = 'outer-rim-player-backup';

export function isPlayerDataKey(key) {
  return key.startsWith('outer-rim-') && key !== playerRegistryKey;
}

export function validatePlayerRegistry(registry) {
  if (
    !registry ||
    registry.version !== 1 ||
    !Array.isArray(registry.slots) ||
    registry.slots.length < 1 ||
    registry.slots.length > 6 ||
    (registry.generation !== undefined &&
      (typeof registry.generation !== 'string' ||
        !registry.generation ||
        registry.generation.length > 100))
  )
    throw Error('Player saves could not be read. Your existing game has not been changed.');
  const identities = new Set();
  for (const slot of registry.slots) {
    if (
      !slot ||
      typeof slot.id !== 'string' ||
      !slot.id ||
      slot.id.length > 100 ||
      identities.has(slot.id) ||
      typeof slot.name !== 'string' ||
      !slot.name.trim() ||
      slot.name.length > 24 ||
      !Number.isFinite(slot.updated) ||
      slot.updated < 0 ||
      !slot.data ||
      typeof slot.data !== 'object' ||
      Array.isArray(slot.data) ||
      Object.entries(slot.data).some(
        ([key, value]) => !isPlayerDataKey(key) || typeof value !== 'string'
      )
    )
      throw Error('A player slot is invalid. Your existing game has not been changed.');
    identities.add(slot.id);
  }
  if (!identities.has(registry.active))
    throw Error('The active player is missing. Your existing game has not been changed.');
  return registry;
}

export function encodePlayerBackup(registry) {
  validatePlayerRegistry(registry);
  return JSON.stringify(
    { format: backupFormat, version: 1, exportedAt: new Date().toISOString(), registry },
    null,
    2
  );
}

export function decodePlayerBackup(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > maxPlayerBackupBytes)
    throw Error('Choose a player backup smaller than 8 MB.');
  let backup;
  try {
    backup = JSON.parse(text);
  } catch {
    throw Error('That file is not a readable JSON backup.');
  }
  if (backup?.format !== backupFormat || backup.version !== 1)
    throw Error('Choose an Outer Rim player backup exported from Players & saves.');
  validatePlayerRegistry(backup.registry);
  return backup;
}
