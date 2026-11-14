import { clearLine } from '../world/world.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const delta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export function bossIdentity(m) {
  const n = m.enemy.toLowerCase();
  return n.includes('grievous')
    ? 'grievous'
    : n.includes('dooku')
      ? 'dooku'
      : n.includes('maul')
        ? 'maul'
        : n.includes('sidious')
          ? 'sidious'
          : n.includes('anakin')
            ? 'anakin'
            : n.includes('ahsoka')
              ? 'ahsoka'
              : n.includes('vizsla')
                ? 'vizsla'
                : 'enforcer';
}
const patterns = {
  dooku: ['thrust', 'lightning', 'thrust'],
  grievous: ['climb', 'whirl', 'rush'],
  maul: ['spin', 'saber', 'debris', 'rush'],
  sidious: ['lightning', 'rush', 'lightning'],
  anakin: ['rush', 'wave', 'thrust'],
  ahsoka: ['rush', 'spin', 'rush'],
  vizsla: ['barrage', 'climb', 'debris'],
  enforcer: ['thrust', 'whirl'],
};
const descriptions = {
  thrust: 'NARROW THRUST — SIDESTEP',
  lightning: 'LIGHTNING FAN — USE COVER',
  climb: 'WALL CLIMB / LEAP — LEAVE THE MARK',
  whirl: 'FOUR-BLADE WHIRL — KEEP DISTANCE',
  rush: 'COMMITTED CHARGE — DODGE SIDEWAYS',
  spin: 'SPINNING SABER — RETREAT OR GUARD',
  saber: 'RETURNING SABER — WATCH BOTH PASSES',
  debris: 'THROWN SCENERY — LEAVE IMPACT ZONE',
  wave: 'FORCE WAVE — KEEP DISTANCE',
  barrage: 'BLASTER BURST — GUARD OR FIND COVER',
  feint: 'FEINT — WAIT FOR THE COMMITTED THRUST',
  counter: 'MAKASHI COUNTER — BREAK CONTACT',
};
export function stepBoss(s, e, m, dt, { hurt, move }) {
  const identity = bossIdentity(m),
    rage = e.hp / e.maxHp < 0.5 ? 1.18 : 1;
  e.angle = Math.atan2(s.y - e.y, s.x - e.x);
  e.guarding = false;
  e.posture = Math.max(0, (e.posture || 0) - dt * 6);
  e.exposed = Math.max(0, (e.exposed || 0) - dt);
  if (identity === 'maul') {
    e.saberOut = s.bullets.some(
      (b) => b.bossSaber && b.owner === e.id && !b.friendly && b.life > 0
    );
    if (e.saberOut) {
      e.guarding = false;
      move(e, -Math.cos(e.angle) * dt * 60, -Math.sin(e.angle) * dt * 60, s.obstacles, 15);
      return;
    }
  }
  if (identity === 'vizsla') {
    e.fuel = Math.min(100, (e.fuel ?? 100) + dt * 9);
    e.landing = Math.max(0, (e.landing || 0) - dt);
  }
  if (e.stun > 0) {
    e.bossAction = null;
    e.climbing = false;
    e.windup = 0;
    return;
  }
  if (e.rushTime > 0) {
    e.rushTime = Math.max(0, e.rushTime - dt);
    move(e, Math.cos(e.rushAngle) * dt * 540, Math.sin(e.rushAngle) * dt * 540, s.obstacles, 15);
    if (clearLine(e, s, s.obstacles) && dist(e, s) < 48 && !e.rushHit) {
      hurt(s, 24, e.rushAngle + Math.PI, false);
      e.rushHit = true;
    }
    return;
  }
  if (e.bossAction) {
    const a = e.bossAction;
    a.remaining -= dt;
    e.windup = Math.max(0, a.remaining);
    e.windupMax = a.total;
    if (a.type === 'climb' && a.remaining > 0.35) {
      e.climbing = true;
      const wall = e.x < 450 ? 32 : 868;
      move(e, Math.sign(wall - e.x) * dt * 620, 0, s.obstacles, 15);
    }
    if (a.remaining > 0) return;
    e.climbing = false;
    s.events.push(
      a.type === 'lightning'
        ? 'enemy-lightning'
        : ['climb', 'debris'].includes(a.type)
          ? 'explosion'
          : ['thrust', 'counter', 'spin', 'whirl', 'saber'].includes(a.type)
            ? 'enemy-saber'
            : 'dash'
    );
    const range = dist(e, s),
      angle = Math.atan2(s.y - e.y, s.x - e.x);
    if (a.type === 'feint') {
      move(e, -Math.cos(a.angle) * 90, -Math.sin(a.angle) * 90, s.obstacles, 15);
      e.bossAction = {
        type: 'thrust',
        total: 0.65,
        remaining: 0.65,
        angle: e.angle,
        x: s.x,
        y: s.y,
        label: descriptions.thrust,
      };
      e.windup = 0.65;
      return;
    }
    if (['thrust', 'counter'].includes(a.type)) {
      if (clearLine(e, s, s.obstacles) && range < 195 && Math.abs(delta(angle, a.angle)) < 0.35)
        hurt(s, a.type === 'counter' ? 28 : 25, angle + Math.PI, false);
    } else if (['spin', 'whirl', 'wave'].includes(a.type)) {
      if (
        (a.type === 'wave' || clearLine(e, s, s.obstacles)) &&
        range < (a.type === 'wave' ? 175 : 135)
      )
        hurt(s, a.type === 'whirl' ? 30 : 24, angle + Math.PI, a.type === 'wave');
    } else if (a.type === 'rush') {
      e.rushTime = 0.42;
      e.rushAngle = a.angle;
      e.rushHit = false;
    } else if (a.type === 'climb') {
      e.x = a.x;
      e.y = a.y;
      if (identity === 'vizsla') {
        e.fuel = Math.max(0, e.fuel - 45);
        e.landing = 2.5;
        e.exposed = 2.5;
      }
      if (dist(e, s) < 85) hurt(s, 27, 0, true);
    } else if (a.type === 'debris') {
      s.enemyBombs.push({ x: a.x, y: a.y, timer: 0.5, radius: 80, exploded: false });
    } else if (a.type === 'saber') {
      s.bullets.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(a.angle) * 390,
        vy: Math.sin(a.angle) * 390,
        friendly: false,
        life: 2.1,
        damage: 23,
        bossSaber: true,
        owner: e.id,
        age: 0,
      });
    } else {
      for (const spread of a.type === 'lightning' ? [-0.4, -0.2, 0, 0.2, 0.4] : [-0.12, 0, 0.12])
        s.bullets.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(a.angle + spread) * 320,
          vy: Math.sin(a.angle + spread) * 320,
          friendly: false,
          life: 2.5,
          damage: a.type === 'lightning' ? 16 : 12,
          lightning: a.type === 'lightning',
        });
    }
    if (identity === 'sidious' && a.type === 'lightning') {
      s.lightningLanes ??= [];
      s.lightningLanes.push({ x: Math.max(70, Math.min(830, s.x)), warning: 0.95, life: 1.6 });
    }
    e.bossAction = null;
    e.cooldown = identity === 'dooku' ? 1.1 / rage : 0.85 / rage;
    return;
  }
  if (identity === 'dooku' && e.counterClock > 0) {
    e.counterClock = 0;
    e.cooldown = 0;
    e.nextCounter = true;
  }
  if (e.cooldown > 0) {
    e.guarding = identity === 'dooku' && !e.guardBroken && e.cooldown > 0.45;
    if (dist(e, s) > 145)
      move(
        e,
        Math.cos(e.angle) * dt * 105 * rage,
        Math.sin(e.angle) * dt * 105 * rage,
        s.obstacles,
        15
      );
    else if (identity === 'dooku')
      move(
        e,
        Math.cos(e.angle + Math.PI / 2) * dt * 50,
        Math.sin(e.angle + Math.PI / 2) * dt * 50,
        s.obstacles,
        15
      );
    return;
  }
  e.bossCycle = (e.bossCycle || 0) + 1;
  const sequence = patterns[identity],
    type = e.nextCounter
      ? 'counter'
      : identity === 'dooku' && rage > 1 && e.bossCycle % 3 === 0
        ? 'feint'
        : sequence[(e.bossCycle - 1) % sequence.length];
  e.nextCounter = false;
  if (identity === 'vizsla' && type === 'climb' && (e.fuel || 0) < 40) {
    e.cooldown = 1;
    e.landing = 2;
    e.exposed = 2;
    return;
  }
  const total =
    (type === 'counter' ? 0.45 : type === 'climb' ? 1.15 : type === 'lightning' ? 0.95 : 0.8) /
    rage;
  const chosen = type === 'lightning' && s.lightningDisabled ? 'thrust' : type;
  e.bossAction = {
    type: chosen,
    total,
    remaining: total,
    angle: e.angle,
    x: Math.max(65, Math.min(835, s.x)),
    y: Math.max(80, Math.min(480, s.y)),
    label: descriptions[chosen],
  };
  e.windup = total;
  e.windupMax = total;
}
export function drawBossTelegraph(ctx, e, contrast = false) {
  const a = e.bossAction;
  if (!a) return;
  ctx.save();
  ctx.strokeStyle = contrast ? '#fff4a8' : '#f4a17d';
  ctx.fillStyle = contrast ? '#fff4a825' : '#ed815b16';
  ctx.lineWidth = 2;
  ctx.setLineDash(contrast ? [3, 3] : [6, 5]);
  if (['climb', 'debris'].includes(a.type)) {
    ctx.beginPath();
    ctx.arc(a.x, a.y, 85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(a.x - 12, a.y);
    ctx.lineTo(a.x + 12, a.y);
    ctx.moveTo(a.x, a.y - 12);
    ctx.lineTo(a.x, a.y + 12);
    ctx.stroke();
  } else if (['thrust', 'counter', 'rush', 'saber', 'feint'].includes(a.type)) {
    ctx.translate(e.x, e.y);
    ctx.rotate(a.angle);
    ctx.fillRect(20, -22, a.type === 'rush' ? 270 : 180, 44);
    ctx.strokeRect(20, -22, a.type === 'rush' ? 270 : 180, 44);
  } else {
    ctx.beginPath();
    ctx.arc(
      e.x,
      e.y,
      a.type === 'wave' ? 175 : a.type === 'lightning' ? 220 : 135,
      a.type === 'lightning' ? a.angle - 0.5 : 0,
      a.type === 'lightning' ? a.angle + 0.5 : Math.PI * 2
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function stepBossHazards(s, dt, hurt) {
  for (const lane of s.lightningLanes || []) {
    if (lane.warning > 0) lane.warning -= dt;
    else {
      lane.life -= dt;
      if (!s.grounded && lane.life > 0 && Math.abs(s.x - lane.x) < 32) hurt(s, 18, 0, true);
    }
  }
  s.lightningLanes = (s.lightningLanes || []).filter((l) => l.life > 0);
}
export function drawBossHazards(ctx, s) {
  for (const lane of s.lightningLanes || []) {
    ctx.fillStyle = lane.warning > 0 ? '#c9a8ff18' : '#c9a8ff55';
    ctx.strokeStyle = '#d2b7ff';
    ctx.lineWidth = 2;
    ctx.setLineDash(lane.warning > 0 ? [8, 5] : []);
    ctx.fillRect(lane.x - 32, 25, 64, 510);
    ctx.strokeRect(lane.x - 32, 25, 64, 510);
    ctx.setLineDash([]);
  }
}
