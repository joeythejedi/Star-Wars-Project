import { heroes, chapters } from './campaign.js';
export const WIDTH = 900, HEIGHT = 560;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const layouts = {
 desert: [{ x: 235, y: 130, w: 100, h: 55 }, { x: 555, y: 365, w: 110, h: 55 }],
 crystal: [{ x: 210, y: 240, w: 75, h: 100 }, { x: 610, y: 190, w: 75, h: 100 }],
 jungle: [{ x: 230, y: 100, w: 70, h: 110 }, { x: 590, y: 345, w: 80, h: 100 }],
 witch: [{ x: 230, y: 135, w: 65, h: 95 }, { x: 600, y: 335, w: 65, h: 95 }],
 city: [{ x: 230, y: 130, w: 130, h: 45 }, { x: 535, y: 390, w: 130, h: 45 }],
 prison: [{ x: 200, y: 180, w: 80, h: 150 }, { x: 620, y: 230, w: 80, h: 150 }],
 foundry: [{ x: 220, y: 120, w: 70, h: 125 }, { x: 600, y: 320, w: 80, h: 125 }],
 temple: [{ x: 210, y: 150, w: 70, h: 110 }, { x: 620, y: 300, w: 70, h: 110 }],
 flagship: [{ x: 220, y: 120, w: 70, h: 70 }, { x: 610, y: 370, w: 70, h: 70 }],
 venator: [{ x: 220, y: 100, w: 70, h: 150 }, { x: 610, y: 320, w: 70, h: 150 }],
};
export function createArena(heroId, chapterId, level = 0) {
 const hero = heroes.find(h => h.id === heroId), chapter = chapters.find(c => c.id === chapterId);
 if (!hero || !chapter || chapter.hero !== heroId || !Number.isInteger(level) || level < 0 || level > 3) throw new Error('Invalid arena setup');
 const maxHp = Math.round(hero.health * 1.6 + level * 20);
 return { heroId, chapterId, level, status: 'active', time: 0, hp: maxHp, maxHp, force: 100, x: 450, y: 420, angle: -Math.PI / 2, swing: 0, cooldown: 0, dash: 0, dashCooldown: 0, invulnerable: 0, push: 0, block: false, kills: 0, spawned: 0, spawnClock: 0, hit: 0, enemies: [], bullets: [], particles: [], pickups: [], relays: chapter.mode === 'sabotage' ? [{ x: 100, y: 140, progress: 0 }, { x: 800, y: 140, progress: 0 }, { x: 450, y: 80, progress: 0 }] : [], obstacles: layouts[chapter.backdrop] || layouts.city, extraction: { x: 450, y: 495 }, events: [], seed: chapterId.split('').reduce((sum, letter) => sum + letter.charCodeAt(0), 0) };
}
function random(state) { state.seed = (state.seed * 1664525 + 1013904223) >>> 0; return state.seed / 4294967296; }
function blocked(x, y, radius, obstacles) {
 return obstacles.some(rect => Math.hypot(x - clamp(x, rect.x, rect.x + rect.w), y - clamp(y, rect.y, rect.y + rect.h)) < radius);
}
function move(entity, dx, dy, obstacles, radius = 16) {
 const x = clamp(entity.x + dx, radius + 8, WIDTH - radius - 8), y = clamp(entity.y + dy, radius + 8, HEIGHT - radius - 8);
 if (!blocked(x, entity.y, radius, obstacles)) entity.x = x;
 if (!blocked(entity.x, y, radius, obstacles)) entity.y = y;
}
function sparks(state, x, y, color, count = 8) {
 for (let i = 0; i < count; i++) { const a = random(state) * Math.PI * 2, speed = 40 + random(state) * 140; state.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: .35 + random(state) * .25, color }); }
}
function hitEnemy(state, enemy, damage) {
 enemy.hp -= damage; enemy.flash = .15;
 sparks(state, enemy.x, enemy.y, '#f8ca80');
 if (enemy.hp <= 0 && !enemy.dead) {
  enemy.dead = true; state.kills++; state.force = clamp(state.force + 8, 0, 100);
  state.events.push('enemy-down');
  if (state.kills % 3 === 0) state.pickups.push({ x: enemy.x, y: enemy.y });
 }
}
function damagePlayer(state, damage, sourceAngle) {
 if (state.invulnerable > 0) return false;
 if (state.block && Math.abs(angleDiff(sourceAngle, state.angle)) < 1.8 && state.force > 3) { state.force = Math.max(0, state.force - 3); state.events.push('parry'); sparks(state, state.x, state.y, '#b2e4ff'); return true; }
 state.hp = Math.max(0, state.hp - damage); state.invulnerable = .35; state.hit = .2; state.events.push('hit');
 if (state.hp === 0) state.status = 'lost';
 return false;
}
function spawnEnemy(state, chapter) {
 const boss = chapter.mode === 'duel';
 const points = [{ x: 80, y: 75 }, { x: 820, y: 75 }, { x: 820, y: 475 }, { x: 80, y: 475 }];
 const position = boss ? { x: 450, y: 140 } : points[state.spawned % points.length];
 const melee = boss || state.spawned % 3 === 2;
 const hp = boss ? 280 + chapter.difficulty * 25 : 30 + chapter.difficulty * 4;
 state.enemies.push({ ...position, hp, maxHp: hp, boss, melee, cooldown: boss ? 1.1 : 1.3 + random(state), windup: 0, flash: 0, angle: 0 });
 state.spawned++;
}
export function stepArena(state, input, elapsed) {
 if (state.status !== 'active') return state;
 const dt = clamp(elapsed, 0, .05), chapter = chapters.find(c => c.id === state.chapterId), hero = heroes.find(h => h.id === state.heroId);
 state.events = []; state.time += dt;
 for (const key of ['cooldown', 'dash', 'dashCooldown', 'invulnerable', 'swing', 'push', 'hit']) state[key] = Math.max(0, state[key] - dt);
 state.force = Math.min(100, state.force + dt * 5);
 let mx = clamp(input.x || 0, -1, 1), my = clamp(input.y || 0, -1, 1), magnitude = Math.hypot(mx, my);
 if (magnitude > 1) { mx /= magnitude; my /= magnitude; }
 const nearest = state.enemies.filter(e => !e.dead).sort((a, b) => distance(a, state) - distance(b, state))[0];
 if (input.aim) state.angle = Math.atan2(input.aim.y - state.y, input.aim.x - state.x);
 else if (nearest) state.angle = Math.atan2(nearest.y - state.y, nearest.x - state.x);
 else if (magnitude) state.angle = Math.atan2(my, mx);
 state.block = !!input.block && state.force > 3;
 if (state.block) state.force = Math.max(0, state.force - dt * 8);
 if (input.dash && state.dashCooldown === 0) { state.dash = .18; state.invulnerable = .25; state.dashCooldown = 1.2; state.events.push('dash'); }
 const speed = state.dash > 0 ? 620 : state.block ? 120 : 215;
 if (state.dash > 0 && !magnitude) { mx = Math.cos(state.angle); my = Math.sin(state.angle); }
 move(state, mx * speed * dt, my * speed * dt, state.obstacles);
 if (input.attack && state.cooldown === 0 && !state.block) {
  state.cooldown = .32; state.swing = .22; state.events.push('swing');
  const reach = chapter.forceOnly ? 175 : 92;
  for (const enemy of state.enemies) if (!enemy.dead && distance(enemy, state) < reach && Math.abs(angleDiff(Math.atan2(enemy.y - state.y, enemy.x - state.x), state.angle)) < 1.4) hitEnemy(state, enemy, Math.round(hero.attack * 1.75 + state.level * 5));
 }
 if (input.special && state.force >= 55) {
  state.force -= 55; state.push = .45; state.events.push('force');
  for (const enemy of state.enemies) if (!enemy.dead && distance(enemy, state) < 230) {
   hitEnemy(state, enemy, hero.specialDamage * 2 + state.level * 8);
   const a = Math.atan2(enemy.y - state.y, enemy.x - state.x); move(enemy, Math.cos(a) * 90, Math.sin(a) * 90, state.obstacles);
  }
  state.bullets = state.bullets.filter(b => distance(b, state) > 230);
 }
 state.spawnClock -= dt;
 const alive = state.enemies.filter(e => !e.dead).length;
 const limit = chapter.mode === 'holdout' ? Infinity : chapter.count;
 if (state.spawned < limit && alive < (chapter.mode === 'duel' ? 1 : 4) && state.spawnClock <= 0) { spawnEnemy(state, chapter); state.spawnClock = chapter.mode === 'duel' ? 9999 : 1.7; }
 for (const enemy of state.enemies) {
  if (enemy.dead) continue;
  enemy.flash = Math.max(0, enemy.flash - dt); enemy.cooldown -= dt;
  enemy.angle = Math.atan2(state.y - enemy.y, state.x - enemy.x);
  const range = distance(enemy, state), targetRange = enemy.melee ? 55 : 230;
  if (range > targetRange && !enemy.windup) move(enemy, Math.cos(enemy.angle) * dt * (enemy.boss ? 118 : 80), Math.sin(enemy.angle) * dt * (enemy.boss ? 118 : 80), state.obstacles, 15);
  if (enemy.cooldown <= 0 && enemy.windup === 0) enemy.windup = enemy.melee ? .6 : .45;
  if (enemy.windup > 0) {
   enemy.windup -= dt;
   if (enemy.windup <= 0) {
    enemy.windup = 0; enemy.cooldown = enemy.boss ? 1.0 : 1.4 + random(state) * .7;
    if (enemy.melee) {
     if (distance(enemy, state) < (enemy.boss ? 115 : 80)) damagePlayer(state, enemy.boss ? 23 : 13, Math.atan2(enemy.y - state.y, enemy.x - state.x));
     sparks(state, enemy.x + Math.cos(enemy.angle) * 40, enemy.y + Math.sin(enemy.angle) * 40, '#ff7979', 4);
    } else state.bullets.push({ x: enemy.x, y: enemy.y, vx: Math.cos(enemy.angle) * 235, vy: Math.sin(enemy.angle) * 235, life: 4, friendly: false });
   }
  }
 }
 for (const bullet of state.bullets) {
  bullet.x += bullet.vx * dt; bullet.y += bullet.vy * dt; bullet.life -= dt;
  if (blocked(bullet.x, bullet.y, 3, state.obstacles)) bullet.life = 0;
  if (!bullet.friendly && distance(bullet, state) < 21) {
   const parry = damagePlayer(state, 10 + chapter.difficulty, Math.atan2(-bullet.vy, -bullet.vx));
   if (parry && nearest) { const a = Math.atan2(nearest.y - state.y, nearest.x - state.x); bullet.vx = Math.cos(a) * 420; bullet.vy = Math.sin(a) * 420; bullet.friendly = true; bullet.x = state.x + Math.cos(a) * 28; bullet.y = state.y + Math.sin(a) * 28; }
   else bullet.life = 0;
  }
  if (bullet.friendly) for (const enemy of state.enemies) if (!enemy.dead && distance(bullet, enemy) < 22) { hitEnemy(state, enemy, 40); bullet.life = 0; break; }
 }
 state.bullets = state.bullets.filter(b => b.life > 0);
 for (const relay of state.relays) if (relay.progress < 1 && input.interact && distance(relay, state) < 60) relay.progress = Math.min(1, relay.progress + dt / 1.2);
 for (const pickup of state.pickups) if (distance(pickup, state) < 30) { state.hp = Math.min(state.maxHp, state.hp + 30); state.force = Math.min(100, state.force + 20); pickup.used = true; state.events.push('heal'); }
 state.pickups = state.pickups.filter(p => !p.used);
 for (const particle of state.particles) { particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.life -= dt; }
 state.particles = state.particles.filter(p => p.life > 0).slice(-150);
 state.enemies = state.enemies.filter(e => !e.dead);
 if (state.status === 'active') {
  if ((chapter.mode === 'assault' || chapter.mode === 'duel') && state.kills >= chapter.count) state.status = 'won';
  if (chapter.mode === 'holdout' && state.time >= 45) state.status = 'won';
  if (chapter.mode === 'sabotage' && state.relays.every(r => r.progress >= 1) && distance(state, state.extraction) < 45) state.status = 'won';
 }
 return state;
}
export function objectiveText(state) {
 const chapter = chapters.find(c => c.id === state.chapterId);
 if (chapter.mode === 'holdout') return `Hold the line · ${Math.max(0, Math.ceil(45 - state.time))}s until extraction`;
 if (chapter.mode === 'sabotage') { const done = state.relays.filter(r => r.progress >= 1).length; return done === 3 ? 'Relays down. Reach the green extraction marker!' : `Relays disabled: ${done}/3 · Stand nearby and hold F / USE`; }
 if (chapter.mode === 'duel') return `Duel · ${chapter.enemy}`;
 return `Hostiles neutralized: ${state.kills}/${chapter.count}`;
}
