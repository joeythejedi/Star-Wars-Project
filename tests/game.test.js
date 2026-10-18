import test from 'node:test';
import assert from 'node:assert/strict';
import { worlds, crew, resolveMission } from '../game.js';
test('every destination can be completed with a specialist and earns precision bonus', () => {
  for (const world of worlds) {
    const specialist = crew.find(c => c.skill === world.skill);
    const other = crew.find(c => c.id !== specialist.id);
    assert.deepEqual(resolveMission(world, [specialist.id, other.id], world.best), { success: true, credits: world.reward + 50, specialist: true, perfect: true });
  }
});
test('good planning compensates for missing expertise; poor planning triggers retreat', () => {
  const world = worlds[0];
  assert.equal(resolveMission(world, ['han', 'chewie'], world.best).credits, world.reward);
  assert.deepEqual(resolveMission(world, ['han', 'chewie'], 1), { success: false, credits: 40, specialist: false, perfect: false });
  assert.equal(resolveMission(world, ['r2', 'han'], 1).success, true);
});
test('invalid or duplicate crews and missing choices cannot launch', () => {
  for (const members of [[], ['han'], ['han', 'han'], ['han', 'unknown'], ['han', 'r2', 'leia']]) assert.throws(() => resolveMission(worlds[0], members, 0));
  assert.throws(() => resolveMission(worlds[0], ['han', 'r2'], null));
});
