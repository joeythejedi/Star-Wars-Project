import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import {
  resolveBossBattle,
  bossBattleURL,
  readBossBattle,
  createBossMatch,
  updateBossRecord,
} from '../src/modes/boss-battle/boss-battle-rules.js';
import { duelSignatures, prepareDuel, stepDuel, findDuelSpawn } from '../src/modes/boss-battle/boss-battle-ai.js';
const maps = [{ id: 'mustafar' }, { id: 'vader-fortress' }];
test('duel choices resolve independently, allow explicit mirrors and retain distinct maps on the same planet', () => {
  const c = resolveBossBattle(
    { hero: 'random', enemy: 'random', planet: 'random', difficulty: 'random', rounds: 3 },
    maps,
    () => 0
  );
  assert.notEqual(c.hero, c.enemy);
  assert.equal(c.planet, 'mustafar');
  assert.equal(c.difficulty, 'training');
  const mirror = resolveBossBattle(
    { hero: 'vader', enemy: 'vader', planet: 'vader-fortress', difficulty: 'nightmare', rounds: 5 },
    maps
  );
  assert.equal(mirror.enemy, 'vader');
  assert.equal(mirror.planet, 'vader-fortress');
  const url = new URL(bossBattleURL(mirror), 'https://game.test');
  assert.equal(readBossBattle(url.searchParams).enemy, 'vader');
  for (const key of ['chapter', 'practiceChapter', 'fleet', 'tutorial', 'squad']) {
    const p = new URLSearchParams(url.search);
    p.set(key, 'test');
    assert.equal(readBossBattle(p), null);
  }
  assert.equal(readBossBattle(new URLSearchParams('bossBattle=unknown')), null);
});
test('best-of rounds settle once, require a majority and reset cleanly for a rematch', () => {
  const match = createBossMatch(3);
  assert.equal(match.finish(true, 4), null);
  match.start();
  assert.equal(match.finish(true, 12).complete, false);
  assert.equal(match.finish(true, 12), null);
  match.start();
  assert.equal(match.finish(false, 9).complete, false);
  match.start();
  const result = match.finish(true, 10);
  assert.deepEqual(result.scores, [2, 1]);
  assert.equal(result.seconds, 31);
  assert(result.won && result.complete);
  assert.equal(match.start(), false);
  match.reset();
  assert.deepEqual(match.snapshot().scores, [0, 0]);
  assert(match.start());
});
test('match records are bounded, tolerate malformed saved counts and keep map, difficulty and match length separate', () => {
  const config = {
    hero: 'anakin',
    enemy: 'maul',
    planet: 'mustafar',
    difficulty: 'hard',
    rounds: 1,
  };
  let data = updateBossRecord(null, config, { won: true, seconds: 40 });
  data = updateBossRecord(data, config, { won: true, seconds: 35 });
  data = updateBossRecord(data, config, { won: false, seconds: 20 });
  assert.deepEqual(Object.values(data.matches)[0], { wins: 2, losses: 1, best: 35 });
  data = updateBossRecord(
    data,
    { ...config, planet: 'vader-fortress' },
    { won: true, seconds: 30 }
  );
  assert.equal(Object.keys(data.matches).length, 2);
  for (let i = 0; i < 220; i++)
    data = updateBossRecord(data, { ...config, planet: 'map' + i }, { won: false, seconds: 20 });
  assert.equal(Object.keys(data.matches).length, 200);
  assert.doesNotThrow(() =>
    updateBossRecord({ version: 1, matches: { 'anakin:maul:mustafar:hard:1': null } }, config, {
      won: true,
      seconds: 3,
    })
  );
});
function fixture(id) {
  const enemy = prepareDuel(
    {
      root: { position: new THREE.Vector3(0, 0, 0), rotation: { y: 0 }, userData: {} },
      dead: false,
    },
    id
  );
  let harm = 0,
    shots = 0,
    warnings = 0,
    blocked = false;
  const player = new THREE.Vector3(0, 0, -3);
  const api = {
    player,
    difficulty: 'hard',
    vector: (...v) => new THREE.Vector3(...v),
    direction: new THREE.Vector3(0, 0, -1),
    lineOfSight: () => !blocked,
    notice: () => {},
    pulse: () => {},
    warning: () => warnings++,
    harm: (n) => {
      harm += n;
    },
    fire: () => shots++,
    displacePlayer: () => {},
    move: (root, x, z) => {
      root.position.x += x;
      root.position.z += z;
    },
  };
  return {
    enemy,
    api,
    player,
    get harm() {
      return harm;
    },
    get shots() {
      return shots;
    },
    get warnings() {
      return warnings;
    },
    block: () => (blocked = true),
  };
}
test('every playable character has an AI signature with a warning, recovery and a second phase', () => {
  assert.deepEqual(Object.keys(heroes).sort(), Object.keys(duelSignatures).sort());
  for (const id of Object.keys(heroes)) {
    const f = fixture(id);
    f.enemy.signatureClock = 0;
    stepDuel(f.enemy, 0.01, f.api);
    assert.equal(f.warnings, 1, id);
    assert(f.enemy.castTime > 0, id);
    assert.equal(f.harm + f.shots, 0, id);
    for (let n = 0; n < 100; n++) stepDuel(f.enemy, 0.04, f.api);
    assert(
      f.enemy.castTime > 0 ||
        f.enemy.recovery > 0 ||
        f.enemy.duelBuff > 0 ||
        f.enemy.signatureClock > 0,
      id
    );
    assert(f.enemy.hp <= f.enemy.maxHp, id);
    f.enemy.hp = f.enemy.maxHp * 0.49;
    stepDuel(f.enemy, 0.01, f.api);
    assert.equal(f.enemy.phaseTwo, true, id);
  }
});
test('ordinary shots and melee attacks are warned; committed grenade targets can be dodged and solid cover blocks targeting', () => {
  for (const id of ['rex', 'anakin']) {
    const f = fixture(id);
    f.enemy.cooldown = 0;
    f.enemy.signatureClock = 100;
    stepDuel(f.enemy, 0.01, f.api);
    assert(f.enemy.castTime > 0);
    assert.equal(f.harm + f.shots, 0);
    f.player.z = -20;
    stepDuel(f.enemy, 1.5, f.api);
    assert.equal(f.harm, 0);
  }
  const g = fixture('rex');
  g.enemy.signatureClock = 0;
  stepDuel(g.enemy, 0.01, g.api);
  g.player.x = 15;
  stepDuel(g.enemy, 2, g.api);
  assert.equal(g.harm, 0);
  for (const id of Object.keys(heroes)) {
    const f = fixture(id);
    f.block();
    f.enemy.cooldown = 0;
    f.enemy.signatureClock = 0;
    stepDuel(f.enemy, 0.1, f.api);
    assert.equal(f.warnings, 0, id);
    assert.equal(f.harm + f.shots, 0, id);
  }
});
test('opponent spawn search stays on the connected component and cannot jump a thin wall or unsupported gap', () => {
  const origin = new THREE.Vector3(0, 0, 30);
  const point = findDuelSpawn(
    origin,
    0,
    () => 0,
    (x, z) => Math.abs(x) < 0.8 && z < 24 && z > 23
  );
  assert(Math.hypot(point[0], point[1] - 30) >= 12);
  const floor = (x, z, margin = 0) => (Math.abs(x) + margin < 4 && z >= 0 && z <= 40 ? 0 : null);
  const p = findDuelSpawn(origin, 0, floor, () => false);
  assert(Math.abs(p[0]) < 4);
  assert(p[1] < 30);
  assert.throws(
    () =>
      findDuelSpawn(
        origin,
        0,
        (x, z) => (Math.hypot(x, z - 30) < 3 ? 0 : null),
        () => false
      ),
    /safe connected/
  );
});
