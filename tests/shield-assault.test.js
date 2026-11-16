import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createStoryField, validStoryField } from '../src/story/story-field.js';
import { validShieldAssault } from '../src/story/shield-assault.js';
import { createStoryFieldWorld } from '../src/world/interactions/story-field-world.js';
import { orderedFieldAssignments } from '../src/story/ordered-field-assignments.js';
const definition = orderedFieldAssignments.find((a) => a.shieldAssault);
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
  const enemies = [],
    checkpoints = [],
    spawns = [];
  let result = null;
  const field = createStoryField(definition, layout, {
    enemies: () => enemies,
    spawn: (count, p) => {
      spawns.push(count);
      for (let i = 0; i < count; i++)
        enemies.push({ dead: false, root: { position: new THREE.Vector3(p.x, 0, p.z) } });
    },
    checkpoint: () => checkpoints.push(field.snapshot()),
    finish: (won) => {
      result = won;
    },
  });
  field.reset();
  return {
    field,
    enemies,
    checkpoints,
    spawns,
    clear: () => enemies.forEach((e) => (e.dead = true)),
    step: (seconds, index, working = true) => {
      const [x, z] = index === 3 ? layout.exit : layout.nodes[index];
      for (let i = 0; i < Math.round(seconds / 0.05); i++) field.update(0.05, { x, z }, working);
    },
    get result() {
      return result;
    },
  };
}
test('shield generator cannot be overloaded before both relays; guard, release and travel cancel holds', () => {
  const f = fixture();
  f.clear();
  f.step(8, 2);
  assert(!f.field.complete);
  assert.equal(f.field.snapshot().progress, 0);
  f.step(2, 1);
  assert(f.field.snapshot().progress > 1.9);
  f.step(0.05, 1, false);
  assert.equal(f.field.snapshot().progress, 0);
  f.step(2, 1);
  f.step(0.05, 3);
  assert.equal(f.field.snapshot().progress, 0);
  f.enemies.push({ dead: false, root: { position: new THREE.Vector3(18, 0, 0) } });
  f.step(7, 1);
  assert(!f.field.snapshot().captured[1]);
});
test('either relay can be first, checkpoints retain links and final counterattack contests generator until cleared', () => {
  for (const order of [
    [1, 0],
    [0, 1],
  ]) {
    const f = fixture();
    f.clear();
    f.step(6.1, order[0]);
    assert(f.field.snapshot().captured[order[0]]);
    assert.equal(f.spawns.at(-1), 2);
    assert(validStoryField(f.checkpoints[0]));
    assert(validShieldAssault(f.checkpoints[0]));
    const copy = fixture();
    copy.field.reset(f.checkpoints[0]);
    assert.deepEqual(copy.field.snapshot().captured, f.field.snapshot().captured);
    f.clear();
    f.step(6.1, order[1]);
    assert.equal(f.spawns.at(-1), 4);
    f.step(5, 2);
    assert(!f.field.complete, 'real guards contest generator');
    f.clear();
    f.step(4.1, 2);
    assert(f.field.complete);
    assert.equal(f.result, null);
    assert.equal(f.checkpoints.length, 3);
    assert(validShieldAssault(f.checkpoints.at(-1)));
    assert(!validShieldAssault({ ...f.checkpoints.at(-1), captured: [false, true, true] }));
    f.step(0.05, 3);
    assert.equal(f.result, true);
  }
});
test('physical relay cables, generator shield and moving housings follow captured flags and clean up', () => {
  const scene = new THREE.Scene(),
    obstacles = [];
  const world = createStoryFieldWorld(scene, definition, layout, obstacles);
  const state = { wave: 0, complete: false, captured: [false, false, false], carrying: -1 };
  world.present(state, new THREE.Vector3(), 0);
  assert(scene.getObjectByName('generator-shield').visible);
  assert(scene.getObjectByName('shield-relay-0'));
  assert(scene.getObjectByName('shield-relay-1'));
  assert.equal(obstacles.length, 3);
  assert(world.meshes.length >= 5);
  state.captured = [true, true, false];
  world.present(state, new THREE.Vector3(), 1);
  assert(!scene.getObjectByName('generator-shield').visible);
  scene.updateMatrixWorld(true);
  scene.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)));
  world.dispose();
  assert.equal(obstacles.length, 0);
  assert.equal(scene.children.length, 0);
});
