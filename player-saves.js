const registryKey = 'outer-rim-player-slots-v1';
let loadedPlayer = null;
const gameKey = (key) => key.startsWith('outer-rim-') && key !== registryKey;
function readRegistry() {
  const raw = localStorage.getItem(registryKey);
  if (!raw) return null;
  const value = JSON.parse(raw);
  if (value.version !== 1 || !Array.isArray(value.slots) || !value.slots.length)
    throw Error('Player saves could not be read. Your existing game has not been changed.');
  return value;
}
function capture() {
  return Object.fromEntries(
    Object.keys(localStorage)
      .filter(gameKey)
      .map((key) => [key, localStorage.getItem(key)])
  );
}
function restore(data) {
  for (const key of Object.keys(localStorage).filter(gameKey)) localStorage.removeItem(key);
  for (const [key, value] of Object.entries(data))
    if (gameKey(key) && typeof value === 'string') localStorage.setItem(key, value);
}
function write(registry) {
  localStorage.setItem(registryKey, JSON.stringify(registry));
}
export function playerSaves() {
  let registry = readRegistry();
  if (!registry) {
    const id = crypto.randomUUID();
    registry = {
      version: 1,
      active: id,
      slots: [{ id, name: 'Player 1', updated: Date.now(), data: capture() }],
    };
    write(registry);
  }
  loadedPlayer ??= registry.active;
  return registry;
}
export function assertPlayerSession() {
  const registry = readRegistry();
  if (loadedPlayer && registry && registry.active !== loadedPlayer)
    throw Error(
      'Another player was loaded in a different tab. Reload before continuing; their save has not been overwritten.'
    );
}
export function savePlayer() {
  const registry = playerSaves();
  assertPlayerSession();
  const slot = registry.slots.find((s) => s.id === registry.active);
  slot.data = capture();
  slot.updated = Date.now();
  write(registry);
  return registry;
}
export function loadPlayer(id) {
  const registry = savePlayer();
  const slot = registry.slots.find((s) => s.id === id);
  if (!slot) throw Error('That player save no longer exists.');
  const before = capture(),
    previous = localStorage.getItem(registryKey);
  try {
    restore(slot.data);
    registry.active = id;
    write(registry);
  } catch (error) {
    restore(before);
    localStorage.setItem(registryKey, previous);
    throw error;
  }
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
  });
  write(registry);
  loadPlayer(id);
  return id;
}
export function removePlayer(id) {
  const registry = savePlayer();
  if (id === registry.active) throw Error('Load another player before removing this save.');
  registry.slots = registry.slots.filter((s) => s.id !== id);
  write(registry);
}
export function renamePlayer(name) {
  const registry = savePlayer();
  registry.slots.find((s) => s.id === registry.active).name = name.trim().slice(0, 24) || 'Player';
  write(registry);
}

try {
  loadedPlayer = readRegistry()?.active || null;
} catch {}
