import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arenaSuspendKey,
  validateArenaSuspension,
  storeArenaSuspension,
  readArenaSuspension,
  takeArenaSuspension,
  arenaResumeURL,
} from '../src/modes/arena/arena-suspend.js';
const run = () => ({
  version: 1,
  id: 'run-one',
  config: { hero: 'commandos', map: 'geonosis', difficulty: 'hard', modifier: 'beasts' },
  expedition: false,
  cleared: 3,
  stacks: { damage: 2, supportPlating: 1 },
  offered: ['health', 'laststand', 'supplies'],
  report: { damage: 435, defeated: { troops: 12, rivals: 1, giants: 1 } },
  player: {
    hp: 91,
    energy: 65,
    ammo: 9,
    ability: 12,
    reload: 0.4,
    elapsed: 124,
    kills: 14,
    stats: { shots: 25, blasterHits: 12, parries: 1, damageTaken: 34 },
    squad: [
      { hp: 0, down: true },
      { hp: 20, down: false },
    ],
  },
});
test('between-wave saves retain build, exact reward choice, resources, squad and report and consume only their own token', () => {
  const values = new Map([['outer-rim-campaign-v2', 'unchanged']]);
  const storage = {
    getItem: (k) => values.get(k),
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
  };
  const saved = storeArenaSuspension(storage, run());
  assert.deepEqual(readArenaSuspension(storage), saved);
  assert.equal(saved.player.ability, 12);
  assert.equal(saved.player.squad[0].down, true);
  assert.equal(saved.report.defeated.giants, 1);
  assert.deepEqual(saved.offered, run().offered);
  const query = new URL(arenaResumeURL(saved), 'http://local').searchParams;
  assert.equal(query.get('resumeArena'), saved.id);
  assert.equal(query.get('modifier'), 'beasts');
  assert.equal(takeArenaSuspension(storage, 'another-run'), null);
  assert(values.has(arenaSuspendKey));
  assert.deepEqual(takeArenaSuspension(storage, saved.id), saved);
  assert.equal(readArenaSuspension(storage), null);
  assert.equal(values.get('outer-rim-campaign-v2'), 'unchanged');
});
test('malformed/unknown saves cannot launch and perk/resource counts stay bounded', () => {
  for (const value of [
    null,
    {},
    { ...run(), version: 99 },
    { ...run(), cleared: 0 },
    { ...run(), config: { ...run().config, hero: 'unknown' } },
  ])
    assert.equal(validateArenaSuspension(value), null);
  const value = run();
  value.stacks = { health: 1e9, unknown: 100 };
  value.player.ammo = Infinity;
  value.offered = ['unknown', 'health', 'health', 'recovery'];
  const clean = validateArenaSuspension(value);
  assert.equal(clean.stacks.health, 6);
  assert.equal(clean.stacks.unknown, undefined);
  assert.equal(clean.player.ammo, 0);
  assert.deepEqual(clean.offered, ['health']);
  assert.equal(readArenaSuspension({ getItem: () => '{broken' }), null);
  assert.throws(
    () =>
      storeArenaSuspension(
        {
          setItem() {
            throw Error('full');
          },
        },
        run()
      ),
    /full/
  );
});

test('retired expedition reward saves become endless runs without losing resources or build', () => {
  const old = { ...run(), expedition: true };
  const migrated = validateArenaSuspension(old);
  assert.equal(migrated.expedition, false);
  assert.equal(migrated.cleared, old.cleared);
  assert.deepEqual(migrated.player, validateArenaSuspension(run()).player);
  assert(!new URL(arenaResumeURL(old), 'http://local').searchParams.has('expedition'));
});
