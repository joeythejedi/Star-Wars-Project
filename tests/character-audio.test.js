import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharacterAudio } from '../src/audio/character-audio.js';
test('sustained character audio waits for gestures, follows equipment/hero and pauses/mutes/disposes', async () => {
  const previous = {
    Audio: globalThis.Audio,
    localStorage: globalThis.localStorage,
    addEventListener: globalThis.addEventListener,
    removeEventListener: globalThis.removeEventListener,
  };
  const listeners = new Map(),
    created = [];
  let settings = '{}';
  globalThis.localStorage = { getItem: () => settings };
  globalThis.addEventListener = (id, fn) => listeners.set(id, fn);
  globalThis.removeEventListener = (id) => listeners.delete(id);
  globalThis.Audio = class {
    constructor(src) {
      this.src = src;
      this.paused = true;
      created.push(this);
    }
    play() {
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
  try {
    const sound = createCharacterAudio();
    sound.update(0.1, { hero: 'vader', saber: true });
    assert.equal(created.length, 0);
    listeners.get('keydown')();
    sound.update(0.1, { hero: 'vader', saber: true });
    assert.equal(created.length, 2);
    assert(created.every((a) => !a.paused && a.loop && a.volume > 0));
    sound.update(0.1, { hero: 'jango', jet: true });
    assert.equal(created.length, 3);
    assert(created.filter((a) => !a.paused).every((a) => a.src.includes('jetpack')));
    sound.update(0.1, { hero: 'jango', jet: true, active: false });
    assert(created.every((a) => a.paused));
    settings = JSON.stringify({ combatEnabled: false });
    sound.update(0.1, { hero: 'vader', saber: true });
    assert(created.every((a) => a.paused));
    sound.dispose();
    assert.equal(listeners.size, 0);
    assert(created.every((a) => !a.src));
  } finally {
    Object.assign(globalThis, previous);
  }
});
