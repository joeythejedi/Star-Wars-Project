import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanProgress, recordDefeat, canEnter, getDifficulty, getMission } from '../src/story/campaign.js';
globalThis.location = { search: '', href: 'http://localhost:3000/hub.html' };
const {
  loadFleet,
  saveFleet,
  fleetKey,
  storyFor,
  launchFleetMission,
  settleFleetMission,
  retryFleetMission,
  canRetryFleetMission,
  changeFleetDifficulty,
} = await import('../src/story/fleet-state.js');
const memory = () => {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
};
test('exhausted fleet saves recover access on both sides and repeated defeats preserve chapters, upgrades and credits', () => {
  for (const side of ['light', 'dark'])
    for (const difficulty of ['story', 'standard', 'master', 'nightmare']) {
      const storage = memory(),
        seed = loadFleet(storage);
      seed.side = side;
      seed.story = seed.stories[side];
      seed.story.step = 2;
      seed.story.started = true;
      seed.story.difficulty = difficulty;
      seed.story.lives = 0;
      const entries = storyFor(seed);
      seed.story.completedHeroes = entries.slice(0, 2).map((e) => getMission(e.chapter).hero);
      seed.credits = 187;
      seed.upgrades.health = 2;
      saveFleet(seed, storage);
      let state = loadFleet(storage);
      assert.equal(state.story.lives, null);
      const completed = [...state.story.completedHeroes],
        chapter = entries[state.story.step].chapter;
      let url = launchFleetMission(state, chapter, difficulty, 'story');
      saveFleet(state, storage);
      for (let i = 0; i < 6; i++) {
        const params = new URL(url, 'http://localhost').searchParams;
        if (i === 0) {
          assert(changeFleetDifficulty('standard', params, storage));
          assert.equal(loadFleet(storage).story.difficulty, 'standard');
        }
        assert(settleFleetMission(false, params, storage));
        assert.equal(
          settleFleetMission(false, params, storage),
          null,
          'duplicate settlement rejected'
        );
        state = loadFleet(storage);
        assert.deepEqual(state.story.completedHeroes, completed);
        assert.equal(state.story.step, 2);
        assert.equal(state.credits, 187);
        assert.equal(state.upgrades.health, 2);
        assert.equal(state.story.lives, null);
        assert(canRetryFleetMission(params, storage));
        url = retryFleetMission(i % 2 ? 'nightmare' : 'story', params, storage);
      }
    }
});

test('every difficulty preserves chronicle progress across repeated failure, reload and difficulty changes', () => {
  for (const difficulty of ['story', 'standard', 'master', 'nightmare']) {
    let p = cleanProgress({ difficulty, completed: ['story-yoda-1'], failures: [] });
    const completed = [...p.completed];
    assert.equal(getDifficulty(difficulty).unlimitedLives, true);
    for (let i = 0; i < 10; i++) {
      p = recordDefeat(p, {
        status: 'lost',
        heroId: 'mace',
        chapterId: 'story-mace-1',
        failureReason: 'vitality',
      });
      p = cleanProgress(JSON.parse(JSON.stringify(p)));
      assert.deepEqual(p.completed, completed);
      assert.equal(p.resolve, 1);
      assert(canEnter(p, 'story-mace-1'));
    }
    p = cleanProgress({ ...p, difficulty: difficulty === 'nightmare' ? 'story' : 'nightmare' });
    assert.deepEqual(p.completed, completed);
    assert(canEnter(p, 'story-mace-1'));
  }
});
