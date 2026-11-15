import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createCloneWarsAbilities } from '../src/characters/abilities/clone-wars-abilities.js';
import { cloneWarsCharacters } from '../src/characters/definitions/clone-wars-roster.js';

function fixture() {
  const actor = { root: { position: new THREE.Vector3() } };
  const enemy = (x, z, boss = false) => ({
    root: { position: new THREE.Vector3(x, 0, z) },
    hp: 1000,
    shield: 200,
    objectiveBoss: boss,
  });
  const enemies = [enemy(0, -4), enemy(1, -5, true), enemy(0, 5), enemy(0, -45)];
  let blocked = false,
    hp = 0,
    energy = 0;
  const api = {
    actor: () => actor,
    enemies: () => enemies,
    yaw: () => 0,
    forward: () => new THREE.Vector3(0, 0, -1),
    clear: () => !blocked,
    damage: (e, n) => {
      e.hp -= n;
    },
    pulse: () => {},
    notice: () => {},
    heal: (n) => {
      hp += n;
    },
    energy: (n) => {
      energy += n;
    },
    gunfire: () => {},
  };
  return {
    actor,
    enemies,
    controller: createCloneWarsAbilities(api),
    block: () => {
      blocked = true;
    },
    get hp() {
      return hp;
    },
    get energy() {
      return energy;
    },
  };
}
test('all twenty signatures activate, reset and leave other characters to their existing abilities', () => {
  for (const c of cloneWarsCharacters) {
    const f = fixture();
    assert.equal(f.controller.activate(c.id), true, c.id);
    f.controller.reset();
    assert.deepEqual(f.controller.snapshot(), { buff: null, field: null, pending: 0 });
  }
  assert.equal(fixture().controller.activate('anakin'), false);
});
test('targeted, cone and radial attacks obey range, cover and boss control resistance', () => {
  for (const id of ['mace', 'kit', 'aurra', 'trench']) {
    const f = fixture();
    f.controller.activate(id);
    f.controller.update(1, false, false);
    assert(f.enemies[0].hp < 1000, id);
    assert.equal(f.enemies[1].stun, undefined, id);
    assert.equal(f.enemies[3].hp, 1000, id);
    if (['mace', 'aurra', 'vizsla'].includes(id)) assert.equal(f.enemies[2].hp, 1000, id);
    const blocked = fixture();
    blocked.block();
    blocked.controller.activate(id);
    blocked.controller.update(1, false, false);
    assert(
      blocked.enemies.every((e) => e.hp === 1000),
      id
    );
  }
});
test('wards require their radius; renewal requires stillness; F suspends timed effects', () => {
  const ward = fixture();
  ward.controller.activate('luminara');
  assert.equal(ward.controller.incomingScale(), 0.45);
  ward.actor.root.position.x = 6;
  assert.equal(ward.controller.incomingScale(), 1);
  ward.controller.update(9, false, false);
  ward.actor.root.position.x = 0;
  assert.equal(ward.controller.incomingScale(), 1);
  const heal = fixture();
  heal.controller.activate('shaakti');
  heal.controller.update(1, false, true);
  assert.equal(heal.hp, 0);
  heal.controller.update(1, true, false);
  assert.equal(heal.hp, 0);
  heal.controller.update(1, false, false);
  assert.equal(heal.hp, 5);
  const focus = fixture();
  focus.controller.activate('kiadi');
  focus.controller.update(1, true, false);
  assert.equal(focus.energy, 0);
  focus.controller.update(1, false, false);
  assert.equal(focus.energy, 7);
  const feint = fixture();
  feint.controller.activate('aayla');
  assert.equal(feint.controller.speedScale(), 1.3);
  feint.controller.update(7, false, false);
  assert.equal(feint.controller.speedScale(), 1);
});
test('Cody designates at most three fixed points with delayed, escapable impacts', () => {
  const f = fixture();
  f.controller.activate('cody');
  assert.equal(f.controller.snapshot().pending, 2);
  f.enemies[0].root.position.x = 20;
  f.controller.update(1, true, false);
  assert.equal(f.controller.snapshot().pending, 2);
  f.controller.update(1, false, false);
  assert.equal(f.enemies[1].hp, 1000);
  f.controller.update(0.21, false, false);
  assert(f.enemies[1].hp < 1000);
  assert.equal(f.enemies[0].hp, 1000);
  assert.equal(f.controller.snapshot().pending, 0);
});

test('renewal and focus cannot award resources beyond their remaining duration', () => {
  const f = fixture();
  f.controller.activate('shaakti');
  f.controller.update(10, false, false);
  assert.equal(f.hp, 30);
  const k = fixture();
  k.controller.activate('kiadi');
  k.controller.update(10, false, false);
  assert.equal(k.energy, 56);
});

test('Kit Force Push is forward, cover-aware and moves ordinary troops without throwing giants', () => {
  const f = fixture();
  f.enemies[1].arenaGiant = {};
  assert(f.controller.activate('kit'));
  assert(f.enemies[0].forceMotion.velocity.z < 0);
  assert(!f.enemies[1].forceMotion);
  assert.equal(f.enemies[2].hp, 1000);
  const covered = fixture();
  covered.block();
  covered.controller.activate('kit');
  assert(covered.enemies.every((e) => e.hp === 1000 && !e.forceMotion));
});
