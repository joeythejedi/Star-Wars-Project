import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import {
  createWreckingCharge,
  wreckingPoint,
  wreckingImpact,
  wreckingCorridorClear,
} from '../src/combat/wrecking-charge.js';
import { createBreachingYard } from '../src/combat/breaching-yard.js';
import { createWreckingChargeVisuals } from '../src/combat/wrecking-charge-visuals.js';
import { createKaiju, beginKaiju, stepKaiju, fireKaiju } from '../src/modes/kaiju/kaiju-simulation.js';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { buildHero } from '../src/characters/models/frontlines-models.js';

const paint = new Proxy(
  {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ getContext: () => paint }) };
test('heavy charge lifts and follows an aimed arc, freezes with F, damages once and respects cover and bosses', () => {
  const player = { root: { position: new THREE.Vector3() } },
    enemies = [0, 1].map((i) => ({
      root: { position: new THREE.Vector3(i * 2, 0, -10) },
      hp: 200,
      duelHero: i ? 'maul' : null,
    }));
  let blasts = 0,
    breaches = 0,
    blocked = false;
  const charge = createWreckingCharge({
    actor: () => player,
    yaw: () => 0,
    enemies: () => enemies,
    throwAim: () => new THREE.Vector3(0, 1, -10),
    throwClear: () => !blocked,
    damage: (e, n) => (e.hp -= n),
    notice() {},
    breach: () => breaches++,
    explosion: () => blasts++,
  });
  charge.activate();
  assert.equal(enemies[0].hp, 200);
  const initial = charge.presentation().point.clone();
  charge.update(0.1, true);
  assert(charge.presentation().point.equals(initial));
  assert.equal(charge.presentation().elapsed, 0);
  for (let i = 0; i < 7; i++) charge.update(0.1, false);
  assert(charge.presentation().point.y > 2);
  assert.equal(blasts, 0);
  for (let i = 0; i < 12; i++) charge.update(0.1, false);
  assert.equal(blasts, 1);
  assert.equal(breaches, 1);
  assert.equal(enemies[0].hp, 105);
  assert.equal(enemies[1].hp, 140);
  assert(enemies[0].stun > 0);
  assert.equal(enemies[1].stun, undefined);
  for (let i = 0; i < 10; i++) charge.update(0.1, false);
  assert.equal(charge.presentation(), null);
  assert.equal(blasts, 1);
  charge.activate();
  blocked = true;
  for (let i = 0; i < 20; i++) charge.update(0.1, false);
  assert.equal(blasts, 2);
  assert.equal(enemies[0].hp, 105, 'cover blocks splash');
  charge.reset();
  assert.equal(charge.presentation(), null);
  const a = wreckingPoint({ x: 0, y: 2, z: 0 }, { x: 0, y: 1, z: -10 }, 1.2);
  assert(a.y > 4);
  assert.deepEqual(wreckingPoint({ x: 0, y: 2, z: 0 }, { x: 0, y: 1, z: -10 }, wreckingImpact), {
    x: 0,
    y: 1 + Math.sin(Math.PI) * 3.6,
    z: -10,
  });
});
test('breach flags open physical panels once, release real engineers and restore checkpoint and collider ownership', () => {
  const scene = new THREE.Scene(),
    obstacles = [],
    relays = [-20, 0, 20].map((x) => {
      const group = new THREE.Group();
      group.position.set(x, 0, -10);
      group.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
      scene.add(group);
      obstacles.push({ x, z: -10, w: 1, d: 1, h: 4, relay: true });
      return { group, active: true };
    });
  let completed = 0,
    yard;
  yard = createBreachingYard(scene, relays, obstacles, 'story-wrecker-1', {
    complete: (r) => {
      r.active = false;
      completed++;
      yard.complete(r);
    },
    release: (u) => u.root.removeFromParent(),
    sound() {},
  });
  assert.equal(obstacles.length, 15);
  assert.equal(yard.gates.length, 3);
  scene.updateMatrixWorld(true);
  const cast = new THREE.Raycaster(
    new THREE.Vector3(-20, 2, 0),
    new THREE.Vector3(0, 0, -1),
    0,
    20
  );
  assert(
    cast.intersectObjects(yard.meshes, false).some((h) => h.distance > 9 && h.distance < 11),
    'closed gate has a real projectile surface'
  );
  assert(yard.gates.every((g) => g.worker.root.visible && g.panel.visible && !g.solid.disabled));
  const p = new THREE.Vector3(20, 2, -9.2);
  assert(yard.strike(p));
  assert.equal(completed, 1);
  assert.equal(yard.gates[2].panel.visible, false);
  assert(yard.gates[2].solid.disabled);
  assert.equal(yard.strike(p), false);
  yard.update(0.1);
  assert(yard.gates[2].chips.some((c) => c.visible));
  const pos = yard.gates[2].worker.root.position.clone();
  yard.update(0);
  assert(yard.gates[2].worker.root.position.equals(pos));
  for (let i = 0; i < 40; i++) yard.update(0.1);
  assert.equal(yard.gates[2].worker.root.visible, false);
  yard.restored();
  assert.equal(yard.gates[2].panel.visible, false);
  relays.forEach((r) => (r.active = true));
  yard.reset();
  assert(yard.gates.every((g) => g.panel.visible && !g.solid.disabled));
  yard.dispose();
  assert.equal(obstacles.length, 3);
  assert(obstacles.every((o) => o.disabled === undefined));
  assert(relays.every((r) => r.group.position.z === -10 && r.group.children[0].visible));
});
test('demolition visuals use the actual projectile point and bounded pooled geometry', () => {
  const scene = new THREE.Scene(),
    v = createWreckingChargeVisuals(scene);
  const event = {
    hero: 'wrecker',
    elapsed: 0.8,
    duration: 2.2,
    rockAge: 0.8,
    rockPoint: { x: 1, y: 3, z: -4 },
    rockHit: false,
  };
  v.update(event);
  assert(v.root.visible);
  assert.deepEqual(v.root.position.toArray(), [1, 3, -4]);
  const count = v.root.children.length;
  for (let i = 0; i < 100; i++) v.update(event);
  assert.equal(v.root.children.length, count);
  v.update(null);
  assert(!v.root.visible);
  v.dispose();
  assert.equal(scene.children.length, 0);
});
test('Wrecker keeps the same delayed personal throw and interaction lock in Kaiju Clash', () => {
  const s = createKaiju({
    beast: 'rancor',
    blaster: 'wrecker',
    saber: 'anakin',
    difficulty: 'training',
  });
  beginKaiju(s);
  s.transition = 0;
  s.nextAttack = 999;
  s.broodClock = Infinity;
  s.supportTimer = Infinity;
  s.attack = null;
  s.player.x = 0;
  s.player.z = 20;
  s.player.yaw = Math.PI;
  s.minions = [
    { id: 'target', x: 0, y: 1, z: 10, hp: 200, radius: 0.5, warning: 0, cooldown: 999, windup: 0 },
  ];
  stepKaiju(s, { ability: true }, 0.04);
  assert(s.heroAbility?.hero === 'wrecker');
  assert.equal(s.team.blaster.energy, 100 - heroes.wrecker.cost);
  assert.equal(fireKaiju(s, 'target', Math.PI), false);
  const clock = s.heroAbility.elapsed;
  for (let i = 0; i < 10; i++) stepKaiju(s, { interact: true }, 0.04);
  assert.equal(s.heroAbility.elapsed, clock);
  assert.equal(s.minions[0].hp, 200);
  for (let i = 0; i < 50; i++) stepKaiju(s, {}, 0.04);
  assert.equal(s.minions[0].hp, 120);
  assert(s.abilityVisual?.rockHit);
  const rig = buildHero('wrecker', new THREE.Scene());
  assert(rig.body.scale.x > 1);
  assert.equal(heroes.wrecker.force, false);
});

test('the actual crate sweep catches thin cover and clipped corners while clearing open elevated spans', () => {
  const cover = { x: 0, z: -5, w: 1, d: 0.06, minY: 0, h: 3 };
  assert.equal(
    wreckingCorridorClear({ x: 1.25, y: 2, z: 0 }, { x: 1.25, y: 2, z: -10 }, [cover]),
    false
  );
  assert.equal(wreckingCorridorClear({ x: 2, y: 2, z: 0 }, { x: 2, y: 2, z: -10 }, [cover]), true);
  assert.equal(wreckingCorridorClear({ x: 0, y: 4, z: 0 }, { x: 0, y: 4, z: -10 }, [cover]), true);
  cover.disabled = true;
  assert(wreckingCorridorClear({ x: 0, y: 2, z: 0 }, { x: 0, y: 2, z: -10 }, [cover]));
});
