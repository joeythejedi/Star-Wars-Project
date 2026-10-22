const storageKey = 'outer-rim-battle-preferences-v1';
export function readBattlePreferences() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '{}');
    return {
      quality: ['high', 'balanced', 'performance'].includes(value.quality) ? value.quality : 'high',
      sensitivity: Number.isFinite(value.sensitivity)
        ? Math.max(0.4, Math.min(2, value.sensitivity))
        : 1,
      invertY: value.invertY === true,
    };
  } catch {
    return { quality: 'high', sensitivity: 1, invertY: false };
  }
}
export function saveBattlePreferences(value) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    /* Preferences remain active when storage is unavailable. */
  }
}
