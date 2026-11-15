import test from 'node:test';
import assert from 'node:assert/strict';
import { hasFloatJump, jumpLimit, jumpSpeed, fallingSpeed } from '../src/characters/runtime/hero-traversal.js';
import { passiveHealing } from '../src/characters/runtime/hero-recovery.js';
import { createStillnessTracker, findUnstuckPosition } from '../src/input/player-unstuck.js';
import { medicalPackLocations } from '../src/story/story-medical-packs.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { setVizslaWeapon } from '../src/characters/runtime/vizsla-weapons.js';
import { createKaiju, beginKaiju, stepKaiju, fireKaiju } from '../src/modes/kaiju/kaiju-simulation.js';
const advance = (s, n, input = {}) => {
  for (let i = 0; i < Math.ceil(n / 0.05); i++) stepKaiju(s, input, 0.05);
};
test('four controlled high jumps have a second impulse and slow terminal fall, leaving other jump limits intact', () => {
  for (const id of ['vader', 'sidious', 'plagueis', 'vizsla']) {
    assert(hasFloatJump(id));
    assert.equal(jumpLimit(id, false), 2);
    assert(jumpSpeed(id, false, 2) > jumpSpeed(id, false, 1));
    assert.equal(fallingSpeed(id, -20, 0.05, true), -2.5);
    assert(fallingSpeed(id, -20, 0.05, false) < -20);
  }
  assert.equal(jumpLimit('rex', false), 1);
  assert.equal(jumpLimit('anakin', true), 2);
  assert(fallingSpeed('anakin', -20, 0.05, true) < -20);
  const s = createKaiju({ beast: 'gundark', saber: 'vader' });
  beginKaiju(s);
  advance(s, 3);
  stepKaiju(s, { jump: true }, 0.05);
  assert.equal(s.player.jumps, 1);
  advance(s, 0.2, { jump: true });
  assert.equal(s.player.jumps, 1, 'holding jump cannot auto-double');
  stepKaiju(s, {}, 0.05);
  stepKaiju(s, { jump: true }, 0.05);
  assert.equal(s.player.jumps, 2);
  stepKaiju(s, {}, 0.05);
  stepKaiju(s, { jump: true }, 0.05);
  assert.equal(s.player.jumps, 2);
  advance(s, 15);
  assert.equal(s.player.jumps, 0);
});
test('only Bossk and Plagueis regenerate slowly after ten damage-free seconds, with no resurrection', () => {
  for (const id of ['bossk', 'plagueis']) {
    assert.equal(passiveHealing(id, 20, 100, 9.99, 1), 20);
    assert.equal(passiveHealing(id, 20, 100, 10, 1), 20.75);
    assert.equal(passiveHealing(id, 99.9, 100, 20, 1), 100);
    assert.equal(passiveHealing(id, 0, 100, 20, 1), 0);
  }
  for (const id of ['anakin', 'rex', 'vader', 'ventress', 'yoda'])
    assert.equal(passiveHealing(id, 20, 100, 60, 10), 20);
});
test('stillness measures horizontal progress only and safe relocation rejects walls, unsupported ground and blocked exits', () => {
  const tracker = createStillnessTracker(),
    p = { x: 0, z: 0, y: 0 };
  tracker.reset(p);
  for (let i = 0; i < 10; i++) {
    p.y = i;
    assert.equal(tracker.update(p, 1), i === 9);
  }
  p.x = 1;
  assert.equal(tracker.update(p, 0.1), false);
  const api = {
    history: [{ x: 3, z: 0 }],
    floor: () => 0,
    blocked: () => false,
    clear: () => true,
  };
  assert.deepEqual(findUnstuckPosition({ x: 0, z: 0, y: 0 }, api), api.history[0]);
  assert.equal(findUnstuckPosition(p, { ...api, clear: () => false }), null);
  assert.equal(findUnstuckPosition(p, { ...api, floor: () => null }), null);
  assert.equal(findUnstuckPosition(p, { ...api, blocked: () => true }), null);
});
test('Vizsla weapon swapping reuses one gun, restores the Darksaber, and Kaiju F/pause prevent swapping', () => {
  const actor = {
      kind: 'vizsla',
      weapon: new THREE.Group(),
      blade: new THREE.Mesh(),
      elbows: [new THREE.Group(), new THREE.Group()],
    },
    blade = actor.blade,
    weapon = actor.weapon;
  setVizslaWeapon(actor, true);
  const gun = actor.weapon;
  assert(!weapon.visible);
  assert(gun.visible);
  assert.equal(actor.blade, null);
  setVizslaWeapon(actor, false);
  assert.equal(actor.weapon, weapon);
  assert.equal(actor.blade, blade);
  assert(!gun.visible);
  setVizslaWeapon(actor, true);
  assert.equal(actor.weapon, gun);
  const s = createKaiju({ beast: 'gundark', saber: 'vizsla' });
  beginKaiju(s);
  advance(s, 3);
  stepKaiju(s, { ability: true, interact: true }, 0.05);
  assert(!s.player.blasterMode);
  stepKaiju(s, {}, 0.05);
  stepKaiju(s, { ability: true }, 0.05);
  assert(s.player.blasterMode);
  advance(s, 1, { ability: true });
  assert(s.player.blasterMode, 'holding E does not keep switching');
  assert.equal(s.team.saber.energy, 100);
  s.status = 'paused';
  advance(s, 1, { ability: true });
  assert(s.player.blasterMode);
});
test('story caches are limited, remote and reachable; unsupported maps cannot receive caches', () => {
  const api = {
    spawn: () => [0, 34],
    exit: () => [28, 33],
    floor: () => 0,
    safe: (x, z) => Math.abs(x) < 47 && z > -51 && z < 41,
  };
  const caches = medicalPackLocations(api);
  assert(caches.length >= 1 && caches.length <= 2);
  for (const p of caches) {
    assert(Math.hypot(p.x, p.z - 34) > 24);
    assert(Math.hypot(p.x - 28, p.z - 33) > 12);
  }
  assert.deepEqual(medicalPackLocations({ ...api, floor: () => null }), []);
});
test('Acklay brood is warned, bounded, targetable and frozen by pause; other monsters do not spawn hatchlings', () => {
  const s = createKaiju({ beast: 'acklay' });
  beginKaiju(s);
  advance(s, 3);
  s.broodClock = 0;
  s.recovery = 0;
  stepKaiju(s, {}, 0.05);
  assert.equal(s.minions.length, 2);
  assert(s.minions.every((m) => m.warning > 2));
  s.status = 'paused';
  const frozen = structuredClone(s);
  advance(s, 2);
  assert.deepEqual(s, frozen);
  s.status = 'playing';
  advance(s, 3);
  const m = s.minions[0];
  s.player.x = m.x;
  s.player.z = m.z - 1;
  s.player.shot = 0;
  s.holdingF = false;
  assert(fireKaiju(s, m.id, 0));
  assert.equal(s.minions.length, 1);
  s.broodClock = 0;
  stepKaiju(s, {}, 0.05);
  assert.equal(s.minions.length, 1);
  const other = createKaiju({ beast: 'gorog' });
  beginKaiju(other);
  advance(other, 3);
  other.broodClock = 0;
  advance(other, 1);
  assert.equal(other.minions.length, 0);
});

test('medical cache highlights stay local and disappear after collection without adding supplies', async () => {
  const { createStoryMedicalPacks } = await import('../src/story/story-medical-packs.js');
  const scene = new THREE.Scene();
  let heals = 0;
  const packs = createStoryMedicalPacks(scene, {
    enabled: () => true,
    spawn: () => [0, 0],
    exit: () => [30, 0],
    floor: () => 0,
    safe: () => true,
    heal: () => heals++,
  });
  packs.reset();
  const group = scene.getObjectByName('story-medical-packs');
  assert(group.children.length >= 1 && group.children.length <= 2);
  const cache = group.children[0],
    p = cache.position;
  packs.update(0.1, { x: 0, y: 0, z: 0 }, true);
  assert.equal(cache.getObjectByName('nearby-medical-highlight').visible, false);
  packs.update(0.1, { x: p.x + 5, y: p.y, z: p.z }, true);
  assert.equal(cache.getObjectByName('nearby-medical-highlight').visible, true);
  packs.update(0.1, p, true);
  assert.equal(cache.visible, false);
  assert.equal(heals, 1);
  packs.update(0.1, p, true);
  assert.equal(heals, 1);
  const saved = packs.snapshot();
  packs.reset();
  packs.restore(saved);
  assert.equal(group.children[0].visible, false);
});

test('unstuck refuses high ledge exits and clear endpoints separated by a wall', () => {
  const p={x:0,z:0,y:0};
  const api={history:[{x:3,z:0}],floor:(x,z)=> x===3&&z===0 ? 0 : 4,blocked:()=>false,clear:()=>true};
  assert.equal(findUnstuckPosition(p,api),null);
  const blockedExits={...api,floor:()=>0,clear:(a)=>a.x===0&&a.z===0};
  assert.equal(findUnstuckPosition(p,blockedExits),null);
});
