import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes, chapters, heroChapters, cleanProgress, canEnter, recordVictory, trainHero, storyConsequences } from '../campaign.js';
const won = chapter => ({ heroId: chapter.hero, chapterId: chapter.id, status: 'won' });
test('each character follows a unique chronological path with no replay or cross-path unlocks', () => {
 let progress = cleanProgress(null);
 assert.equal(new Set(chapters.map(c => c.id)).size, chapters.length);
 for (const hero of heroes) for (const chapter of heroChapters(hero.id)) {
  assert.equal(canEnter(progress, chapter.id), true);
  progress = recordVictory(progress, won(chapter));
  assert.equal(canEnter(progress, chapter.id), false);
  assert.equal(recordVictory(progress, won(chapter)), progress);
 }
 assert.equal(progress.completed.length, 15);
});
test('locked or lost battles cannot award points and hero identity must match', () => {
 const progress = cleanProgress(null), final = heroChapters('anakin').at(-1), first = heroChapters('anakin')[0];
 assert.equal(canEnter(progress, final.id), false);
 assert.equal(recordVictory(progress, won(final)), progress);
 assert.equal(recordVictory(progress, { ...won(first), status: 'lost' }), progress);
 assert.equal(recordVictory(progress, { ...won(first), heroId: 'maul' }), progress);
});
test('training points are earned once and cannot be minted through malformed saves', () => {
 let progress = recordVictory(cleanProgress(null), won(chapters[0]));
 assert.equal(progress.points, 2);
 progress = trainHero(progress, 'anakin'); assert.equal(progress.points, 0); assert.equal(progress.levels.anakin, 1);
 assert.deepEqual(cleanProgress(JSON.parse(JSON.stringify(progress))), progress);
 assert.equal(trainHero(progress, 'anakin'), progress);
 assert.deepEqual(cleanProgress({ hero: 'fake', completed: ['dooku'], points: 99999, levels: { maul: 999 }, epilogue: true }), cleanProgress(null));
});
test('interleaved character paths and training round-trip without losing consequences', () => {
 let progress = cleanProgress(null);
 for (let i = 0; i < 8; i++) for (const hero of heroes) {
  const chapter = heroChapters(hero.id)[i]; if (!chapter) continue;
  progress = trainHero(recordVictory(progress, won(chapter)), hero.id);
  const restored = cleanProgress(JSON.parse(JSON.stringify(progress)));
  assert.equal(restored.points, progress.points); assert.deepEqual(restored.levels, progress.levels);
  assert.deepEqual(new Set(restored.completed), new Set(progress.completed)); progress = restored;
 }
 progress.epilogue = true; progress = cleanProgress(progress);
 const facts = storyConsequences(progress);
 for (const name of ['Savage Opress', 'Mother Talzin', 'Count Dooku', 'Padmé Amidala']) assert.equal(facts.find(f => f.name === name).status, 'Dead');
 assert.equal(progress.epilogue, true); assert.equal(facts.find(f => f.name === 'Anakin Skywalker').status, 'Darth Vader');
 assert.deepEqual(storyConsequences(cleanProgress(JSON.parse(JSON.stringify(progress)))), facts);
});
test('mission content has varied playable objectives and the final Maul encounter is saberless', () => {
 assert.deepEqual(new Set(chapters.map(c => c.mode)), new Set(['assault','sabotage','holdout','duel']));
 assert.equal(new Set(chapters.map(c => c.location)).size >= 12, true);
 assert.equal(chapters.find(c => c.id === 'venator').forceOnly, true);
 assert.equal(heroes.length, 2);
});
