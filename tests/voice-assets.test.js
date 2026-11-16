import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { voiceContent } from '../src/audio/voice-content.js';
import { voiceManifestURL } from '../src/audio/voice-audio.js';
const root = path.resolve(import.meta.dirname, '..');
test('every shipped voice line has matching text, a finite in-bounds audio cue and a real MP3 asset', () => {
  const script = JSON.parse(fs.readFileSync(path.join(root, 'tools/voice-script.json')));
  assert.deepEqual(script, voiceContent);
  let total = 0;
  for (const [id, profile] of Object.entries(voiceContent)) {
    if (['depa', 'yaddle', 'bane', 'traya'].includes(id))
      assert.equal(profile.name, id, 'voice bank ownership');
    const file = path.join(root, 'assets/voices', id);
    const data = JSON.parse(fs.readFileSync(file + '.json'));
    assert.equal(data.speaker, id);
    assert(data.duration > 1);
    const mp3 = fs.readFileSync(file + '.mp3');
    assert(mp3.length > data.duration * 8000 * 0.95, id + ' complete audio length');
    assert.match(data.signature, /^[a-f0-9]{64}$/);
    assert(mp3.subarray(0, 3).toString() === 'ID3' || mp3[0] === 255, id + ' MP3 header');
    let end = 0;
    for (const [event, lines] of Object.entries(profile.lines)) {
      assert.equal(data.cues[event]?.length, lines.length, `${id}/${event}`);
      data.cues[event].forEach((cue, i) => {
        assert.equal(cue.text, lines[i], `${id}/${event}/${i}`);
        assert(Number.isFinite(cue.start) && Number.isFinite(cue.duration) && cue.duration > 0.1);
        assert(
          cue.start >= end - 0.0001 && cue.start + cue.duration <= data.duration + 0.0001,
          `${id}/${event}/${i} bounds`
        );
        end = cue.start + cue.duration;
        total++;
      });
    }
  }
  assert.equal(total, 4216);
});

test('development server serves real seekable MP3 byte ranges and rejects invalid ranges', async (t) => {
  const { spawn } = await import('node:child_process');
  const { createServer } = await import('node:net');
  const { once } = await import('node:events');
  const reserve = createServer();
  reserve.listen(0, '127.0.0.1');
  await once(reserve, 'listening');
  const port = reserve.address().port;
  await new Promise((resolve) => reserve.close(resolve));
  const child = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(() => child.kill());
  await Promise.race([
    once(child.stdout, 'data'),
    new Promise((_, reject) => {
      const timer = setTimeout(() => reject(Error('Voice HTTP server startup timeout')), 20000);
      timer.unref();
    }),
  ]);
  const url = `http://127.0.0.1:${port}/assets/voices/aayla.mp3`;
  const bytes = fs.readFileSync(path.join(root, 'assets/voices/aayla.mp3'));
  const response = await fetch(url);
  assert.equal(response.headers.get('content-type'), 'audio/mpeg');
  assert.equal(Number(response.headers.get('content-length')), bytes.length);
  await response.arrayBuffer();
  for (const [range, start, end] of [
    ['bytes=0-31', 0, 31],
    ['bytes=100-', 100, bytes.length - 1],
    ['bytes=-32', bytes.length - 32, bytes.length - 1],
  ]) {
    const r = await fetch(url, { headers: { Range: range } });
    assert.equal(r.status, 206);
    assert.equal(r.headers.get('content-range'), `bytes ${start}-${end}/${bytes.length}`);
    assert.deepEqual(Buffer.from(await r.arrayBuffer()), bytes.subarray(start, end + 1));
  }
  for (const range of ['bytes=999999999-', 'bytes=5-2', 'bytes=-', 'bytes=garbage'])
    assert.equal((await fetch(url, { headers: { Range: range } })).status, 416);
  const head = await fetch(url, { method: 'HEAD' });
  assert.equal((await head.arrayBuffer()).byteLength, 0);
  assert.equal(Number(head.headers.get('content-length')), bytes.length);
});

test('upgraded alien sprites retain non-English captions and short reactions with revisioned audio', () => {
  for (const id of ['embo', 'poggle', 'tarfful', 'enemy-geonosian', 'civilian-alien']) {
    const profile = voiceContent[id];
    const data = JSON.parse(fs.readFileSync(path.join(root, 'assets/voices', id + '.json')));
    assert.equal(profile.performance, id === 'embo' ? 'alien-v2' : 'alien-v1');
    assert.deepEqual(data.performance, {
      style: profile.performance,
      version: id === 'embo' ? 2 : 1,
    });
    assert(
      Object.values(profile.lines)
        .flat()
        .every((line) => line.startsWith('['))
    );
    const reactions = data.cues.hurt || data.cues.death;
    const speech = data.cues.mission || data.cues.combat;
    const mean = (cues) => cues.reduce((n, cue) => n + cue.duration, 0) / cues.length;
    assert(mean(reactions) < mean(speech), id + ' reactions are shorter than conversation');
  }
});

test('spoken hero hurt pools contain ten brief exertions rather than dialogue sentences', () => {
  let revised = 0;
  for (const [id, profile] of Object.entries(voiceContent)) {
    if (!profile.shortHurt) continue;
    revised++;
    assert.equal(profile.lines.hurt.length, 10);
    const data = JSON.parse(fs.readFileSync(path.join(root, 'assets/voices', id + '.json')));
    for (const cue of data.cues.hurt) {
      assert(cue.text.length < 24, id + ' concise caption');
      if (profile.exertion) {
        assert(cue.text.startsWith('['), id + ' nonverbal caption');
        assert.equal(data.exertion.style, 'vocal-v1');
      }
      assert(cue.duration <= 0.951, id + ' brief reaction');
    }
  }
  assert.equal(revised, 61);
});

test('every spoken hero ships its explicit direction revision and native aliens never fall back to English stock speech', () => {
  const styles = new Set(['measured', 'warm', 'brisk', 'command', 'menacing', 'dry', 'lively']);
  let directed = 0;
  for (const [id, profile] of Object.entries(voiceContent)) {
    if (!profile.lines.arrival) continue;
    const bank = JSON.parse(fs.readFileSync(path.join(root, 'assets/voices', id + '.json')));
    if (profile.mode === 'speech') {
      assert(styles.has(profile.direction), id);
      assert.deepEqual(bank.direction, { style: profile.direction, version: 3 }, id);
      directed++;
    } else if (profile.mode === 'droid') {
      assert(profile.electronicReactions);
      assert.equal(bank.direction.style, profile.direction);
    } else {
      assert(['alien-v1', 'alien-v2'].includes(profile.performance));
      assert(
        Object.values(profile.lines)
          .flat()
          .every((line) => line.startsWith('['))
      );
    }
  }
  assert.equal(directed, 60);
});

test('voice manifest cache identity changes with dialogue, voice assignment and delivery profile', () => {
  const profile = voiceContent.rex;
  const first = voiceManifestURL('rex', profile);
  assert.equal(first, voiceManifestURL('rex', structuredClone(profile)));
  assert.match(first, /^assets\/voices\/rex\.json\?v=delivery5-/);
  assert.notEqual(first, voiceManifestURL('rex', { ...profile, direction: 'measured' }));
  assert.notEqual(first, voiceManifestURL('rex', { ...profile, pitch: 0.8 }));
  const edited = structuredClone(profile);
  edited.lines.arrival[0] += ' Move.';
  assert.notEqual(first, voiceManifestURL('rex', edited));
});
