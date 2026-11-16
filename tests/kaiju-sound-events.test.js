import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { createKaijuSoundObserver, kaijuSoundAction } from '../src/modes/kaiju/kaiju-sound-events.js';
test('every creature has an original distinct local vocal and every physical action has both cues', () => {
  const manifest = JSON.parse(
      fs.readFileSync(new URL('../assets/audio/manifest.json', import.meta.url))
    ),
    hashes = new Set();
  for (const beast of kaijus) {
    const meta = manifest['kaiju-' + beast.id];
    assert.equal(meta.creature, beast.id);
    const bytes = fs.readFileSync(new URL('../assets/audio/' + meta.file, import.meta.url));
    assert(bytes.length > meta.duration * 15000);
    hashes.add(bytes.toString('base64'));
    for (const name of beast.phases.flatMap((p) => p.attacks))
      for (const stage of ['windup', 'impact']) {
        const cue = manifest[`kaiju-${kaijuSoundAction(name)}-${stage}`];
        assert(cue, name);
        assert(fs.existsSync(new URL('../assets/audio/' + cue.file, import.meta.url)));
      }
  }
  assert.equal(hashes.size, 27);
});
test('attack sound observer follows actual windup and impact deadlines, coalesces volleys and freezes on pause', () => {
  const calls = [],
    audio = {
      attack: (...v) => calls.push(['attack', ...v]),
      creature: (...v) => calls.push(['creature', ...v]),
    },
    observer = createKaijuSoundObserver(audio);
  const s = {
    status: 'playing',
    transition: 0,
    time: 1,
    boss: { x: 0, z: -7 },
    beast: { id: 'gorog', height: 29 },
    attack: { name: 'fist' },
    hazards: [{ age: 0, warning: 1, attackName: 'fist', x: 2, z: 3 }],
  };
  observer.update(s);
  assert.equal(calls.length, 2);
  observer.update(s);
  assert.equal(calls.length, 2);
  s.status = 'paused';
  s.hazards[0].age = 1;
  observer.update(s);
  assert.equal(calls.length, 2);
  s.status = 'playing';
  observer.update(s);
  assert.equal(calls.at(-1)[2], 'impact');
  assert.equal(calls.length, 3);
  observer.update(s);
  assert.equal(calls.length, 3);
  s.hazards.push({ age: 1, warning: 1, attackName: 'fist', x: 4, z: 3 });
  observer.update(s);
  assert.equal(calls.length, 3);
  s.time += 0.2;
  s.hazards.push({ age: 1, warning: 1, attackName: 'fist', x: 5, z: 3 });
  observer.update(s);
  assert.equal(calls.length, 4);
});

test('a creature defeat adds one low final vocal and cannot restart it on subsequent result frames', () => {
  const calls = [],
    observer = createKaijuSoundObserver({ attack() {}, creature: (...args) => calls.push(args) }),
    s = { status: 'won', beast: { id: 'rancor', height: 12 }, boss: { x: 0, z: -7 } };
  observer.update(s);
  observer.update(s);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0][2], { gain: 0.4, rate: 0.68 });
});

test('pain gestures follow real phase health loss, are rate limited, and never treat a phase reset as injury', () => {
  const calls = [],
    observer = createKaijuSoundObserver({ attack() {}, creature: (...args) => calls.push(args) });
  const s = {
    status: 'playing',
    transition: 0,
    phase: 0,
    phaseHp: 100,
    time: 0,
    boss: { x: 0, z: 0 },
    beast: { id: 'gorog', height: 29 },
    attack: null,
    hazards: [],
  };
  observer.update(s);
  assert.equal(calls.length, 0);
  s.phaseHp = 90;
  s.time = 1;
  observer.update(s);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][2].event, 'pain');
  s.phaseHp = 80;
  s.time = 2;
  observer.update(s);
  assert.equal(calls.length, 1);
  s.phase = 1;
  s.phaseHp = 50;
  s.time = 5;
  observer.update(s);
  assert.equal(calls.length, 1);
  s.phaseHp = 40;
  s.time = 6;
  observer.update(s);
  assert.equal(calls.length, 2);
  s.status = 'paused';
  s.phaseHp = 30;
  s.time = 9;
  observer.update(s);
  assert.equal(calls.length, 2);
});
