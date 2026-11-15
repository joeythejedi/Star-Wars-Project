import test from 'node:test';
import assert from 'node:assert/strict';
import { jumpFlipAxis, poseJumpFlip } from '../src/input/jump-flip.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createKaiju, beginKaiju, stepKaiju } from '../src/modes/kaiju/kaiju-simulation.js';

test('forward, back and side flips turn toward travel and finish upright', () => {
  for (const [x, z] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
    [1, -1],
    [-1, 1],
  ]) {
    const pivot = new THREE.Group();
    const axis = jumpFlipAxis(x, z);
    poseJumpFlip(pivot, 0.24, axis);
    const head = new THREE.Vector3(0, 1, 0).applyQuaternion(pivot.quaternion);
    assert(head.y < -0.99);
    poseJumpFlip(pivot, 0.12, axis);
    head.set(0, 1, 0).applyQuaternion(pivot.quaternion);
    assert(head.x * x + head.z * z > 0.5, 'upper body turns toward travel');
    poseJumpFlip(pivot, 0.48, axis);
    assert.deepEqual(pivot.quaternion.toArray(), [0, 0, 0, 1]);
    poseJumpFlip(pivot, null, axis);
    assert(Math.abs(pivot.rotation.z) < 1e-10);
  }
});
test('Kaiju second jumps capture movement relative to facing, including turned heroes', () => {
  for (const yaw of [0, 0.9, Math.PI]) {
    for (const [x, z] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ]) {
      const s = createKaiju({
        beast: 'gorog',
        saber: 'anakin',
        blaster: 'rex',
        difficulty: 'training',
      });
      beginKaiju(s);
      s.phase = s.beast.phases.findIndex((p) => p.role === 'saber');
      s.targets = [];
      s.transition = 0;
      s.nextAttack = 999;
      s.player.y = 2;
      s.player.vy = 1;
      s.player.jumps = 1;
      s.player.jumpHeld = false;
      s.player.yaw = yaw - Math.PI;
      const dx = x * Math.cos(yaw) + z * Math.sin(yaw),
        dz = -x * Math.sin(yaw) + z * Math.cos(yaw);
      stepKaiju(s, { jump: true, x: dx, z: dz }, 0.01);
      assert.equal(s.player.jumps, 2);
      const expected = jumpFlipAxis(x, z);
      assert(Math.abs(s.player.flipAxis.x - expected.x) < 1e-8);
      assert(Math.abs(s.player.flipAxis.z - expected.z) < 1e-8);
    }
  }
});
