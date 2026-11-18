import {
  playerRegistryKey,
  isPlayerDataKey,
  validatePlayerRegistry,
  encodePlayerBackup,
  decodePlayerBackup,
} from './player-backup-format.js';

let loadedPlayer = null;
let loadedGeneration = null;

function readRegistry() {
  const raw = localStorage.getItem(playerRegistryKey);
  if (!raw) return null;
  return validatePlayerRegistry(JSON.parse(raw));
}

function capture() {
  return Object.fromEntries(
    Object.keys(localStorage)
      .filter(isPlayerDataKey)
      .map((key) => [key, localStorage.getItem(key)])
  );
}

function restore(data) {
  for (const key of Object.keys(localStorage).filter(isPlayerDataKey)) localStorage.removeItem(key);
  for (const [key, value] of Object.entries(data))
    if (isPlayerDataKey(key) && typeof value === 'string') localStorage.setItem(key, value);
}

function write(registry) {
  localStorage.setItem(playerRegistryKey, JSON.stringify(registry));
}

export function playerSaves() {
  let registry = readRegistry();
  if (!registry) {
    const data = capture();
    const id = crypto.randomUUID();
    registry = {
      version: 1,
      active: id,
      generation: crypto.randomUUID(),
      slots: [
        {
          id,
          name: 'Player 1',
          updated: Date.now(),
          data,
          needsIntroduction: !data['outer-rim-fleet-v1'] && !data['outer-rim-campaign-v2'],
        },
      ],
    };
    write(registry);
  }
  if (loadedPlayer === null) {
    loadedPlayer = registry.active;
    loadedGeneration = registry.generation || null;
  }
  return registry;
}

export function assertPlayerSession() {
  const registry = readRegistry();
  if (
    loadedPlayer &&
    registry &&
    (registry.active !== loadedPlayer || (registry.generation || null) !== loadedGeneration)
  )
    throw Error(
      'The player or backup changed in a different tab. Reload before continuing; their save has not been overwritten.'
    );
}

export function savePlayer() {
  const registry = playerSaves();
  assertPlayerSession();
  const slot = registry.slots.find((player) => player.id === registry.active);
  slot.data = capture();
  slot.updated = Date.now();
  write(registry);
  return registry;
}

// Switching several localStorage keys can fail on quota or browser-storage errors.
// Keep the previous live data and registry so an interrupted restore can roll back.
function activateRegistry(registry, { replaceAllPlayers = false } = {}) {
  // Only an explicitly confirmed whole-backup restore can replace an unreadable
  // registry. Ordinary saves and player switches still require the current session.
  if (!replaceAllPlayers) assertPlayerSession();
  const before = capture();
  const previous = localStorage.getItem(playerRegistryKey);
  localStorage.setItem(playerRegistryKey, previous ?? JSON.stringify(registry));
  try {
    restore(registry.slots.find((slot) => slot.id === registry.active).data);
    write(registry);
  } catch (error) {
    restore(before);
    if (previous === null) localStorage.removeItem(playerRegistryKey);
    else localStorage.setItem(playerRegistryKey, previous);
    throw error;
  }
}

export function loadPlayer(id) {
  const registry = savePlayer();
  if (!registry.slots.some((slot) => slot.id === id))
    throw Error('That player save no longer exists.');
  registry.active = id;
  registry.generation = crypto.randomUUID();
  activateRegistry(registry);
}

export function createPlayer(name) {
  const registry = savePlayer();
  if (registry.slots.length >= 6)
    throw Error('All six player slots are in use. Remove an unused slot first.');
  const id = crypto.randomUUID();
  registry.slots.push({
    id,
    name: name.trim().slice(0, 24) || `Player ${registry.slots.length + 1}`,
    updated: Date.now(),
    data: {},
    needsIntroduction: true,
  });
  registry.active = id;
  registry.generation = crypto.randomUUID();
  activateRegistry(registry);
  return id;
}

export function removePlayer(id) {
  const registry = savePlayer();
  if (id === registry.active) throw Error('Load another player before removing this save.');
  registry.slots = registry.slots.filter((slot) => slot.id !== id);
  write(registry);
}

export function renamePlayer(name) {
  const registry = savePlayer();
  registry.slots.find((slot) => slot.id === registry.active).name =
    name.trim().slice(0, 24) || 'Player';
  write(registry);
}

export function needsPlayerIntroduction() {
  const registry = playerSaves();
  return registry.slots.find((slot) => slot.id === registry.active).needsIntroduction === true;
}

export function completePlayerIntroduction() {
  const registry = playerSaves();
  assertPlayerSession();
  registry.slots.find((slot) => slot.id === registry.active).needsIntroduction = false;
  write(registry);
}

export function exportPlayerBackup() {
  return encodePlayerBackup(savePlayer());
}

export function importPlayerBackup(text) {
  const backup = decodePlayerBackup(text);
  const registry = { ...backup.registry, generation: crypto.randomUUID() };
  activateRegistry(registry, { replaceAllPlayers: true });
}

try {
  const registry = readRegistry();
  loadedPlayer = registry?.active || null;
  loadedGeneration = registry?.generation || null;
} catch {}
