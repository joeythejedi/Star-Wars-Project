import test from 'node:test';
import assert from 'node:assert/strict';
import { readFavorites, toggleFavorite, selectFreeplayMissions, deploymentSummary, filterDeployments } from '../fleet-quality.js';
const storage = () => {
  const values = new Map();
  return { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) };
};
const missions = [
  { id: 'one', title: 'Zeta', location: 'Ryloth', hero: 'rex', deployment: { boss: true } },
  { id: 'two', title: 'Alpha', location: 'Geonosis', hero: 'yoda' },
  { id: 'three', title: 'Beta', location: 'Felucia', hero: 'rex' },
];
test('favourites persist and can be removed', () => {
  const store = storage();
  assert.equal(readFavorites(store).size, 0);
  toggleFavorite('one', store);
  assert.deepEqual([...readFavorites(store)], ['one']);
  toggleFavorite('one', store);
  assert.equal(readFavorites(store).size, 0);
});
test('corrupt favourites safely become an empty collection', () => {
  const store = storage();
  store.setItem('outer-rim-favourite-missions-v1', '{broken');
  assert.equal(readFavorites(store).size, 0);
});
test('filters combine and original mission order is not mutated', () => {
  const original = missions.map((m) => m.id);
  assert.deepEqual(selectFreeplayMissions(missions, { character: 'rex', type: 'boss' }).map((m) => m.id), ['one']);
  assert.deepEqual(selectFreeplayMissions(missions, { favoritesOnly: true }, new Set(['three'])).map((m) => m.id), ['three']);
  assert.deepEqual(selectFreeplayMissions(missions, { sort: 'title' }).map((m) => m.id), ['two', 'three', 'one']);
  assert.deepEqual(missions.map((m) => m.id), original);
});
test('recent sort puts played missions first', () => {
  const history = [{ chapter: 'three', at: 100 }, { chapter: 'one', at: 200 }];
  assert.deepEqual(selectFreeplayMissions(missions, { sort: 'recent' }, new Set(), history).map((m) => m.id), ['one', 'three', 'two']);
});
test('statistics and filtered log handle empty and mixed histories', () => {
  assert.equal(deploymentSummary([]).successRate, 0);
  const history = [{ chapter: 'one', won: true, mode: 'story' }, { chapter: 'one', won: false, mode: 'freeplay' }, { chapter: 'two', won: true, mode: 'freeplay' }];
  assert.deepEqual(deploymentSummary(history), { deployments: 3, victories: 2, defeats: 1, successRate: 67, distinctMissions: 2 });
  assert.deepEqual(filterDeployments(history, 'freeplay', 'won').map((r) => r.chapter), ['two']);
});
