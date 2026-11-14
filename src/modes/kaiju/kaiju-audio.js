import { kaijuAudioProfile } from './kaiju-audio-profile.js';
import { weaponSoundProfile } from '../../audio/weapon-sound-profile.js';
import { publishSoundCaption } from '../../audio/sound-captions.js';
import { setAudioListener, createSpatialSource } from '../../audio/spatial-audio.js';
import {
  readCombatSoundSettings,
  saveCombatSoundSettings,
  observeCombatSoundSettings,
} from '../../audio/combat-sound-settings.js';
// Short synthesized cues; no downloaded audio or autoplay before a user gesture.
export function createKaijuAudio() {
  let listener,
    disposed = false,
    generation = 0,
    vocalSequence = 0,
    bodyScale = 1,
    timbre = kaijuAudioProfile();
  const raw = new Map(),
    decoded = new Map();
  function preload(id) {
    if (!raw.has(id))
      raw.set(
        id,
        fetch(`assets/audio/${id}.mp3`)
          .then((r) => {
            if (!r.ok) throw Error('Missing Kaiju audio');
            return r.arrayBuffer();
          })
          .catch(() => null)
      );
    return raw.get(id);
  }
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
  function recording(id, position, gain, rate = 1) {
    if (!ensureContext() || disposed) return;
    const c = context,
      token = generation,
      requested = c.currentTime;
    if (!decoded.has(id))
      decoded.set(
        id,
        preload(id)
          .then((data) => (data && !disposed ? c.decodeAudioData(data.slice(0)) : null))
          .catch(() => null)
      );
    decoded.get(id).then((buffer) => {
      if (
        !buffer ||
        disposed ||
        token !== generation ||
        !active ||
        !settings.enabled ||
        !settings.volume ||
        c.currentTime - requested > 0.5
      )
        return;
      const source = c.createBufferSource(),
        volume = c.createGain(),
        output = createSpatialSource(c, master, position, { reference: 14, rolloff: 0.5 });
      source.buffer = buffer;
      source.playbackRate.value = rate;
      volume.gain.value = gain;
      source.connect(volume);
      volume.connect(output);
      source.onended = () => {
        source.disconnect();
        volume.disconnect();
        if (output !== master) output.disconnect();
      };
      source.start();
    });
  }
  return {
    prepare(id, actions = []) {
      timbre = kaijuAudioProfile(id);
      bodyScale = ['gorog', 'krayt', 'zillo', 'summa', 'mythosaur', 'exogorth'].includes(id)
        ? 1.55
        : ['nexu', 'mynock', 'krykna', 'oggdo'].includes(id)
          ? 0.75
          : 1;
      if (!unlocked || !settings.enabled) return;
      for (const suffix of ['', '-challenge', '-pain', '-defeat']) preload('kaiju-' + id + suffix);
      for (const action of actions)
        for (const stage of ['windup', 'impact']) preload(`kaiju-${action}-${stage}`);
    },
    caption: publishSoundCaption,
    creature(id, position, { gain = 0.7, rate = 1, event = 'call' } = {}) {
      const suffix =
        rate < 0.75
          ? '-defeat'
          : event === 'pain'
            ? '-pain'
            : ['', '-challenge'][vocalSequence++ % 2];
      recording('kaiju-' + id + suffix, position, gain, rate < 0.75 ? 1 : rate);
    },
    attack(action, stage, position) {
      recording(`kaiju-${action}-${stage}`, position, stage === 'impact' ? 0.56 : 0.3, timbre.rate);
      if (stage === 'impact') {
        tone(timbre.body, timbre.tail, bodyScale > 1 ? 0.035 : 0.018, 0.5, timbre.wave, position);
        tone(timbre.body * timbre.overtone, timbre.tail * 0.6, 0.009, 0.6, 'sine', position);
      } else tone(timbre.body * 2, 0.28, 0.012, timbre.overtone, timbre.wave, position);
    },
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
      if (!next) generation++;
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
    shot(saber, hero) {
      if (saber) tone(hero === 'durge' ? 95 : 180, 0.13, 0.035, 2, 'sawtooth');
      else {
        const p = weaponSoundProfile(hero);
        tone(p.start, p.duration, 0.035, p.end / p.start, p.wave);
        tone(p.body, p.duration * 1.4, 0.018, 0.55, 'triangle');
      }
    },
    lightning(position) {
      tone(260, 0.15, 0.035, 2.8, 'sawtooth', position);
      tone(830, 0.11, 0.015, 0.45, 'triangle', position);
    },
    handoff() {
      tone(330, 0.4, 0.05, 2);
    },
    dispose() {
      disposed = true;
      generation++;
      raw.clear();
      decoded.clear();
      stopSettings();
      context?.close();
    },
  };
}
