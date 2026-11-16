import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createStoryField, validStoryField } from '../src/story/story-field.js';
import { validSupplyDefense } from '../src/story/supply-defense.js';
import { createStoryFieldWorld } from '../src/world/interactions/story-field-world.js';
import { buildSupplyDefense } from '../src/world/interactions/supply-defense-world.js';
import { encounterHealthEntries } from '../src/combat/encounter-health.js';
import { orderedFieldAssignments } from '../src/story/ordered-field-assignments.js';
const definition = orderedFieldAssignments.find((a) => a.kind === 'supplies');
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
  const escort = { root: new THREE.Group(), hp: 300, maxHp: 300, fieldSupply: true },
    enemies = [],
    checkpoints = [];
  let energy = 100,
    result = null,
    spawns = 0;
  const field = createStoryField(definition, layout, {
    escort,
    enemies: () => enemies,
    spawn: () => {
      spawns++;
      enemies.push({ dead: false });
    },
    spendEnergy: (cost) => {
      if (energy < cost) return false;
      energy -= cost;
      return true;
    },
    checkpoint: () => checkpoints.push(field.snapshot()),
    finish: (won) => {
      result = won;
    },
  });
  field.reset();
  return {
    field,
    escort,
    enemies,
    checkpoints,
    step: (seconds, p, working = false) => {
      for (let i = 0; i < Math.round(seconds / 0.05); i++) field.update(0.05, p, working);
    },
    clear: () => enemies.forEach((e) => (e.dead = true)),
    get energy() {
      return energy;
    },
    get result() {
      return result;
    },
    get spawns() {
      return spawns;
    },
  };
}
test('supply attacks wait for arrival and living attackers prevent securing stores', () => {
  const f = fixture();
  f.step(10, { x: 0, z: 30 });
  assert.equal(f.spawns, 0);
  f.step(2.1, { x: -20, z: -10 });
  assert.equal(f.spawns, 1);
  f.step(5, { x: -20, z: -10 });
  assert.equal(f.field.snapshot().wave, 0);
  assert.equal(f.field.escort, f.escort);
  f.clear();
  f.step(0.05, { x: -20, z: -10 });
  assert.equal(f.field.snapshot().wave, 1);
  assert.equal(f.checkpoints.length, 1);
  assert(validSupplyDefense(f.checkpoints[0], 300));
  assert.equal(f.escort.name, 'Medical stores');
});
test('repairs require proximity and finite energy; actual store damage and destruction are tracked', () => {
  const f = fixture();
  f.escort.hp = 80;
  f.step(1, { x: 0, z: 30 }, true);
  assert.equal(f.escort.hp, 80);
  f.step(1, { x: -20, z: -10 }, true);
  assert(Math.abs(f.escort.hp - 98) < 0.01);
  assert(Math.abs(f.energy - 90) < 0.01);
  f.step(20, { x: -20, z: -10 }, true);
  assert(f.escort.hp < 262, 'no free repair after energy runs out');
  assert.equal(f.field.snapshot().supplyHp[0], f.escort.hp);
  const entries = encounterHealthEntries([], f.escort);
  assert.equal(entries[0].role, 'DEFEND');
  assert.match(entries[0].hint, /energy/);
  f.escort.hp = 0;
  f.step(0.05, { x: -20, z: -10 });
  assert.equal(f.result, false);
});
test('each store checkpoints its own integrity, restores stages and requires extraction after three attacks', () => {
  const f = fixture();
  for (let i = 0; i < 3; i++) {
    const [x, z] = layout.nodes[i];
    f.step(4.1, { x, z });
    assert.equal(f.spawns, i + 1);
    f.escort.hp = 200 + i * 10;
    f.clear();
    f.step(0.05, { x, z });
    assert(validStoryField(f.field.snapshot()));
    assert(validSupplyDefense(f.field.snapshot(), 300));
  }
  assert(f.field.complete);
  assert.equal(f.result, null);
  assert.equal(f.field.escort, null);
  assert.deepEqual(f.field.snapshot().supplyHp, [200, 210, 220]);
  const copy = fixture();
  copy.field.reset(f.checkpoints[1]);
  assert.equal(copy.field.snapshot().wave, 2);
  assert.equal(copy.escort.hp, 300);
  assert.deepEqual(copy.field.snapshot().supplyHp, [200, 210, 300]);
  assert(!validSupplyDefense({ ...f.checkpoints[1], captured: [false, true, false] }, 300));
  assert(!validStoryField({ ...f.checkpoints[1], supplyHp: [1, NaN, 2] }));
  f.step(0.05, { x: 0, z: 34 });
  assert.equal(f.result, true);
});
test('three distinct physical stores expose only the active body to damage and retain stable cover arrays', () => {
  const root = new THREE.Group(),
    obstacles = [];
  const world = buildSupplyDefense(root, layout.nodes, obstacles);
  assert.equal(obstacles.length, 3);
  const state = {
    wave: 0,
    complete: false,
    captured: [false, false, false],
    supplyHp: [300, 300, 300],
  };
  world.update(state);
  const cover = world.coverMeshes;
  assert.equal(cover.length, 2);
  assert(!cover.some((o) => o.parent.name === 'supply-depot-0'));
  state.wave = 1;
  state.captured[0] = true;
  world.update(state);
  assert.equal(world.coverMeshes, cover);
  assert(!cover.some((o) => o.parent.name === 'supply-depot-1'));
  state.complete = true;
  world.update(state);
  assert.equal(cover.length, 3);
  for (let i = 0; i < 3; i++) assert(root.getObjectByName('supply-depot-' + i));
  root.updateMatrixWorld(true);
  root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)));
});

test('supply objective owns and removes its movement colliders and render root', () => {
  const scene = new THREE.Scene(),
    obstacles = [];
  const world = createStoryFieldWorld(scene, definition, layout, obstacles);
  world.present(
    {
      wave: 0,
      complete: false,
      captured: [false, false, false],
      supplyHp: [300, 300, 300],
      carrying: -1,
    },
    new THREE.Vector3(),
    0
  );
  assert.equal(obstacles.length, 3);
  assert.equal(world.meshes.length, 2);
  world.dispose();
  assert.equal(obstacles.length, 0);
  assert.equal(scene.children.length, 0);
});
