import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import {
  frontlineOperations,
  frontlineLayout,
  frontlineById,
  frontlineRules,
} from '../src/modes/frontline/frontline-content.js';
import {
  frontlineConfig,
  frontlineKey,
  beginFrontline,
  readFrontlines,
  saveFrontline,
  frontlineURL,
  frontlineLaunch,
} from '../src/modes/frontline/frontline-records.js';
import { createFrontlineBattle } from '../src/modes/frontline/frontline-battle.js';
import { buildFrontlineWorld, createFrontlineField } from '../src/modes/frontline/frontline-world.js';
import { overlapsBody } from '../src/world/geometry/frontlines-collision.js';
import { createFrontierBattlefield } from '../src/combat/enemies/frontier-battlefield.js';
import { actorIntersection } from '../src/combat/battle-accuracy.js';
const storage = () => {
  const values = new Map([
    ['outer-rim-fleet-v1', 'story'],
    ['outer-rim-battle-checkpoint-v1', 'checkpoint'],
    ['outer-rim-arena-v1', 'arena'],
  ]);
  return { values, getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) };
};
const config = { operation: 'geonosis-push', hero: 'rex', difficulty: 'hard', hub: 'light' };
const report = (seconds, kills = 0, damage = 0) => ({ seconds, kills, damage });
test('frontline sectors persist through defeats, settle once and never write story, Arena or battle checkpoints', () => {
  const s = storage(),
    r = beginFrontline(s, config, 'front-one'),
    url = new URL(frontlineURL(r), 'https://game.test');
  assert(frontlineLaunch(url.searchParams, s));
  assert.throws(() => saveFrontline(s, r.id, 2, report(1)));
  saveFrontline(s, r.id, 1, report(20, 8, 10));
  saveFrontline(s, r.id, 1, report(24, 9, 20), { defeat: true });
  assert.equal(readFrontlines(s).run.stage, 1);
  assert.equal(readFrontlines(s).run.defeats, 1);
  assert.throws(() => saveFrontline(s, r.id, 1, report(23, 9, 20)));
  assert.throws(() => saveFrontline(s, 'stale', 2, report(25, 9, 20)));
  saveFrontline(s, r.id, 2, report(80, 16, 30));
  assert.throws(() => saveFrontline(s, r.id, 3, report(100, 20, 40), { side: 'dark' }));
  saveFrontline(s, r.id, 3, report(110, 22, 42), { side: 'light' });
  assert.equal(readFrontlines(s).records['geonosis-push:light:hard'].clears, 1);
  assert.equal(frontlineLaunch(url.searchParams, s), null);
  assert.throws(() => saveFrontline(s, r.id, 3, report(120, 22, 42), { side: 'light' }));
  assert.deepEqual(
    [...s.values].filter(([k]) => k !== frontlineKey),
    [
      ['outer-rim-fleet-v1', 'story'],
      ['outer-rim-battle-checkpoint-v1', 'checkpoint'],
      ['outer-rim-arena-v1', 'arena'],
    ]
  );
});
test('invalid, mixed, replaced or malformed operations cannot launch or mint a clear', () => {
  const s = storage(),
    r = beginFrontline(s, config, 'first'),
    params = new URL(frontlineURL(r), 'https://game.test').searchParams;
  for (const key of [
    'hunt',
    'arena',
    'practice',
    'fleet',
    'chapter',
    'practiceChapter',
    'lesson',
    'bossBattle',
  ]) {
    const q = new URLSearchParams(params);
    q.set(key, '1');
    assert.equal(frontlineLaunch(q, s), null);
  }
  for (const [key, value] of [
    ['hero', 'maul'],
    ['combatDifficulty', 'nightmare'],
    ['planet', 'naboo'],
  ]) {
    const q = new URLSearchParams(params);
    q.set(key, value);
    assert.equal(frontlineLaunch(q, s), null);
  }
  assert.equal(frontlineConfig({ ...config, hero: 'toString' }), null);
  assert.throws(() => beginFrontline(s, config, 123));
  beginFrontline(s, { ...config, hero: 'maul' }, 'second');
  assert.equal(frontlineLaunch(params, s), null);
  assert.throws(() => saveFrontline(s, 'first', 1, report(5)));
  s.setItem(
    frontlineKey,
    JSON.stringify({
      version: 1,
      run: { id: 'bad', config, stage: 6, trace: report(0), defeats: 0 },
      records: { 'geonosis-push:light:hard': { best: -1, clears: 10 } },
    })
  );
  assert.deepEqual(readFrontlines(s), { version: 1, run: null, records: {} });
  const blocked = {
    getItem: () => null,
    setItem: () => {
      throw Error('blocked');
    },
  };
  assert.throws(() => beginFrontline(blocked, config, 'valid'), /blocked/);
});
function fixture(difficulty = 'hard', operationId = 'geonosis-push') {
  const op = frontlineById(operationId),
    player = new THREE.Vector3(0, 0, 34),
    enemies = [],
    saved = [];
  let energy = 100,
    wins = 0,
    losses = 0,
    resupply = 0,
    saving = true,
    spawned = 0,
    repairing = false;
  const world = {
    carrier: { root: new THREE.Group(), hp: 1000, maxHp: 1000, down: false },
    posts: [op.post, op.command].map(([x, z]) => ({ position: new THREE.Vector3(x, 0, z) })),
    stage() {},
    capture() {},
    moveCarrier(p, yaw) {
      this.carrier.root.position.set(p.x, 0.25, p.z);
      this.carrier.root.rotation.y = yaw;
    },
    repair: (v) => (repairing = v),
    disableCarrier() {},
  };
  function enemy(x, z, captain = false) {
    const e = { root: new THREE.Group(), dead: false, duelHero: captain ? 'grievous' : null };
    e.root.position.set(x, 0, z);
    enemies.push(e);
    spawned++;
    return e;
  }
  const b = createFrontlineBattle({ ...config, difficulty, operation: operationId }, world, {
    player: () => player,
    enemies: () => enemies,
    spawn: (x, z) => enemy(x, z),
    captain: ([x, z]) => enemy(x, z, true),
    save: (stage) => {
      if (!saving) return false;
      saved.push(stage);
      return true;
    },
    notice() {},
    repairEnergy: (n) => {
      const paid = Math.min(n, energy);
      energy -= paid;
      return paid;
    },
    resupply: () => resupply++,
    complete: () => wins++,
    fail: () => losses++,
  });
  return {
    b,
    world,
    player,
    enemies,
    saved,
    get energy() {
      return energy;
    },
    get wins() {
      return wins;
    },
    get losses() {
      return losses;
    },
    get spawned() {
      return spawned;
    },
    get resupply() {
      return resupply;
    },
    get repairing() {
      return repairing;
    },
    clear() {
      enemies.forEach((e) => (e.dead = true));
    },
    blockSave() {
      saving = false;
    },
  };
}
test('capture requires ground presence and clear territory, escort needs proximity, F repairs with finite supplies, and the commander gates victory', () => {
  const f = fixture();
  f.b.start({ stage: 0 });
  f.player.copy(f.world.posts[0].position);
  f.b.update(2, false);
  assert.equal(f.b.progress, 0);
  f.clear();
  f.player.y = 4;
  f.b.update(2, false);
  assert.equal(f.b.progress, 0);
  f.player.y = 0;
  for (let i = 0; i < 12; i++) f.b.update(1, false);
  assert.equal(f.b.stage, 1);
  assert.equal(f.saved.at(-1), 1);
  assert.equal(f.resupply, 1);
  const carrier = f.world.carrier,
    before = carrier.root.position.clone();
  f.player.set(45, 0, 35);
  f.b.update(1, false);
  assert(carrier.root.position.equals(before));
  f.clear();
  f.player.copy(carrier.root.position).add(new THREE.Vector3(4, 0, 0));
  f.b.update(1, false);
  assert(!carrier.root.position.equals(before));
  f.b.damageCarrier(120);
  const p = carrier.root.position.clone();
  f.b.update(0.5, true);
  assert(carrier.hp > 880);
  assert(f.energy < 100);
  assert(carrier.root.position.equals(p));
  assert(f.repairing);
  const hp = carrier.hp;
  assert.equal(
    f.b.repairWithProbe(f.player, () => false),
    null
  );
  assert.equal(carrier.hp, hp);
  assert(f.b.repairWithProbe(f.player, () => true));
  assert(carrier.hp > hp);
  const paused = carrier.root.position.clone(),
    health = carrier.hp;
  f.b.update(0, false);
  assert(carrier.root.position.equals(paused));
  assert.equal(carrier.hp, health);
  for (let i = 0; i < 1000 && f.b.stage === 1; i++) {
    f.clear();
    f.player.copy(carrier.root.position).add(new THREE.Vector3(4, 0, 0));
    f.b.update(0.05, false);
  }
  assert.equal(f.b.stage, 2);
  assert.equal(f.resupply, 2);
  f.player.copy(f.world.posts[1].position);
  f.b.update(5, false);
  assert.equal(f.b.stage, 2);
  f.clear();
  for (let i = 0; i < 4; i++) f.b.update(1, false);
  assert.equal(f.b.stage, 3);
  assert.equal(f.wins, 1);
  f.b.update(100, false);
  assert.equal(f.wins, 1);
  assert.equal(f.resupply, 2);
});
test('carrier losses retain the retry sector, flanks are bounded, and failed storage cannot advance the front', () => {
  const f = fixture('nightmare');
  f.b.start({ stage: 1 });
  f.b.damageCarrier(NaN);
  f.b.damageCarrier(Infinity);
  assert.equal(f.world.carrier.hp, 1000);
  f.b.damageCarrier(1000);
  assert.equal(f.losses, 1);
  f.b.damageCarrier(100);
  assert.equal(f.losses, 1);
  assert.equal(f.b.stage, 1);
  f.b.start({ stage: 1 });
  assert.equal(f.world.carrier.hp, 1000);
  const before = f.spawned;
  f.player.set(45, 0, 35);
  for (let i = 0; i < 300; i++) {
    f.clear();
    f.b.update(1, false);
  }
  assert(f.spawned - before <= frontlineRules.nightmare.flank * 4);
  const blocked = fixture();
  blocked.b.start({ stage: 0 });
  blocked.clear();
  blocked.player.copy(blocked.world.posts[0].position);
  blocked.blockSave();
  for (let i = 0; i < 30; i++) blocked.b.update(0.5, false);
  assert.equal(blocked.b.stage, 0);
  assert.equal(blocked.resupply, 0);
});
const paint = new Proxy(
  { createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) };
test('all six fronts have physically clear carrier routes, owned field models, and restored legacy terminal collision', () => {
  assert.equal(frontlineOperations.length, 6);
  for (const op of frontlineOperations) {
    const scene = new THREE.Scene(),
      layout = frontlineLayout(op.world),
      obstacles = [];
    assert(
      buildFrontlineWorld(
        scene,
        { id: op.world, ground: op.ground, biome: op.biome },
        obstacles,
        layout
      )
    );
    for (const o of layout.walls) obstacles.push({ ...o, w: o.w / 2, d: o.d / 2 });
    for (const [x, z, w, d, h] of layout.covers) obstacles.push({ x, z, w: w / 2, d: d / 2, h });
    const relays = layout.nodes.map(([x, z]) => {
        const group = new THREE.Group();
        group.position.set(x, 0, z);
        scene.add(group);
        obstacles.push({ x, z, w: 1, d: 1, h: 4, relay: true });
        return { group };
      }),
      frontier = createFrontierBattlefield(
        scene,
        { id: op.world, biome: op.biome },
        layout,
        obstacles,
        relays,
        {
          safe: (x, z) => !obstacles.some((o) => overlapsBody(o, x, z, 0.5, 0, 2.4)),
        }
      ),
      before = obstacles.length,
      field = createFrontlineField(scene, op, relays, obstacles, 'light');
    field.stage(1);
    for (let leg = 1; leg < op.path.length; leg++) {
      const a = op.path[leg - 1],
        b = op.path[leg],
        steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 5);
      for (let i = 0; i <= steps; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / steps,
          z = a[1] + ((b[1] - a[1]) * i) / steps;
        assert(
          !obstacles.some((o) => !o.frontlineCarrier && overlapsBody(o, x, z, 2.65, 0, 2.4)),
          `${op.id} carrier route ${x},${z}`
        );
      }
    }
    field.moveCarrier({ x: 0, z: 0 }, Math.PI / 2);
    const ray = new THREE.Ray(new THREE.Vector3(1.8, 1, -10), new THREE.Vector3(0, 0, 1));
    assert(actorIntersection(ray, field.carrier));
    field.dispose();
    assert.equal(obstacles.length, before);
    assert(obstacles.filter((o) => o.relay).every((o) => o.disabled === undefined));
  }
});
