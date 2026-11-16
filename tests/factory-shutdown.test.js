import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStoryField, validStoryField } from '../src/story/story-field.js';
import { createStoryFieldWorld } from '../src/world/interactions/story-field-world.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { orderedFieldAssignments } from '../src/story/ordered-field-assignments.js';
const definition = orderedFieldAssignments[0];
const layout = {
  nodes: [
    [-18, -10],
    [18, -15],
    [0, -35],
  ],
  spawn: [0, 30],
  exit: [0, 34],
};
function fixture() {
  const enemies = [],
    spawns = [],
    checkpoints = [];
  let result = null;
  const api = {
    enemies: () => enemies,
    spawn: (count, center, index) => {
      spawns.push({ count, center, index });
      for (let i = 0; i < count; i++)
        enemies.push({ dead: false, root: { position: { ...center } } });
    },
    checkpoint: () => checkpoints.push(field.snapshot()),
    finish: (won) => (result = won),
  };
  const field = createStoryField(definition, layout, api);
  field.reset();
  const step = (seconds, p = { x: 0, z: 20 }, working = false) => {
    for (let i = 0; i < Math.round(seconds / 0.05); i++) field.update(0.05, p, working);
  };
  return {
    field,
    step,
    enemies,
    spawns,
    checkpoints,
    get result() {
      return result;
    },
    clear() {
      enemies.forEach((e) => (e.dead = true));
    },
  };
}
test('factory chapter appends after every previous fleet entry without altering the old sequence', async () => {
  globalThis.location = { search: '' };
  const { fleetStories } = await import('../src/story/fleet-state.js');
  const previous = JSON.parse(
    readFileSync(new URL('./fixtures/fleet-before-ordered-content.json', import.meta.url))
  );
  for (const side of ['light', 'dark'])
    assert.deepEqual(
      fleetStories[side].slice(0, previous[side].length).map((e) => e.chapter),
      previous[side]
    );
  assert.equal(fleetStories.light[previous.light.length].chapter, definition.id);
});
test('active factories produce bounded reinforcements, and disabled lines cannot produce again', () => {
  const f = fixture();
  f.step(90);
  assert(f.enemies.filter((e) => !e.dead).length <= 6);
  assert(f.spawns.length > 1);
  f.clear();
  const p = { x: layout.nodes[2][0], z: layout.nodes[2][1] };
  f.step(3.1, p, true);
  assert(f.field.snapshot().captured[2]);
  const at = f.spawns.length;
  for (let i = 0; i < 12; i++) {
    f.clear();
    f.step(9.1);
  }
  assert(f.spawns.slice(at).every((e) => e.index !== 2));
});
test('guard pressure and releasing F stop progress; any order shuts each line once and saves valid checkpoints before extraction', () => {
  const f = fixture();
  const p = { x: -18, z: -10 };
  f.step(1, p, true);
  assert.equal(f.field.snapshot().progress, 0);
  f.clear();
  f.step(1, p, true);
  assert(f.field.snapshot().progress > 0.9);
  f.step(0.1, p, false);
  assert.equal(f.field.snapshot().progress, 0);
  for (const index of [2, 0, 1]) {
    f.clear();
    f.step(3.1, { x: layout.nodes[index][0], z: layout.nodes[index][1] }, true);
  }
  assert(f.field.complete);
  assert.equal(f.checkpoints.length, 3);
  assert(f.checkpoints.every(validStoryField));
  assert.equal(f.result, null);
  f.step(1, { x: 0, z: 34 });
  assert.equal(f.result, true);
  const copy = fixture();
  copy.field.reset(f.checkpoints[1]);
  assert.deepEqual(copy.field.snapshot(), f.checkpoints[1]);
  copy.clear();
  copy.step(3.1, { x: layout.nodes[2][0], z: layout.nodes[2][1] }, true);
  assert.equal(copy.checkpoints.length, 0, 'offline line cannot grant progress twice');
  const invalid = { ...f.checkpoints[0], complete: true };
  copy.field.reset(invalid);
  assert.deepEqual(copy.field.snapshot().captured, [false, false, false]);
});
test('factory machinery has real solid cover, frozen offline conveyors and owned collider cleanup', () => {
  const scene = new THREE.Scene(),
    obstacles = [];
  const world = createStoryFieldWorld(scene, definition, layout, obstacles);
  assert.equal(obstacles.length, 12);
  assert(world.meshes.length >= 12);
  const state = { captured: [false, false, false], carrying: -1 };
  world.present(state, { x: 0, y: 0, z: 0 }, 0);
  world.present(state, { x: 0, y: 0, z: 0 }, 1);
  const line = scene.getObjectByName('factory-line-0');
  assert(line);
  const before = line.children.map((c) => c.position.toArray());
  state.captured = [true, true, true];
  world.present(state, { x: 0, y: 0, z: 0 }, 2);
  const stopped = line.children.map((c) => c.position.toArray());
  world.present(state, { x: 0, y: 0, z: 0 }, 3);
  assert.deepEqual(
    line.children.map((c) => c.position.toArray()),
    stopped
  );
  let meshes = 0;
  scene.traverse((o) => {
    if (o.isMesh) meshes++;
  });
  assert(meshes < 60, 'three production lines retain bounded draw calls');
  world.dispose();
  assert.equal(obstacles.length, 0);
  assert.equal(scene.children.length, 0);
});

test('a completed factory debrief reports its achieved shutdown rather than repeating the active-production briefing', async () => {
  globalThis.location = { search: '' };
  const { fleetStories } = await import('../src/story/fleet-state.js');
  const { storyEpilogues } = await import('../src/story/story-epilogues.js');
  const state = {
    side: 'light',
    story: { completedHeroes: [] },
    history: [{ side: 'light', hero: 'echo', chapter: definition.id, mode: 'story', won: true }],
  };
  const result = storyEpilogues(state, 'light', fleetStories.light)[0];
  assert.equal(result.report, definition.victory);
  assert.notEqual(result.report, definition.briefing);
});
