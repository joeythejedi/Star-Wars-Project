import { node, button } from '../../ui/ship/ship-dom.js';
import { download, subtitles } from './editing.js';
import { box, check, field, popup, modal, row } from './workbench.js';
import { visibleCaption } from './pacing.js';
import { paintFrame, canRecord } from './playback.js';

export function voiceTools(film, takes, done) {
  const text = node('textarea');
  text.rows = 4;
  text.placeholder = 'Mira = Mee rah';
  text.value = film.dictionary || '';
  const files = node('input');
  files.type = 'file';
  files.accept = 'audio/*';
  files.multiple = true;
  const folder = node('input');
  folder.type = 'file';
  folder.webkitdirectory = true;
  folder.multiple = true;
  const report = node('p'),
    pending = new Map();
  const apply = button('Apply', () => {
    film.dictionary = text.value.trim();
    for (const [n, take] of pending) film.shots[n - 1].take = take;
    modal().close();
    done();
  });
  async function read(e) {
    pending.clear();
    apply.disabled = folder.disabled = files.disabled = true;
    const conflicts = new Set(),
      skipped = [];
    report.textContent = 'Reading files…';
    for (const file of e.target.files) {
      const n = Number(file.name.match(/^(?:shot[ _-]*)?(\d+)(?=[ _.\-]|$)/i)?.[1]);
      if (!n || n > film.shots.length) {
        skipped.push(file.name);
        continue;
      }
      if (pending.has(n) || conflicts.has(n)) {
        pending.delete(n);
        conflicts.add(n);
        continue;
      }
      try {
        const audio = await takes.decode(file);
        pending.set(n, { file, seconds: audio.duration });
      } catch {
        skipped.push(file.name);
      }
    }
    const missing = film.shots.flatMap((s, i) => (!pending.has(i + 1) && !s.take ? [i + 1] : []));
    report.textContent =
      pending.size +
      ' matched · ' +
      [...pending.keys()].filter((n) => film.shots[n - 1].take).length +
      ' replacements. Duplicates skipped – ' +
      ([...conflicts].join(', ') || 'none') +
      '. Missing shots – ' +
      (missing.join(', ') || 'none') +
      '. Unmatched – ' +
      (skipped.join(', ') || 'none');
    apply.disabled = folder.disabled = files.disabled = false;
  }
  files.onchange = folder.onchange = read;
  popup(
    'Pronunciation & takes',
    box(
      field('One pronunciation per line', text),
      node('small', 'Use name = pronunciation. Only browser speech changes.'),
      node('hr'),
      node('strong', 'Match recordings to shot numbers'),
      node('small', 'Use file names like 001.wav or Shot 2.mp3. Duplicate numbers are skipped.'),
      field('Choose recordings', files),
      field('Or select a folder', folder),
      report,
      apply
    )
  );
}
const enabled = (film, s) => s.take && (s.dialogue ? film.dialogue : film.narration);
export function exportPanel(film, title, preview, record, offline) {
  const captions = check('Burn subtitles into the video', true);
  const audio = film.shots.filter((s) => enabled(film, s));
  const missing = film.shots.flatMap((s, i) => (s.dialogue && !enabled(film, s) ? [i + 1] : []));
  const info = node(
    'p',
    audio.length +
      ' of ' +
      film.shots.length +
      ' shots have enabled recordings. Browser speech is playback only.'
  );
  const list = node('details');
  list.append(
    node('summary', missing.length + ' silent dialogue shots'),
    node('p', missing.join(', ') || 'None'),
    ...audio.map((s) => node('p', 'Shot ' + (s.ordinal + 1) + ' · ' + s.take.file.name))
  );
  const real = button('Record in real time', () =>
    record(captions.firstChild.checked, !!audio.length)
  );
  real.disabled = !canRecord();
  const fixed = button('Render at 24 fps', () =>
    offline(captions.firstChild.checked, !!audio.length)
  );
  fixed.disabled = !window.VideoEncoder || (!!audio.length && !window.AudioEncoder);
  const srt = button('Download SRT', () =>
    download(new Blob([subtitles(film)], { type: 'text/plain;charset=utf-8' }), title + '.srt')
  );
  popup(
    'Export film',
    box(
      info,
      list,
      row(
        button('Preview 12s from here', () => {
          modal().close();
          preview();
        }),
        srt
      ),
      captions,
      node(
        'p',
        '720p WebM · Keep the tab visible. Fixed frame rendering can run slower than playback to protect motion and timing. Use shorter chapters for long films.'
      ),
      row(real, fixed)
    )
  );
}

// webm-muxer 5.1.4 is vendored under MIT for local, offline rendering.
// Encode on the film clock instead of wall time. Only one shot of PCM is
// resampled at a time, and the encoders are drained before queues grow.
export async function fixedExport({
  film,
  view,
  director,
  takes,
  title,
  captions,
  audio,
  signal,
  progress,
}) {
  const { Muxer, ArrayBufferTarget } = await import('../../../vendor/webm-muxer/webm-muxer.js');
  const target = new ArrayBufferTarget(),
    w = 1280,
    h = 720,
    fps = 24;
  const mux = new Muxer({
    target,
    video: { codec: 'V_VP8', width: w, height: h, frameRate: fps },
    audio: audio ? { codec: 'A_OPUS', numberOfChannels: 1, sampleRate: 48000 } : undefined,
    firstTimestampBehavior: 'offset',
  });
  const output = node('canvas');
  output.width = w;
  output.height = h;
  const ctx = output.getContext('2d');
  let failure;
  const error = (e) => (failure = e);
  const video = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error });
  const sound = audio
    ? new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error })
    : null;
  try {
    video.configure({ codec: 'vp8', width: w, height: h, bitrate: 4500000, framerate: fps });
    sound?.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 1, bitrate: 96000 });
    let frame = 0,
      sample = 0;
    for (const shot of film.shots) {
      signal.throwIfAborted();
      const end = shot.start + shot.length;
      let pcm;
      if (enabled(film, shot)) {
        const buffer = await takes.decode(shot.take.file);
        const context = new OfflineAudioContext(1, Math.ceil(buffer.duration * 48000), 48000);
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.start();
        pcm = (await context.startRendering()).getChannelData(0);
      }
      while (frame / fps < end) {
        signal.throwIfAborted();
        if (failure) throw failure;
        const time = frame / fps,
          t = time - shot.start,
          f = Math.min(1, t / shot.contentLength);
        const level =
          t >= shot.contentLength ? 0 : pcm ? takes.level(shot.take.file, t) : undefined;
        director.render(film, shot, f, time, true, level, true);
        paintFrame(
          ctx,
          view,
          shot,
          captions && t < shot.contentLength ? visibleCaption(shot, f) : '',
          director
        );
        const picture = new VideoFrame(output, {
          timestamp: Math.round(time * 1e6),
          duration: Math.round(1e6 / fps),
        });
        video.encode(picture, { keyFrame: frame % 48 === 0 });
        picture.close();
        frame++;
        while (sound && sample < Math.min(frame / fps, end) * 48000) {
          const n = Math.min(960, Math.round(end * 48000) - sample);
          if (n <= 0) break;
          const data = new Float32Array(n),
            pos = sample - Math.round(shot.start * 48000);
          if (pcm) data.set(pcm.subarray(pos, pos + n));
          const chunk = new AudioData({
            format: 'f32',
            numberOfChannels: 1,
            numberOfFrames: n,
            sampleRate: 48000,
            timestamp: Math.round((sample * 1e6) / 48000),
            data,
          });
          sound.encode(chunk);
          chunk.close();
          sample += n;
        }
        if (video.encodeQueueSize > 8 || sound?.encodeQueueSize > 30)
          await Promise.all([video.flush(), sound?.flush()]);
        if (frame % 4 === 0) {
          progress(Math.floor((100 * time) / film.length));
          await new Promise((r) => setTimeout(r, 0));
        }
      }
    }
    await Promise.all([video.flush(), sound?.flush()]);
    if (failure) throw failure;
    signal.throwIfAborted();
    mux.finalize();
    download(new Blob([target.buffer], { type: 'video/webm' }), title + '.webm');
  } finally {
    for (const encoder of [video, sound])
      if (encoder && encoder.state !== 'closed') encoder.close();
  }
}
