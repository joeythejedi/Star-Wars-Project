// Short synthesized cues; no downloaded audio or autoplay before a user gesture.
export function createKaijuAudio() {
  let context,
    enabled = false;
  function tone(frequency, duration, gain = 0.08, slide = 0.5, type = 'sine') {
    if (!enabled || !context) return;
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
    volume.connect(context.destination);
    oscillator.start(t);
    oscillator.stop(t + duration);
    oscillator.onended = () => {
      oscillator.disconnect();
      volume.disconnect();
    };
  }
  return {
    async toggle() {
      enabled = !enabled;
      if (enabled) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) {
          enabled = false;
          return false;
        }
        context ||= new Audio();
        await context.resume();
        tone(180, 0.2);
      }
      return enabled;
    },
    roar() {
      tone(73, 0.9, 0.1, 0.35, 'sawtooth');
      tone(43, 1.2, 0.08, 0.55, 'triangle');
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
      context?.close();
    },
  };
}
