import test from 'node:test';
import assert from 'node:assert/strict';
import { CombatAudio } from '../src/audio/combat-audio.js';
test('combat effects obey mute, pause, rate limits and disposal without consuming gameplay randomness', () => {
  const oldWindow = globalThis.window,
    oldStorage = globalThis.localStorage,
    random = Math.random;
  let value = '{}',
    ctx,
    tones = 0,
    buffers = 0,
    closed = false;
  globalThis.localStorage = { getItem: () => value, setItem: (k, v) => (value = v) };
  class Context {
    constructor() {
      ctx = this;
      this.currentTime = 1;
      this.state = 'running';
      this.sampleRate = 24000;
      this.destination = {};
    }
    createGain() {
      return {
        gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
      };
    }
    createOscillator() {
      tones++;
      return {
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
        start() {},
        stop() {},
      };
    }
    createBuffer(c, n) {
      return { getChannelData: () => new Float32Array(n) };
    }
    createBufferSource() {
      buffers++;
      return { connect() {}, start() {} };
    }
    createBiquadFilter() {
      return { frequency: { value: 0 }, connect() {} };
    }
    async resume() {
      this.state = 'running';
    }
    async suspend() {
      this.state = 'suspended';
    }
    async close() {
      closed = true;
    }
  }
  globalThis.window = { AudioContext: Context };
  Math.random = () => {
    throw Error('audio used gameplay RNG');
  };
  try {
    const sound = new CombatAudio();
    sound.play('blaster');
    assert.equal(tones, 2);
    sound.play('blaster');
    assert.equal(tones, 2);
    for (const type of [
      'saber',
      'lightning',
      'parry',
      'explosion',
      'enemy-hit',
      'hit',
      'reload',
      'magic',
      'guard',
      'dash',
    ]) {
      ctx.currentTime += 1;
      sound.play(type);
    }
    assert(buffers > 5);
    assert(tones >= 12);
    const before = tones;
    sound.setActive(false);
    sound.play('blaster');
    assert.equal(tones, before);
    sound.setActive(true);
    value = JSON.stringify({ combatEnabled: false });
    sound.play('blaster');
    assert.equal(tones, before);
    value = '{}';
    sound.dispose();
    sound.play('blaster');
    assert.equal(tones, before);
    assert(closed);
  } finally {
    Math.random = random;
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
    if (oldStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = oldStorage;
  }
});
