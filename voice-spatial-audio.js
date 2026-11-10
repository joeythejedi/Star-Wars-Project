import { setAudioListener, createSpatialSource, positionAudioSource } from './spatial-audio.js';
// Keep narration central; nearby entities carry live world-position references.
export function createVoiceSpatialAudio(audio) {
  let context,
    panner,
    source,
    analyser,
    samples,
    listener = { position: { x: 0, y: 0, z: 0 }, forward: { x: 0, y: 0, z: -1 } };
  function update(position) {
    if (!context) return;
    setAudioListener(context, listener.position, listener.forward);
    const at = position || {
      x: listener.position.x + listener.forward.x,
      y: listener.position.y + listener.forward.y,
      z: listener.position.z + listener.forward.z,
    };
    positionAudioSource(context, panner, at);
  }
  return {
    setListener(position, forward, current) {
      listener = { position, forward };
      update(current);
    },
    play(position) {
      if (!context) {
        const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AudioContext) return;
        try {
          context = new AudioContext();
          panner = createSpatialSource(context, context.destination, position || listener.position);
          source = context.createMediaElementSource(audio);
          if (context.createAnalyser) {
            analyser = context.createAnalyser();
            analyser.fftSize = 256;
            samples = new Uint8Array(analyser.fftSize);
            source.connect(analyser);
            analyser.connect(panner);
          } else source.connect(panner);
        } catch {
          context?.close();
          context = null;
          return;
        }
      }
      if (context) {
        update(position);
        context.resume().catch(() => {});
      }
    },
    level() {
      if (!analyser || context.state !== 'running') return 0;
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const value of samples) sum += ((value - 128) / 128) ** 2;
      return Math.min(1, Math.sqrt(sum / samples.length) * 5);
    },
    dispose() {
      analyser?.disconnect();
      source?.disconnect();
      panner?.disconnect();
      context?.close();
    },
  };
}
