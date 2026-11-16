import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { sideFor } from '../src/characters/definitions/hero-factions.js';
import { heroLoadout } from '../src/ui/heroes/hero-loadout.js';
import {
  readGuideFilters,
  guideHeroURL,
  guideFilterURL,
  guideMatches,
  matchesGuideRole,
  toggleGuideFavourite,
} from '../src/ui/heroes/hero-guide-filters.js';
test('guide roles include hybrid Vizsla and guarding ranged Sith without misclassifying tendril melee', () => {
  assert(matchesGuideRole('vizsla', 'ranged'));
  assert(matchesGuideRole('vizsla', 'saber'));
  for (const id of ['sidious', 'plagueis']) {
    assert(matchesGuideRole(id, 'ranged'));
    assert(matchesGuideRole(id, 'saber'));
  }
  assert(!matchesGuideRole('durge', 'ranged'));
  assert(matchesGuideRole('durge', 'saber'));
  assert(!matchesGuideRole('rex', 'saber'));
  assert(matchesGuideRole('rex', 'ranged'));
});
test('guide URL round trips filters and preserves unrelated parameters and a hero anchor', () => {
  const filters = { query: 'Force Choke', style: 'saber', faction: 'dark', favourites: true };
  const url = guideFilterURL('https://example.test/hero-guide.html?player=2#hero-vader', filters);
  assert.deepEqual(readGuideFilters(url.search), filters);
  assert.equal(url.hash, '#hero-vader');
  assert.equal(url.searchParams.get('player'), '2');
  const reset = guideFilterURL(url.href, {
    query: '',
    style: 'all',
    faction: 'all',
    favourites: false,
  });
  assert.equal(reset.search, '?player=2');
  const shared = guideHeroURL(url.href, 'vader');
  assert.equal(shared.search, '?player=2');
  assert.equal(shared.hash, '#hero-vader');
  assert.deepEqual(readGuideFilters('?style=nope&faction=invalid&favourites=yes'), {
    query: '',
    style: 'all',
    faction: 'all',
    favourites: false,
  });
});
test('combined guide filters use actual canonical factions and all search words, with no writes to hero definitions', () => {
  const all = readGuideFilters(''),
    snapshot = JSON.stringify(heroes);
  assert.equal(
    Object.keys(heroes).filter((id) => guideMatches(id, all, heroLoadout(id))).length,
    Object.keys(heroes).length
  );
  for (const faction of ['light', 'dark']) {
    const found = Object.keys(heroes).filter((id) =>
      guideMatches(id, { ...all, faction }, heroLoadout(id))
    );
    assert(found.length > 10);
    assert(found.every((id) => sideFor(id) === faction));
  }
  assert(guideMatches('vader', { ...all, query: 'vader choke' }, heroLoadout('vader')));
  assert(!guideMatches('vader', { ...all, query: 'vader sniper' }, heroLoadout('vader')));
  assert(guideMatches('rex', { ...all, favourites: true }, heroLoadout('rex'), ['rex']));
  assert(!guideMatches('vader', { ...all, favourites: true }, heroLoadout('vader'), ['rex']));
  assert.equal(JSON.stringify(heroes), snapshot);
});
test('favourites retain older choices, toggle once and never introduce unknown heroes', () => {
  assert.deepEqual(toggleGuideFavourite(['rex', 'rex', 'future-hero'], 'vader'), [
    'vader',
    'rex',
    'future-hero',
  ]);
  assert.deepEqual(toggleGuideFavourite(['vader', 'rex'], 'vader'), ['rex']);
  assert.deepEqual(toggleGuideFavourite(['rex'], 'not-a-hero'), ['rex']);
  assert.deepEqual(toggleGuideFavourite(null, 'rex'), ['rex']);
});
