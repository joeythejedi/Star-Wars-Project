import test from 'node:test';
import assert from 'node:assert/strict';
import {
  heroes,
  chapters,
  heroChapters,
  cleanProgress,
  canEnter,
  recordVictory,
  trainHero,
  storyConsequences,
  trainingCost,
  isStoryComplete,
  getDifficulty,
} from '../campaign.js';
const won = (chapter) => ({ heroId: chapter.hero, chapterId: chapter.id, status: 'won' });
test('each character follows a unique chronological path with no replay or cross-path unlocks', () => {
  let progress = cleanProgress(null);
  assert.equal(new Set(chapters.map((c) => c.id)).size, chapters.length);
  for (const hero of heroes)
    for (const chapter of heroChapters(hero.id)) {
      assert.equal(canEnter(progress, chapter.id), true);
      progress = recordVictory(progress, won(chapter));
      assert.equal(canEnter(progress, chapter.id), false);
      assert.equal(recordVictory(progress, won(chapter)), progress);
    }
  const required = heroes.flatMap((hero) => heroChapters(hero.id));
  assert.equal(progress.completed.length, required.length);
  assert.equal(
    progress.points,
    required.reduce((sum, c) => sum + c.reward, 0)
  );
});
test('locked or lost battles cannot award points and hero identity must match', () => {
  const progress = cleanProgress(null),
    final = heroChapters('anakin').at(-1),
    first = heroChapters('anakin')[0];
  assert.equal(canEnter(progress, final.id), false);
  assert.equal(recordVictory(progress, won(final)), progress);
  assert.equal(recordVictory(progress, { ...won(first), status: 'lost' }), progress);
  assert.equal(recordVictory(progress, { ...won(first), heroId: 'maul' }), progress);
});
test('training points are earned once and cannot be minted through malformed saves', () => {
  const first = heroChapters('anakin')[0];
  let progress = recordVictory(cleanProgress(null), won(first));
  assert.equal(progress.points, first.reward);
  progress = trainHero(progress, 'anakin');
  assert.equal(progress.points, first.reward - trainingCost(0));
  assert.equal(progress.levels.anakin, 1);
  assert.deepEqual(cleanProgress(JSON.parse(JSON.stringify(progress))), progress);
  assert.equal(trainHero(progress, 'anakin'), progress);
  const base = cleanProgress(null);
  assert.deepEqual(
    cleanProgress({
      campaignId: base.campaignId,
      hero: 'fake',
      completed: ['fake-chapter'],
      points: 99999,
      levels: { maul: 999 },
      epilogue: true,
    }),
    base
  );
  const forged = cleanProgress({ ...progress, completed: [first.id, first.id], points: 99999 });
  assert.equal(forged.points, first.reward - trainingCost(0));
  assert.equal(forged.completed.length, 1);
});
test('interleaved character paths and training round-trip without losing consequences', () => {
  let progress = cleanProgress(null);
  const longest = Math.max(...heroes.map((hero) => heroChapters(hero.id).length));
  for (let i = 0; i < longest; i++)
    for (const hero of heroes) {
      const chapter = heroChapters(hero.id)[i];
      if (!chapter) continue;
      progress = trainHero(recordVictory(progress, won(chapter)), hero.id);
      const restored = cleanProgress(JSON.parse(JSON.stringify(progress)));
      assert.equal(restored.points, progress.points);
      assert.deepEqual(restored.levels, progress.levels);
      assert.deepEqual(new Set(restored.completed), new Set(progress.completed));
      progress = restored;
    }
  progress.epilogue = true;
  progress = cleanProgress(progress);
  const facts = storyConsequences(progress);
  for (const name of ['Savage Opress', 'Mother Talzin', 'Count Dooku', 'Padmé Amidala'])
    assert.equal(facts.find((f) => f.name === name).status, 'Dead');
  assert.equal(progress.epilogue, true);
  assert.equal(facts.find((f) => f.name === 'Anakin Skywalker').status, 'Darth Vader');
  assert.deepEqual(storyConsequences(cleanProgress(JSON.parse(JSON.stringify(progress)))), facts);
});
test('mission content has varied playable objectives and the final Maul encounter is saberless', () => {
  const modes = new Set(chapters.map((c) => c.mode));
  for (const mode of [
    'assault',
    'sabotage',
    'holdout',
    'duel',
    'flight',
    'minigame',
    'special',
    'operation',
  ])
    assert(modes.has(mode), mode);
  assert.equal(new Set(chapters.map((c) => c.location)).size >= 12, true);
  assert.equal(chapters.find((c) => c.id === 'venator').forceOnly, true);
  assert(heroes.some((h) => h.id === 'anakin') && heroes.some((h) => h.id === 'maul'));
  assert.equal(new Set(heroes.map((h) => h.id)).size, heroes.length);
  for (const hero of heroes) assert(heroChapters(hero.id).length > 0, hero.id);
});

test('the epilogue follows the current Anakin/Maul paths, ignores retired missions and round-trips in Story and finite-life campaigns', () => {
  for (const difficulty of ['story', 'master']) {
    let progress = cleanProgress({ difficulty });
    assert.equal(isStoryComplete(progress), false);
    for (const id of ['anakin', 'maul'])
      for (const chapter of heroChapters(id)) {
        assert.equal(canEnter(progress, chapter.id), true);
        if (chapter === heroChapters('maul').at(-1)) assert.equal(isStoryComplete(progress), false);
        progress = recordVictory(progress, won(chapter));
      }
    assert.equal(isStoryComplete(progress), true);
    assert(progress.completed.every((id) => chapters.find((c) => c.id === id).storyMain));
    const restored = cleanProgress(JSON.parse(JSON.stringify({ ...progress, epilogue: true })));
    assert.equal(restored.epilogue, true);
    assert.equal(restored.resolve, difficulty === 'story' ? 1 : getDifficulty(difficulty).lives);
    assert.equal(
      storyConsequences(restored).find((f) => f.name === 'Padmé Amidala').status,
      'Dead'
    );
    assert.equal(
      storyConsequences(restored).find((f) => f.name === 'Anakin Skywalker').status,
      'Darth Vader'
    );
  }
  const forged = cleanProgress({ ...cleanProgress(null), epilogue: true });
  assert.equal(forged.epilogue, false);
  let alternate = cleanProgress(null);
  for (const c of heroChapters('plagueis')) alternate = recordVictory(alternate, won(c));
  assert.equal(isStoryComplete(alternate), false);
});
