import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanProgress, heroChapters, recordVictory } from '../src/story/campaign.js';
import { stepDeployment } from '../src/story/strategy.js';

test('missing or invalid outcome telemetry cannot write NaN/null into saved combat timelines', () => {
  const first = heroChapters('anakin')[0];
  for (const stats of [
    {},
    { hp: NaN, maxHp: 100 },
    { hp: 10, maxHp: 0 },
    { hp: Infinity, maxHp: Infinity },
  ]) {
    const result = recordVictory(cleanProgress(null), {
      heroId: 'anakin',
      chapterId: first.id,
      status: 'won',
      ...stats,
    });
    assert.equal(result.completed.includes(first.id), true);
    assert.deepEqual(result.strategy.timelines[first.id], []);
    assert.deepEqual(cleanProgress(JSON.parse(JSON.stringify(result))), result);
  }
});
test('live and final timeline samples use the same finite bounds and survive save normalization', () => {
  const state = {
    time: 3.7,
    x: -5,
    y: 900,
    hp: 150,
    maxHp: 100,
    kills: 900,
    timeline: [],
    events: [],
  };
  stepDeployment(state, 2);
  assert.deepEqual(state.timeline, [[4, 0, 560, 100, 500]]);
  const first = heroChapters('anakin')[0];
  const result = recordVictory(cleanProgress(null), {
    ...state,
    heroId: 'anakin',
    chapterId: first.id,
    status: 'won',
  });
  assert.deepEqual(result.strategy.timelines[first.id], [
    [4, 0, 560, 100, 500],
    [4, 0, 560, 100, 500],
  ]);
  assert.deepEqual(
    cleanProgress(JSON.parse(JSON.stringify(result))).strategy.timelines,
    result.strategy.timelines
  );
});
