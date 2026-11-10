import { setAudioListener, createSpatialSource } from './spatial-audio.js';
import {
  readCombatSoundSettings,
  saveCombatSoundSettings,
  observeCombatSoundSettings,
} from './combat-sound-settings.js';
// Short synthesized cues; no downloaded audio or autoplay before a user gesture.
export function createKaijuAudio() {
  let listener;
  let context,
    master,
    unlocked = false,
    active = true,
    settings = readCombatSoundSettings();
  const stopSettings = observeCombatSoundSettings((next) => {
    settings = next;
    if (master) master.gain.value = settings.enabled ? settings.volume : 0;
  });
  function ensureContext() {
    if (!unlocked || !active || !settings.enabled || settings.volume === 0) return false;
    try {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) return false;
      context ||= new Audio();
      if (!master) {
        master = context.createGain();
        master.connect(context.destination);
      }
      master.gain.value = settings.volume;
      if (context.state === 'suspended') context.resume().catch(() => {});
      if (listener) setAudioListener(context, listener.position, listener.forward);
      return true;
    } catch {
      return false;
    }
  }
  function tone(frequency, duration, gain = 0.08, slide = 0.5, type = 'sine', position) {
    if (!ensureContext()) return;
    const oscillator = context.createOscillator(),
      volume = context.createGain(),
      t = context.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, t);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(20, frequency * slide),
      t + duration
    );
    volume.gain.setValueAtTime(gain, t);
    volume.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    oscillator.connect(volume);
    const output = createSpatialSource(context, master, position, { reference: 14, rolloff: 0.5 });
    volume.connect(output);
    oscillator.start(t);
    oscillator.stop(t + duration);
    oscillator.onended = () => {
      oscillator.disconnect();
      volume.disconnect();
      if (output !== master) output.disconnect();
    };
  }
  return {
    setListener(position, forward) {
      listener = { position, forward };
      setAudioListener(context, position, forward);
    },
    get enabled() {
      return settings.enabled;
    },
    unlock() {
      unlocked = true;
    },
    setActive(next) {
      if (active === next) return;
      active = next;
      if (!next) context?.suspend().catch(() => {});
      else if (unlocked && context) context.resume().catch(() => {});
    },
    async toggle() {
      settings = saveCombatSoundSettings({ enabled: !settings.enabled });
      if (settings.enabled) {
        unlocked = true;
        tone(180, 0.2);
      }
      return settings.enabled;
    },
    roar(position) {
      tone(73, 0.9, 0.1, 0.35, 'sawtooth', position);
      tone(43, 1.2, 0.08, 0.55, 'triangle', position);
    },
    ricochet(position) {
      tone(1800, 0.13, 0.025, 0.35, 'triangle', position);
      tone(2900, 0.06, 0.01, 0.5, 'sine', position);
    },
    impact() {
      tone(100, 0.2, 0.06, 0.22, 'triangle');
    },
    shot(saber) {
      tone(saber ? 180 : 650, 0.1, 0.035, saber ? 2 : 0.3, 'sawtooth');
    },
    handoff() {
      tone(330, 0.4, 0.05, 2);
    },
    dispose() {
      stopSettings();
      context?.close();
    },
  };
}
