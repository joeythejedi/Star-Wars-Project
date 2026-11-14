import test from 'node:test';
import assert from 'node:assert/strict';
import { createArena, stepArena, objectiveText } from '../src/legacy/arena.js';
import { chapters } from '../src/story/campaign.js';
const advance = (s, input, seconds) => {
  for (let i = 0; i < Math.ceil(seconds / 0.02); i++) stepArena(s, input, 0.02);
  return s;
};
function enemy(x, y, hp = 100) {
  return { x, y, hp, maxHp: hp, melee: true, boss: false, cooldown: 100, windup: 0, flash: 0 };
}
function quiet(s) {
  s.spawned = chapters.find((c) => c.id === s.chapterId).count;
  s.spawnClock = 999;
  return s;
}
test('movement respects cover and arena boundaries', () => {
  const s = quiet(createArena('anakin', 'geonosis'));
  const wall = s.obstacles[0];
  s.x = wall.x - 20;
  s.y = wall.y + wall.h / 2;
  advance(s, { x: 1 }, 0.5);
  assert.ok(s.x <= wall.x - 16, 'cover blocks movement from a valid starting point');
  advance(s, { x: -1 }, 3);
  assert.equal(s.x, 24);
});
test('saber hits nearby enemies in its arc and leaves distant enemies unharmed', () => {
  const s = quiet(createArena('anakin', 'geonosis'));
  s.enemies = [enemy(500, 420), enemy(800, 420)];
  stepArena(s, { attack: true, aim: { x: 900, y: 420 } }, 0.02);
  assert.ok(s.enemies[0].hp < 100);
  assert.equal(s.enemies[1].hp, 100);
});
test('guard reflects incoming blaster fire while unguarded shots deal damage', () => {
  for (const block of [false, true]) {
    const s = quiet(createArena('anakin', 'geonosis'));
    s.enemies = [enemy(600, 420)];
    s.angle = 0;
    s.bullets = [{ x: 469, y: 420, vx: -235, vy: 0, life: 3, friendly: false }];
    stepArena(s, { block, aim: { x: 900, y: 420 } }, 0.02);
    assert.equal(s.hp === s.maxHp, block);
    if (block) {
      assert.equal(s.bullets[0].friendly, true);
      assert.ok(s.bullets[0].vx > 0);
    }
  }
});
test('Ahsoka’s acrobatic evade prevents damage briefly and Force attacks require energy', () => {
  const s = quiet(createArena('ahsoka', 'ahsoka-maridun'));
  s.bullets = [{ x: s.x, y: s.y, vx: 0, vy: 0, life: 3 }];
  stepArena(s, { dash: true, x: 1 }, 0.02);
  assert.equal(s.hp, s.maxHp);
  assert(s.dashCooldown > 0);
  assert(s.invulnerable > 0);
  const caster = quiet(createArena('anakin', 'geonosis'));
  caster.enemies = [enemy(caster.x + 40, caster.y)];
  caster.force = 20;
  stepArena(caster, { special: true, aim: { x: caster.x + 100, y: caster.y } }, 0.02);
  assert.equal(caster.enemies[0].hp, 100);
  assert.equal(caster.specialCooldown, 0);
  caster.force = 100;
  stepArena(caster, { special: true, aim: { x: caster.x + 100, y: caster.y } }, 0.02);
  assert(caster.enemies.length === 0 || caster.enemies[0].hp < 100);
  assert(caster.force < 55);
});
test('Maul’s Q uses a saber ward, rather than the retired universal evasive dash', () => {
  const s = quiet(createArena('maul', 'dathomir'));
  stepArena(s, { dash: true }, 0.02);
  assert.equal(s.dash, 0);
  assert(s.signatureTime > 0);
  assert(s.dashCooldown > 0);
  assert.equal(s.signatureKind, 'maul');
});
test('sabotage requires interacting with every relay and reaching extraction', () => {
  const s = quiet(createArena('anakin', 'christophsis'));
  for (const relay of s.relays) {
    stepArena(s, {}, 0.02);
    s.x = relay.x;
    s.y = relay.y;
    advance(s, { interact: true }, 1.25);
  }
  assert.equal(
    s.relays.every((r) => r.progress === 1),
    true
  );
  assert.equal(s.status, 'active');
  assert.match(objectiveText(s), /Reach the green extraction/);
  s.x = s.extraction.x;
  s.y = s.extraction.y;
  stepArena(s, {}, 0.02);
  assert.equal(s.status, 'won');
  assert.equal(stepArena(s, { attack: true }, 0.02), s);
});
test('holdout waits for extraction and defeat does not count as victory', () => {
  const s = quiet(createArena('anakin', 'teth')); // Suppress spawns to isolate the objective timer.
  s.spawnClock = 999;
  advance(s, {}, 44);
  assert.equal(s.status, 'active');
  advance(s, {}, 1.1);
  assert.equal(s.status, 'won');
  const lost = quiet(createArena('anakin', 'geonosis'));
  lost.hp = 1;
  lost.bullets = [{ x: 450, y: 420, vx: 0, vy: 0, life: 1 }];
  stepArena(lost, {}, 0.02);
  assert.equal(lost.status, 'lost');
});
test('invalid and mismatched ground setups are rejected', () => {
  assert.throws(() => createArena('maul', 'geonosis'));
  assert.throws(() => createArena('anakin', 'geonosis', 4));
  assert.throws(() => createArena('fake', 'geonosis'));
  assert.throws(() => createArena('anakin', 'missing-chapter'));
});
