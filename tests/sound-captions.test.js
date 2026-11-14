import test from 'node:test';
import assert from 'node:assert/strict';
import { captionBearing } from '../src/audio/sound-captions.js';
import { createKaijuSoundObserver } from '../src/modes/kaiju/kaiju-sound-events.js';
test('important sound captions use real wind-up events and useful listener-relative direction', () => {
  const p = { x: 0, z: 0 },
    f = { x: 0, z: -1 };
  assert.equal(captionBearing({ x: -10, z: -1 }, p, f), 'left');
  assert.equal(captionBearing({ x: 10, z: -1 }, p, f), 'right');
  assert.equal(captionBearing({ x: 0, z: 10 }, p, f), 'behind');
  let caption;
  const o = createKaijuSoundObserver({
    caption: (...args) => (caption = args),
    attack: () => {},
    creature: () => {},
  });
  const s = {
    status: 'playing',
    transition: 0,
    beast: { id: 'gorog', name: 'Gorog', height: 20 },
    boss: { x: 8, z: -10 },
    attack: { name: 'double-fist' },
    hazards: [],
    time: 0,
  };
  o.update(s);
  assert(caption[0].includes('Gorog · double fist'));
  assert.equal(caption[1].x, 8);
});
