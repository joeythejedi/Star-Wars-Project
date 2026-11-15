import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createReinforcementAbilities } from '../src/characters/abilities/clone-wars-reinforcement-abilities.js';
function fixture() {
  const actor = { root: { position: new THREE.Vector3() } },
    enemies = [0, 1, 2, 3].map((n) => ({
      root: { position: new THREE.Vector3(n * 0.4, 0, -5 - n) },
      kind: n === 2 ? 'boss' : n === 3 ? 'clone-trooper' : 'droid',
      objectiveBoss: n === 2,
      hp: 1000,
      shield: 100,
      cooldown: 0,
    }));
  let blocked = false,
    yaw = 0,
    hp = 0,
    exert = 0,
    decoy = null;
  const api = {
    actor: () => actor,
    enemies: () => enemies,
    yaw: () => yaw,
    forward: () => new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
    clear: () => !blocked,
    damage: (e, n) => {
      e.hp -= n;
    },
    pulse: () => {},
    notice: () => {},
    gunfire: () => {},
    heal: (n) => {
      hp += n;
    },
    exert: (n) => {
      exert += n;
    },
    divert: (p, t) => {
      decoy = { p, t };
    },
  };
  return {
    actor,
    enemies,
    controller: createReinforcementAbilities(api),
    block: () => {
      blocked = true;
    },
    turn: () => {
      yaw = Math.PI;
    },
    get hp() {
      return hp;
    },
    get exert() {
      return exert;
    },
    get decoy() {
      return decoy;
    },
  };
}
test('new signatures respect cover and finite forward ranges, with bosses immune to added control', () => {
  for (const id of ['gallia', 'saesee', 'echo', 'krell', 'hondo', 'poggle']) {
    const f = fixture();
    if (id === 'krell') f.enemies[0].root.position.z = -4;
    if (id === 'poggle') f.enemies[0].root.position.z = -10;
    f.controller.activate(id);
    f.controller.update(1, false, false);
    if (id === 'saesee') {
      assert.equal(f.enemies[0].cooldown, 4);
      assert(f.enemies[2].hp < 1000);
    } else assert(f.enemies[0].hp < 1000, id);
    assert.equal(f.enemies[2].stun, undefined, id);
    const b = fixture();
    b.block();
    b.controller.activate(id);
    b.controller.update(2, false, false);
    assert(
      b.enemies.every((e) => e.hp === 1000 && e.cooldown === 0),
      id
    );
  }
});
test('delayed arcs and broadsides suspend under Interact and reacquire the current facing', () => {
  for (const id of ['gallia', 'hondo']) {
    const f = fixture();
    f.controller.activate(id);
    const initial = f.enemies[0].hp;
    f.controller.update(2, true, false);
    assert.equal(f.enemies[0].hp, initial);
    f.turn();
    f.controller.update(2, false, false);
    assert.equal(f.enemies[0].hp, initial);
    f.controller.reset();
    assert.deepEqual(f.controller.snapshot(), { buff: null, volley: 0, beacon: 0 });
  }
});
test('pursuit boosts damage without healing, reserve shields are consumed and designation expires', () => {
  const hunter = fixture();
  hunter.controller.activate('bossk');
  assert.equal(hunter.controller.outgoingScale(hunter.enemies[0]), 1.25);
  hunter.controller.update(1, false, true);
  assert.equal(hunter.hp, 0);
  hunter.actor.root.position.x = 1;
  hunter.controller.update(1, false, true);
  assert.equal(hunter.hp, 0);
  hunter.actor.root.position.x = 2;
  hunter.controller.update(1, true, true);
  assert.equal(hunter.hp, 0);
  hunter.controller.reset();
  hunter.actor.root.position.x = 3;
  hunter.controller.update(1, false, true);
  assert.equal(hunter.hp, 0);
  const suit = fixture();
  suit.controller.activate('tambor');
  assert.equal(suit.controller.mitigate(40), 0);
  assert.equal(suit.controller.mitigate(40), 15);
  assert.equal(suit.controller.mitigate(40), 40);
  const mark = fixture();
  mark.controller.activate('wolffe');
  assert.equal(mark.controller.outgoingScale(mark.enemies[0]), 1.45);
  assert.equal(mark.controller.outgoingScale(mark.enemies[1]), 1);
  mark.controller.update(8, false, false);
  assert.equal(mark.controller.outgoingScale(mark.enemies[0]), 1);
});
test('decoys and Bad Batch support last five seconds; Krell pays exertion', () => {
  const covert = fixture();
  covert.controller.activate('quinlan');
  assert.equal(covert.decoy.t, 5);
  const tech = fixture();
  tech.controller.activate('echo');
  assert.equal(tech.controller.presentation().remaining, 5);
  tech.controller.update(0.1, false, false);
  assert(tech.enemies.some((e) => e.hp < 1000));
  const health = tech.enemies.map((e) => e.hp);
  tech.controller.update(1, true, false);
  assert.deepEqual(
    tech.enemies.map((e) => e.hp),
    health
  );
  for (let i = 0; i < 50; i++) tech.controller.update(0.1, false, false);
  assert.equal(tech.controller.presentation(), null);
  const after = tech.enemies.map((e) => e.hp);
  tech.controller.update(1, false, false);
  assert.deepEqual(
    tech.enemies.map((e) => e.hp),
    after
  );
  const heavy = fixture();
  heavy.controller.activate('krell');
  assert.equal(heavy.exert, 10);
});
