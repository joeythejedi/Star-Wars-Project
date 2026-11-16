import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import {
  eraEnemyAttack,
  stepEraEnemy,
  interruptEraEnemy,
} from '../src/combat/enemies/era-enemies.js';
import { createEnemy } from '../src/combat/frontlines-enemies.js';
import { poseHunterGrapple } from '../src/characters/models/grapple-hunter-model.js';
import { stepSharedEnemy } from '../src/modes/online/online-enemy-controller.js';
import { createOnlineMatch, hurtOnline } from '../src/modes/online/online-simulation.js';
import { arenaRosters } from '../src/modes/arena/arena-shared-content.js';
import { arenaTroopThreat } from '../src/modes/arena/survival-arena-rules.js';
const id = 'mandalorian-grapple-hunter';
function fixture() {
  const e = { variant: id, root: new THREE.Group(), cooldown: 0 },
    player = new THREE.Vector3(0, 0, -10),
    shots = [];
  let clear = true,
    blocked = false,
    hits = 0,
    pulled = 0;
  const api = {
    scene: new THREE.Scene(),
    effects: [],
    player,
    targetId: 'a',
    lineOfSight: () => clear,
    pulse() {},
    grappleHit: () => {
      if (blocked) return false;
      hits++;
      return true;
    },
    tetherPlayer: (from, amount) => {
      pulled += amount;
      player.z += amount;
    },
    fire: () => {
      const b = { mesh: new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()) };
      shots.push(b);
      return b;
    },
  };
  const attack = () =>
    eraEnemyAttack(e, new THREE.Vector3(0, 1.7, 0), player.clone().setY(player.y + 1.3), api);
  return {
    e,
    api,
    player,
    shots,
    attack,
    step: (seconds) => {
      for (let i = 0; i < Math.round(seconds / 0.05); i++) stepEraEnemy(e, 0.05, api);
    },
    set clear(v) {
      clear = v;
    },
    set blocked(v) {
      blocked = v;
    },
    get hits() {
      return hits;
    },
    get pulled() {
      return pulled;
    },
  };
}
test('grapple has a full warning, alternates with rifle bursts and pulls smoothly for at most three metres', () => {
  const f = fixture();
  f.attack();
  assert.equal(f.e.castKind, 'grapple');
  f.step(1.2);
  assert.equal(f.hits, 0);
  f.step(0.1);
  assert.equal(f.hits, 1);
  assert(f.pulled < 0.6);
  f.step(1);
  assert(Math.abs(f.pulled - 3) < 0.001);
  assert.equal(f.hits, 1);
  f.attack();
  assert(!f.e.grappleCast);
  f.step(1.2);
  assert.equal(f.shots.length, 2);
  assert(arenaRosters.troops.includes(id));
  assert.equal(arenaTroopThreat(id), 4, 'Easy keeps the hunter out of early waves');
});
test('cover, sidesteps, high jumps and blocks prevent hooks; interrupted or reassigned tethers cannot pull', () => {
  for (const reason of ['cover', 'dodge', 'jump', 'block']) {
    const f = fixture();
    f.attack();
    if (reason === 'cover') f.clear = false;
    if (reason === 'dodge') f.player.x = 3;
    if (reason === 'jump') f.player.y = 2;
    if (reason === 'block') f.blocked = true;
    f.step(2);
    assert.equal(f.pulled, 0, reason);
    assert.equal(f.hits, 0, reason);
  }
  for (const reason of ['cover', 'stun', 'identity', 'interrupt']) {
    const f = fixture();
    f.attack();
    f.step(1.3);
    const before = f.pulled;
    if (reason === 'cover') f.clear = false;
    if (reason === 'stun') f.e.stun = 1;
    if (reason === 'identity') f.api.targetId = 'b';
    if (reason === 'interrupt') interruptEraEnemy(f.e);
    f.step(1);
    assert.equal(f.pulled, before, reason);
  }
});
test('the actual Mandalorian rig owns one reusable cable which follows the locked target and hides on interruption', () => {
  const originalDocument = globalThis.document;
  const paint = new Proxy(
    {
      measureText: () => ({ width: 100 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    },
    { get: (o, k) => o[k] || (() => {}) }
  );
  globalThis.document = { createElement: () => ({ getContext: () => paint }) };
  const scene = new THREE.Scene();
  let e;
  try {
    e = createEnemy(id, scene);
  } finally {
    globalThis.document = originalDocument;
  }
  assert(e.grappleCable);
  e.castTarget = new THREE.Vector3(4, 1.3, -12);
  e.grappleCast = true;
  e.castTime = 1;
  poseHunterGrapple(e);
  assert(e.grappleCable.visible);
  const geometry = e.grappleCable.geometry;
  for (let i = 0; i < 100; i++) {
    e.root.rotation.y = i / 20;
    poseHunterGrapple(e);
  }
  assert.equal(e.grappleCable.geometry, geometry);
  e.root.updateMatrixWorld(true);
  const endpoint = new THREE.Vector3(0, 0.5, 0).applyMatrix4(e.grappleCable.matrixWorld);
  assert(
    endpoint.distanceTo(e.castTarget) < 0.00001,
    'rotating the hunter preserves the real cable endpoint'
  );
  assert([...geometry.attributes.position.array].every(Number.isFinite));
  interruptEraEnemy(e);
  assert(!e.grappleCable.visible);
});
test('authoritative co-op uses the same windup and damage, respects the real saber block and never switches tether victims', () => {
  for (const variant of [false, true, 'lethal']) {
    const guarded = variant === true;
    const s = createOnlineMatch(
      { mode: 'coop', map: 'mandalore', difficulty: 'normal' },
      [
        { id: 'a', hero: 'obiwan', name: 'A' },
        { id: 'b', hero: 'rex', name: 'B' },
      ],
      () => 0.2
    );
    s.stage = 'combat';
    const p = s.players[0];
    Object.assign(p, { x: 0, y: 0, z: -10, yaw: Math.PI, guard: guarded });
    Object.assign(s.players[1], { x: 40, z: 40 });
    const e = {
      id: 'e99',
      kind: id,
      type: 'troop',
      name: 'Hunter',
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      hp: 115,
      maxHp: 115,
      dead: false,
      stun: 0,
    };
    s.enemies = [e];
    const api = {
      clear: () => true,
      shoot: () => null,
      move: (t, x, z) => {
        t.x += x;
        t.z += z;
      },
      navigate() {},
      emit() {},
      spawn: () => null,
      hurt: (t, n, owner, unguardable, projectile) =>
        hurtOnline(s, t, n, owner, unguardable, projectile),
    };
    stepSharedEnemy(s, e, 0.05, api);
    e.npc.cooldown = 0;
    if (variant === 'lethal') p.hp = 4;
    const hp = p.hp;
    for (let i = 0; i < 40; i++) {
      s.time += 0.05;
      stepSharedEnemy(s, e, 0.05, api);
    }
    if (variant === 'lethal') {
      assert(p.down);
      assert.equal(p.z, -10);
      assert.equal(e.npc.grappleTime || 0, 0);
    } else if (guarded) {
      assert.equal(p.hp, hp);
      assert.equal(p.z, -10);
    } else {
      assert.equal(p.hp, hp - 8);
      assert(p.z > -7.1 && p.z <= -7);
    }
  }
});
