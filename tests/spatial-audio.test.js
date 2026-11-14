import test from 'node:test';
import assert from 'node:assert/strict';
import { setAudioListener, createSpatialSource, positionAudioSource } from '../src/audio/spatial-audio.js';
import { createVoiceSpatialAudio } from '../src/audio/voice-spatial-audio.js';
const parameter = () => ({
  value: 0,
  setValueAtTime(v) {
    this.value = v;
  },
});
const vector = () =>
  Object.fromEntries(
    ['position', 'forward', 'up'].flatMap((p) => ['X', 'Y', 'Z'].map((a) => [p + a, parameter()]))
  );
test('world audio uses finite positions, distance attenuation and rotating HRTF listener; UI bypasses spatial nodes', () => {
  const output = {},
    context = {
      currentTime: 2,
      listener: vector(),
      createPanner() {
        return {
          ...vector(),
          connect(v) {
            this.output = v;
          },
        };
      },
    };
  setAudioListener(context, { x: 2, y: 3, z: 4 }, { x: 1, y: 0, z: 0 });
  assert.equal(context.listener.positionZ.value, 4);
  assert.equal(context.listener.forwardX.value, 1);
  const p = createSpatialSource(context, output, { x: -8, y: 1, z: 6 });
  assert.equal(p.panningModel, 'HRTF');
  assert.equal(p.distanceModel, 'inverse');
  assert.equal(p.refDistance, 8);
  assert.equal(p.output, output);
  assert.equal(p.positionX.value, -8);
  positionAudioSource(context, p, { x: 9, y: 0, z: 0 });
  assert.equal(p.positionX.value, 9);
  assert.equal(createSpatialSource(context, output), output);
  assert.equal(createSpatialSource(context, output, { x: NaN, y: 0, z: 0 }), output);
});
test('spatial dialogue follows a moving entity and recentres narration without adding a second media source', () => {
  const old = globalThis.AudioContext;
  let context,
    sources = 0;
  globalThis.AudioContext = class {
    constructor() {
      context = this;
      this.currentTime = 0;
      this.destination = {};
      this.listener = vector();
    }
    createPanner() {
      this.panner = { ...vector(), connect() {}, disconnect() {} };
      return this.panner;
    }
    createMediaElementSource() {
      sources++;
      return { connect() {}, disconnect() {} };
    }
    resume() {
      return Promise.resolve();
    }
    close() {
      return Promise.resolve();
    }
  };
  try {
    const audio = createVoiceSpatialAudio({});
    const entity = { x: -5, y: 1, z: 0 };
    audio.setListener({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 });
    audio.play(entity);
    assert.equal(context.panner.positionX.value, -5);
    entity.x = 6;
    audio.setListener({ x: 1, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, entity);
    assert.equal(context.panner.positionX.value, 6);
    audio.play();
    assert.equal(context.panner.positionX.value, 2);
    assert.equal(sources, 1);
    audio.dispose();
  } finally {
    globalThis.AudioContext = old;
  }
});
