import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { resolveBossBattle, isSaberHero, isBlasterHero } from '../src/modes/boss-battle/boss-battle-rules.js';
import { getBossDifficulty, bossDifficulties } from '../src/modes/boss-battle/boss-battle-difficulty.js';
import { prepareDuel, stepDuel } from '../src/modes/boss-battle/boss-battle-ai.js';
import { createBossArena } from '../src/modes/boss-battle/boss-battle-arena.js';

test('filtered randomisation stays in the requested weapon pool, excludes mirrors and resolves all ten difficulty tiers', () => {
  for (let n = 0; n < 100; n++) {
    const c = resolveBossBattle(
      {
        hero: 'random-saber',
        enemy: 'random-blaster',
        planet: 'random',
        difficulty: 'random',
        rounds: 3,
      },
      [{ id: 'naboo' }],
      () => n / 100
    );
    assert(isSaberHero(c.hero));
    assert(isBlasterHero(c.enemy));
    assert.notEqual(c.hero, c.enemy);
  }
  assert(isSaberHero('krell'));
  assert(isSaberHero('grievous'));
  assert(!isSaberHero('sidious'));
  assert(!isBlasterHero('talzin'));
  assert.equal(bossDifficulties.length, 10);
  for (const d of bossDifficulties) {
    const rule = getBossDifficulty(d.id);
    assert.equal(rule.id, d.id);
    assert(rule.health > 0 && rule.enemyHealth > 0);
  }
});
function fixture(id) {
  const e = prepareDuel({ root: { position: new THREE.Vector3(), userData: {} } }, id);
  let hits = 0,
    spawns = 0,
    notices = [];
  const api = {
    player: new THREE.Vector3(0, 0, -3),
    difficulty: 'hard',
    vector: (...a) => new THREE.Vector3(...a),
    direction: new THREE.Vector3(0, 0, -1),
    lineOfSight: () => true,
    move: (r, x, z) => {
      r.position.x += x;
      r.position.z += z;
    },
    harm: () => hits++,
    fire: () => hits++,
    warning: () => {},
    pulse: () => {},
    notice: (s) => notices.push(s),
    random: () => 0,
    supportCount: () => 0,
    spawn: () => {
      spawns++;
      return { maxHp: 100 };
    },
  };
  return {
    e,
    api,
    get hits() {
      return hits;
    },
    get spawns() {
      return spawns;
    },
    notices,
  };
}
test('saber rivals chain faster cuts but expose a recovery after three attacks; healing is interruptible and support is weaker', () => {
  const f = fixture('ahsoka');
  f.e.signatureClock = 100;
  f.e.cooldown = 0;
  stepDuel(f.e, 0.01, f.api);
  assert(f.e.castTime < 0.5);
  stepDuel(f.e, 0.5, f.api);
  assert(f.e.recovery < 0.5);
  const heal = fixture('yoda');
  heal.e.hp = heal.e.maxHp * 0.5;
  heal.e.specialClock = 0;
  stepDuel(heal.e, 0.01, heal.api);
  assert.equal(heal.e.castKind, 'medkit');
  const hp = heal.e.hp;
  heal.e.hp -= 10;
  stepDuel(heal.e, 0.1, heal.api);
  assert.equal(heal.e.castTime, 0);
  assert.equal(heal.e.hp, hp - 10);
  const rein = fixture('rex');
  rein.e.specialClock = 0;
  stepDuel(rein.e, 0.01, rein.api);
  assert.equal(rein.e.castKind, 'support');
  assert.equal(rein.spawns, 0);
  stepDuel(rein.e, 1.7, rein.api);
  assert.equal(rein.spawns, 2);
  const quiet = fixture('rex');
  quiet.api.difficulty = 'training';
  quiet.e.specialClock = 0;
  stepDuel(quiet.e, 0.01, quiet.api);
  assert.notEqual(quiet.e.castKind, 'support');
});
test('duel arena events warn before dealing damage, affect both sides, stay on supported ground and reset completely', () => {
  const scene = new THREE.Scene();
  let hp = 100,
    enemyHp = 100;
  const player = new THREE.Vector3(),
    enemies = [{ root: { position: new THREE.Vector3() }, dead: false }];
  const arena = createBossArena(
    scene,
    { id: 'mustafar', biome: 'volcanic' },
    { floorAt: () => 0 },
    'volatile',
    { harm: (n) => (hp -= n), damage: (e, n) => (enemyHp -= n) }
  );
  for (let n = 0; n < 51; n++) arena.update(0.1, player, enemies);
  assert.equal(hp, 100);
  assert(arena.dangers().length);
  for (let n = 0; n < 12; n++) arena.update(0.1, player, enemies);
  assert.equal(hp, 100);
  for (let n = 0; n < 12; n++) arena.update(0.1, player, enemies);
  assert(hp < 100 && enemyHp < 100);
  arena.reset();
  assert.equal(scene.children.length, 0);
  assert.equal(arena.markers().length, 0);
  const safe = createBossArena(
    scene,
    { id: 'kamino', biome: 'ocean' },
    { floorAt: () => null },
    'chaos',
    { harm: () => assert.fail(), damage: () => assert.fail() }
  );
  safe.update(10, player, []);
  assert.equal(safe.dangers().length, 0);
});

test('ranged recoil and muzzle feedback start with the actual fired shot, never during its wind-up', () => {
  const f = fixture('rex');
  f.e.signatureClock = 999;
  f.e.cooldown = 0;
  stepDuel(f.e, 0.01, f.api);
  assert.equal(f.e.castKind, 'shot');
  assert.equal(f.e.presentationShot, 0);
  const wait = f.e.castTime;
  stepDuel(f.e, wait * 0.7, f.api);
  assert.equal(f.e.presentationShot, 0);
  assert.equal(f.hits, 0);
  stepDuel(f.e, wait * 0.31, f.api);
  assert(f.hits > 0);
  assert.equal(f.e.presentationShot, 0.16);
  stepDuel(f.e, 0.08, f.api);
  assert(f.e.presentationShot > 0 && f.e.presentationShot < 0.16);
});
