import test from 'node:test';
import assert from 'node:assert/strict';
import { bossBattleURL } from '../src/modes/boss-battle/boss-battle-rules.js';
import { spaceURL } from '../src/modes/starfighter/space-records.js';
import { frontlineURL } from '../src/modes/frontline/frontline-records.js';
import { arenaResumeURL } from '../src/modes/arena/arena-suspend.js';
const params = (url) => new URL(url, 'http://localhost').searchParams;
test('confirmed simulator launch URLs opt into direct play without changing selected settings', () => {
  const config = {
      hero: 'rex',
      enemy: 'grievous',
      planet: 'geonosis',
      difficulty: 'hard',
      rounds: 3,
      arena: 'chaos',
      hub: 'dark',
    },
    boss = params(bossBattleURL(config, true));
  assert.equal(boss.get('autodeploy'), '1');
  for (const key of ['hero', 'planet', 'arena', 'hub']) assert.equal(boss.get(key), config[key]);
  assert.equal(boss.get('combatDifficulty'), 'hard');
  assert.equal(boss.get('rounds'), '3');
  const front = {
      id: 'saved-frontline',
      config: { operation: 'ryloth-relief', hero: 'maul', difficulty: 'nightmare', hub: 'dark' },
    },
    f = params(frontlineURL(front, true));
  assert.equal(f.get('autodeploy'), '1');
  assert.equal(f.get('frontlineRun'), front.id);
  assert.equal(f.get('hero'), 'maul');
  assert.equal(f.get('combatDifficulty'), 'nightmare');
  const space = params(spaceURL({ id: 'saved-space' }, true));
  assert.equal(space.get('autodeploy'), '1');
  assert.equal(space.get('run'), 'saved-space');
  const a = params(
    arenaResumeURL(
      {
        id: 'saved-arena',
        config: { hero: 'crosshair', map: 'mandalore', difficulty: 'hard', modifier: 'standard' },
        expedition: true,
      },
      true
    )
  );
  assert.equal(a.get('autodeploy'), '1');
  assert.equal(a.get('resumeArena'), 'saved-arena');
  assert.equal(a.get('planet'), 'mandalore');
  assert.equal(a.has('expedition'), false);
});
test('ordinary direct links retain their inspectable briefing unless launch was confirmed', () => {
  assert.equal(
    params(
      bossBattleURL({
        hero: 'rex',
        enemy: 'maul',
        planet: 'geonosis',
        difficulty: 'medium',
        rounds: 1,
        hub: 'light',
      })
    ).get('autodeploy'),
    null
  );
  assert.equal(params(spaceURL({ id: 's' })).get('autodeploy'), null);
  assert.equal(
    params(
      frontlineURL({
        id: 'f',
        config: { operation: 'ryloth-relief', hero: 'rex', difficulty: 'easy', hub: 'light' },
      })
    ).get('autodeploy'),
    null
  );
});
