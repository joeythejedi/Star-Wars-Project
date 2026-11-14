import test from 'node:test';
import assert from 'node:assert/strict';
import { resultScore, spaceScoreMood, onlineScoreMood } from '../src/audio/score-state.js';
import { soundtrackFiles } from '../src/audio/game-soundscape.js';
import { heroLoadout } from '../src/characters/hero-loadout.js';
import { createStillnessTracker } from '../src/input/player-unstuck.js';
test('flight requests its own flying and capital scores and results outrank stages', () => {
  for (const stage of [0, 1, 2]) {
    assert(soundtrackFiles[spaceScoreMood('playing', stage)]);
    assert.equal(spaceScoreMood('lost', stage), 'defeat');
    assert.equal(spaceScoreMood('won', stage), 'victory');
  }
  assert.equal(soundtrackFiles[spaceScoreMood('playing', 0)], 'flight');
  assert.equal(soundtrackFiles[spaceScoreMood('playing', 1)], 'flight');
  assert.equal(spaceScoreMood('playing', 2), 'clashFinale');
  assert.equal(resultScore('playing'), null);
});
test('online score belongs to the local result, including team defeat and duel loser', () => {
  for (const mode of ['coop', 'duel']) {
    const match = { config: { mode }, stage: 'ended', winner: 'a' };
    assert.equal(onlineScoreMood(match, 'b'), 'defeat');
    assert.equal(onlineScoreMood(match, 'a'), mode === 'duel' ? 'victory' : 'defeat');
    match.stage = 'combat';
    assert.equal(onlineScoreMood(match, 'b'), 'combat');
  }
});
test('Soresu loadout describes the real defensive power', () => {
  const line = heroLoadout('obiwan').find((s) => s.startsWith('E ·'));
  assert.match(line, /Soresu.*every direction/);
  assert.doesNotMatch(line, /Push enemies|ledges/);
});
test('idle waiting and jumping do not suggest a reset; repeated blocked travel does', () => {
  const tracker = createStillnessTracker(),
    p = { x: 0, z: 0 };
  for (let i = 0; i < 300; i++) assert.equal(tracker.update(p, 0.05, false), false);
  for (let i = 0; i < 210; i++) tracker.update(p, 0.05, true);
  assert.equal(tracker.update(p, 0.05, true), true);
  assert.equal(tracker.update({ x: 1, z: 0 }, 0.05, true), false);
});

test('score rotations avoid repeats and preserve a safe cursor across page changes without game saves', async () => {
  const { createScoreLibrary, nearMusicalBoundary, scorePools } = await import(
    '../src/audio/score-library.js'
  );
  const data = new Map(),
    storage = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
  const scores = createScoreLibrary(storage, () => 0);
  const first = scores.choose('battle');
  scores.remember('battle', first.track, 38.5);
  assert.deepEqual(createScoreLibrary(storage).choose('battle'), {
    track: first.track,
    time: 38.5,
  });
  assert.notEqual(scores.choose('battle', 'republic', true).track, first.track);
  assert.equal(createScoreLibrary(null, () => 0).choose('battle', 'shadow').track, 'battle-shadow');
  assert.equal(nearMusicalBoundary('battle-frontline', 2), true);
  assert.equal(nearMusicalBoundary('battle-frontline', 1), false);
  assert(Object.values(scorePools).every((p) => p.length > 1));
  assert.deepEqual([...data.keys()], ['outer-rim-score-cursor-v1']);
});
