import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createSightlines } from '../src/modes/hunger-games/arena-camera.js';
import { assist, bond, rememberFight, trust } from '../src/modes/hunger-games/arena-stories.js';
import { survivalStep } from '../src/modes/hunger-games/arena-survival.js';

const player = (slot) => ({
  slot,
  heroId: 'hero' + slot,
  team: 'independent',
  displayName: 'Player ' + slot,
  alive: true,
  x: slot,
  z: 0,
  hp: 100,
  maxHp: 100,
  damageTaken: 0,
});

test('camera clears either fighter and restores the tree after the cut', () => {
  const view = createSightlines();
  const tree = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 1));
  tree.position.set(2, 0, 4);
  view.register([tree]);
  const origin = new THREE.Vector3(),
    fighter = new THREE.Vector3(4, 0, 8);
  view.update(origin, [new THREE.Vector3(-4, 0, 8), fighter]);
  assert.equal(tree.visible, false);
  view.update(origin, [new THREE.Vector3(0, 0, 2)]);
  assert.equal(tree.visible, true);
});
test('a rescue consumes a kit, creates a debt and allows repayment after reload', () => {
  const a = player(1),
    b = player(2);
  a.medkit = true;
  b.hp = 40;
  const state = { tributes: [a, b], round: 1, hazards: [] };
  assist(state, a, b);
  assert.equal(a.medkit, false);
  assert.equal(b.hp, 80);
  assert.throws(() => assist(state, a, b), /recover/);
  const saved = JSON.parse(JSON.stringify(state));
  const [first, second] = saved.tributes;
  assert.equal(bond(second, first).debt, true);
  first.hp = 60;
  assist(saved, second, first);
  assert.equal(bond(second, first).debt, false);
  assert.equal(second.hp, 72);
});
test('a witness remembers the killer and former opponents remember losses', () => {
  const [a, b, c] = [1, 2, 3].map(player);
  b.alliance = c.alliance = 1;
  b.alive = false;
  b.eliminatedBy = a.slot;
  rememberFight({ round: 3, tributes: [a, b, c] }, [[a], [b]], [a.slot]);
  assert.equal(bond(c, a).avenging, b.displayName);
  assert.equal(trust(c, a), 0);
  assert.equal(bond(b, a).losses, 1);
});
test('ring announces closure two stages ahead and leaves a survivor', () => {
  const tributes = [player(1), player(2)];
  for (const t of tributes) {
    t.hp = 1;
    t.x = 52;
  }
  const state = { tributes, survival: true, round: 14 };
  assert.match(survivalStep(state)[0].text, /two stages/);
  state.round = 16;
  survivalStep(state);
  assert.equal(tributes.filter((t) => t.alive).length, 1);
});

import { updateBeacons } from '../src/modes/hunger-games/arena-beacons.js';
import { adaptiveResolution } from '../src/ui/adaptive-resolution.js';
test('covered hunters can delay a capture only once and the runner remembers', () => {
  const runner = player(1),
    hunter = { ...player(2), x: 8, heroId: 'maul', coverBonus: 4, damage: 40, damageDealt: 0 };
  const state = {
    tributes: [runner, hunter],
    round: 2,
    survival: true,
    beacon: { placed: 1, expires: 7, kind: 'shield', x: 0, z: 0 },
  };
  const rolls = [0, 0.8];
  assert.equal(updateBeacons(state, () => rolls.shift())[0].kind, 'ambush');
  assert.equal(runner.hp, 82);
  assert.ok(bond(runner, hunter).trust < 0);
  state.round++;
  assert.equal(updateBeacons(state)[0].kind, 'capture');
  assert.ok(runner.shield);
});
test('resolution steps down on sustained slow frames and manual lock restores quality', () => {
  let ratio = 1;
  const renderer = {
    getPixelRatio: () => ratio,
    setPixelRatio: (r) => (ratio = r),
    shadowMap: { enabled: true },
  };
  const sample = adaptiveResolution(renderer);
  for (let t = 1; t < 5000; t += 60) sample(t);
  assert.equal(ratio, 0.66);
  assert.equal(renderer.shadowMap.enabled, false);
  sample(5001, false);
  assert.equal(ratio, 1);
  assert.equal(renderer.shadowMap.enabled, true);
});

import { intervene, remember } from '../src/modes/hunger-games/arena-stories.js';
test('a grateful witness joins the injured defender, but cannot override explicit sides or cross the arena', () => {
  const [attacker, target, helper] = [1, 2, 3].map(player);
  const state = { survival: true, tributes: [attacker, target, helper], round: 5 };
  target.hp = 35;
  remember(helper, target, 2, 48, 'Saved me');
  bond(helper, target).debt = true;
  const action = {
    kind: 'fight',
    autonomous: true,
    participants: [1, 2],
    sides: [[1], [2]],
    protectedSlot: 2,
  };
  assert.equal(
    intervene(state, { ...action, explicitSides: true }, () => 0),
    null
  );
  helper.x = 34;
  assert.equal(
    intervene(state, action, () => 0),
    null
  );
  helper.x = 4;
  assert.equal(intervene(state, action, () => 0).kind, 'rescue');
  assert.deepEqual(action.sides, [[1], [2, 3]]);
  assert.deepEqual(action.participants, [1, 2, 3]);
  assert.equal(bond(helper, target).debt, false);
});
