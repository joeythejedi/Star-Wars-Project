// Original synthesized effects. No film recordings or third-party audio.
export class CombatAudio {
  constructor() {
    this.volume = 0.6;
    this.context = null;
    this.last = new Map();
  }
  play(type) {
    try {
      const c = (this.context ||= new (window.AudioContext || window.webkitAudioContext)());
      if (c.state === 'suspended') c.resume();
      if (!this.master) {
        this.master = c.createGain();
        this.master.connect(c.destination);
      }
      this.master.gain.value = this.volume;
      const t = c.currentTime;
      if (t - (this.last.get(type) || -1) < 0.055) return;
      this.last.set(type, t);
      const tone = (wave, from, to, duration, volume = 0.025) => {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = wave;
        o.frequency.setValueAtTime(from, t);
        o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
        g.gain.setValueAtTime(volume, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        o.connect(g);
        g.connect(this.master);
        o.start(t);
        o.stop(t + duration);
      };
      const noise = (duration, frequency, volume) => {
        const data = c.createBuffer(1, Math.ceil(c.sampleRate * duration), c.sampleRate),
          samples = data.getChannelData(0);
        for (let i = 0; i < samples.length; i++)
          samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length);
        const source = c.createBufferSource(),
          filter = c.createBiquadFilter(),
          g = c.createGain();
        filter.type = 'lowpass';
        filter.frequency.value = frequency;
        g.gain.value = volume;
        source.buffer = data;
        source.connect(filter);
        filter.connect(g);
        g.connect(this.master);
        source.start(t);
      };
      if (type === 'blaster' || type === 'enemy-shot') {
        const volume = type === 'enemy-shot' ? 0.5 : 1;
        tone('sawtooth', 1250, 110, 0.09, 0.018 * volume);
        tone('sine', 220, 60, 0.1, 0.025 * volume);
      } else if (type === 'saber') {
        tone('triangle', 165, 65, 0.18, 0.035);
        noise(0.11, 1700, 0.025);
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
