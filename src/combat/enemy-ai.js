import { getDifficulty } from '../story/campaign.js';
import { stepEnemyTeam, enemyTactics, canStartAttack } from './tactics.js';
import { stepSpecialist } from './battlefield.js';
import { stepBossArena } from '../legacy/boss-arenas.js';
import { stepBoss } from '../legacy/bosses.js';
import { stealthStep } from './stealth.js';
import { navigate } from '../legacy/world/world.js';
import { distance, move, lineBlocked } from '../modes/arena/arena-geometry.js';

export function stepEnemies(state, chapter, dt, { damagePlayer, hurtAlly, sparks, random }) {
  const difficulty = getDifficulty(state.difficultyId);
  stepEnemyTeam(state, dt);
  for (const enemy of state.enemies) {
    if (enemy.dead || enemy.kind === 'dummy') continue;
    if (state.truceUntil > state.time || (state.concealed && distance(enemy, state) > 100)) {
      enemy.windup = 0;
      enemy.cooldown = Math.max(enemy.cooldown, 0.3);
    }
    if (stealthStep(state, enemy, chapter, dt, move)) continue;
    enemy.suppressed = Math.max(0, (enemy.suppressed || 0) - dt);
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.cooldown -= dt * (enemy.suppressed > 0 ? 0.3 : 1);
    enemy.guardBroken = Math.max(0, (enemy.guardBroken || 0) - dt);
    enemy.stun = Math.max(0, (enemy.stun || 0) - dt);
    enemy.phase = enemy.boss && enemy.hp < enemy.maxHp * 0.5 ? 2 : 1;
    enemy.guarding =
      (enemy.boss || ['heavy', 'droideka', 'magnaguard'].includes(enemy.kind)) &&
      !enemy.guardBroken &&
      Math.floor(state.time / 2.5) % 3 === 1;
    if (enemy.kind === 'droideka' && !enemy.guardBroken) enemy.guarding = true;
    enemy.breakRecovery = Math.max(0, (enemy.breakRecovery || 0) - dt);
    enemy.staggerRecovery = Math.max(0, (enemy.staggerRecovery || 0) - dt);
    enemy.jetpackCooldown = Math.max(0, enemy.jetpackCooldown - dt);
    if (enemy.boss) {
      stepBossArena(state, enemy, chapter, dt);
      stepBoss(state, enemy, chapter, dt, { hurt: damagePlayer, move });
      continue;
    }
    if (enemy.stun > 0) {
      enemy.repairTarget = null;
      enemy.windup = 0;
      continue;
    }
    if (stepSpecialist(state, enemy, dt, { move, hurt: damagePlayer, canStartAttack })) continue;
    if (enemy.kind === 'repair') {
      enemy.repairClock = Math.max(0, enemy.repairClock - dt);
      enemy.repairTarget = null;
      const patient = state.enemies
        .filter(
          (e) =>
            !e.dead &&
            e !== enemy &&
            !e.boss &&
            e.hp < e.maxHp &&
            distance(e, enemy) < 220 &&
            !lineBlocked(enemy, e, state.obstacles)
        )
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (patient) {
        enemy.repairTarget = { x: patient.x, y: patient.y };
        if (!enemy.repairClock) {
          patient.hp = Math.min(patient.maxHp, patient.hp + 12);
          enemy.repairClock = 1.8;
          state.events.push('enemy-repair');
        }
      }
    }
    if (enemy.kind === 'commando' && !enemy.jetpackCooldown && !enemy.windup) {
      move(
        enemy,
        Math.cos(enemy.angle + Math.PI / 2) * 75,
        Math.sin(enemy.angle + Math.PI / 2) * 75,
        state.obstacles,
        15
      );
      enemy.jetpackCooldown = 3.5;
    }
    const vulnerable = [
      ...state.decoys,
      ...state.squad.filter((a) => a.hp > 0),
      ...state.allies.filter((a) => a.hp > 0 && !a.safe),
      ...(state.beacon && state.beacon.hp > 0 ? [state.beacon] : []),
    ].sort((a, b) => distance(enemy, a) - distance(enemy, b))[0];
    const target =
      !enemy.boss && vulnerable && distance(enemy, vulnerable) < distance(enemy, state) + 60
        ? vulnerable
        : state;
    enemy.angle = Math.atan2(target.y - enemy.y, target.x - enemy.x);
    const tacticalMovement = enemyTactics(state, enemy, target, dt, { move, lineBlocked });
    const range = distance(enemy, target),
      targetRange = enemy.melee ? 55 : enemy.kind === 'sniper' ? 380 : 230;
    if (
      !tacticalMovement &&
      range > targetRange &&
      !enemy.windup &&
      !(
        enemy.coverPoint &&
        distance(enemy, enemy.coverPoint) < 24 &&
        !lineBlocked(enemy, target, state.obstacles)
      )
    )
      navigate(
        enemy,
        target,
        state,
        dt,
        (enemy.kind === 'jetpack' ? 145 : enemy.kind === 'droideka' ? 55 : 80) *
          difficulty.enemySpeed,
        move,
        15
      );
    if (enemy.kind === 'jetpack' && enemy.jetpackCooldown === 0) {
      move(
        enemy,
        Math.cos(enemy.angle + Math.PI / 2) * 120,
        Math.sin(enemy.angle + Math.PI / 2) * 120,
        state.obstacles,
        15
      );
      enemy.jetpackCooldown = 3;
      enemy.jetTrail = 0.25;
    }
    enemy.jetTrail = Math.max(0, (enemy.jetTrail || 0) - dt);
    if (
      !(state.truceUntil > state.time) &&
      !(state.concealed && distance(enemy, state) > 100) &&
      canStartAttack(state, enemy) &&
      enemy.cooldown <= 0 &&
      enemy.windup === 0 &&
      (enemy.melee || range < 650 * (state.visibility || 1))
    ) {
      enemy.windup =
        (enemy.melee
          ? 0.6
          : enemy.kind === 'sniper'
            ? 1.1
            : enemy.kind === 'commando'
              ? 0.7
              : enemy.kind === 'disruptor'
                ? 0.8
                : 0.45) * Math.max(0.8, difficulty.pressure);
      enemy.windupMax = enemy.windup;
      enemy.lockedAngle = enemy.angle;
    }
    if (enemy.kind === 'sniper' && enemy.windup > 0) enemy.angle = enemy.lockedAngle;
    if (enemy.windup > 0) {
      enemy.windup -= dt;
      if (enemy.windup <= 0) {
        enemy.windup = 0;
        enemy.cooldown = enemy.boss ? (enemy.phase === 2 ? 0.8 : 1.15) : 1.4 + random(state) * 0.7;
        if (enemy.boss && enemy.phase === 2 && !['ahsoka', 'dooku-hand'].includes(chapter.id)) {
          // Dooku unleashes lightning; the Mandalorian challenger fires a wrist-blaster spread.
          for (const spread of [-0.3, 0, 0.3])
            state.bullets.push({
              x: enemy.x,
              y: enemy.y,
              vx: Math.cos(enemy.angle + spread) * 275,
              vy: Math.sin(enemy.angle + spread) * 275,
              life: 3,
              friendly: false,
              lightning: chapter.id === 'dooku' || chapter.id === 'plagueis-throne',
            });
        }
        if (!enemy.melee && enemy.kind !== 'grenadier') state.events.push('enemy-shot');
        enemy.cooldown *=
          difficulty.pressure *
          (state.enemies.some((e) => !e.dead && e.kind === 'commander' && distance(e, enemy) < 260)
            ? 0.75
            : 1);
        if (enemy.kind === 'commando') {
          for (const spread of [-0.09, 0, 0.09])
            state.bullets.push({
              x: enemy.x,
              y: enemy.y,
              vx: Math.cos(enemy.angle + spread) * 310,
              vy: Math.sin(enemy.angle + spread) * 310,
              life: 3,
              friendly: false,
              damage: 7,
            });
          enemy.cooldown = 2.2 * difficulty.pressure;
        } else if (enemy.kind === 'grenadier') {
          state.enemyBombs.push({
            x: target.x,
            y: target.y,
            timer: 1.35,
            radius: 65,
            exploded: false,
          });
          enemy.cooldown = 3 * difficulty.pressure;
        } else if (enemy.melee) {
          if (
            !lineBlocked(enemy, target, state.obstacles) &&
            distance(enemy, target) < (enemy.boss ? 115 : 80)
          ) {
            if (target === state)
              damagePlayer(
                state,
                enemy.boss ? 23 : 13,
                Math.atan2(enemy.y - state.y, enemy.x - state.x)
              );
            else hurtAlly(state, target, 13);
          }
          sparks(
            state,
            enemy.x + Math.cos(enemy.angle) * 40,
            enemy.y + Math.sin(enemy.angle) * 40,
            '#ff7979',
            4
          );
        } else
          state.bullets.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(enemy.angle) * (enemy.kind === 'sniper' ? 460 : 235),
            vy: Math.sin(enemy.angle) * (enemy.kind === 'sniper' ? 460 : 235),
            life: 4,
            friendly: false,
            ion: enemy.kind === 'disruptor',
            damage: enemy.kind === 'disruptor' ? 8 : enemy.kind === 'sniper' ? 22 : 12,
          });
        if (enemy.kind === 'droideka')
          state.bullets.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(enemy.angle + 0.09) * 235,
            vy: Math.sin(enemy.angle + 0.09) * 235,
            life: 4,
            friendly: false,
            damage: 11,
          });
      }
    }
  }
}
