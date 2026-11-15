import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createMinionFeedback } from '../src/modes/kaiju/kaiju-minion-feedback.js';
test('minion health feedback follows real health, pauses, hides emergence and does not mutate simulation', () => {
  const f = createMinionFeedback(),
    camera = new THREE.PerspectiveCamera(),
    player = { x: 0, z: 0 },
    m = { x: 5, z: 3, hp: 50, warning: 2 };
  assert.equal(f.update(m, player, camera, 0.05).visible, false);
  m.warning = 0;
  assert.equal(f.update(m, player, camera, 0.05).visible, true);
  m.hp = 25;
  assert.deepEqual(f.update(m, player, camera, 0.05), { fraction: 0.5, hit: true, visible: true });
  const flash = f.root.children[1];
  assert.equal(flash.visible, true);
  f.update(m, player, camera, 0);
  assert.equal(flash.visible, true);
  f.update(m, player, camera, 0.3);
  assert.equal(flash.visible, false);
  assert.equal(m.hp, 25);
  m.hp = 0;
  assert.equal(f.update(m, player, camera, 0.05).visible, false);
});
