import { readCombatSoundSettings } from './combat-sound-settings.js';
// Quiet sustained Foley, kept separate from dialogue/music and tied to actual equipment states.
export function createCharacterAudio() {
  let unlocked = false,
    disposed = false;
  const channels = new Map();
  const unlock = () => {
    unlocked = true;
  };
  globalThis.addEventListener?.('pointerdown', unlock, { capture: true });
  globalThis.addEventListener?.('keydown', unlock, { capture: true });
  function suspend() {
    for (const a of channels.values()) {
      a.pause();
      a.volume = 0;
    }
  }
  const visibility = () => {
    if (globalThis.document?.hidden) suspend();
  };
  globalThis.document?.addEventListener?.('visibilitychange', visibility);
  return {
    update(dt, { hero, saber = false, jet = false, active = true } = {}) {
      const settings = readCombatSoundSettings();
      if (
        disposed ||
        !unlocked ||
        !active ||
        globalThis.document?.hidden ||
        !settings.enabled ||
        !settings.volume
      ) {
        suspend();
        return;
      }
      for (const [id, on, level] of [
        ['saber-hum', saber && hero !== 'durge', 0.18],
        ['jetpack-loop', jet, 0.3],
        ['vader-breath', hero === 'vader', 0.24],
      ]) {
        let a = channels.get(id);
        if (on && !a) {
          a = new Audio(`assets/audio/${id}.mp3`);
          a.loop = true;
          a.preload = 'none';
          a.volume = 0;
          channels.set(id, a);
        }
        if (!a) continue;
        const target = on ? settings.volume * level : 0;
        a.volume += (target - a.volume) * (1 - Math.exp(-Math.max(0, dt) * 10));
        if (!on || a.volume < 0.001) a.pause();
        else if (a.paused) a.play().catch(() => {});
      }
    },
    dispose() {
      disposed = true;
      suspend();
      globalThis.removeEventListener?.('pointerdown', unlock, { capture: true });
      globalThis.removeEventListener?.('keydown', unlock, { capture: true });
      globalThis.document?.removeEventListener?.('visibilitychange', visibility);
      for (const a of channels.values()) {
        a.removeAttribute('src');
        a.load();
      }
      channels.clear();
    },
  };
}
