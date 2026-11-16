import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { storyFieldAssignments, storyFieldChapters } from '../src/story/story-field-content.js';
import { landmarkWorlds } from '../src/world/catalog/landmark-content.js';
import { buildLandmarkWorld } from '../src/world/locations/landmark-world.js';
import { createStoryField, validStoryField } from '../src/story/story-field.js';

import { overlapsBody } from '../src/world/geometry/frontlines-collision.js';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { isSaberHero } from '../src/modes/boss-battle/boss-battle-rules.js';
import { buildHero } from '../src/characters/models/frontlines-models.js';
globalThis.location = { search: '', href: 'http://localhost:3200/hub.html' };
const { createLayout } = await import('../src/ui/frontlines-layout.js');
const { loadFleet, saveFleet, launchFleetMission, settleFleetMission, storyFor } = await import(
  '../src/story/fleet-state.js'
);
const { launchStoryMode, completeStoryMode, storyModeContext } = await import(
  '../src/story/story-mode-bridge.js'
);
const { readFrontlines, saveFrontline } = await import('../src/modes/frontline/frontline-records.js');
const { readSpaceOperations, claimSpaceOperation, saveSpaceStage } = await import(
  '../src/modes/starfighter/space-records.js'
);
const memory = () => {
  const data = new Map();
  return {
    getItem: (k) => data.get(k) || null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
};
function fixture(kind) {
  const definition = storyFieldAssignments.find((a) => a.kind === kind),
    layout = createLayout(definition.world),
    enemies = [];
  const escort = {
    root: { position: new THREE.Vector3(), rotation: { y: 0 } },
    hp: 300,
    maxHp: 300,
  };
  let result = null;
  const director = createStoryField(definition, layout, {
    escort,
    enemies: () => enemies,
    spawn(n, at) {
      for (let i = 0; i < n; i++)
        enemies.push({ dead: false, root: { position: new THREE.Vector3(at.x + i, 0, at.z) } });
    },
    direction: (a, b) => new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize(),
    move: (r, x, z) => {
      r.position.x += x;
      r.position.z += z;
    },
    finish: (won) => {
      result = won;
    },
    present() {},
    objective() {},
  });
  director.reset();
  return {
    definition,
    layout,
    enemies,
    escort,
    director,
    clear() {
      enemies.forEach((e) => (e.dead = true));
    },
    get result() {
      return result;
    },
  };
}
test('eight additive assignments keep the existing 196 core chapters and introduce five distinct mission rules', async () => {
  const { chapters } = await import('../src/story/campaign.js');
  assert.equal(chapters.filter((c) => c.storyMain).length, 260);
  assert.equal(storyFieldChapters.length, 25);
  assert.deepEqual(
    new Set(storyFieldAssignments.map((a) => a.kind)),
    new Set(['escort', 'waves', 'flag', 'capture', 'frontline', 'flight', 'factory'])
  );
  assert(storyFieldChapters.every((c) => c.storyField && !c.optional));
  for (const side of ['light', 'dark']) {
    const storage = memory(),
      fleet = loadFleet(storage);
    fleet.side = side;
    fleet.story = fleet.stories[side];
    const chapter = storyFieldChapters.find(
      (c) => storyFieldAssignments.find((a) => a.id === c.id).side === side
    );
    fleet.story.step = storyFor(fleet).findIndex((e) => e.chapter === chapter.id);
    saveFleet(fleet, storage);
    const url = launchFleetMission(fleet, chapter.id, 'story', 'story');
    saveFleet(fleet, storage);
    const p = new URL(url, location.href).searchParams;
    assert(settleFleetMission(true, p, storage));
    assert.equal(settleFleetMission(true, p, storage), null);
    assert.equal(loadFleet(storage).story.step, fleet.story.step + 1);
  }
});
test('story waves are finite, wait for survivors and extract only after every wave', () => {
  const f = fixture('waves'),
    p = { x: 0, y: 0, z: 34 };
  f.director.update(2, p, false);
  assert.equal(f.director.snapshot().wave, 1);
  f.director.update(10, p, false);
  assert.equal(f.director.snapshot().wave, 1);
  for (let i = 0; i < f.definition.waves; i++) {
    f.clear();
    f.director.update(4, p, false);
  }
  assert(f.director.complete);
  assert.equal(f.result, null);
  f.director.update(0.1, { x: f.layout.exit[0], z: f.layout.exit[1] }, false);
  assert.equal(f.result, true);
});
test('cargo requires clear guards, returns to base, cannot duplicate a pickup and restores its carried checkpoint', () => {
  const f = fixture('flag'),
    pickup = { x: f.layout.nodes[2][0], z: f.layout.nodes[2][1] },
    base = { x: f.layout.spawn[0], z: f.layout.spawn[1] };
  f.enemies.push({ dead: false, root: { position: new THREE.Vector3(pickup.x, 0, pickup.z) } });
  f.director.update(3, pickup, true);
  assert(!f.director.carrying);
  f.clear();
  f.director.update(2, pickup, true);
  assert(f.director.carrying);
  const saved = f.director.snapshot();
  assert(validStoryField(saved));
  f.director.reset(saved);
  assert(f.director.carrying);
  f.director.update(3, base, true);
  assert(f.director.complete);
  assert.equal(f.director.snapshot().captured.filter(Boolean).length, 1);
  assert(!validStoryField({ ...saved, carrying: 7 }));
  assert(!validStoryField({ ...saved, escortHp: Infinity }));
});
test('capture courts accept any order, pause while contested and never award the same court twice', () => {
  const f = fixture('capture');
  f.clear();
  for (const index of [2, 0, 1]) {
    const p = { x: f.layout.nodes[index][0], z: f.layout.nodes[index][1] };
    f.clear();
    f.director.update(6, p, false);
    assert(f.director.snapshot().captured[index]);
    f.director.update(6, p, false);
  }
  assert(f.director.complete);
  assert.equal(f.director.snapshot().captured.filter(Boolean).length, 3);
});
test('escort starts through F, moves even while player touches it, respects threats and can fail', () => {
  const f = fixture('escort');
  f.clear();
  const p = f.escort.root.position.clone();
  f.director.update(3, p, true);
  assert(f.director.snapshot().started);
  f.clear();
  const before = f.escort.root.position.clone();
  f.director.update(1, before, false);
  assert(before.distanceTo(f.escort.root.position) > 2);
  f.enemies.push({ dead: false, root: { position: f.escort.root.position.clone() } });
  const held = f.escort.root.position.clone();
  f.director.update(1, held, false);
  assert.equal(held.distanceTo(f.escort.root.position), 0);
  f.escort.hp = 0;
  f.director.update(0.1, held, false);
  assert.equal(f.result, false);
});
test('all six recognizable locations have connected open objective approaches with actual scenery collision', () => {
  for (const planet of landmarkWorlds) {
    const scene = new THREE.Scene(),
      layout = createLayout(planet.id, 9),
      obstacles = [];
    assert.equal(layout.variant, 0);
    assert(buildLandmarkWorld(scene, planet, obstacles, layout));
    for (const o of layout.walls) obstacles.push({ ...o, w: o.w / 2, d: o.d / 2 });
    for (const [x, z, w, d, h] of layout.covers) obstacles.push({ x, z, w: w / 2, d: d / 2, h });
    const safe = (x, z) =>
      Math.abs(x) < 48 &&
      z > -53 &&
      z < 42 &&
      !obstacles.some((o) => overlapsBody(o, x, z, 0.5, 0, 2.4));
    const cells = new Set(),
      queue = [[0, 34]];
    while (queue.length) {
      const [x, z] = queue.pop(),
        key = x + ',' + z;
      if (cells.has(key) || !safe(x, z)) continue;
      cells.add(key);
      for (const [dx, dz] of [
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2],
      ])
        queue.push([x + dx, z + dz]);
    }
    for (const p of [...layout.nodes, layout.exit])
      assert(
        [...cells].some((key) => {
          const [x, z] = key.split(',').map(Number);
          return Math.hypot(x - p[0], z - p[1]) < 3;
        }),
        planet.id + ' unreachable ' + p
      );
  }
});
const paint = new Proxy(
  {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
  },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ getContext: () => paint }) };
test('Durge is melee class with living tendrils and no lightsaber blade or blaster barrel', () => {
  assert(isSaberHero('durge'));
  assert.equal(heroes.durge.weapon, 'tendrils');
  const actor = buildHero('durge', new THREE.Scene());
  assert(actor.weapon.getObjectByName('durge-primary-tendrils'));
  assert.equal(actor.blade, undefined);
  assert.equal(actor.muzzleFlash, undefined);
});
for (const kind of ['flight', 'frontline'])
  test(`${kind} story bridge validates the lease, preserves stages on resume and settles the saved final stage once`, () => {
    const storage = memory(),
      fleet = loadFleet(storage),
      assignment = storyFieldAssignments.find((a) => a.kind === kind);
    fleet.story.step = storyFor(fleet).findIndex((e) => e.chapter === assignment.id);
    saveFleet(fleet, storage);
    const params = new URL(
      launchFleetMission(fleet, assignment.id, 'master', 'story'),
      location.href
    ).searchParams;
    saveFleet(fleet, storage);
    const url = launchStoryMode(params, storage);
    assert(!url.includes('fleet='));
    let run = kind === 'flight' ? readSpaceOperations(storage).run : readFrontlines(storage).run;
    assert.equal(run.config.difficulty, 'hard');
    assert(storyModeContext(kind, run, storage));
    assert.equal(completeStoryMode(kind, { ...run, stage: 3 }, storage), null);
    if (kind === 'flight') run = claimSpaceOperation(storage, run.id, 'flight-attempt');
    for (let stage = 1; stage <= 3; stage++)
      run =
        kind === 'flight'
          ? saveSpaceStage(storage, run.id, stage, stage * 20, stage * 4, { attempt: run.attempt })
          : saveFrontline(
              storage,
              run.id,
              stage,
              { seconds: stage * 20, kills: stage * 4, damage: 0 },
              { side: 'light' }
            );
    if (kind === 'frontline') assert(launchStoryMode(params, storage).startsWith('hub.html?'));
    else assert(completeStoryMode(kind, run, storage));
    assert.equal(completeStoryMode(kind, run, storage), null);
    assert.equal(loadFleet(storage).story.step, fleet.story.step + 1);
  });

test('moving-carrier overlap allows outward and sideways escape but never movement deeper or through another wall', async () => {
  const { leavingEscortOverlap } = await import('../src/combat/escort-movement.js');
  const obstacles = [{ frontlineCarrier: true, x: 0, z: 0, w: 1.4, d: 2.2 }];
  assert(leavingEscortOverlap({ x: 1, z: 0 }, { x: 1.2, z: 0 }, obstacles, () => true));
  assert(leavingEscortOverlap({ x: 1, z: 0 }, { x: 1, z: 0.2 }, obstacles, () => true));
  assert(!leavingEscortOverlap({ x: 1, z: 0 }, { x: 0.8, z: 0 }, obstacles, () => true));
  assert(!leavingEscortOverlap({ x: 1, z: 0 }, { x: 1.2, z: 0 }, obstacles, () => false));
  assert(!leavingEscortOverlap({ x: 3, z: 0 }, { x: 2, z: 0 }, obstacles, () => true));
});

test('Freeplay cross-mode completion awards only its replay reward, without advancing the fleet story', () => {
  const storage = memory(),
    fleet = loadFleet(storage),
    before = fleet.story.step;
  const params = new URL(
    launchFleetMission(fleet, 'field-theed-relief-front', 'story', 'freeplay'),
    location.href
  ).searchParams;
  saveFleet(fleet, storage);
  launchStoryMode(params, storage);
  let run = readFrontlines(storage).run;
  for (let stage = 1; stage <= 3; stage++)
    run = saveFrontline(
      storage,
      run.id,
      stage,
      { seconds: stage * 10, kills: stage, damage: 0 },
      { side: 'light' }
    );
  assert.equal(completeStoryMode('frontline', run, storage).mode, 'freeplay');
  assert.equal(loadFleet(storage).story.step, before);
  assert.equal(loadFleet(storage).credits, 35);
});
