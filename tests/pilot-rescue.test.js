import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createStoryField, validStoryField } from '../src/story/story-field.js';
import { createStoryFieldWorld } from '../src/world/interactions/story-field-world.js';
import { orderedFieldAssignments } from '../src/story/ordered-field-assignments.js';
const definition = orderedFieldAssignments.find((a) => a.pilotRescue);
const layout = {
  nodes: [
    [-20, -10],
    [18, 0],
    [0, -30],
  ],
  spawn: [0, 30],
  exit: [0, 34],
};
function fixture() {
  const escort = { root: new THREE.Group(), hp: 180, maxHp: 180 },
    enemies = [],
    spawns = [],
    checkpoints = [];
  let result = null;
  const api = {
    escort,
    enemies: () => enemies,
    spawn: (count, p) => {
      spawns.push({ count, p });
      for (let i = 0; i < count; i++)
        enemies.push({ dead: false, root: { position: new THREE.Vector3(p.x, 0, p.z) } });
    },
    direction: (from, to) => {
      const d = new THREE.Vector3(to.x - from.x, 0, to.z - from.z).normalize();
      return d;
    },
    move: (root, x, z) => {
      root.position.x += x;
      root.position.z += z;
    },
    finish: (won) => (result = won),
    checkpoint: () => checkpoints.push(field.snapshot()),
  };
  const field = createStoryField(definition, layout, api);
  field.reset();
  const step = (seconds, p, working = false) => {
    for (let i = 0; i < Math.round(seconds / 0.05); i++) field.update(0.05, p, working);
  };
  return {
    field,
    escort,
    enemies,
    spawns,
    checkpoints,
    step,
    clear: () => enemies.forEach((e) => (e.dead = true)),
    get result() {
      return result;
    },
  };
}
test('pilot rescue requires the ejected recorder, clear guards and separate uninterrupted holds', () => {
  const f = fixture(),
    pilot = f.escort.root.position;
  f.clear();
  assert.equal(f.field.escort, null, 'injured pilot is sheltered until rescue');
  f.step(4, pilot, true);
  assert(!f.field.snapshot().started);
  const recorder = { x: -20, z: -10 };
  f.step(1, recorder, true);
  assert(f.field.snapshot().progress > 0.9);
  f.step(0.1, recorder, false);
  assert.equal(f.field.snapshot().progress, 0);
  f.enemies.push({ dead: false, root: { position: new THREE.Vector3(-20, 0, -10) } });
  f.step(3, recorder, true);
  assert(!f.field.snapshot().captured[0]);
  f.clear();
  f.step(2.1, recorder, true);
  assert(f.field.snapshot().captured[0]);
  assert.equal(f.checkpoints.length, 1);
  f.enemies.push({ dead: false, root: { position: pilot.clone() } });
  f.step(4, pilot, true);
  assert(!f.field.snapshot().started);
  f.clear();
  f.step(3.1, pilot, true);
  assert(f.field.snapshot().started);
  assert.equal(f.field.escort, f.escort);
  assert.equal(f.checkpoints.length, 2);
});
test('injured pilot follows real movement, triggers one interception, persists the recorder and can be lost before extraction', () => {
  const f = fixture();
  f.clear();
  f.step(2.1, { x: -20, z: -10 }, true);
  f.step(3.1, f.escort.root.position, true);
  f.escort.hp = 73;
  f.step(0.05, f.escort.root.position);
  const before = f.escort.root.position.clone();
  for (let i = 0; i < 600 && !f.field.complete; i++) {
    f.clear();
    f.step(0.05, f.escort.root.position);
  }
  assert(f.field.complete);
  assert(f.escort.root.position.distanceTo(before) > 50);
  assert(f.field.snapshot().captured[1]);
  assert.equal(f.spawns.length, 3);
  assert.equal(f.checkpoints.length, 3);
  assert(f.checkpoints.every(validStoryField));
  const copy = fixture();
  copy.clear();
  copy.field.reset(f.checkpoints.at(-1));
  assert.equal(copy.escort.hp, 73, 'wounded health survives checkpoint restoration');
  const count = copy.spawns.length;
  for (let i = 0; i < 500 && !copy.field.complete; i++) {
    copy.clear();
    copy.step(0.05, copy.escort.root.position);
  }
  assert(copy.field.complete);
  assert.equal(copy.spawns.length, count, 'restored interception cannot spawn twice');
  const lost = fixture();
  lost.escort.hp = 0;
  lost.step(0.05, { x: 0, z: 30 });
  assert.equal(lost.result, false);
  assert(!lost.field.complete);
});
test('crash site reuses the actual V-19 silhouette, hides the recovered recorder and removes its solid wreck on disposal', () => {
  const old = globalThis.document;
  const paint = new Proxy(
    {
      measureText: () => ({ width: 100 }),
      createRadialGradient: () => ({ addColorStop() {} }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    },
    { get: (o, k) => o[k] || (() => {}) }
  );
  globalThis.document = { createElement: () => ({ getContext: () => paint }) };
  try {
    const scene = new THREE.Scene(),
      obstacles = [];
    const world = createStoryFieldWorld(scene, definition, layout, obstacles);
    assert(scene.getObjectByName('downed-pilot-v19'));
    assert(obstacles.length > 0);
    assert(world.meshes.length > 0);
    const state = { captured: [false, false, false], started: false, carrying: -1 };
    world.present(state, new THREE.Vector3(), 0);
    assert(scene.getObjectByName('pilot-flight-recorder').visible);
    assert(world.escort.body.position.y < 0);
    state.captured[0] = true;
    state.started = true;
    world.present(state, new THREE.Vector3(), 1);
    assert(!scene.getObjectByName('pilot-flight-recorder').visible);
    assert.equal(world.escort.body.position.y, 0);
    scene.updateMatrixWorld(true);
    scene.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)));
    world.dispose();
    assert.equal(obstacles.length, 0);
    assert.equal(scene.children.length, 0);
  } finally {
    globalThis.document = old;
  }
});
