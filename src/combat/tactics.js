import { navigate } from '../legacy/world/world.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const squadCommands = ['advance', 'defend', 'focus', 'suppress', 'regroup', 'flank'];
export function updateSquad(s, input, dt, { move, lineBlocked }) {
  if (s.heroId !== 'rex') return;
  if (input.command) {
    const orders = squadCommands;
    s.squadOrder =
      input.command === 'cycle'
        ? orders[(orders.indexOf(s.squadOrder) + 1) % orders.length]
        : input.command;
    s.squadAnchor = { x: s.x, y: s.y };
    s.focusPoint = input.aim
      ? { ...input.aim }
      : { x: s.x + Math.cos(s.angle) * 200, y: s.y + Math.sin(s.angle) * 200 };
    s.events.push('squad-order');
  }
  const active = s.squadTime > 0 || s.veteranSupport;
  if (!active) {
    s.squad = [];
    return;
  }
  for (const unit of s.squad) {
    if (unit.hp <= 0) continue;
    unit.invulnerable = Math.max(0, unit.invulnerable - dt);
    unit.cooldown = Math.max(0, unit.cooldown - dt);
    const targets = s.enemies.filter((e) => !e.dead);
    const focus = ['focus', 'suppress', 'flank'].includes(s.squadOrder) ? s.focusPoint || s : s;
    const target = targets.sort((a, b) => dist(a, focus) - dist(b, focus))[0];
    if (
      target &&
      s.squadOrder === 'suppress' &&
      !lineBlocked(unit, target, s.obstacles) &&
      dist(unit, target) < 480
    ) {
      target.suppressed = 0.3;
    }
    const angle = target ? Math.atan2(target.y - s.y, target.x - s.x) : s.angle;
    const anchor =
      s.squadOrder === 'flank' && target
        ? {
            x: target.x - Math.sin(angle) * 125 * (unit.side || 1),
            y: target.y + Math.cos(angle) * 125 * (unit.side || 1),
          }
        : s.squadOrder === 'defend'
          ? s.squadAnchor || s
          : s.squadOrder === 'advance' && target
            ? {
                x: target.x - Math.cos(Math.atan2(target.y - s.y, target.x - s.x)) * 150,
                y: target.y - Math.sin(Math.atan2(target.y - s.y, target.x - s.x)) * 150,
              }
            : s;
    const desired = { x: anchor.x + (unit.side || 1) * 42, y: anchor.y + 30 },
      a = Math.atan2(desired.y - unit.y, desired.x - unit.x);
    unit.destination = desired;
    if (dist(unit, desired) > 12) navigate(unit, desired, s, dt, 185, move, 12);
    if (target) {
      unit.angle = Math.atan2(target.y - unit.y, target.x - unit.x);
      if (dist(target, unit) < 480 && !lineBlocked(unit, target, s.obstacles) && !unit.cooldown) {
        s.bullets.push({
          x: unit.x,
          y: unit.y,
          vx: Math.cos(unit.angle) * 560,
          vy: Math.sin(unit.angle) * 560,
          friendly: true,
          life: 1.2,
          damage: s.squadDamage || 18,
          color: '#9bcfff',
        });
        unit.cooldown = s.squadOrder === 'focus' ? 0.55 : 0.8;
      }
    }
  }
}
export function callSquad(s, names = []) {
  s.squad = (names.length ? names : ['Trooper One', 'Trooper Two']).slice(0, 3).map((name, i) => ({
    name,
    x: s.x + (i % 2 ? -1 : 1) * 35,
    y: s.y + 30,
    hp: 90,
    maxHp: 90,
    invulnerable: 0.5,
    cooldown: 0.2,
    side: i % 2 ? -1 : 1,
    angle: s.angle,
  }));
}
export function enemyTactics(s, e, target, dt, { move, lineBlocked }) {
  if (e.kind === 'commander') {
    e.commandClock = Math.max(0, (e.commandClock ?? 3) - dt);
    if (!e.commandClock) {
      s.spawnClock = Math.min(s.spawnClock, 0.15);
      e.commandClock = 5;
      s.events.push('reinforcement-order');
    }
  }
  if (e.melee || e.windup) return false;
  if (e.tacticWarn > 0) return true;
  if (e.teamRole === 'flank' && e.flankPoint) {
    navigate(e, e.flankPoint, s, dt, 110, move, 15);
    if (dist(e, e.flankPoint) < 30) e.teamRole = null;
    return true;
  }
  if (e.protectee && !e.guardBroken) {
    const a = Math.atan2(target.y - e.protectee.y, target.x - e.protectee.x),
      point = { x: e.protectee.x + Math.cos(a) * 60, y: e.protectee.y + Math.sin(a) * 60 };
    if (dist(e, point) > 15) navigate(e, point, s, dt, 90, move, 15);
    e.guarding = true;
    return true;
  }
  if (e.kind === 'commando') {
    const a = Math.atan2(e.y - target.y, e.x - target.x) + dt * (e.id % 2 ? 1 : -1) * 1.5;
    const p = { x: target.x + Math.cos(a) * 190, y: target.y + Math.sin(a) * 190 };
    const heading = Math.atan2(p.y - e.y, p.x - e.x);
    move(e, Math.cos(heading) * dt * 95, Math.sin(heading) * dt * 95, s.obstacles, 15);
    return;
  }
  e.coverClock = Math.max(0, (e.coverClock || 0) - dt);
  if (!e.coverClock && (e.kind === 'sniper' || e.hp / e.maxHp < 0.6)) {
    const points = s.obstacles.flatMap((r) => [
      { x: r.x - 23, y: r.y - 23 },
      { x: r.x + r.w + 23, y: r.y - 23 },
      { x: r.x - 23, y: r.y + r.h + 23 },
      { x: r.x + r.w + 23, y: r.y + r.h + 23 },
    ]);
    e.coverPoint = points
      .filter((p) => dist(p, target) > 130 && !lineBlocked(p, target, s.obstacles))
      .sort((a, b) => dist(a, e) - dist(b, e))[0];
    e.coverClock = 3;
  }
  if (e.coverPoint && dist(e, e.coverPoint) > 18) {
    const a = Math.atan2(e.coverPoint.y - e.y, e.coverPoint.x - e.x);
    navigate(e, e.coverPoint, s, dt, 100, move, 15);
  } else if (lineBlocked(e, target, s.obstacles)) {
    const a = e.angle + (e.id % 2 ? Math.PI / 2 : -Math.PI / 2);
    move(e, Math.cos(a) * dt * 95, Math.sin(a) * dt * 95, s.obstacles, 15);
  }
}

// Readable team plans; never adds enemies to finite encounters.
export function stepEnemyTeam(s, dt) {
  const alive = s.enemies.filter((e) => !e.dead && !e.boss);
  for (const e of alive) {
    e.protector = null;
    e.tacticWarn = Math.max(0, (e.tacticWarn || 0) - dt);
    e.tacticLife = Math.max(0, (e.tacticLife || 0) - dt);
    if (!e.tacticLife && e.teamRole === 'flank') e.teamRole = null;
  }
  for (const shield of alive.filter((e) => ['heavy', 'droideka'].includes(e.kind))) {
    const support = alive
      .filter(
        (e) =>
          e !== shield &&
          ['sniper', 'repair', 'commander'].includes(e.kind) &&
          dist(e, shield) < 180
      )
      .sort((a, b) => dist(a, shield) - dist(b, shield))[0];
    shield.protectee = support || null;
    if (support) support.protector = shield;
  }
  const leader = alive.find((e) => e.kind === 'commander');
  if (!leader) {
    for (const e of alive) if (e.teamRole === 'flank') e.teamRole = null;
    return;
  }
  s.teamClock = Math.max(0, (s.teamClock ?? 5) - dt);
  if (s.teamClock > 0) return;
  s.teamClock = 9;
  for (const [i, e] of alive
    .filter((e) => e !== leader && !e.melee && !e.protectee)
    .slice(0, s.difficultyId === 'story' ? 1 : 2)
    .entries()) {
    const a = s.angle + (i ? -1 : 1) * 1.65;
    e.teamRole = 'flank';
    e.tacticWarn = 1.2;
    e.tacticLife = 7;
    e.flankPoint = {
      x: Math.max(70, Math.min(830, s.x + Math.cos(a) * 190)),
      y: Math.max(75, Math.min(485, s.y + Math.sin(a) * 190)),
    };
    e.windup = 0;
  }
}
export function canStartAttack(s, e) {
  const cap =
    s.difficultyId === 'story' ? 1 : ['master', 'nightmare'].includes(s.difficultyId) ? 3 : 2;
  return (
    !e.tacticWarn &&
    s.enemies.filter((u) => u !== e && !u.dead && !u.boss && u.windup > 0).length < cap
  );
}
export function drawSquadOrders(c, s) {
  if (s.heroId !== 'rex' || !s.squad?.length) return;
  c.save();
  c.strokeStyle = '#92e6fc';
  c.lineWidth = 1.5;
  for (const unit of s.squad) {
    const goal = unit.destination;
    if (unit.hp <= 0 || !goal || dist(unit, goal) < 14) continue;
    c.setLineDash([4, 6]);
    c.beginPath();
    c.moveTo(unit.x, unit.y);
    c.lineTo(goal.x, goal.y);
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    c.arc(goal.x, goal.y, 7, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}
export function drawTeamTactics(c, s) {
  drawSquadOrders(c, s);
  c.save();
  for (const e of s.enemies) {
    if (e.dead) continue;
    if (e.protector?.guarding && e.protector.guardBroken <= 0) {
      c.strokeStyle = '#8bbfe566';
      c.setLineDash([4, 6]);
      c.beginPath();
      c.moveTo(e.x, e.y);
      c.lineTo(e.protector.x, e.protector.y);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#bbd9ec';
      c.font = '7px monospace';
      c.fillText('SCREENED', e.x - 20, e.y - 37);
    }
    if (e.tacticWarn > 0) {
      c.strokeStyle = '#e8c38b99';
      c.setLineDash([5, 5]);
      c.beginPath();
      c.moveTo(e.x, e.y);
      c.lineTo(e.flankPoint.x, e.flankPoint.y);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#e8c38b';
      c.font = '8px monospace';
      c.fillText('FLANK ORDER', e.x - 25, e.y - 40);
    }
  }
  c.restore();
}
