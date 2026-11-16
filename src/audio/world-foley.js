import { readCombatSoundSettings } from './combat-sound-settings.js';
export function environmentAudioProfile(biome = '') {
  if (
    /ship|hangar|industrial|factory|foundry|refinery|train|fortress|prison|bank|urban|city|excavation/.test(
      biome
    )
  )
    return { step: 'metal', bed: 'industrial' };
  if (/ocean|coast|water|tidal|abyss/.test(biome)) return { step: 'stone', bed: 'tidal' };
  if (/swamp|marsh|bog/.test(biome)) return { step: 'soft', bed: 'wetlands' };
  if (/temple|sanctuary|monastery|tomb/.test(biome)) return { step: 'stone', bed: 'sanctuary' };
  if (/forest|wood|jungle|fungal|swamp|marsh|canopy/.test(biome))
    return { step: 'soft', bed: 'forest' };
  if (/desert|dunes|sand/.test(biome)) return { step: 'sand', bed: 'wind' };
  return { step: 'stone', bed: 'wind' };
}
export function createWorldFoley() {
  let unlocked = false,
    disposed = false,
    previous = null,
    distance = 0,
    slot = 0,
    seed = 15237;
  const bed = new Audio(),
    steps = Array.from({ length: 4 }, () => new Audio());
  bed.loop = true;
  for (const a of [bed, ...steps]) {
    a.preload = 'none';
    a.volume = 0;
  }
  const unlock = () => {
    unlocked = true;
  };
  globalThis.addEventListener?.('pointerdown', unlock, { capture: true });
  globalThis.addEventListener?.('keydown', unlock, { capture: true });
  const pause = () => {
    for (const a of [bed, ...steps]) a.pause();
  };
  const visibility = () => {
    if (globalThis.document?.hidden) pause();
  };
  globalThis.document?.addEventListener?.('visibilitychange', visibility);
  return {
    update(dt, { position, biome, grounded = true, active = true, hero, surface } = {}) {
      const delta =
        previous && position ? Math.hypot(position.x - previous.x, position.z - previous.z) : 0;
      previous = position ? { x: position.x, z: position.z } : null;
      if (disposed || !unlocked || !active || globalThis.document?.hidden) {
        pause();
        distance = 0;
        return;
      }
      let effects = 0.65;
      try {
        const v = JSON.parse(localStorage.getItem('outer-rim-sound-settings-v1') || '{}').effects;
        if (Number.isFinite(v)) effects = Math.max(0, Math.min(1, v));
      } catch {}
      const profile = { ...environmentAudioProfile(biome) },
        src = `assets/audio/ambient-${profile.bed}.mp3`;
      if (['metal', 'stone', 'sand', 'soft'].includes(surface)) profile.step = surface;
      if (!bed.src.endsWith(src)) {
        bed.pause();
        bed.src = src;
      }
      bed.volume = effects * 0.14;
      if (bed.volume && bed.paused) bed.play().catch(() => {});
      else if (!bed.volume) bed.pause();
      const settings = readCombatSoundSettings();
      for (const a of steps) {
        a.volume = settings.volume * 0.24;
        if (!settings.enabled || !settings.volume) a.pause();
      }
      if (!grounded || delta > 3 || !settings.enabled || !settings.volume) {
        distance = 0;
        return;
      }
      distance += delta;
      const stride = hero === 'yoda' ? 1 : 1.65;
      if (distance >= stride) {
        distance %= stride;
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const a = steps[slot++ % steps.length];
        a.pause();
        a.src = `assets/audio/step-${profile.step}-${seed % 3}.mp3`;
        a.volume = settings.volume * 0.24;
        a.playbackRate = ['vader', 'grievous', 'krell', 'savage'].includes(hero) ? 0.87 : 1;
        a.play().catch(() => {});
      }
    },
    dispose() {
      disposed = true;
      pause();
      globalThis.removeEventListener?.('pointerdown', unlock, { capture: true });
      globalThis.removeEventListener?.('keydown', unlock, { capture: true });
      globalThis.document?.removeEventListener?.('visibilitychange', visibility);
      for (const a of [bed, ...steps]) {
        a.removeAttribute('src');
        a.load();
      }
    },
  };
}
