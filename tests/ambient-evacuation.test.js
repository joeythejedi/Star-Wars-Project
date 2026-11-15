import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
const previousLocation = globalThis.location;
globalThis.location = { search: '' };
const { createAmbientLife } = await import('../src/world/life/frontlines-life.js');
if (previousLocation === undefined) delete globalThis.location;
else globalThis.location = previousLocation;
const layout = {
  spawn: [-28, 30],
  exit: [28, 30],
  uplink: [0, 26],
  nodes: [
    [-25, 0],
    [25, -15],
    [0, -44],
  ],
};
const terrain = {
  floorAt: (x, z, margin = 0) =>
    Math.abs(x) + margin < 44 && z - margin > -49 && z + margin < 38 ? 0 : null,
};

test('the first gunshot evacuates every ambient actor, stays evacuated through checkpoints, and resets for a new attempt', () => {
  const life = createAmbientLife(new THREE.Scene(), { id: 'ryloth' }, terrain, [], layout);
  life.reset();
  const visible = life.civilians.filter((c) => c.root.visible);
  assert.equal(visible.length, 12);
  const origin = new THREE.Vector3(-40, 0, -45);
  assert(visible.some((c) => c.root.position.distanceTo(origin) > 30));
  life.gunfire(origin);
  assert(visible.every((c) => c.evacuating && c.mood === 'fleeing'));
  const goals = visible.map((c) => c.target.toArray());
  life.gunfire(new THREE.Vector3(40, 0, 30));
  assert.deepEqual(
    visible.map((c) => c.target.toArray()),
    goals
  );
  assert.equal(life.assist(2, visible[0].root.position, true), null);
  const during = life.snapshot();
  life.reset();
  life.restore(during);
  assert(visible.every((c) => c.evacuating));
  for (let i = 0; i < 1500; i++) life.update(0.02, origin, []);
  assert(visible.every((c) => c.evacuated && !c.root.visible && c.collider.disabled));
  const saved = life.snapshot();
  life.reset();
  life.restore(saved);
  assert(visible.every((c) => !c.root.visible));
  life.reset();
  assert(visible.every((c) => !c.evacuating && !c.evacuated && c.root.visible));
});
