import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createBattleObjectives } from '../src/ui/battle-objectives.js';
import { arenaOffers } from '../src/modes/arena/survival-arena-rules.js';
import { createVoiceDirector } from '../src/audio/voice-director.js';
test('generic post-objective authorizations disappear while authored uploads remain playable', () => {
  const relays = Array.from({ length: 3 }, () => ({
    active: false,
    group: { position: new THREE.Vector3() },
  }));
  let reinforcements = 0;
  const api = {
    radio: () => {},
    reinforce: () => reinforcements++,
    pulse: () => {},
    text: () => {},
    prompt: () => {},
  };
  const simple = createBattleObjectives(
    'naboo',
    true,
    relays,
    { position: new THREE.Vector3() },
    'recovery',
    api
  );
  simple.update(0.05, new THREE.Vector3(), false, true);
  assert(simple.complete);
  assert.equal(reinforcements, 0);
  const authored = createBattleObjectives(
    'coruscant',
    true,
    relays,
    { position: new THREE.Vector3() },
    'recovery',
    api
  );
  authored.update(0.05, new THREE.Vector3(), false, true);
  assert(!authored.complete);
  assert(authored.snapshot().authored);
  assert.equal(reinforcements, 1);
});
test('new Arena offers do not contain duplicate legacy medical consumables', () => {
  for (let i = 0; i < 30; i++) {
    const offers = arenaOffers({}, () => i / 30);
    assert(offers.every((p) => !['recovery', 'reserve'].includes(p.id)));
    assert.equal(offers.length, 6);
  }
});
test('large voice pools cycle through unheard lines before repeating; paired performances stay independent', () => {
  const heard = [];
  const d = createVoiceDirector({
    content: { hero: { lines: { hurt: ['a', 'b', 'c', 'd'], arrival: ['one', 'two'] } } },
    random: () => 0,
    play: (l, done) => {
      heard.push(l);
      done();
    },
  });
  d.reset('hero');
  for (let i = 0; i < 4; i++) {
    d.emit('hurt');
    for (let t = 0; t < 45; t++) d.step(0.1);
  }
  assert.equal(new Set(heard.map((l) => l.text)).size, 4);
  d.emit('arrival');
  d.step(0.1);
  d.emit('arrival');
  d.step(0.1);
  assert.deepEqual(
    heard.slice(-2).map((l) => l.text),
    ['one', 'one']
  );
});
