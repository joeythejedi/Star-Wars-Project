import { weaponSoundProfile } from './weapon-sound-profile.js';
import { publishSoundCaption } from './sound-captions.js';
import { setAudioListener, createSpatialSource } from './spatial-audio.js';
import { readCombatSoundSettings, observeCombatSoundSettings } from './combat-sound-settings.js';
// Original synthesized effects. No film recordings or third-party audio.
export class CombatAudio {
  constructor() {
    this.volume = readCombatSoundSettings().volume;
    this.active = true;
    this.disposed = false;
    this.stopSettings = observeCombatSoundSettings(() => {
      const s = readCombatSoundSettings();
      if (this.master) this.master.gain.value = s.enabled && this.active ? s.volume : 0;
    });
    this.context = null;
    this.last = new Map();
    this.noiseSeed = 0x71ab39;
    this.visibility = () => {
      if (globalThis.document?.hidden) this.setActive(false);
    };
    globalThis.document?.addEventListener?.('visibilitychange', this.visibility);
  }
  setActive(active) {
    if (active === this.active || this.disposed) return;
    this.active = active;
    if (this.context) (active ? this.context.resume() : this.context.suspend()).catch(() => {});
  }
  dispose() {
    this.disposed = true;
    this.stopSettings();
    globalThis.document?.removeEventListener?.('visibilitychange', this.visibility);
    this.context?.close();
    this.last.clear();
  }
  setListener(position, forward) {
    this.listener = { position, forward };
    setAudioListener(this.context, position, forward);
  }
  play(type, position, caption, weapon = this.weapon) {
    if (!this.disposed && this.active && type === 'enemy-windup')
      publishSoundCaption(caption || 'Weapon charging', position);
    const settings = readCombatSoundSettings();
    if (this.disposed || !this.active || !settings.enabled || settings.volume === 0) return;
    try {
      const c = (this.context ||= new (window.AudioContext || window.webkitAudioContext)());
      if (c.state === 'suspended') c.resume().catch(() => {});
      if (!this.master) {
        this.master = c.createGain();
        this.master.connect(c.destination);
      }
      this.master.gain.value = settings.volume;
      if (this.listener) setAudioListener(c, this.listener.position, this.listener.forward);
      const t = c.currentTime;
      if (t - (this.last.get(type) ?? -1) < 0.055) return;
      this.last.set(type, t);
      const output = createSpatialSource(c, this.master, position);
      let pending = 0;
      const track = (source, ...nodes) => {
        pending++;
        source.onended = () => {
          source.disconnect?.();
          nodes.forEach((n) => n.disconnect?.());
          if (--pending === 0 && output !== this.master) output.disconnect();
        };
      };
      const tone = (wave, from, to, duration, volume = 0.025) => {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = wave;
        o.frequency.setValueAtTime(from, t);
        o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
        g.gain.setValueAtTime(volume, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        o.connect(g);
        g.connect(output);
        track(o, g);
        o.start(t);
        o.stop(t + duration);
      };
      const noise = (duration, frequency, volume) => {
        const data = c.createBuffer(1, Math.ceil(c.sampleRate * duration), c.sampleRate),
          samples = data.getChannelData(0);
        for (let i = 0; i < samples.length; i++) {
          this.noiseSeed = (Math.imul(this.noiseSeed, 1664525) + 1013904223) >>> 0;
          samples[i] = ((this.noiseSeed / 4294967296) * 2 - 1) * (1 - i / samples.length);
        }
        const source = c.createBufferSource(),
          filter = c.createBiquadFilter(),
          g = c.createGain();
        filter.type = 'lowpass';
        filter.frequency.value = frequency;
        g.gain.value = volume;
        source.buffer = data;
        source.connect(filter);
        filter.connect(g);
        g.connect(output);
        track(source, filter, g);
        source.start(t);
      };
      if (type === 'enemy-windup') {
        tone('triangle', 130, 360, 0.35, 0.015);
        noise(0.18, 700, 0.012);
      } else if (type === 'sniper') {
        tone('sawtooth', 1900, 80, 0.23, 0.035);
        noise(0.18, 2400, 0.025);
        tone('sine', 100, 40, 0.25, 0.03);
      } else if (type === 'ricochet') {
        for (let i = 0; i < 3; i++) tone('triangle', 1200 + i * 350, 500 + i * 180, 0.12, 0.018);
        noise(0.08, 4500, 0.016);
      } else if (type === 'regrow') {
        noise(0.5, 600, 0.025);
        tone('sine', 90, 150, 0.6, 0.025);
      } else if (type === 'revive') {
        tone('sine', 440, 880, 0.35, 0.022);
        tone('triangle', 660, 990, 0.4, 0.012);
      } else if (type === 'blaster' || type === 'enemy-shot') {
        const volume = type === 'enemy-shot' ? 0.5 : 1;
        const p = weaponSoundProfile(weapon, type === 'enemy-shot');
        tone(p.wave, p.start, p.end, p.duration, 0.018 * volume);
        tone('sine', p.body, 50, p.duration + 0.04, 0.025 * volume);
        noise(p.duration * 0.6, p.noise, 0.007 * volume);
      } else if (type === 'tendril') {
        noise(0.16, 850, 0.032);
        tone('sine', 180, 55, 0.2, 0.02);
      } else if (type === 'saber') {
        const sweep = (this.saberSweep = (this.saberSweep || 0) + 1) % 3;
        tone(
          'triangle',
          [185, 235, 150][sweep],
          [60, 85, 50][sweep],
          [0.2, 0.16, 0.23][sweep],
          0.035
        );
        noise(0.12, [1500, 2100, 1200][sweep], 0.027);
        tone('sine', 95 + sweep * 18, 48, 0.16, 0.012);
      } else if (type === 'lightning') {
        noise(0.22, 6500, 0.04);
        tone('sawtooth', 85, 130, 0.2, 0.015);
      } else if (type === 'parry') {
        tone('triangle', 1200, 440, 0.12, 0.035);
        tone('sine', 1800, 650, 0.09, 0.015);
      } else if (type === 'explosion') {
        noise(0.45, 700, 0.09);
        tone('sine', 90, 25, 0.35, 0.055);
      } else if (type === 'enemy-hit') {
        noise(0.06, 2000, 0.035);
        tone('square', 180, 70, 0.05, 0.01);
      } else if (type === 'hit') {
        noise(0.14, 850, 0.05);
        tone('sine', 120, 45, 0.18, 0.035);
      } else if (type === 'order' || type === 'decode') {
        tone('sine', 500, 900, 0.14, 0.022);
        tone('triangle', 700, 1100, 0.11, 0.012);
      } else if (type === 'heal' || type === 'shield') {
        tone('sine', type === 'heal' ? 420 : 210, type === 'heal' ? 680 : 320, 0.32, 0.015);
        tone('triangle', 160, 240, 0.3, 0.008);
      } else if (type === 'rocket') {
        noise(0.3, 2400, 0.035);
        tone('sawtooth', 110, 340, 0.25, 0.012);
      } else if (type === 'force') {
        noise(0.22, 800, 0.025);
        tone('sine', 85, 55, 0.25, 0.02);
      } else if (type === 'reload') {
        noise(0.07, 2600, 0.012);
        tone('triangle', 380, 160, 0.09, 0.012);
      } else if (type === 'magic') {
        noise(0.2, 3400, 0.023);
        tone('sine', 390, 120, 0.25, 0.018);
      } else if (type === 'guard') {
        noise(0.05, 3200, 0.02);
        tone('triangle', 630, 280, 0.08, 0.02);
      } else if (type === 'dash') {
        noise(0.12, 1300, 0.025);
      } else {
        tone('triangle', 90, 180, 0.23, 0.035);
        noise(0.15, 950, 0.025);
      }
    } catch {
      /* Browsers without Web Audio keep the visual feedback. */
    }
  }
}
