const playerRegistryKey = 'outer-rim-player-slots-v1';
const isPlayerDataKey = (key) => key.startsWith('outer-rim-') && key !== playerRegistryKey;

let loadedPlayer = null;
let loadedGeneration = null;

function readRegistry() {
  const raw = localStorage.getItem(playerRegistryKey);
  if (!raw) return null;
  let registry;
  try {
    registry = JSON.parse(raw);
  } catch {
    throw Error('The player list is damaged. Your saved data has been kept.');
  }
  if (
    registry?.version !== 1 ||
    !Array.isArray(registry.slots) ||
    registry.slots.some(
      (slot) => !slot?.id || !slot.data || typeof slot.data !== 'object' || Array.isArray(slot.data)
    ) ||
    !registry.slots.some((slot) => slot.id === registry.active)
  )
    throw Error('Player saves could not be read. Reload or create a new player save.');
  return registry;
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
    checkSession(registry);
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
  checkSession(readRegistry());
}

function checkSession(registry) {
  if (
    loadedPlayer &&
    (!registry ||
      registry.active !== loadedPlayer ||
      (registry.generation || null) !== loadedGeneration)
  )
    throw Error('The player changed in another tab. Reload before continuing.');
}

export function currentPlayerRegistry() {
  const registry = playerSaves();
  checkSession(registry);
  return registry;
}

export function savePlayer() {
  const registry = currentPlayerRegistry();
  const slot = registry.slots.find((player) => player.id === registry.active);
  slot.data = capture();
  slot.updated = Date.now();
  write(registry);
  return registry;
}

// Switching localStorage keys can fail on quota or browser-storage errors.
// Keep the previous live data and registry so an interrupted switch can roll back.
function activateRegistry(registry) {
  assertPlayerSession();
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

export function createPlayer(name, fleetCopy) {
  const registry = savePlayer();
  if (registry.slots.length >= 6)
    throw Error('All six player slots are in use. Remove an unused slot first.');
  const id = crypto.randomUUID();
  registry.slots.push({
    id,
    name: name.trim().slice(0, 24) || `Player ${registry.slots.length + 1}`,
    updated: Date.now(),
    data: fleetCopy?.version === 1 ? { 'outer-rim-fleet-v1': JSON.stringify(fleetCopy) } : {},
    needsIntroduction: fleetCopy?.version !== 1,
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
  const registry = currentPlayerRegistry();
  registry.slots.find((slot) => slot.id === registry.active).needsIntroduction = false;
  write(registry);
}

try {
  const registry = readRegistry();
  loadedPlayer = registry?.active || null;
  loadedGeneration = registry?.generation || null;
} catch {}
