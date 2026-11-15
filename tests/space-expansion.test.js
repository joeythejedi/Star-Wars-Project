import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import {
  spaceCraft,
  spaceOperations,
  capitalBlueprint,
  capitalSolids,
} from '../src/modes/starfighter/space-content.js';
import {
  createSpaceCombat,
  stepSpaceCombat,
  spaceTargets,
  advanceSpaceStage,
  spaceStage,
  spaceRocksFor,
  setSpacePaused,
} from '../src/modes/starfighter/space-combat.js';
import {
  readSpaceOperations,
  beginSpaceOperation,
  claimSpaceOperation,
  saveSpaceStage,
  spaceKey,
} from '../src/modes/starfighter/space-records.js';
import {
  buildExpandedFighter,
  buildExpandedCapital,
} from '../src/modes/starfighter/space-expanded-art.js';
const config = { hero: 'anakin', hub: 'light', difficulty: 'easy', craft: 'interceptor' },
  step = (s, n, input = {}) => {
    for (let i = 0; i < n; i++) stepSpaceCombat(s, input, 0.05);
  };
function isolate(s) {
  for (const e of s.enemies) e.cooldown = 999;
  return s;
}
test('old Rishi saves and record IDs migrate without loss; each new operation settles separately', () => {
  const values = new Map(),
    storage = { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) };
  values.set(
    spaceKey,
    JSON.stringify({
      version: 1,
      run: {
        id: 'old',
        config,
        stage: 1,
        losses: 2,
        seconds: 40,
        kills: 5,
        attempt: 'old-attempt',
      },
      records: { 'light:interceptor:easy': { clears: 2, best: 90 } },
    })
  );
  assert.equal(readSpaceOperations(storage).run.config.operation, 'rishi');
  assert.equal(readSpaceOperations(storage).run.stage, 1);
  for (const o of spaceOperations) {
    const r = beginSpaceOperation(storage, { ...config, operation: o.id }, o.id);
    claimSpaceOperation(storage, r.id, 'lease');
    for (let stage = 1; stage <= 3; stage++)
      saveSpaceStage(storage, r.id, stage, stage * 30, stage * 5, { attempt: 'lease' });
  }
  const d = readSpaceOperations(storage);
  assert.equal(d.records['light:interceptor:easy'].clears, 3);
  for (const o of spaceOperations.slice(1))
    assert.equal(d.records[`${o.id}:light:interceptor:easy`].clears, 1);
  assert.throws(() => beginSpaceOperation(storage, { ...config, operation: 'constructor' }));
});
test('all expanded craft have distinct, finite original geometry and bounded capital rigs match their target/gun contracts', () => {
  const fingerprints = new Set();
  for (const id of Object.keys(spaceCraft).slice(2)) {
    const root = buildExpandedFighter('light', id),
      bounds = new THREE.Box3().setFromObject(root);
    let count = 0;
    root.traverse((o) => {
      if (o.geometry) {
        count += o.geometry.attributes.position.count;
        assert(o.geometry.attributes.position.array.every(Number.isFinite));
      }
    });
    assert(count > 100 && count < 60000);
    assert(bounds.min.y > -3 && bounds.max.y < 3);
    // Vertex count alone aliases different silhouettes. Include their actual world-space shape.
    const shape = [];
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.geometry) return;
      const v = o.geometry.attributes.position;
      for (let i = 0; i < v.count; i++) {
        const p = new THREE.Vector3().fromBufferAttribute(v, i).applyMatrix4(o.matrixWorld);
        shape.push(...p.toArray().map((n) => n.toFixed(3)));
      }
    });
    fingerprints.add(shape.join(','));
  }
  assert.equal(fingerprints.size, 16);
  for (const kind of ['lucrehulk', 'venator', 'providence']) {
    const root = buildExpandedCapital('dark', kind),
      bp = capitalBlueprint(kind);
    assert.equal(root.userData.guns.length, bp.targets.length);
    assert(bp.targets.every((t) => t.slice(0, 3).every(Number.isFinite)));
    assert(capitalSolids(kind, []).length >= 3);
    root.updateMatrixWorld(true);
    root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)));
  }
});
test('overdrive increases real cannon output, ion disrupts real nearby fighters, and neither runs while paused', () => {
  const s = isolate(createSpaceCombat({ ...config, craft: 'delta7' }));
  step(s, 1, { ability: true });
  assert.equal(s.power.kind, 'overdrive');
  assert(s.player.energy < 75);
  step(s, 20, { fire: true });
  assert(s.shots > 7);
  setSpacePaused(s, true);
  const before = JSON.stringify(s);
  step(s, 20, { ability: true });
  assert.equal(JSON.stringify(s), before);
  const ion = isolate(createSpaceCombat({ ...config, craft: 'eta2' })),
    e = ion.enemies[0];
  Object.assign(e, { x: 0, y: 8, z: 90 });
  const hp = e.hp;
  step(ion, 1, { ability: true });
  assert(e.hp < hp);
  assert(e.stun > 2.8);
  assert.equal(ion.power.kind, 'ion');
});
test('barrage consumes two torpedoes only with a valid lock; buzz damage follows its selected victim; repair is interrupted by a real hit', () => {
  const b = isolate(createSpaceCombat({ ...config, craft: 'ywing' }));
  step(b, 1, { ability: true });
  assert.equal(b.player.torpedoes, 7);
  assert.equal(b.player.abilityCooldown, 0);
  b.player.abilityRetry = 0;
  b.selected = b.enemies[0].id;
  b.lock = b.selected;
  b.lockTime = 1.1;
  const e = b.enemies[0];
  Object.assign(e, { x: 0, y: 8, z: 60 });
  step(b, 1, { ability: true });
  assert.equal(b.player.torpedoes, 5);
  assert.equal(b.bolts.filter((x) => x.kind === 'proton').length, 3);
  const buzz = isolate(createSpaceCombat({ ...config, craft: 'vulture' })),
    t = buzz.enemies[0];
  Object.assign(t, { x: 0, y: 8, z: 90, hp: 300, maxHp: 300 });
  buzz.selected = t.id;
  step(buzz, 1, { ability: true });
  assert.equal(buzz.buzz.id, t.id);
  step(buzz, 5);
  assert(t.hp < 300);
  assert(buzz.enemies.slice(1).every((e) => e.hp === e.maxHp));
  const r = isolate(createSpaceCombat({ ...config, craft: 'belbullab' }));
  r.player.hp = 100;
  step(r, 10, { ability: true });
  assert(r.player.hp > 100 && r.player.hp < 106);
  r.player.invulnerable = 0;
  const p = r.player;
  r.bolts.push({
    id: 999,
    owner: 'enemy',
    x: p.x,
    y: p.y,
    z: p.z - 6,
    dir: { x: 0, y: 0, z: 1 },
    speed: 160,
    damage: 20,
    life: 1,
  });
  step(r, 1);
  assert.equal(r.power, null);
  assert(r.player.abilityCooldown > 10);
});
test('Hyena deploys finite physical proximity mines which detonate on a nearby enemy', () => {
  const s = isolate(createSpaceCombat({ ...config, craft: 'hyena' }));
  step(s, 1, { ability: true });
  const mines = s.bolts.filter((b) => b.kind === 'mine');
  assert.equal(mines.length, 3);
  assert(mines.every((b) => b.speed === 0 && b.life <= 9));
  const e = s.enemies[0];
  Object.assign(e, { x: mines[0].x, y: mines[0].y, z: mines[0].z, hp: 200, maxHp: 200, stun: 1 });
  step(s, 1);
  assert(e.hp < 200);
  assert(s.bolts.filter((b) => b.kind === 'mine').length < 3);
});
test('rescue requires braking near each distinct pod; raids fail on an escaped transport; station defence cannot finish early', () => {
  const rescue = createSpaceCombat({ ...config, operation: 'kamino' });
  rescue.enemies.forEach((e) => (e.dead = true));
  for (const pod of rescue.pods) {
    Object.assign(rescue.player, { x: pod.x, y: pod.y, z: pod.z + 5, speed: 4, yaw: 0, pitch: 0 });
    step(rescue, 24, { brake: true });
    assert(pod.rescued);
  }
  assert.equal(rescue.status, 'secured');
  assert(advanceSpaceStage(rescue));
  assert.equal(spaceStage(rescue), 'escort');
  const raid = createSpaceCombat({ ...config, operation: 'geonosis' }, 1);
  raid.enemies.forEach((e) => (e.dead = true));
  raid.targets[0].z = -279.9;
  step(raid, 1);
  assert.equal(raid.status, 'lost');
  const defend = createSpaceCombat({ ...config, operation: 'ryloth' });
  defend.enemies.forEach((e) => (e.dead = true));
  step(defend, 20);
  assert.equal(defend.status, 'playing');
  assert(defend.stageTime < 45);
});
test('carriers launch bounded physical squadrons until hangars/drives are disabled; heavy ion shots have a longer warning and real projectile type', () => {
  const s = createSpaceCombat({ ...config, operation: 'geonosis' }, 2);
  s.wingClock = 0.01;
  step(s, 1);
  assert.equal(s.enemies.length, 0);
  s.targets
    .filter((t) => t.tier === 0)
    .forEach((t) => {
      t.dead = true;
      t.hp = 0;
    });
  step(s, 1);
  assert(s.enemies.length > 0 && s.enemies.length <= 8);
  s.targets
    .filter((t) => t.tier === 1)
    .forEach((t) => {
      t.dead = true;
      t.hp = 0;
    });
  s.wingClock = 0.01;
  const n = s.enemies.length;
  step(s, 1);
  assert.equal(s.enemies.length, n);
  const h = createSpaceCombat({ ...config, operation: 'coruscant' }, 2),
    gun = h.turrets.find((t) => t.heavy);
  Object.assign(h.player, { x: gun.x, y: gun.y, z: gun.z + 50, invulnerable: 0 });
  gun.cooldown = 0;
  step(h, 1);
  assert(gun.warning > 1);
  assert(!h.bolts.some((b) => b.kind === 'ion'));
  let fired = false;
  for (let i = 0; i < 26; i++) {
    step(h, 1);
    fired ||= h.bolts.some((b) => b.kind === 'ion');
  }
  assert(fired || h.player.shield < h.craft.shields);
});

test('a proximity charge cannot damage an enemy through an intervening asteroid', () => {
  const s = createSpaceCombat({ ...config, craft: 'hyena' }),
    rock = spaceRocksFor()[0],
    e = s.enemies[0];
  s.enemies = [e];
  Object.assign(e, {
    x: rock.x + 3,
    y: rock.y + rock.radius - 0.2,
    z: rock.z,
    hp: 200,
    maxHp: 200,
    stun: 1,
  });
  s.bolts.push({
    id: 999,
    owner: 'player',
    kind: 'mine',
    x: rock.x - 3,
    y: rock.y + rock.radius - 0.2,
    z: rock.z,
    dir: { x: 0, y: 0, z: 0 },
    damage: 80,
    speed: 0,
    life: 2,
  });
  step(s, 1);
  assert.equal(e.hp, 200);
});
