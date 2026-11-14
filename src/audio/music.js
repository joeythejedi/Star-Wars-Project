// Original procedural accompaniment, with no samples or film melodies.
export class MusicDirector {
  constructor() {
    this.lastBeat = -1;
    this.run = null;
  }
  update(audio, s, enabled, volume) {
    if (!enabled || !audio.context || audio.context.state !== 'running') return;
    if (this.run !== s) {
      this.run = s;
      this.lastBeat = -1;
    }
    const danger = s.hp < s.maxHp * 0.3 || s.enemies?.some((e) => e.boss && !e.dead),
      beat = Math.floor(s.time * (danger ? 2.8 : 1.8));
    if (beat === this.lastBeat) return;
    this.lastBeat = beat;
    const c = audio.context,
      t = c.currentTime,
      minor = [0, 3, 7, 10, 7, 3, 5, 7],
      root = s.heroId === 'plagueis' || s.heroId === 'maul' ? 49 : 55;
    const note = (frequency, length, gain, wave) => {
      const o = c.createOscillator(),
        g = c.createGain();
      o.type = wave;
      o.frequency.value = frequency;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain * volume, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + length);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + length + 0.02);
    };
    note(root * 2 ** (minor[beat % minor.length] / 12), 0.55, danger ? 0.018 : 0.013, 'triangle');
    if (beat % 4 === 0) note(root / 2, 1.2, 0.018, 'sine');
    if (danger && beat % 2 === 0) note(root * 4, 0.1, 0.007, 'sawtooth');
  }
}
