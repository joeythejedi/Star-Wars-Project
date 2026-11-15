import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { cloneWarsCharacters } from '../src/characters/definitions/clone-wars-roster.js';
import {
  storyBosses,
  bossTactics,
  prepareBoss,
  bossAttack,
  stepBoss,
} from '../src/combat/frontlines-bosses.js';

test('all archive finales retain warned attacks, recovery and a second phase, including local commander aliases', () => {
  for (const c of cloneWarsCharacters) {
    const enemy = { root: new THREE.Group() },
      scene = new THREE.Scene(),
      effects = [];
    let fire = 0,
      harm = 0,
      spawn = 0;
    prepareBoss(enemy, c.boss);
    assert.equal(enemy.variant, c.boss);
    assert(bossTactics[c.boss]);
    const api = {
      scene,
      effects,
      player: new THREE.Vector3(0, 0, -4),
      pulse: () => {},
      spawn: () => {
        spawn++;
      },
      fire: () => {
        fire++;
      },
      harm: () => {
        harm++;
      },
      lineOfSight: () => true,
      move: (root, x, z) => {
        root.position.x += x;
        root.position.z += z;
      },
      displacePlayer: () => {},
    };
    assert(bossAttack(enemy, enemy.root.position, api.player, api));
    assert(enemy.castTime > 0.5);
    assert(effects.length > 0);
    assert.equal(fire + harm, 0, 'warning precedes attack');
    enemy.hp = enemy.maxHp * 0.45;
    stepBoss(enemy, 0.1, api);
    assert(enemy.phaseTwo);
    stepBoss(enemy, 2, api);
    assert(enemy.recovery > 0 || enemy.castTime > 0);
    if (storyBosses[c.boss].pattern === 'boss-tactical') assert.equal(spawn, 2);
    assert(Number.isFinite(enemy.cooldown));
  }
});

test('every story boss has named, finite combat data and valid inherited tactics', () => {
  for (const [id, boss] of Object.entries(storyBosses)) {
    assert.equal(typeof boss.name, 'string', id);
    assert(boss.name.length > 2, id);
    assert(Number.isFinite(boss.hp) && boss.hp >= 100, id + ' vitality');
    assert(Number.isFinite(boss.speed) && boss.speed > 0 && boss.speed < 15, id + ' speed');
    assert(
      Number.isFinite(boss.stopRange) && boss.stopRange > 0 && boss.stopRange <= 40,
      id + ' reach'
    );
    assert.match(boss.colour, /^#[a-f\d]{6}$/i, id);
    if (boss.pattern) assert(storyBosses[boss.pattern], id + ' pattern');
  }
});
