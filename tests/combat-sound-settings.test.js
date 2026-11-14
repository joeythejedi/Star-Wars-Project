import test from 'node:test';
import assert from 'node:assert/strict';
import { readCombatSoundSettings, saveCombatSoundSettings } from '../src/audio/combat-sound-settings.js';
test('combat volume and enable persist without overwriting music or legacy settings', () => {
  let value = JSON.stringify({ music: 0.25, effects: 0.3 });
  const storage = { getItem: () => value, setItem: (k, v) => (value = v) };
  assert.deepEqual(readCombatSoundSettings(storage), { enabled: true, volume: 0.65 });
  saveCombatSoundSettings({ enabled: false, volume: 0.2 }, storage);
  assert.deepEqual(readCombatSoundSettings(storage), { enabled: false, volume: 0.2 });
  assert.equal(JSON.parse(value).music, 0.25);
  assert.equal(JSON.parse(value).effects, 0.3);
  saveCombatSoundSettings({ volume: 2 }, storage);
  assert.equal(readCombatSoundSettings(storage).volume, 1);
  assert.equal(readCombatSoundSettings({ getItem: () => '{' }).volume, 0.65);
});

test('Kaiju effects require a gesture, obey shared mute/volume and suspend on pause', async () => {
  const keys = [
    'localStorage',
    'AudioContext',
    'addEventListener',
    'removeEventListener',
    'dispatchEvent',
  ];
  const old = Object.fromEntries(keys.map((k) => [k, globalThis[k]]));
  const bus = new EventTarget();
  let value = '{}',
    oscillators = 0,
    closed = false,
    ctx;
  globalThis.localStorage = { getItem: () => value, setItem: (k, v) => (value = v) };
  for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent'])
    globalThis[k] = bus[k].bind(bus);
  globalThis.AudioContext = class {
    constructor() {
      ctx = this;
      this.state = 'running';
      this.currentTime = 0;
      this.destination = {};
      this.gains = [];
    }
    createGain() {
      const g = {
        gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
        disconnect() {},
      };
      this.gains.push(g);
      return g;
    }
    createOscillator() {
      oscillators++;
      return {
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
        disconnect() {},
        start() {},
        stop() {},
      };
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
  };
  try {
    const { createKaijuAudio } = await import('../src/modes/kaiju/kaiju-audio.js');
    const a = createKaijuAudio();
    a.shot(false);
    assert.equal(oscillators, 0);
    a.unlock();
    a.shot(false);
    assert.equal(oscillators, 2);
    saveCombatSoundSettings({ volume: 0.2 });
    assert.equal(ctx.gains[0].gain.value, 0.2);
    saveCombatSoundSettings({ enabled: false });
    a.shot(false);
    assert.equal(oscillators, 2);
    assert.equal(ctx.gains[0].gain.value, 0);
    saveCombatSoundSettings({ enabled: true });
    a.setActive(false);
    a.shot(false);
    assert.equal(oscillators, 2);
    assert.equal(ctx.state, 'suspended');
    a.setActive(true);
    a.shot(false);
    assert.equal(oscillators, 4);
    a.dispose();
    assert(closed);
  } finally {
    for (const k of keys) {
      if (old[k] === undefined) delete globalThis[k];
      else globalThis[k] = old[k];
    }
  }
});
