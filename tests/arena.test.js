import test from 'node:test';
import assert from 'node:assert/strict';
import { createArena, stepArena, objectiveText } from '../arena.js';
import { chapters } from '../campaign.js';
const advance = (s, input, seconds) => { for (let i = 0; i < Math.ceil(seconds / .02); i++) stepArena(s, input, .02); return s; };
function enemy(x, y, hp = 100) { return { x, y, hp, maxHp: hp, melee: true, boss: false, cooldown: 100, windup: 0, flash: 0 }; }
function quiet(s) { s.spawned = chapters.find(c => c.id === s.chapterId).count; s.spawnClock = 999; return s; }
test('movement respects cover and arena boundaries', () => {
 const s = quiet(createArena('anakin','geonosis')); s.x = 215; s.y = 150;
 advance(s, { x: 1 }, .5); assert.ok(s.x < 235, 'cover blocks movement');
 advance(s, { x: -1 }, 3); assert.equal(s.x, 24);
});
test('saber hits nearby enemies in its arc and leaves distant enemies unharmed', () => {
 const s = quiet(createArena('anakin','geonosis')); s.enemies = [enemy(500,420), enemy(800,420)];
 stepArena(s, { attack: true, aim: { x: 900, y: 420 } }, .02);
 assert.ok(s.enemies[0].hp < 100); assert.equal(s.enemies[1].hp,100);
});
test('guard reflects incoming blaster fire while unguarded shots deal damage', () => {
 for (const block of [false,true]) {
  const s = quiet(createArena('anakin','geonosis')); s.enemies = [enemy(600,420)]; s.angle = 0;
  s.bullets = [{ x: 469, y: 420, vx: -235, vy: 0, life: 3, friendly: false }];
  stepArena(s, { block, aim: { x: 900, y: 420 } }, .02);
  assert.equal(s.hp === s.maxHp, block);
  if (block) { assert.equal(s.bullets[0].friendly,true); assert.ok(s.bullets[0].vx > 0); }
 }
});
test('dash prevents damage briefly and Force attacks require energy', () => {
 const s = quiet(createArena('maul','dathomir')); s.bullets = [{ x: 451, y: 420, vx: 0, vy: 0, life: 3 }];
 stepArena(s, { dash:true }, .02); assert.equal(s.hp,s.maxHp); assert.ok(s.dashCooldown > 0);
 s.enemies = [enemy(s.x+40,s.y)]; s.force = 20;
 stepArena(s, { special:true }, .02); assert.equal(s.enemies[0].hp,100);
 s.force = 100; stepArena(s, { special:true }, .02); assert.ok(s.enemies.length === 0 || s.enemies[0].hp < 100); assert.ok(s.force < 55);
});
test('sabotage requires interacting with every relay and reaching extraction', () => {
 const s = quiet(createArena('anakin','christophsis'));
 for (const relay of s.relays) { s.x=relay.x; s.y=relay.y; advance(s,{ interact:true },1.25); }
 assert.equal(s.relays.every(r=>r.progress===1),true); assert.equal(s.status,'active');
 assert.match(objectiveText(s),/Reach the green extraction/);
 s.x=s.extraction.x; s.y=s.extraction.y; stepArena(s,{},.02); assert.equal(s.status,'won');
 assert.equal(stepArena(s,{ attack:true },.02),s);
});
test('holdout waits for extraction and defeat does not count as victory', () => {
 const s=quiet(createArena('anakin','teth')); // Suppress spawns to isolate the objective timer.
 s.spawnClock=999; advance(s,{},44); assert.equal(s.status,'active'); advance(s,{},1.1); assert.equal(s.status,'won');
 const lost=quiet(createArena('anakin','geonosis')); lost.hp=1; lost.bullets=[{x:450,y:420,vx:0,vy:0,life:1}]; stepArena(lost,{},.02); assert.equal(lost.status,'lost');
});
test('all campaign encounters create valid playable arenas; mismatched heroes are rejected', () => {
 for (const chapter of chapters) { const s=createArena(chapter.hero,chapter.id,3); stepArena(s,{},.02); assert.ok(s.enemies.length>0); assert.equal(s.status,'active'); }
 assert.throws(()=>createArena('maul','geonosis')); assert.throws(()=>createArena('anakin','geonosis',4));
});
