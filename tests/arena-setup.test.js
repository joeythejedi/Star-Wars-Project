import test from 'node:test';
import assert from 'node:assert/strict';
import { readArenaSetup, arenaSetupURL, arenaSetupKey } from '../src/modes/arena/arena-setup.js';
test('Arena setup restores validated slot-local choices and resolved results links retain the matchup', () => {
  const storage = {
    getItem: (k) =>
      k === arenaSetupKey
        ? JSON.stringify({ hero: 'crosshair', map: 'felucia', difficulty: 'hard' })
        : null,
  };
  assert.deepEqual(readArenaSetup(storage), {
    hero: 'crosshair',
    map: 'felucia',
    difficulty: 'hard',
    modifier: 'standard',
  });
  assert.equal(readArenaSetup(storage, new URLSearchParams('hero=talzin')).hero, 'talzin');
  assert.deepEqual(readArenaSetup({ getItem: () => '{broken' }), {
    hero: 'random',
    map: 'random',
    difficulty: 'medium',
    modifier: 'standard',
  });
  assert(arenaSetupURL('rex', 'geonosis', 'hard').includes('hero=rex'));
  assert.equal(
    readArenaSetup({ getItem: () => '{"hero":"unknown","map":"gone","difficulty":"invalid"}' })
      .hero,
    'random'
  );
});
