import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { chapters } from '../src/story/campaign.js';
import { epilogueReflections } from '../src/story/story-epilogue-content.js';
import { storyEpilogues } from '../src/story/story-epilogues.js';
import { missionAdvisers } from '../src/ui/mission-advisers.js';
globalThis.location = { search: '' };
const { fleetStories } = await import('../src/story/fleet-state.js');
test('every current hero has a distinct authored reflection, including untranslated alien recordings', () => {
  assert.deepEqual(Object.keys(epilogueReflections).sort(), Object.keys(heroes).sort());
  assert.equal(new Set(Object.values(epilogueReflections)).size, Object.keys(heroes).length);
});
test('only genuine successful Story records unlock a debrief, with the exact chapter outcome and separate sides', () => {
  for (const side of ['light', 'dark']) {
    const route = fleetStories[side];
    const chapter = chapters.find((c) => c.id === route[0].chapter);
    const result = { hero: chapter.hero, chapter: chapter.id, side, mode: 'story', won: true };
    const state = { side, story: { completedHeroes: [] }, history: [], last: result };
    const before = JSON.stringify(state);
    assert.equal(storyEpilogues(state, side, route)[0].report, route[0].text || chapter.victory);
    assert.equal(JSON.stringify(state), before);
    for (const bad of [
      { won: false },
      { mode: 'freeplay' },
      { side: side === 'light' ? 'dark' : 'light' },
      { hero: 'missing' },
      { chapter: 'missing' },
    ]) {
      assert.deepEqual(storyEpilogues({ ...state, last: { ...result, ...bad } }, side, route), []);
    }
    assert.deepEqual(storyEpilogues({ ...state, last: null }, side, route), []);
  }
});
test('older completed heroes retain their actual fleet debrief after history eviction and newer field results replace only that hero', () => {
  const route = fleetStories.light,
    chapter = chapters.find((c) => c.id === route[0].chapter);
  const state = {
    side: 'dark',
    story: { completedHeroes: [] },
    stories: { light: { completedHeroes: [chapter.hero] } },
    history: [],
  };
  assert.equal(storyEpilogues(state, 'light', route)[0].chapter, chapter.id);
  const later = chapters.find((c) => c.hero === chapter.hero && c.id !== chapter.id && c.victory);
  state.history.push({
    side: 'light',
    hero: later.hero,
    chapter: later.id,
    mode: 'story',
    won: true,
  });
  const entries = storyEpilogues(state, 'light', route);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].chapter, later.id);
  const crew = missionAdvisers('light', chapter, entries[0]);
  assert.equal(crew.filter((p) => p.epilogueHero).length, 1);
  assert(crew.some((p) => p.missionLead));
});
