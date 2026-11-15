import { isInteraction } from '../input/interactions.js';
import { clearLine, rebuildWorld } from '../legacy/world/world.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const turn = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export function stepField(s, input, dt, { hurt }) {
  const use = !!input.interact && s.mountedTurret === null;
  for (const door of s.doors) {
    if (!door.open && use && isInteraction(s, 'door', door)) {
      door.progress = Math.min(1, door.progress + dt);
      if (door.progress >= 1) {
        door.open = true;
        rebuildWorld(s);
        s.events.push('decode');
      }
    }
  }
  if (use && !s.useHeld) {
    const station = s.medStations.find((p) => !p.used && isInteraction(s, 'medical', p));
    if (station && s.hp < s.maxHp) {
      station.used = true;
      s.hp = Math.min(s.maxHp, s.hp + 50);
      s.events.push('heal');
    }
    const cache = s.intelCaches.find((p) => !p.collected && isInteraction(s, 'intel', p));
    if (cache) {
      cache.collected = true;
      s.intelFound = (s.intelFound || 0) + 1;
      s.scanTime = 15;
      s.events.push('decode');
    }
    const terminal = s.terminals.find((p) => !p.used && isInteraction(s, 'lights', p));
    if (terminal) {
      terminal.used = true;
      s.lightsOff = true;
      s.events.push('decode');
    }
  }
  for (const bomb of s.sideBombs) {
    if (bomb.done || bomb.exploded) continue;
    bomb.timer -= dt;
    if (use && isInteraction(s, 'bomb', bomb)) {
      bomb.progress = Math.min(1, bomb.progress + dt);
      if (bomb.progress >= 1) {
        bomb.done = true;
        s.events.push('decode');
      }
    }
    if (bomb.timer <= 0 && !bomb.done) {
      bomb.exploded = true;
      s.events.push('explosion');
      if (dist(s, bomb) < 95) hurt(s, 25, Math.atan2(bomb.y - s.y, bomb.x - s.x), true);
      s.fires.push({ x: bomb.x, y: bomb.y, radius: 60, life: 6 });
    }
  }
  if (s.sideBombs.length && s.sideBombs.every((b) => b.done) && !s.sideJobReward) {
    s.sideJobReward = true;
    s.force = Math.min(100, s.force + 30);
    s.pickups.push({ x: s.x + 20, y: s.y });
    s.events.push('decode');
  }
  for (const camera of s.cameras) {
    if (camera.hp <= 0) {
      camera.active = false;
      continue;
    }
    camera.angle = Math.PI + Math.sin(s.time * 0.7) * 0.8;
    const a = Math.atan2(s.y - camera.y, s.x - camera.x);
    if (
      !s.lightsOff &&
      dist(s, camera) < 260 &&
      Math.abs(turn(a, camera.angle)) < 0.45 &&
      clearLine(s, camera, s.obstacles)
    ) {
      s.suspicion = Math.min(1, s.suspicion + dt * 0.8);
      if (s.suspicion >= 1) {
        s.alarm = true;
        s.events.push('alarm');
      }
    }
  }
  for (const fire of s.fires) {
    fire.life -= dt;
    if (fire.life > 0 && dist(s, fire) < fire.radius)
      hurt(s, 10, Math.atan2(fire.y - s.y, fire.x - s.x), true);
  }
  s.fires = s.fires.filter((f) => f.life > 0);
  s.scanTime = Math.max(0, (s.scanTime || 0) - dt);
}
export function drawField(ctx, s) {
  for (const d of s.doors) {
    ctx.fillStyle = d.open ? '#79c6b529' : '#6c91a4';
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.strokeStyle = '#c1e0e7';
    ctx.strokeRect(d.x, d.y, d.w, d.h);
    label(ctx, d.open ? 'OPEN' : 'HOLD F / DOOR', d.x + d.w / 2, d.y - 10);
  }
  for (const p of s.medStations) {
    if (p.used) continue;
    ctx.fillStyle = '#79d3b6';
    ctx.fillRect(p.x - 12, p.y - 4, 24, 8);
    ctx.fillRect(p.x - 4, p.y - 12, 8, 24);
    label(ctx, 'F / MEDICAL', p.x, p.y + 30);
  }
  for (const p of s.intelCaches) {
    if (p.collected) continue;
    ctx.strokeStyle = '#d5bc83';
    ctx.strokeRect(p.x - 9, p.y - 12, 18, 24);
    label(ctx, 'F / INTEL', p.x, p.y + 30);
  }
  for (const t of s.terminals) {
    ctx.fillStyle = t.used ? '#3b5a5d' : '#92c9e6';
    ctx.fillRect(t.x - 12, t.y - 8, 24, 16);
    label(ctx, t.used ? 'LIGHTS OFF' : 'F / LIGHTS', t.x, t.y + 28);
  }
  for (const c of s.cameras) {
    if (!c.active) continue;
    ctx.fillStyle = '#e8af86';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
    ctx.fill();
    if (!s.lightsOff) {
      ctx.fillStyle = '#e8af8612';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.arc(c.x, c.y, 260, c.angle - 0.45, c.angle + 0.45);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (const b of s.sideBombs) {
    if (b.exploded) continue;
    ctx.fillStyle = b.done ? '#78c4ae' : '#edaa79';
    ctx.fillRect(b.x - 9, b.y - 9, 18, 18);
    label(ctx, b.done ? 'DISARMED' : 'HOLD F / ' + Math.ceil(b.timer) + 's', b.x, b.y + 27);
  }
  for (const f of s.fires) {
    ctx.fillStyle = '#ed8a4929';
    ctx.strokeStyle = '#ffc17888';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = '#ffc67866';
      ctx.fillRect(
        f.x + Math.sin(i * 7 + s.time * 3) * f.radius * 0.7,
        f.y + Math.cos(i * 5) * f.radius * 0.6 - ((s.time * 30 + i * 9) % 25),
        3,
        8
      );
    }
  }
  if (s.lightsOff) {
    ctx.fillStyle = '#030b192d';
    ctx.fillRect(0, 0, 900, 560);
  }
}
function label(ctx, text, x, y) {
  ctx.fillStyle = '#aec7d8';
  ctx.font = '7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}
export function drawHolomap(ctx, s) {
  ctx.save();
  ctx.fillStyle = '#07131df5';
  ctx.fillRect(180, 90, 540, 365);
  ctx.strokeStyle = '#b7d5e9';
  ctx.strokeRect(180, 90, 540, 365);
  ctx.translate(195, 110);
  ctx.scale(0.56, 0.56);
  ctx.fillStyle = '#283e50';
  for (const r of s.obstacles) ctx.fillRect(r.x, r.y, r.w, r.h);
  dot(ctx, s, '#f1d09a', 9);
  for (const e of s.enemies) if (!e.dead) dot(ctx, e, e.boss ? '#f6be87' : '#f09595', 6);
  for (const r of s.relays) dot(ctx, r, r.progress >= 1 ? '#8ed1b2' : '#aed9ee', 8);
  dot(ctx, s.extraction, '#9cddbb', 8);
  for (const c of s.intelCaches) if (!c.collected) dot(ctx, c, '#d6ba83', 5);
  ctx.restore();
  ctx.fillStyle = '#d9e8ef';
  ctx.font = '12px monospace';
  ctx.fillText('HOLOMAP / M TO CLOSE — THE BATTLE CONTINUES', 200, 440);
}
function dot(ctx, p, color, r) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
}
