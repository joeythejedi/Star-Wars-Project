import { relayLine } from './relay.js';
import { prepareStage } from './continuity.js';
import { subtitleCues } from './pacing.js';
import { duration } from './screenplay.js';

export function prepare(film) {
  let end = 0;
  let activeScene, held;
  const savedHands = new Map();

  for (const scene of film.scenes) scene.members = [];
  for (const shot of film.shots) {
    if (shot.take?.relay && shot.take.relay !== relayLine(shot)?.[0]) delete shot.take;
    shot.start = end;
    shot.cues = subtitleCues(shot.text);
    shot.contentLength = Math.max(
      shot.seconds || (shot.take?.relay ? 0 : duration(shot)),
      shot.take ? shot.take.seconds + 0.4 : 0.1
    );
    shot.length = shot.contentLength + (shot.hold || 0);
    end += shot.length;
    if (activeScene !== shot.scene) {
      if (activeScene !== undefined) savedHands.set(activeScene, held);
      activeScene = shot.scene;
      const scene = film.scenes[activeScene];
      held = new Map(scene.returning ? savedHands.get(scene.resume) : undefined);
    }
    const group = film.scenes[shot.scene].members;
    if (!['Talk', 'Nod'].includes(shot.action)) held.delete(shot.actor);
    shot.held = Object.fromEntries(held);
    if (['Aim', 'Shoot'].includes(shot.action)) held.set(shot.actor, 'Aim');
    if (['Ignite', 'Strike', 'Guard'].includes(shot.action)) held.set(shot.actor, 'Guard');

    for (const name of [
      shot.actor,
      ...(shot.beatActors || []).slice(1),
      ...(shot.others || []),
      ...(shot.withActors || []),
      shot.listener,
    ])
      if (name && !group.includes(name)) group.push(name);
  }
  for (const scene of film.scenes) {
    if (scene.returning && film.scenes[scene.resume]) {
      const prior = film.scenes[scene.resume].members;
      scene.members = [...new Set([...prior, ...scene.members])];
    }
  }
  for (const scene of film.scenes)
    if (!scene.members.length && film.cast.length === 1) scene.members.push(film.cast[0].name);

  prepareStage(film);
  film.length = end;
}
export function voices(includeOnline = false) {
  return (
    window.speechSynthesis
      ?.getVoices()
      .filter((v) => /^en(?:[-_]|$)/i.test(v.lang) && (includeOnline || v.localService))
      .sort(
        (a, b) => Number(b.default) - Number(a.default) || a.name.localeCompare(b.name, 'en')
      ) || []
  );
}
// A cancelled utterance may still fire its callback, so only its own token can finish a line.
export function createSpeech(onError) {
  let current = null,
    spokenIndex,
    started,
    boundary;
  const synth = window.speechSynthesis;
  function stop() {
    spokenIndex = undefined;
    if (!current) return;
    current = null;
    synth.cancel();
  }
  function speak(shot, person, index) {
    stop();
    const available = voices(true).filter((v) => v.localService || v.voiceURI === person.voice);
    if (!available.length || !window.SpeechSynthesisUtterance) return;

    const cues = shot.cues || [{ text: shot.text }];
    function read(part) {
      const line = new SpeechSynthesisUtterance(cues[part].text);
      line.voice =
        available.find((v) => v.voiceURI === person.voice) || available[index % available.length];
      line.lang = line.voice.lang.replace('_', '-');
      const question = /[?]$/.test(line.text);
      const hesitant = /…|\.\.\.|—$/.test(line.text);
      const inflection =
        { Quiet: -0.04, Angry: -0.05, Excited: 0.09, Sad: -0.08, Afraid: 0.1 }[shot.mood] || 0;
      line.pitch = Math.max(
        0.5,
        Math.min(1.8, (person.pitch || 1) + inflection + (question ? 0.045 : 0))
      );
      line.rate =
        { Quiet: 0.88, Angry: 1.09, Excited: 1.13, Sad: 0.84, Afraid: 1.06 }[shot.mood] || 0.97;
      line.rate *= (person.rate || 1) * (hesitant ? 0.88 : 1);
      started = boundary = null;
      line.onstart = () => {
        if (current === line) started = performance.now();
      };
      line.onboundary = (event) => {
        if (current === line && event.name !== 'sentence') boundary = performance.now();
      };
      line.volume = shot.mood === 'Quiet' ? 0.67 : 1;
      current = line;
      spokenIndex = part;
      line.onend = () => {
        if (current !== line) return;
        if (part + 1 < cues.length) read(part + 1);
        else current = null; // Hold the final subtitle until the cut.
      };
      line.onerror = () => {
        if (current === line) {
          current = null;
          spokenIndex = undefined;
          onError();
        }
      };
      try {
        synth.speak(line);
      } catch {
        current = null;
        spokenIndex = undefined;
        onError();
      }
    }
    read(0);
  }
  return {
    speak,
    stop,
    get spokenIndex() {
      return spokenIndex;
    },
    get level() {
      if (!current || started === null) return 0;
      const elapsed = performance.now() - (boundary ?? started);
      const strength = boundary === null ? 0.85 : Math.max(0.08, 1 - elapsed / 530);
      return strength * Math.abs(Math.sin(elapsed * 0.016));
    },
    get busy() {
      return !!current;
    },
  };
}
export const canRecord = () =>
  !!(
    window.MediaRecorder &&
    HTMLCanvasElement.prototype.captureStream &&
    MediaRecorder.isTypeSupported('video/webm')
  );
export function recordFilm(view, title, outputAudio, complete, captions, director) {
  const output = document.createElement('canvas');
  output.width = 1280;
  output.height = 720;
  const ctx = output.getContext('2d'),
    stream = output.captureStream(30);
  if (outputAudio) stream.addTrack(outputAudio.stream.getAudioTracks()[0]);
  const recorder = new MediaRecorder(stream, {
    mimeType: 'video/webm',
    videoBitsPerSecond: 4500000,
  });
  const chunks = [];
  let cancelled = false;
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  recorder.onerror = () => {
    cancelled = true;
  };
  recorder.onstop = () => {
    stream.getTracks().forEach((t) => t.stop());
    if (!cancelled && chunks.length) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
      link.download = title + '.webm';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }
    complete(!cancelled && chunks.length > 0);
  };
  recorder.start(1000);
  return {
    outputAudio,
    frame(shot, caption) {
      paintFrame(ctx, view, shot, captions ? caption : '', director);
    },
    stop(cancel = false) {
      cancelled ||= cancel;
      if (recorder.state !== 'inactive') recorder.stop();
    },
  };
}

// Browser speech isn't routable into a MediaStream. User-supplied takes are, so keep
// the original file in the local film and decode only when the shot needs it.
export function createTakes() {
  let audio,
    source,
    request = 0;
  const cache = new WeakMap(),
    levels = new WeakMap();
  function context() {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    return audio;
  }
  async function decode(file) {
    const ctx = context();
    if (!cache.has(file))
      cache.set(
        file,
        file.arrayBuffer().then((data) => ctx.decodeAudioData(data))
      );
    const buffer = await cache.get(file);
    if (!levels.has(file)) {
      const data = buffer.getChannelData(0),
        step = Math.round(buffer.sampleRate / 30);
      const envelope = new Float32Array(Math.ceil(data.length / step));
      for (let i = 0; i < data.length; i += step) {
        let power = 0;
        for (let j = i; j < Math.min(data.length, i + step); j++) power += data[j] ** 2;
        envelope[i / step] = Math.min(1, Math.max(0, Math.sqrt(power / step) - 0.009) * 9);
      }
      levels.set(file, envelope);
    }
    return buffer;
  }
  function stop() {
    request++;
    source?.stop();
    source = null;
  }
  async function play(file, offset, output) {
    stop();
    const token = request;
    const buffer = await decode(file);
    if (token !== request || offset >= buffer.duration) return;
    source = context().createBufferSource();
    source.buffer = buffer;
    source.connect(output || audio.destination);
    source.start(0, offset);
  }
  return {
    decode,
    stop,
    play,
    level: (file, t) => levels.get(file)?.[Math.floor(t * 30)] || 0,
    output: () => context().createMediaStreamDestination(),
  };
}

export function paintFrame(ctx, view, shot, caption, director) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height;
  ctx.drawImage(view, 0, 0, w, h);
  director.composite(ctx);
  if (!caption) return;
  ctx.textAlign = 'center';
  ctx.font = '600 29px system-ui';
  const lines = [];
  let line = '';
  for (const word of caption.split(/\s+/)) {
    if (line && ctx.measureText(line + ' ' + word).width > w * 0.84) {
      lines.push(line);
      line = '';
    }
    line = line ? line + ' ' + word : word;
  }
  lines.push(line);
  const top = h - 51 - 38 * lines.length;
  const gradient = ctx.createLinearGradient(0, top - 99, 0, h);
  gradient.addColorStop(0, 'transparent');
  gradient.addColorStop(1, '#01040bee');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, top - 99, w, h - top + 99);
  ctx.shadowColor = 'black';
  ctx.shadowBlur = 5;
  ctx.fillStyle = 'white';
  lines.forEach((text, i) => ctx.fillText(text, w / 2, top + 38 * (i + 1), w * 0.93));
  if (shot.dialogue) {
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = '#ffdb98';
    ctx.fillText(shot.actor.toUpperCase(), w / 2, top - 3);
  }
  ctx.shadowBlur = 0;
}
