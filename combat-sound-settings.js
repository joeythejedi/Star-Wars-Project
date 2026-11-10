const key = 'outer-rim-sound-settings-v1';
const browserStorage = () => {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
};
const event = 'outer-rim-combat-sound-change';
export function readCombatSoundSettings(storage = browserStorage()) {
  let saved = {};
  try {
    saved = JSON.parse(storage?.getItem(key) || '{}') || {};
  } catch {}
  return {
    enabled: saved.combatEnabled !== false,
    volume: Number.isFinite(saved.combat) ? Math.max(0, Math.min(1, saved.combat)) : 0.65,
  };
}
export function saveCombatSoundSettings(patch, storage = browserStorage()) {
  let saved = {};
  try {
    saved = JSON.parse(storage?.getItem(key) || '{}') || {};
  } catch {}
  const current = readCombatSoundSettings(storage);
  const next = {
    enabled: patch.enabled ?? current.enabled,
    volume: Number.isFinite(patch.volume) ? Math.max(0, Math.min(1, patch.volume)) : current.volume,
  };
  try {
    storage?.setItem(
      key,
      JSON.stringify({ ...saved, combat: next.volume, combatEnabled: next.enabled })
    );
  } catch {}
  globalThis.dispatchEvent?.(new Event(event));
  return next;
}
export function observeCombatSoundSettings(callback) {
  const update = () => callback(readCombatSoundSettings());
  globalThis.addEventListener?.(event, update);
  globalThis.addEventListener?.('storage', update);
  return () => {
    globalThis.removeEventListener?.(event, update);
    globalThis.removeEventListener?.('storage', update);
  };
}
export function addCombatSoundControls(controls) {
  controls.insertAdjacentHTML(
    'beforeend',
    '<label><input aria-label="Combat effects enabled" type="checkbox"> Combat effects</label><label>Combat effects volume <input aria-label="Combat effects volume" type="range" min="0" max="100" step="5"></label>'
  );
  const enabled = controls.querySelector('[aria-label="Combat effects enabled"]'),
    volume = controls.querySelector('[aria-label="Combat effects volume"]');
  const update = () => {
    const s = readCombatSoundSettings();
    enabled.checked = s.enabled;
    volume.value = s.volume * 100;
  };
  enabled.onchange = () => {
    saveCombatSoundSettings({ enabled: enabled.checked });
    update();
  };
  volume.oninput = () => {
    saveCombatSoundSettings({ volume: Number(volume.value) / 100 });
    update();
  };
  const stop = observeCombatSoundSettings(update);
  update();
  return stop;
}
