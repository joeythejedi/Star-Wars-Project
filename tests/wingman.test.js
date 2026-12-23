import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSpaceCombat,
  orderWingman,
  advanceSpaceStage,
  stepSpaceCombat,
  setSpacePaused,
} from '../src/modes/starfighter/space-combat.js';
import { spaceConfig } from '../src/modes/starfighter/space-records.js';
const config = { difficulty: 'medium', craft: 'interceptor', hub: 'light', hero: 'anakin' };
test('wingman is optional, fires supporting shots and keeps orders between sectors', () => {
  const solo = createSpaceCombat(config);
  stepSpaceCombat(solo, {}, 0.05);
  assert.ok(!solo.wingman);
  const sim = createSpaceCombat(spaceConfig({ ...config, wingman: 'cover' }));
  sim.rocks = [];
  const enemy = sim.enemies[0];
  Object.assign(enemy, { x: 10, y: 10, z: 80 });
  orderWingman(sim, 'intercept');
  let fired = false;
  for (let i = 0; i < 40; i++) {
    stepSpaceCombat(sim, {}, 0.05);
    if (sim.bolts.some((b) => b.owner === 'wingman')) fired = true;
  }
  assert.ok(fired);
  assert.equal(sim.shots, 0);
  assert.equal(sim.kills, 0);
  orderWingman(sim, 'escort');
  sim.status = 'secured';
  advanceSpaceStage(sim);
  stepSpaceCombat(sim, {}, 0.05);
  assert.equal(sim.wingOrder, 'escort');
  setSpacePaused(sim, true);
  const old = structuredClone(sim.wingman);
  orderWingman(sim, 'cover');
  stepSpaceCombat(sim, {}, 0.05);
  assert.deepEqual(sim.wingman, old);
  assert.equal(sim.wingOrder, 'escort');
});
