import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { chronicleLocations } from '../src/world/catalog/chronicle-locations.js';
import { arenaMaps } from '../src/modes/arena/arena-content.js';
import { chronicleFieldAssignments } from '../src/story/chronicle-field-assignments.js';
import { sideFor } from '../src/characters/definitions/hero-factions.js';
import {
  chroniclePuzzleKinds,
  createChroniclePuzzle,
  chroniclePuzzleInput,
} from '../src/story/chronicle-puzzle-rules.js';
import { createBladeDuel, bladeDuelAction, stepBladeDuel } from '../src/combat/blade-duel-rules.js';
import { createEraAbilities } from '../src/characters/abilities/old-republic-abilities.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
globalThis.location = { search: '' };
const { fleetStories } = await import('../src/story/fleet-state.js');
const { campaignDeployment } = await import('../src/story/frontlines-campaign.js');
const { getMission } = await import('../src/story/campaign.js');
test('Chronicle appends after the complete previous fleet sequence and every new assignment resolves a shared hero and world', () => {
  const old = JSON.parse(
    readFileSync(new URL('./fixtures/fleet-before-chronicle.json', import.meta.url))
  );
  for (const side of ['light', 'dark'])
    assert.deepEqual(
      fleetStories[side].slice(0, old[side].length).map((x) => x.chapter),
      old[side]
    );
  assert.equal(chronicleFieldAssignments.length, 16);
  for (const a of chronicleFieldAssignments) {
    assert(heroes[a.hero]);
    assert.equal(sideFor(a.hero), a.side, a.id);
    assert(campaignDeployment(getMission(a.id)));
    assert(fleetStories[a.side].some((x) => x.chapter === a.id));
  }
  for (const p of chronicleLocations) assert(arenaMaps.some(([id]) => id === p.id));
  for (const id of ['sabine', 'nihilus'])
    assert.equal(
      ['1', '2', '3', 'finale'].filter((n) => getMission(`story-${id}-${n}`)?.hero === id).length,
      4
    );
});
test('four terminal games solve by real inputs, reject mistakes, and never advance after completion', () => {
  for (const kind of chroniclePuzzleKinds) {
    const s = createChroniclePuzzle(kind, () => 0.5);
    if (kind === 'patrol')
      for (const a of ['up', 'right', 'right', 'up', 'up', 'up', 'right', 'right'])
        chroniclePuzzleInput(s, a);
    if (kind === 'reactor') for (const a of [0, 0, 0, 2, 2, 2]) chroniclePuzzleInput(s, a);
    if (kind === 'signal') {
      chroniclePuzzleInput(s, 2);
      assert.equal(s.cursor, 0);
      for (const i of [4, 5, 6, 7, 3]) chroniclePuzzleInput(s, i);
    }
    if (kind === 'cipher') {
      chroniclePuzzleInput(s, 0);
      assert.equal(s.round, 0);
      for (const i of [2, 5, 1]) chroniclePuzzleInput(s, i);
    }
    if (kind === 'breaker') {
      chroniclePuzzleInput(s, 'submit');
      assert(!s.won);
      for (const i of [0, 1, 2]) chroniclePuzzleInput(s, i);
      chroniclePuzzleInput(s, 'submit');
    }
    if (kind === 'manifest') {
      chroniclePuzzleInput(s, 1);
      assert.equal(s.round, 0);
      for (const i of [0, 2, 1, 0]) chroniclePuzzleInput(s, i);
    }
    assert(s.won, kind);
    const frozen = JSON.stringify(s);
    chroniclePuzzleInput(s, 'reset');
    chroniclePuzzleInput(s, 1);
    assert.equal(JSON.stringify(s), frozen);
  }
});
test('new duels require each actual timed action, not repeated attack spam; AI contests finish at each difficulty', () => {
  const f = [
    { id: 'a', hero: 'nihilus' },
    { id: 'b', hero: 'obiwan' },
  ];
  for (const kind of ['sequence', 'tempo', 'sidestep']) {
    const d = createBladeDuel({ kind, fighters: f, random: () => 0.3 });
    for (let i = 0; i < 41; i++) stepBladeDuel(d, 0.05);
    let seq = 0;
    const act = (time, input) => {
      while (d.phaseTime < time) stepBladeDuel(d, 0.01);
      return bladeDuelAction(d, d.fighters[d.defender].id, { seq: ++seq, ...input });
    };
    if (kind === 'sequence') {
      act(0.5, { type: 'guard', direction: d.direction });
      assert(!d.responded);
      act(1.15, { type: 'guard', direction: d.secondDirection });
    }
    if (kind === 'tempo') {
      for (const t of [0.4, 0.85, 1.3]) act(t, { type: 'click' });
    }
    if (kind === 'sidestep') {
      act(0.5, { type: 'lane', lane: d.safeLane });
      assert(!d.responded);
      act(1.25, { type: 'click' });
    }
    assert(d.success, kind);
    for (const difficulty of ['easy', 'medium', 'hard', 'nightmare']) {
      const ai = createBladeDuel({
        kind,
        difficulty,
        fighters: f.map((x) => ({ ...x, ai: true })),
        random: () => 0.42,
      });
      for (let i = 0; i < 2600 && !ai.done; i++) stepBladeDuel(ai, 0.05);
      assert(ai.done, kind + difficulty);
    }
  }
});
test('Nihilus transfers actual lost health once per cast and Sabine holds a delayed blast through F without ignoring cover', () => {
  let healing = 0,
    blocked = false;
  const actor = { root: { position: new THREE.Vector3() } },
    e = { hp: 500, root: { position: new THREE.Vector3(0, 0, -5) } };
  const a = createEraAbilities({
    actor: () => actor,
    enemies: () => [e],
    clear: () => !blocked,
    yaw: () => 0,
    heal: (n) => (healing += n),
    damage: (t, n) => (t.hp -= n),
    pulse() {},
    notice() {},
  });
  a.activate('nihilus');
  assert.equal(healing, 55);
  a.update(2, false);
  assert.equal(healing, 55);
  blocked = true;
  a.activate('nihilus');
  assert.equal(healing, 55);
  blocked = false;
  a.activate('sabine');
  const hp = e.hp;
  a.update(2, true);
  assert.equal(e.hp, hp);
  blocked = true;
  a.update(2, false);
  assert.equal(e.hp, hp);
  blocked = false;
  a.activate('sabine');
  a.update(1.2, false);
  assert.equal(e.hp, hp - 85);
});

test('Force Drain transfers actual damage from multiple targets, clamps overkill and refuses immune victims', async () => {
  const { castOnlineSignature } = await import('../src/modes/online/online-abilities.js');
  const player = { hero: 'nihilus', hp: 10, maxHp: 140 };
  const targets = [{ hp: 20 }, { hp: 90 }, { hp: 100, immune: true }];
  let cone;
  castOnlineSignature({ config: { mode: 'coop' } }, player, {
    targets: (range, cos) => {
      cone = cos;
      assert.equal(range, 12);
      return targets;
    },
    hit: (t, n) => {
      if (!t.immune) t.hp -= n;
    },
    emit() {},
  });
  assert.equal(cone, 0.35);
  assert.equal(player.hp, 85);
  assert.equal(targets[0].hp, -35);
  assert.equal(targets[1].hp, 35);
  player.hp = 135;
  castOnlineSignature({ config: { mode: 'coop' } }, player, {
    targets: () => [targets[1]],
    hit: (t, n) => (t.hp -= n),
    emit() {},
  });
  assert.equal(player.hp, 140);
  const { castKaijuHero } = await import('../src/modes/kaiju/kaiju-hero-abilities.js');
  const s = {
    player: { x: 0, y: 0, z: 0, yaw: 0 },
    minions: [{ id: 'm', hp: 20, x: 0, y: 1, z: 5, warning: 0, cooldown: 0 }],
    phase: 0,
    phaseHp: 100,
    maxPhaseHp: 100,
    serial: 0,
    status: 'playing',
    scenery: [],
  };
  const health = { hp: 40 };
  castKaijuHero(s, 'nihilus', health, {
    weak: () => ({ x: 0, z: 8, y: 1 }),
    exposed: () => false,
    hit: (state, id, n) => {
      state.minions[0].hp = Math.max(0, state.minions[0].hp - n);
    },
    notice() {},
  });
  assert.equal(health.hp, 60);
  assert.equal(s.minions[0].hp, 0);
});

test('Force Drain has pooled red lightning to every recorded target and disposes its geometry and material', async () => {
  const { createEraAbilityVisuals } = await import(
    '../src/characters/effects/era-ability-visuals.js'
  );
  const scene = new THREE.Scene(),
    fx = createEraAbilityVisuals(scene),
    v = {
      hero: 'nihilus',
      origin: { x: 0, y: 0, z: 0 },
      target: { x: 0, y: 1, z: -5 },
      drainTargets: [
        { x: -2, y: 1, z: -4 },
        { x: 2, y: 1, z: -4 },
      ],
      elapsed: 0.3,
      duration: 1.5,
    };
  fx.update(v);
  const bolt = fx.root.getObjectByName('force-drain-red-lightning');
  assert(bolt.visible);
  assert.equal(bolt.material.color.getHexString(), 'ff3448');
  const before = Array.from(bolt.geometry.attributes.position.array);
  fx.update(v);
  assert.deepEqual(Array.from(bolt.geometry.attributes.position.array), before);
  assert(before.every(Number.isFinite));
  let geo = false,
    mat = false;
  bolt.geometry.addEventListener('dispose', () => (geo = true));
  bolt.material.addEventListener('dispose', () => (mat = true));
  fx.dispose();
  assert(geo && mat);
  assert.equal(scene.children.length, 0);
});

test('actual habitat spawning uses the authored Chronicle anatomy instead of the generic spider fallback', async () => {
  const { chronicleWildlife } = await import('../src/world/life/chronicle-wildlife.js');
  const { buildHabitatWildlife } = await import('../src/world/life/habitat-wildlife.js');
  const { buildChronicleFauna } = await import('../src/world/life/chronicle-fauna.js');
  for (const profile of Object.values(chronicleWildlife).flat()) {
    const a = buildHabitatWildlife(new THREE.Scene(), profile),
      b = buildChronicleFauna(new THREE.Scene(), profile);
    assert.deepEqual(
      new THREE.Box3().setFromObject(a.root),
      new THREE.Box3().setFromObject(b.root),
      profile.species
    );
    assert.equal(
      a.legs.length,
      profile.species === 'krykna-hatchling' ? 6 : profile.species === 'shyrack' ? 2 : 4
    );
  }
});

test('every authored Chronicle patrol names a real variant or base enemy', async () => {
  const catalogs = await import('../src/combat/enemy-catalog.js');
  const base = new Set(['droid', 'heavy', 'security', 'commando']);
  for (const p of chronicleLocations)
    for (const id of p.foes)
      assert(
        base.has(id) || Object.values(catalogs).some((c) => Object.hasOwn(c, id)),
        `${p.id}: ${id}`
      );
});
