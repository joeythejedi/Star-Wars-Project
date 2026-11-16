import { residentVoice } from '../src/audio/voice-scene.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { orderedWildlife } from '../src/world/life/ordered-wildlife.js';
import { wildlifeProfilesFor } from '../src/world/life/wildlife-content.js';
import { buildHabitatWildlife } from '../src/world/life/habitat-wildlife.js';
const oldLocation = globalThis.location;
globalThis.location = { search: '' };
const { createAmbientLife } = await import('../src/world/life/frontlines-life.js');
if (oldLocation === undefined) delete globalThis.location;
else globalThis.location = oldLocation;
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
test('Nuna are articulated ground birds with separate alarm, feeding and reset poses', () => {
  assert.equal(residentVoice({ animal: true, species: 'nuna' }), 'wildlife-bird');
  const profile = orderedWildlife.naboo[0],
    scene = new THREE.Scene(),
    rig = buildHabitatWildlife(scene, profile, profile.scales[0]);
  assert.equal(rig.legs.length, 2);
  assert.equal(rig.wings.length, 2);
  const geometry = new Set();
  rig.root.traverse((o) => {
    if (o.geometry) geometry.add(o.geometry);
    assert(o.userData.noCombatCollision);
    assert(o.userData.noMovementCollision);
  });
  for (let i = 0; i < 120; i++)
    rig.animate({ time: i / 30, phase: 1, moving: true, mood: 'fleeing' });
  assert(rig.body.position.y < 0.08, 'flightless birds never rise into flight');
  assert(rig.legs.some((l) => Math.abs(l.rotation.x) > 0.1));
  const alarm = rig.wings[0].rotation.z;
  rig.animate({ time: 1, phase: 1, moving: false, mood: 'idle' });
  assert.notEqual(rig.wings[0].rotation.z, alarm);
  assert(rig.head.rotation.x > 0);
  rig.root.updateMatrixWorld(true);
  rig.root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)));
  const bounds = new THREE.Box3().setFromObject(rig.root);
  assert(bounds.max.y < 1);
  assert(bounds.min.y >= -0.01);
  rig.resetAnimation();
  assert.equal(rig.body.position.y, 0);
  assert.equal(rig.head.rotation.x, 0);
  const after = new Set();
  rig.root.traverse((o) => {
    if (o.geometry) after.add(o.geometry);
  });
  assert.deepEqual(after, geometry, 'animation allocates no replacement geometry');
});
test('Nuna append after older populations, remain peripheral and flee with the first shot without blocking play', () => {
  for (const id of Object.keys(orderedWildlife)) {
    const profiles = orderedWildlife[id];
    delete orderedWildlife[id];
    let old;
    try {
      old = createAmbientLife(new THREE.Scene(), { id }, terrain, [], layout);
    } finally {
      orderedWildlife[id] = profiles;
    }
    const obstacles = [],
      life = createAmbientLife(new THREE.Scene(), { id }, terrain, obstacles, layout),
      birds = life.civilians.filter((c) => c.species === 'nuna');
    assert.equal(birds.length, 4, id);
    assert.equal(wildlifeProfilesFor(id).at(-1), profiles[0]);
    assert.deepEqual(life.snapshot().slice(0, old.civilians.length), old.snapshot());
    life.restore(old.snapshot());
    assert(birds.every((c) => c.root.visible));
    for (const bird of birds) {
      assert(bird.nonBlocking && bird.collider.disabled);
      assert(bird.home.x >= 25 && bird.home.x <= 39);
      assert(
        [layout.spawn, layout.exit, layout.uplink, ...layout.nodes].every(
          ([x, z]) => Math.hypot(bird.home.x - x, bird.home.z - z) > 4
        )
      );
    }
    const count = life.civilians.length;
    life.gunfire(new THREE.Vector3(0, 0, 0));
    assert(birds.every((c) => c.evacuating || c.evacuated));
    const snapshot = life.snapshot();
    life.reset();
    life.restore(snapshot);
    assert(birds.every((c) => c.evacuating || c.evacuated));
    for (let i = 0; i < 300; i++) life.update(0.1, new THREE.Vector3(0, 0, 0), []);
    assert(birds.every((c) => c.evacuated && !c.root.visible));
    life.reset();
    assert.equal(life.civilians.length, count);
    assert(birds.every((c) => c.root.visible && !c.evacuated));
  }
});
