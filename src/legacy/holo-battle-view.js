import { drawSquadOrders } from '../combat/tactics.js';
import { drawHero } from './characters/hero-renderer.js';
import { drawEnemyTorso } from './characters/character-art.js';
import { drawScenery } from './world/scenery.js';
import { drawTerrain, drawSpecialistWarnings } from '../combat/battlefield.js';
import { drawSignature } from './characters/hero-abilities.js';
import { drawHeroSystems } from './characters/hero-combat.js';

export function drawHoloBattle(ctx, battle) {
  const { state: s, hero, chapter, width, height } = battle;
  ctx.save();
  ctx.fillStyle = '#102735';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#254656';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  drawScenery(ctx, s, chapter);
  drawTerrain(ctx, s);
  drawSpecialistWarnings(ctx, s);
  for (const wall of s.obstacles) {
    if (wall.dead || wall.hp <= 0) continue;
    ctx.fillStyle = '#0b1823';
    ctx.fillRect(wall.x + 4, wall.y + 7, wall.w, wall.h);
    ctx.fillStyle = '#36586a';
    ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
    ctx.strokeStyle = '#7ba6ba';
    ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
  }
  for (const barrel of s.barrels) {
    if (barrel.dead) continue;
    ctx.fillStyle = barrel.emp ? '#4b92ad' : '#a96a42';
    ctx.fillRect(barrel.x - 12, barrel.y - 15, 24, 30);
    ctx.strokeStyle = '#f3d49b';
    ctx.strokeRect(barrel.x - 12, barrel.y - 15, 24, 30);
  }
  for (const fire of s.fires) {
    ctx.fillStyle = '#eb8c4833';
    ctx.strokeStyle = '#ffbe75';
    ctx.beginPath();
    ctx.arc(fire.x, fire.y, fire.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  for (const bomb of s.enemyBombs) {
    ctx.strokeStyle = '#ffb77b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bomb.x, bomb.y, bomb.radius || 45, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const pickup of s.pickups) {
    ctx.fillStyle = '#8bddb7';
    ctx.fillRect(pickup.x - 10, pickup.y - 3, 20, 6);
    ctx.fillRect(pickup.x - 3, pickup.y - 10, 6, 20);
  }
  drawSquadOrders(ctx, s);
  for (const ally of s.squad) {
    if (ally.hp <= 0) continue;
    ctx.save();
    ctx.translate(ally.x, ally.y);
    ctx.rotate(ally.angle);
    drawEnemyTorso(ctx, ally, { id: 'siege' }, s.time);
    ctx.fillStyle = '#c6ecff';
    ctx.fillRect(12, -3, 22, 6);
    ctx.restore();
    ctx.fillStyle = '#82d4ec';
    ctx.fillRect(ally.x - 16, ally.y - 25, (32 * ally.hp) / ally.maxHp, 3);
  }
  if (s.push > 0) {
    ctx.strokeStyle = '#94eaff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 30 + (1 - s.push / 0.45) * 150, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const enemy of s.enemies) {
    if (enemy.dead) continue;
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    if (enemy.windup > 0) {
      ctx.strokeStyle = '#ffc66d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.rotate(enemy.angle);
    drawEnemyTorso(ctx, enemy, chapter, s.time);
    ctx.fillStyle = enemy.melee ? '#efb8a3' : '#15212c';
    ctx.fillRect(12, -4, enemy.melee ? 32 : 25, 8);
    ctx.restore();
    ctx.fillStyle = '#10212a';
    ctx.fillRect(enemy.x - 21, enemy.y - 33, 42, 5);
    ctx.fillStyle = '#f49483';
    ctx.fillRect(enemy.x - 21, enemy.y - 33, 42 * Math.max(0, enemy.hp / enemy.maxHp), 5);
  }
  drawHero(ctx, s, hero, chapter, { effects: true });
  drawSignature(ctx, s, hero.color);
  drawHeroSystems(ctx, s);
  if (s.saber) {
    ctx.save();
    ctx.translate(s.saber.x, s.saber.y);
    ctx.rotate(s.time * 20);
    ctx.strokeStyle = hero.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();
    ctx.restore();
  }
  for (const grenade of s.grenades) {
    ctx.fillStyle = '#edcc7e';
    ctx.beginPath();
    ctx.arc(grenade.x, grenade.y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const shot of s.bullets) {
    ctx.strokeStyle = shot.friendly ? '#95e6ff' : '#ff9780';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(shot.x, shot.y);
    ctx.lineTo(shot.x - shot.vx * 0.035, shot.y - shot.vy * 0.035);
    ctx.stroke();
  }
  for (const p of s.particles) {
    ctx.globalAlpha = Math.min(1, p.life * 3);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 4, 4);
  }
  ctx.globalAlpha = 1;
  if (battle.aim) {
    ctx.strokeStyle = '#b4e9ff';
    ctx.beginPath();
    ctx.arc(battle.aim.x, battle.aim.y, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The archive HUD is local to this simulation, never the real Story hero's health.
  ctx.fillStyle = '#071522ee';
  ctx.fillRect(12, 10, width - 24, 54);
  ctx.font = '16px system-ui';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b9e4f6';
  ctx.fillText(`HOLO ARCHIVE · ${hero.name} · ${s.kills}/${chapter.count} defenders`, 25, 33);
  ctx.fillStyle = '#8bddb7';
  ctx.fillText(`Health ${Math.ceil(s.hp)} · Energy ${Math.floor(s.force)}`, 25, 54);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8cf91';
  ctx.fillText(`${Math.max(0, Math.ceil(100 - s.time))}s`, width - 27, 35);
  ctx.restore();
}
