import test from 'node:test';
import assert from 'node:assert/strict';
import { readFavorites, toggleFavorite, selectFreeplayMissions, deploymentSummary, filterDeployments } from './fleet-quality.js';

function storage() {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}
const missions = [
  { id: 'a', title: 'Rescue', location: 'Ryloth', hero: 'ahsoka', deployment: { boss: false } },
  { id: 'b', title: 'Duel', location: 'Mandalore', hero: 'maul', deployment: { boss: true } },
  { id: 'c', title: 'Archive', location: 'Coruscant', hero: 'yoda' },
];
const history = [
  { chapter: 'a', mode: 'story', won: true, at: 100 },
  { chapter: 'b', mode: 'freeplay', won: false, at: 200 },
  { chapter: 'a', mode: 'freeplay', won: true, at: 300 },
];
test('favourites persist and toggle without duplicates', () => {
  const s = storage();
  toggleFavorite('a', s);
  toggleFavorite('a', s);
  assert.deepEqual([...readFavorites(s)], []);
  toggleFavorite('b', s);
  assert.deepEqual([...readFavorites(s)], ['b']);
});
test('corrupt favourites fail safely', () => {
  const s = storage();
  s.setItem('outer-rim-favourite-missions-v1', '{bad');
  assert.equal(readFavorites(s).size, 0);
});
test('mission filtering combines character, boss, query and favourites', () => {
  assert.deepEqual(selectFreeplayMissions(missions, { type: 'boss' }).map(m => m.id), ['b']);
  assert.deepEqual(selectFreeplayMissions(missions, { character: 'ahsoka', query: 'ryl' }).map(m => m.id), ['a']);
  assert.deepEqual(selectFreeplayMissions(missions, { favoritesOnly: true }, new Set(['c'])).map(m => m.id), ['c']);
});
test('recent sorting and alphabetical sorting are deterministic', () => {
  assert.deepEqual(selectFreeplayMissions(missions, { sort: 'recent' }, new Set(), history).map(m => m.id), ['a', 'b', 'c']);
  assert.deepEqual(selectFreeplayMissions(missions, { sort: 'title' }).map(m => m.id), ['c', 'b', 'a']);
});
test('deployment analytics and filters are accurate', () => {
  assert.deepEqual(deploymentSummary(history), { deployments: 3, victories: 2, defeats: 1, successRate: 67, distinctMissions: 2 });
  assert.deepEqual(filterDeployments(history, 'freeplay', 'won').map(r => r.chapter), ['a']);
  assert.deepEqual(deploymentSummary([]), { deployments: 0, victories: 0, defeats: 0, successRate: 0, distinctMissions: 0 });
});
