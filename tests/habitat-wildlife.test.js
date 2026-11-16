import { orderedWildlife } from '../src/world/life/ordered-wildlife.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { wildlifeProfile } from '../src/world/life/frontlines-wildlife.js';
import { wildlifeAdditions, expansionWildlife, wildlifeProfilesFor } from '../src/world/life/wildlife-content.js';
import { buildHabitatWildlife } from '../src/world/life/habitat-wildlife.js';

// Terrain imports the browser's selected-theatre module; the fixtures below supply their own terrain.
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
const finiteRig = (root) =>
  root.traverse((part) => {
    assert(part.position.toArray().every(Number.isFinite));
    assert(part.rotation.toArray().slice(0, 3).every(Number.isFinite));
  });

test('distinct fauna rigs animate, stay outside collision targets and reset cleanly', () => {
  for (const profile of Object.values(wildlifeAdditions)) {
    const scene = new THREE.Scene();
    const rig = buildHabitatWildlife(scene, profile);
    const neutral = rig.legs.map((leg) => leg.rotation.toArray());
    for (let i = 0; i < 60; i++)
      rig.animate({ time: i / 30, phase: i / 4, moving: true, mood: 'fleeing', dt: 1 / 30 });
    finiteRig(rig.root);
    rig.root.traverse((part) => {
      assert.equal(part.userData.noCombatCollision, true);
      assert.equal(part.userData.noMovementCollision, true);
    });
    const bounds = new THREE.Box3().setFromObject(rig.root);
    assert(bounds.min.toArray().every(Number.isFinite));
    assert(bounds.getSize(new THREE.Vector3()).length() < 8);
    if (profile.species === 'peko') assert(rig.body.position.y > 1, 'startled birds take flight');
    if (profile.species === 'varactyl') {
      assert.equal(rig.legs.length, 4, 'varactyls have four articulated legs');
      assert(rig.body.position.y > 0, 'varactyls bound when frightened');
    }
    if (profile.species === 'sporewing')
      assert(rig.body.position.y > 0.6, 'startled moths rise and flutter');
    if (profile.species === 'bog-hopper')
      assert(rig.legs.some((leg) => Math.abs(leg.rotation.x) > 0.1), 'bog hoppers leap');
    if (profile.species === 'frost-burrower')
      assert(rig.legs.some((leg) => Math.abs(leg.rotation.y) > 0.05), 'burrowers skitter');
    rig.resetAnimation();
    assert.equal(rig.body.position.y, 0);
    assert.deepEqual(
      rig.legs.map((leg) => leg.rotation.toArray()),
      neutral
    );
  }
});

test('new populations preserve original actor indices, collision and old checkpoints', () => {
  for (const [planet, profile] of Object.entries(wildlifeAdditions)) {
    const oldObstacles = [],
      newObstacles = [];
    const orderedProfiles = orderedWildlife[planet];
    delete orderedWildlife[planet];
    const extraProfiles = expansionWildlife[planet];
    delete expansionWildlife[planet];
    let old;
    try {
      delete wildlifeAdditions[planet];
      old = createAmbientLife(new THREE.Scene(), { id: planet }, terrain, oldObstacles, layout);
    } finally {
      wildlifeAdditions[planet] = profile;
    }
    const life = createAmbientLife(
      new THREE.Scene(),
      { id: planet },
      terrain,
      newObstacles,
      layout
    );
    if(extraProfiles) expansionWildlife[planet]=extraProfiles;
    if (orderedProfiles) orderedWildlife[planet] = orderedProfiles;
    const originalCount = old.civilians.length;
    assert.equal(originalCount, wildlifeProfile(planet) ? 9 : 6);
    assert.equal(life.civilians.length, originalCount + profile.count);
    assert.deepEqual(newObstacles, oldObstacles, 'no new movement obstruction');
    assert.deepEqual(life.snapshot().slice(0, originalCount), old.snapshot());
    old.civilians[0].helped = true;
    life.restore(old.snapshot());
    assert.equal(life.civilians[0].helped, true);
    const additions = life.civilians.slice(originalCount);
    for (const animal of additions) {
      assert.equal(animal.species, profile.species);
      assert.equal(animal.helped, false);
      assert.equal(animal.collider.disabled, true);
      assert.equal(terrain.floorAt(animal.home.x, animal.home.z, animal.clearance), 0);
      assert(
        [layout.spawn, layout.exit, layout.uplink, ...layout.nodes].every(
          ([x, z]) => Math.hypot(x - animal.home.x, z - animal.home.z) > 4
        )
      );
    }
    life.reset();
    life.noise(additions[0].root.position, 25);
    life.update(0.1, additions[0].root.position.clone().add(new THREE.Vector3(1, 0, 0)), []);
    assert.equal(additions[0].mood, 'fleeing');
    assert(additions[0].alarmUntil > 0);
    life.civilians.slice(0, originalCount).forEach((c) => (c.root.visible = false));
    assert.equal(
      life.assist(2, additions[0].root.position, true),
      null,
      'wildlife cannot grant rescue supplies'
    );
    for (let i = 0; i < 3; i++) life.reset();
    assert.equal(life.civilians.length, originalCount + profile.count);
    additions.forEach((animal) => {
      finiteRig(animal.root);
      assert.equal(animal.collider.disabled, true);
    });
    const checkpoint = life.snapshot();
    life.restore(checkpoint);
    assert.equal(life.snapshot().length, originalCount + profile.count);
  }
});

test('additive fauna stay on supported ground across authored and seeded map layouts', async () => {
  const { createLayout } = await import('../src/ui/frontlines-layout.js');
  for (const planet of Object.keys(wildlifeAdditions))
    for (const seed of [0, 17, 250]) {
      const arrangement = createLayout(planet, seed);
      const inside = (x, z) =>
        !arrangement.decks.length ||
        arrangement.decks.some((d) => Math.abs(x - d.x) <= d.w / 2 && Math.abs(z - d.z) <= d.d / 2);
      const ground = {
        floorAt(x, z, margin = 0) {
          return [
            [0, 0],
            [margin, 0],
            [-margin, 0],
            [0, margin],
            [0, -margin],
          ].every(([dx, dz]) => inside(x + dx, z + dz))
            ? 0
            : null;
        },
      };
      const obstacles = [
        ...arrangement.walls.map((w) => ({ x: w.x, z: w.z, w: w.w / 2, d: w.d / 2, h: w.h })),
        ...arrangement.covers.map(([x, z, w, d, h]) => ({ x, z, w: w / 2, d: d / 2, h })),
      ];
      const life = createAmbientLife(
        new THREE.Scene(),
        { id: planet },
        ground,
        obstacles,
        arrangement
      );
      life.reset();
      const additions = life.civilians.filter((c) => c.species);
      assert.equal(additions.length, wildlifeProfilesFor(planet).reduce((n,p)=>n+p.count,0), `${planet} seed ${seed} population`);
      const threat = additions[0].root.position.clone();
      life.noise(threat, 30);
      for (let i = 0; i < 30; i++) life.update(0.02, threat, []);
      for (const animal of additions) {
        assert.equal(
          ground.floorAt(animal.root.position.x, animal.root.position.z, animal.clearance),
          0,
          `${planet} seed ${seed} safe footing`
        );
        assert(
          [arrangement.spawn, arrangement.exit, arrangement.uplink, ...arrangement.nodes].every(
            ([x, z]) => Math.hypot(animal.root.position.x - x, animal.root.position.z - z) > 4
          )
        );
      }
    }
});
