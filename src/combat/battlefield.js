import { obstructed, clearLine, navigate, segmentHit } from '../legacy/world/world.js';

export function createTerrain(m, obstacles, objectives = []) {
  if (
    ['flight', 'special', 'minigame', 'duel', 'operation', 'training'].includes(m.mode) ||
    m.setpiece
  )
    return [];
  const kind = ['desert', 'canyon'].includes(m.backdrop)
    ? 'sand'
    : ['jungle', 'village', 'witch'].includes(m.backdrop)
      ? 'grass'
      : ['foundry', 'venator', 'frigate'].includes(m.backdrop)
        ? 'conduit'
        : null;
  if (!kind) return [];
  const points = [
    { x: 450, y: 220 },
    { x: 450, y: 100 },
    { x: 130, y: 280 },
    { x: 770, y: 280 },
    { x: 450, y: 280 },
    { x: 130, y: 330 },
    { x: 760, y: 330 },
  ];
  const point = points.find(
    (p) =>
      !obstructed(p.x, p.y, 70, obstacles) &&
      ![...objectives, ...(m.relayPoints || [])].some((r) => Math.hypot(r.x - p.x, r.y - p.y) < 100)
  );
  return point ? [{ ...point, kind, radius: 65 }] : [];
}
export function stepTerrain(s, dt, hurt, hitEnemy) {
  s.terrainSlow = 1;
  s.terrainCover = false;
  for (const patch of s.terrain || []) {
    const inside = Math.hypot(s.x - patch.x, s.y - patch.y) < patch.radius;
    if (patch.kind === 'sand' && inside && !s.dash) s.terrainSlow = 0.8;
    if (patch.kind === 'grass' && inside) {
      s.terrainCover = s.crouching;
      s.concealed = s.concealed || s.crouching;
    }
    if (patch.kind === 'conduit') {
      patch.phase = s.time % 9;
      patch.warning = patch.phase >= 6 && patch.phase < 7.5;
      patch.active = patch.phase >= 7.5;
      patch.damageClock = Math.max(0, (patch.damageClock || 0) - dt);
      patch.enemyClock = Math.max(0, (patch.enemyClock || 0) - dt);
      if (patch.active && !patch.enemyClock && hitEnemy) {
        for (const enemy of s.enemies)
          if (!enemy.dead && Math.hypot(enemy.x - patch.x, enemy.y - patch.y) < patch.radius)
            hitEnemy(s, enemy, 18, true);
        patch.enemyClock = 0.8;
      }
      if (patch.active && inside && !patch.damageClock) {
        hurt(s, 12, 0, true);
        patch.damageClock = 0.8;
      }
    }
  }
}
export function drawTerrain(c, s) {
  c.save();
  for (const p of s.terrain || []) {
    c.fillStyle =
      p.kind === 'sand'
        ? '#dbb16b24'
        : p.kind === 'grass'
          ? '#55866c35'
          : p.active
            ? '#79dcdf55'
            : '#304e6655';
    c.strokeStyle =
      p.kind === 'conduit'
        ? p.warning
          ? '#ffcf79'
          : p.active
            ? '#b6ffff'
            : '#7293a0'
        : '#a0b28a35';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(p.x, p.y, p.radius, p.radius * 0.65, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    for (let i = 0; i < 15; i++) {
      const x = p.x + (Math.cos(i * 2.4) * p.radius * ((i % 4) + 1)) / 5,
        y = p.y + Math.sin(i * 2.4) * p.radius * 0.5;
      c.beginPath();
      c.moveTo(x - 5, y + 4);
      c.lineTo(
        x + (p.kind === 'grass' ? Math.sin(s.time + i) * 2 : 8),
        y - (p.kind === 'grass' ? 12 : 0)
      );
      c.stroke();
    }
    c.font = '9px monospace';
    c.textAlign = 'center';
    c.fillStyle = p.warning ? '#ffe1a7' : '#abc4c9';
    c.fillText(
      p.kind === 'sand'
        ? 'LOOSE SAND · SLOW'
        : p.kind === 'grass'
          ? 'TALL GRASS · Z TO HIDE'
          : p.warning
            ? 'CONDUIT CHARGING'
            : p.active
              ? 'LIVE CONDUIT'
              : 'POWER CONDUIT',
      p.x,
      p.y + p.radius * 0.65 + 16
    );
  }
  c.restore();
}

export function specialistKind(m, organic, index) {
  if (organic || m.mode === 'duel' || m.enemyPool || m.stealth || m.mode === 'training')
    return null;
  return { 2: 'spider', 5: 'mortar', 8: 'magnaguard' }[index % 11] || null;
}
export function stepSpecialist(s, e, dt, api) {
  if (!['spider', 'mortar', 'magnaguard'].includes(e.kind)) return false;
  if (e.kind === 'magnaguard') {
    if (e.guardBroken || e.stun) {
      e.counterReady = false;
      return false;
    }
    e.guarding = !e.windup && s.time % 4 < 1.8;
    e.counterReady = e.guarding;
    return false;
  }
  e.beamTime = Math.max(0, (e.beamTime || 0) - dt);
  if (s.truceUntil > s.time || s.concealed || e.stun) {
    e.windup = 0;
    return true;
  }
  const range = Math.hypot(s.x - e.x, s.y - e.y);
  e.angle = e.windup ? e.lockedAngle : Math.atan2(s.y - e.y, s.x - e.x);
  if (range > 330 && !e.windup) navigate(e, s, s, dt, 55, api.move, 17);
  if (
    !e.windup &&
    e.cooldown <= 0 &&
    range < 550 &&
    clearLine(e, s, s.obstacles) &&
    api.canStartAttack(s, e)
  ) {
    e.windup = e.kind === 'spider' ? 1.4 : 1.8;
    e.windupMax = e.windup;
    e.lockedAngle = e.angle;
    e.aimPoint = { x: s.x, y: s.y };
  }
  if (e.windup > 0) {
    e.windup -= dt;
    if (e.windup <= 0) {
      e.windup = 0;
      e.cooldown = e.kind === 'spider' ? 3.8 : 5;
      if (e.kind === 'spider') {
        e.beamTime = 0.22;
        const dx = s.x - e.x,
          dy = s.y - e.y,
          along = dx * Math.cos(e.lockedAngle) + dy * Math.sin(e.lockedAngle),
          across = Math.abs(dx * Math.sin(e.lockedAngle) - dy * Math.cos(e.lockedAngle));
        if (along > 0 && along < 550 && across < 19 && clearLine(e, s, s.obstacles))
          api.hurt(s, 18, Math.atan2(e.y - s.y, e.x - s.x));
      } else
        for (const [i, offset] of [-70, 0, 70].entries())
          s.enemyBombs.push({
            x: Math.max(35, Math.min(865, e.aimPoint.x + offset)),
            y: Math.max(35, Math.min(525, e.aimPoint.y)),
            timer: 1.3 + i * 0.35,
            radius: 48,
            exploded: false,
          });
    }
  }
  return true;
}
export function drawSpecialistWarnings(c, s) {
  c.save();
  for (const e of s.enemies) {
    if (e.dead) continue;
    if (e.kind === 'spider' && (e.windup || e.beamTime)) {
      c.strokeStyle = e.beamTime ? '#ffc5a4' : '#f2bc8877';
      c.lineWidth = e.beamTime ? 7 : 2;
      c.setLineDash(e.beamTime ? [] : [7, 7]);
      c.beginPath();
      c.moveTo(e.x, e.y);
      const ray = {
        x: e.x + Math.cos(e.lockedAngle) * 550,
        y: e.y + Math.sin(e.lockedAngle) * 550,
      };
      const end = segmentHit(e, ray, s.obstacles, 2) || ray;
      c.lineTo(end.x, end.y);
      c.stroke();
      c.setLineDash([]);
    }
    if (e.kind === 'mortar' && e.windup && e.aimPoint) {
      c.strokeStyle = '#f0c383';
      c.setLineDash([5, 5]);
      c.beginPath();
      c.ellipse(e.aimPoint.x, e.aimPoint.y, 120, 48, 0, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
    }
  }
  c.restore();
}
