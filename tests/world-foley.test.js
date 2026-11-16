import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorldFoley, environmentAudioProfile } from '../src/audio/world-foley.js';
test('terrain foley follows real grounded travel, not held inputs, jumps, teleports or paused time', () => {
  const old = {
    Audio: globalThis.Audio,
    localStorage: globalThis.localStorage,
    addEventListener: globalThis.addEventListener,
    removeEventListener: globalThis.removeEventListener,
    random: Math.random,
  };
  let settings = '{}';
  const listeners = new Map(),
    played = [],
    created = [];
  globalThis.localStorage = { getItem: () => settings };
  globalThis.addEventListener = (id, f) => listeners.set(id, f);
  globalThis.removeEventListener = (id) => listeners.delete(id);
  globalThis.Audio = class {
    constructor() {
      this.src = '';
      this.paused = true;
      created.push(this);
    }
    play() {
      played.push(this.src);
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
    removeAttribute() {
      this.src = '';
    }
    load() {}
  };
  Math.random = () => {
    throw Error('audio consumed gameplay RNG');
  };
  try {
    const f = createWorldFoley(),
      update = (x, more = {}) => f.update(0.05, { position: { x, z: 0 }, biome: 'ship', ...more });
    update(0);
    assert.equal(played.length, 0);
    listeners.get('keydown')();
    update(0);
    assert(played.some((s) => s.includes('ambient-industrial')));
    update(0);
    assert.equal(played.filter((s) => s.includes('step-')).length, 0);
    update(1);
    update(2);
    assert.equal(played.filter((s) => s.includes('step-metal')).length, 1);
    update(4, { grounded: false });
    update(5);
    assert.equal(played.filter((s) => s.includes('step-')).length, 1);
    update(30);
    assert.equal(played.filter((s) => s.includes('step-')).length, 1);
    update(31, { active: false });
    assert(created.every((a) => a.paused));
    settings = JSON.stringify({ effects: 0, combatEnabled: false });
    update(32);
    assert(created.every((a) => a.paused));
    f.dispose();
    assert.equal(listeners.size, 0);
    assert(created.every((a) => !a.src));
  } finally {
    globalThis.Audio = old.Audio;
    globalThis.localStorage = old.localStorage;
    globalThis.addEventListener = old.addEventListener;
    globalThis.removeEventListener = old.removeEventListener;
    Math.random = old.random;
  }
});
test('environment beds and footsteps fit the established map biomes', () => {
  for (const [biome, step, bed] of [
    ['ship', 'metal', 'industrial'],
    ['desert', 'sand', 'wind'],
    ['jungle', 'soft', 'forest'],
    ['ocean', 'stone', 'tidal'],
    ['marsh', 'soft', 'wetlands'],
    ['temple', 'stone', 'sanctuary'],
    ['cave', 'stone', 'wind'],
  ])
    assert.deepEqual(environmentAudioProfile(biome), { step, bed });
});
