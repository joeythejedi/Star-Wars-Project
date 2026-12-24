import { subtitleCues } from './pacing.js';
import { duration } from './screenplay.js';

export function prepare(film) {
  let end = 0;
  let activeScene, held;

  for (const scene of film.scenes) scene.members = [];
  for (const shot of film.shots) {
    shot.start = end;
    shot.cues = subtitleCues(shot.text);
    shot.length = Math.max(duration(shot), (shot.take?.seconds || 0) + 0.4);
    end += shot.length;
    if (activeScene !== shot.scene) {
      activeScene = shot.scene;
      held = new Map();
    }
    const group = film.scenes[shot.scene].members;
    if (!['Talk', 'Nod'].includes(shot.action)) held.delete(shot.actor);
    shot.held = Object.fromEntries(held);
    if (['Aim', 'Shoot'].includes(shot.action)) held.set(shot.actor, 'Aim');
    if (['Ignite', 'Strike', 'Guard'].includes(shot.action)) held.set(shot.actor, 'Guard');

    for (const name of [shot.actor, ...(shot.others || [])])
      if (name && !group.includes(name)) group.push(name);
  }
  for (const scene of film.scenes)
    if (!scene.members.length && film.cast.length === 1) scene.members.push(film.cast[0].name);
  // Use nearby lines for the supporting cast, keeping blocking stable across cuts.
  film.shots.forEach((shot, i) => {
    const all = film.scenes[shot.scene].members;
    if (shot.scenery) {
      shot.members = [];
      return;
    }
    shot.actor ||= all[0] || '';
    const nearby = new Set([shot.actor, ...(shot.others || [])]);
    for (const step of [-1, 1, -2, 2]) {
      const other = film.shots[i + step];
      if (other?.scene === shot.scene && other.actor) nearby.add(other.actor);
    }
    // Reserve the four places for the lead and explicit extras before filling gaps.
    const visible = new Set([...nearby].slice(0, 4));
    shot.members = all.filter((name) => visible.has(name));
  });
  film.length = end;
}
export function voices(includeOnline = false) {
  return (
    window.speechSynthesis
      ?.getVoices()
      .filter((v) => includeOnline || v.localService)
      .sort((a, b) => Number(b.lang.startsWith('en')) - Number(a.lang.startsWith('en'))) || []
  );
}
// A cancelled utterance may still fire its callback, so only its own token can finish a line.
export function createSpeech(onError) {
  let current = null,
    spokenIndex;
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
    const english = available.filter((v) => v.lang.startsWith('en'));
    const list = english.length ? english : available;
    const cues = shot.cues || [{ text: shot.text }];
    function read(part) {
      const line = new SpeechSynthesisUtterance(cues[part].text);
      line.voice = available.find((v) => v.voiceURI === person.voice) || list[index % list.length];
      line.lang = line.voice.lang;
      line.pitch = person.pitch;
      line.rate =
        { Quiet: 0.88, Angry: 1.09, Excited: 1.13, Sad: 0.84, Afraid: 1.06 }[shot.mood] || 0.97;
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
export function recordFilm(view, title, outputAudio, complete) {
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
      const w = output.width,
        h = output.height;
      ctx.drawImage(view, 0, 0, w, h);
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
  const cache = new WeakMap();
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
    return cache.get(file);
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
  return { decode, stop, play, output: () => context().createMediaStreamDestination() };
}
