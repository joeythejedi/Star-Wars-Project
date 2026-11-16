import { orderedWildlife } from '../src/world/life/ordered-wildlife.js';
import { storyFieldChapters } from '../src/story/story-field-content.js';
import test from 'node:test';
import { spaceSegmentBox } from '../src/modes/starfighter/space-combat.js';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { expansionLocations, expansionLayout } from '../src/world/catalog/expansion-locations.js';
import {
  expansionWildlife,
  wildlifeProfilesFor,
  wildlifeAdditions,
} from '../src/world/life/wildlife-content.js';
import { buildExpansionFauna, expansionFaunaSpecies } from '../src/world/life/expansion-fauna.js';
import { expansionEnemies } from '../src/combat/expansion-enemies.js';
import { expansionCharacters } from '../src/characters/definitions/expansion-characters.js';
import {
  addedSpaceCraft,
  addedSpaceOperations,
  addedCapitalBlueprints,
  addedCapitalSolids,
} from '../src/modes/starfighter/space-content-expansion.js';
import { discoveries } from '../src/story/discovery-content.js';
import { bladeFinishers } from '../src/combat/blade-finisher-content.js';
import { heroAbilitySpecs } from '../src/characters/definitions/hero-powers.js';
import { mainStoryChapters } from '../src/story/story-content.js';
globalThis.location = { search: '' };
const { createAmbientLife } = await import('../src/world/life/frontlines-life.js');
import { createEraAbilities } from '../src/characters/abilities/old-republic-abilities.js';
import { buildExpandedCapital } from '../src/modes/starfighter/space-expanded-art.js';
import { enemyVoice, residentVoice } from '../src/audio/voice-scene.js';

test('both content packs have stable unique identities and every new location has a reachable story chapter', () => {
  assert.equal(expansionLocations.length, 23);
  assert.equal(expansionFaunaSpecies.length, 10);
  assert.equal(Object.keys(expansionEnemies).length, 46);
  assert.equal(addedSpaceOperations.length, 16);
  assert.equal(Object.keys(addedSpaceCraft).length, 10);
  assert.equal(Object.keys(addedCapitalBlueprints).length, 8);
  assert.equal(discoveries.filter((d) => d.id.startsWith('exp-discovery-')).length, 16);
  assert.equal(Object.keys(bladeFinishers).length, 22);
  assert.equal(expansionCharacters.length, 10);
  for (const p of expansionLocations) {
    const l = expansionLayout(p.id),
      clear = (x, z) =>
        !l.walls.some((w) => Math.abs(x - w.x) < w.w / 2 + 1 && Math.abs(z - w.z) < w.d / 2 + 1);
    for (const point of [l.spawn, l.exit, l.uplink, ...l.nodes, ...l.encounters, ...l.duelSpawns])
      assert(clear(...point), p.id + ' has a blocked interaction/arrival');
    assert(
      [...mainStoryChapters, ...storyFieldChapters].some((m) => m.deployment?.planet === p.id),
      p.id + ' story reachability'
    );
    assert(discoveries.some((d) => d.planet === p.id));
  }
});
test('all eighteen articulated fauna have finite distinct silhouettes, visible motion and reset without scene growth', () => {
  const fingerprints = new Set();
  for (const profile of Object.values(expansionWildlife).flat()) {
    const scene = new THREE.Scene(),
      rig = buildExpansionFauna(scene, profile);
    rig.root.updateMatrixWorld(true);
    const before = new THREE.Box3().setFromObject(rig.root);
    const transforms = () => {
      const a = [];
      rig.root.traverse((o) => a.push(...o.position.toArray(), ...o.quaternion.toArray()));
      return a;
    };
    const first = transforms();
    const children = [];
    rig.root.traverse((o) => children.push(o));
    for (let i = 0; i < 100; i++)
      rig.animate({ time: i * 0.05, phase: i * 0.2, moving: true, mood: 'fleeing', dt: 0.05 });
    const last = transforms();
    assert(last.every(Number.isFinite));
    assert.notDeepEqual(first, last);
    rig.resetAnimation();
    assert.deepEqual(transforms(), first);
    assert.equal(scene.children.length, 1);
    assert(children.every((o) => o.userData.noCombatCollision && o.userData.noMovementCollision));
    const size = before.getSize(new THREE.Vector3());
    fingerprints.add(
      size
        .toArray()
        .map((n) => n.toFixed(3))
        .join(',')
    );
  }
  assert.equal(fingerprints.size, 28);
  assert.equal(residentVoice({ animal: true, species: 'bogwing' }), 'wildlife-bird');
  for (const species of ['tooka', 'gizka', 'voorpak'])
    assert.equal(residentVoice({ animal: true, species }), 'wildlife-small');
  assert.equal(residentVoice({ animal: true, species: 'lava-flea' }), 'wildlife-wyyyschokk');
});
test('new populations append after original fauna and evacuate without changing old checkpoint indices', () => {
  const terrain = {
    floorAt: (x, z, m = 0) => (Math.abs(x) + m < 45 && z - m > -50 && z + m < 39 ? 0 : null),
  };
  const layout = {
    spawn: [0, 32],
    exit: [28, 32],
    uplink: [0, 25],
    nodes: [
      [-24, -5],
      [24, -20],
      [0, -40],
    ],
    walls: [],
    decks: [],
    covers: [],
  };
  for (const [id, profiles] of Object.entries(expansionWildlife)) {
    // This fixture compares the original expansion against its preceding catalogue.
    const laterProfiles = orderedWildlife[id];
    delete orderedWildlife[id];
    delete expansionWildlife[id];
    let old;
    try {
      old = createAmbientLife(new THREE.Scene(), { id }, terrain, [], layout);
    } finally {
      expansionWildlife[id] = profiles;
    }
    const life = createAmbientLife(new THREE.Scene(), { id }, terrain, [], layout);
    life.reset();
    old.reset();
    assert.deepEqual(life.snapshot().slice(0, old.civilians.length), old.snapshot());
    const added = life.civilians.slice(old.civilians.length);
    assert.equal(
      added.length,
      profiles.reduce((n, p) => n + p.count, 0),
      id
    );
    life.restore(old.snapshot());
    life.gunfire(new THREE.Vector3(0, 0, 0));
    for (const c of added) {
      assert(c.evacuating || c.evacuated, id);
      assert(c.collider.disabled);
    }
    assert.equal(wildlifeProfilesFor(id).length, (wildlifeAdditions[id] ? 1 : 0) + profiles.length);
    if (laterProfiles) orderedWildlife[id] = laterProfiles;
  }
});
test('new personal powers produce their shared specified damage or duration instead of falling through to a generic buff', () => {
  for (const c of expansionCharacters) {
    const actor = { root: { position: new THREE.Vector3() } },
      enemy = { root: { position: new THREE.Vector3(0, 0, -5) }, hp: 500, shield: 30, cooldown: 0 };
    let damage = 0,
      energy = 0;
    const power = createEraAbilities({
      actor: () => actor,
      enemies: () => [enemy],
      clear: () => true,
      yaw: () => 0,
      damage: (e, n) => {
        damage += n;
        e.hp -= n;
      },
      heal() {},
      pulse() {},
      notice() {},
      energy: (n) => (energy += n),
    });
    assert(power.activate(c.id));
    const spec = heroAbilitySpecs[c.id];
    if (c.id === 'sabine') {
      power.update(spec.delay, true);
      assert.equal(damage, 0);
      power.update(spec.delay, false);
      assert.equal(damage, spec.damage);
      power.reset();
      continue;
    }
    if (spec.damage) assert.equal(damage, spec.damage, c.id);
    if (spec.duration) {
      assert.equal(power.presentation().remaining, spec.duration);
      power.update(1, true);
      assert.equal(power.presentation().remaining, spec.duration);
      power.update(1, false);
      assert.equal(power.presentation().remaining, spec.duration - 1);
    }
    if (spec.energy) assert.equal(energy, spec.energy);
    if (spec.boost) assert.equal(power.outgoingScale(), spec.boost);
    power.reset();
    assert.equal(power.presentation(), null);
  }
});
test('capital silhouettes have finite bounded geometry, matching turret mounts and accessible tiered targets', () => {
  for (const [k, bp] of Object.entries(addedCapitalBlueprints)) {
    const root = buildExpandedCapital('dark', k);
    assert.equal(root.userData.guns.length, bp.turrets.length);
    const solids = addedCapitalSolids[k];
    assert(solids.length >= 3);
    assert.deepEqual([...new Set(bp.targets.map((t) => t[5]))], [0, 1, 2]);
    for (const [x, y, z] of bp.targets)
      assert(
        !solids.some(
          (s) => Math.abs(x - s.x) < s.w && Math.abs(y - s.y) < s.h && Math.abs(z - s.z) < s.d
        ),
        k + ' target buried in physical hull'
      );
    for (const [x, y, z] of bp.targets)
      assert(
        solids.every((o) => spaceSegmentBox({ x, y, z: z + 60 }, { x, y, z }, o) === null),
        k + ' blocked firing approach'
      );
    root.updateMatrixWorld(true);
    root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)));
  }
  for (const [k, c] of Object.entries(expansionEnemies)) {
    assert.equal(enemyVoice({ variant: k }), c.voice);
    assert(c.cast >= 0.5 && c.hp > 0 && c.tip.length > 30);
  }
});

test('all twenty-eight enemy attacks wait for their warning, respect cover and deliver their actual burst/spread without extra late shots', async () => {
  const { eraEnemyAttack, stepEraEnemy, interruptEraEnemy } = await import(
    '../src/combat/enemies/era-enemies.js'
  );
  for (const [id, c] of Object.entries(expansionEnemies)) {
    const melee = ['duelist', 'sentinel', 'guardian'].includes(c.role),
      origin = new THREE.Vector3(0, 1.3, 0),
      aim = new THREE.Vector3(0, 1.3, melee ? -2 : -12),
      shots = [];
    let harm = 0,
      clear = true;
    const api = {
      scene: new THREE.Scene(),
      effects: [],
      player: aim,
      lineOfSight: () => clear,
      pulse() {},
      harm: (n) => (harm += n),
      fire(from, to, friendly, damage) {
        const b = {
          damage,
          mesh: new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()),
        };
        shots.push(b);
        return b;
      },
    };
    // Grapple timing is covered separately; this sweep checks the alternating rifle attack.
    const e = { variant: id, root: new THREE.Group(), cooldown: 0, grappleNextShot: !!c.grapple };
    eraEnemyAttack(e, origin, aim, api);
    stepEraEnemy(e, c.cast - 0.001, api);
    assert.equal(shots.length + harm, 0, id + ' early contact');
    stepEraEnemy(e, 0.002, api);
    for (let i = 0; i < 20; i++) stepEraEnemy(e, 0.05, api);
    if (melee) assert.equal(harm, c.meleeDamage ?? (c.role === 'guardian' ? 28 : 17), id);
    else {
      assert.equal(
        shots.length,
        c.reinforcementUnit
          ? (c.pellets || 1) * (c.burst || 1)
          : (c.pellets ?? (c.role === 'scatter' ? 3 : 1)) +
              (c.burst ?? (c.role === 'rifle' ? 2 : 1)) -
              1,
        id
      );
      assert(shots.every((b) => b.damage === c.attackDamage && b.deflectable === !c.unreflectable));
    }
    const delivered = shots.length + harm;
    eraEnemyAttack(e, origin, aim, api);
    clear = false;
    for (let i = 0; i < 60; i++) stepEraEnemy(e, 0.05, api);
    assert.equal(shots.length + harm, delivered, id + ' cover');
    clear = true;
    eraEnemyAttack(e, origin, aim, api);
    interruptEraEnemy(e);
    stepEraEnemy(e, 3, api);
    assert.equal(shots.length + harm, delivered, id + ' interruption');
  }
});

test('new habitat populations actually spawn and evacuate on their authored mission floors, including Mustafar decks', async () => {
  const { createLayout } = await import('../src/world/layouts/level-layouts.js');
  const { battleMaps: planets } = await import('../src/world/catalog/battle-map-catalog.js');
  for (const [id, profiles] of Object.entries(expansionWildlife)) {
    const layout = createLayout(id),
      planet = planets.find((p) => p.id === id);
    assert(planet, id);
    const supported = (x, z, m) =>
      [
        [-m, 0],
        [m, 0],
        [0, -m],
        [0, m],
        [0, 0],
      ].every(
        ([dx, dz]) =>
          !layout.decks.length ||
          layout.decks.some(
            (d) => Math.abs(x + dx - d.x) <= d.w / 2 && Math.abs(z + dz - d.z) <= d.d / 2
          )
      );
    const terrain = {
      floorAt: (x, z, m = 0) =>
        Math.abs(x) + m < 49 && z - m > -54 && z + m < 43 && supported(x, z, m) ? 0 : null,
    };
    const obstacles = [
      ...layout.walls.map((w) => ({ ...w, w: w.w / 2, d: w.d / 2 })),
      ...layout.covers.map(([x, z, w, d, h]) => ({ x, z, w: w / 2, d: d / 2, h })),
    ];
    const life = createAmbientLife(new THREE.Scene(), planet, terrain, obstacles, layout);
    life.reset();
    for (const p of profiles) {
      const animals = life.civilians.filter((c) => c.species === p.species);
      assert.equal(animals.length, p.count, id + ' ' + p.species);
      life.gunfire(new THREE.Vector3());
      for (let i = 0; i < 30; i++) life.update(0.02, new THREE.Vector3(), []);
      for (const c of animals) {
        assert(c.evacuating || c.evacuated);
        if (!c.evacuated)
          assert.equal(terrain.floorAt(c.root.position.x, c.root.position.z, c.clearance), 0, id);
      }
    }
  }
});
