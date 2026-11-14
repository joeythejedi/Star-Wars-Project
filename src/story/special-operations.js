import { createArena } from '../legacy/arena.js';
import { getMission, getDifficulty, missionDeadline } from './campaign.js';
import { stepDeployment, deploymentDeadline } from './strategy.js';
import { stepFleet, stepOverwatch, stepBoard } from '../combat/special-tactics.js';
export { specialControls } from '../legacy/special-content.js';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function createSpecial(...args) {
  const s = createArena(...args),
    m = getMission(s.chapterId);
  Object.assign(s, {
    kind: 'special',
    game: m.game,
    hp: 100,
    maxHp: 100,
    force: 100,
    cursor: { x: 450, y: 280 },
    previous: {},
    feedback: 'Read the mission controls before deploying.',
    feedbackTime: 0,
  });
  if (s.game === 'lander')
    Object.assign(s, {
      x: 130,
      y: 80,
      vx: 0,
      vy: 0,
      fuel: 100,
      gear: false,
      pad: 0,
      landed: 0,
      pads: [
        { x: 720, y: 475 },
        { x: 210, y: 440 },
        { x: 480, y: 465 },
      ],
      landingCooldown: 0,
      throttle: 0,
      braking: false,
    });
  if (s.game === 'fleet')
    Object.assign(s, {
      hp: 230,
      maxHp: 230,
      selected: 0,
      ships: [0, 1, 2].map((id) => ({
        id,
        x: 140 + id * 65,
        y: 220 + id * 70,
        hp: 120,
        maxHp: 120,
        cooldown: 0,
      })),
      hostiles: [
        { id: 0, x: 760, y: 100, hp: 240, maxHp: 240, relay: true, cooldown: 3 },
        ...Array.from({ length: 3 }, (_, i) => ({
          id: i + 1,
          x: 690 + i * 35,
          y: 220 + i * 90,
          hp: 85,
          maxHp: 85,
          cooldown: 2,
        })),
      ],
      transport: { x: 70, y: 360, hp: 230, maxHp: 230 },
      fleetClock: 10,
      serial: 4,
      tracers: [],
    });
  if (s.game === 'overwatch')
    Object.assign(s, {
      ammo: 5,
      reload: 0,
      shotCooldown: 0,
      scope: 0,
      targets: [],
      evacuees: [
        { x: 60, y: 325 },
        { x: 170, y: 350 },
        { x: 300, y: 320 },
      ],
      targetClock: 1,
      serial: 0,
      reticle: { x: 450, y: 280 },
      shotFlash: 0,
      recoil: 0,
      impacts: [],
      sight: { x: 450, y: 280 },
      emptyClock: 0,
    });
  if (s.game === 'recon')
    Object.assign(s, {
      signals: Array.from({ length: 9 }, (_, i) => ({
        x: 170 + (i % 3) * 280,
        y: 135 + Math.floor(i / 3) * 145,
        frequency: [47, 18, 89, 72, 53, 24, 92, 35, 44][i],
        scan: 0,
        uploaded: false,
      })),
      heat: 0,
      trace: 0,
      uploads: 0,
      pulses: 2,
      reveal: 0,
      scanHeld: false,
    });
  if (s.game === 'holotactics')
    Object.assign(s, {
      hp: 9,
      maxHp: 9,
      col: 0,
      row: 2,
      selected: 0,
      turn: 1,
      repairs: 2,
      pieces: pieces(0),
      opponents: pieces(4),
      rocks: [
        { col: 2, row: 1 },
        { col: 2, row: 3 },
      ],
    });
  return s;
}
function pieces(col) {
  return [
    { id: 0, col, row: 1, name: 'Sentinel', hp: 4, maxHp: 4, move: 1, range: 1, damage: 1 },
    { id: 1, col, row: 2, name: 'Striker', hp: 3, maxHp: 3, move: 2, range: 1, damage: 2 },
    { id: 2, col, row: 3, name: 'Scout', hp: 2, maxHp: 2, move: 2, range: 2, damage: 1 },
  ];
}
export function damage(s, amount) {
  s.hp = Math.max(0, s.hp - amount);
  s.stats.damageTaken += amount;
  s.events.push('hit');
  if (!s.hp) {
    s.status = 'lost';
    s.failureReason = 'objective';
  }
}
export function say(s, text) {
  s.feedback = text;
  s.feedbackTime = 3;
}
export function stepSpecial(s, input, elapsed) {
  if (s.status !== 'active') return s;
  const dt = clamp(elapsed, 0, 0.05),
    m = getMission(s.chapterId),
    rules = getDifficulty(s.difficultyId);
  s.events = [];
  s.time += dt;
  s.feedbackTime = Math.max(0, s.feedbackTime - dt);
  stepDeployment(s, dt);
  if (s.time >= deploymentDeadline(missionDeadline(m, s.difficultyId), m, s.deadlineScale || 1)) {
    s.status = 'lost';
    s.failureReason = 'deadline';
    return s;
  }
  const press = (key) => input[key] && !s.previous[key];
  s.pointerMoved = !!input.aim && (input.aim.x !== s.lastAimX || input.aim.y !== s.lastAimY);
  if (s.pointerMoved) {
    s.cursor.x = clamp(input.aim.x, 25, 875);
    s.cursor.y = clamp(input.aim.y, 75, 500);
  } else {
    s.cursor.x = clamp(s.cursor.x + (input.x || 0) * dt * 290, 25, 875);
    s.cursor.y = clamp(s.cursor.y + (input.y || 0) * dt * 290, 75, 500);
  }
  if (input.aim) {
    s.lastAimX = input.aim.x;
    s.lastAimY = input.aim.y;
  }
  if (s.game === 'lander') stepLander(s, input, dt, press, rules);
  else if (s.game === 'fleet') stepFleet(s, input, dt, press, rules);
  else if (s.game === 'overwatch') stepOverwatch(s, input, dt, press, rules);
  else if (s.game === 'recon') stepRecon(s, input, dt, press, rules);
  else if (s.game === 'holotactics') stepBoard(s, input, press);
  s.previous = { ...input };
  return s;
}
function stepLander(s, input, dt, press, rules) {
  s.landingCooldown = Math.max(0, s.landingCooldown - dt);
  if (press('special')) s.gear = !s.gear;
  if (s.landed > 0) {
    s.landed -= dt;
    if (s.landed <= 0) {
      s.pad++;
      if (s.pad >= 3) s.status = 'won';
      else {
        Object.assign(s, { x: 130, y: 80, vx: 0, vy: 0 });
        s.fuel = Math.min(100, s.fuel + 75);
      }
    }
  } else {
    const previousY = s.y;
    s.braking = !!input.attack;
    const requested = input.y < 0 ? Math.min(1, -input.y) : 0;
    s.throttle += (requested - s.throttle) * (1 - Math.exp(-dt * 18));
    s.vx += (Math.sin(s.time * 0.75 + s.pad) * 12 + Math.sin(s.time * 1.7) * 5) * dt;
    s.vy += 42 * dt;
    if (s.fuel > 0) {
      if (s.throttle > 0) {
        s.vy -= 85 * s.throttle * dt;
        s.fuel -= 3 * s.throttle * dt;
      }
      if (input.y > 0) s.vy += 30 * dt;
      if (input.x) {
        s.vx += input.x * 62 * dt;
        s.fuel -= Math.abs(input.x) * 1.2 * dt;
      }
      if (input.attack) {
        s.vx *= Math.max(0, 1 - dt * 1.6);
        s.vy *= Math.max(0, 1 - dt * 1.6);
        s.fuel -= 4 * dt;
      }
    }
    s.fuel = clamp(s.fuel, 0, 100);
    s.vx = clamp(s.vx, -180, 180);
    s.vy = clamp(s.vy, -120, 180);
    s.x = clamp(s.x + s.vx * dt, 25, 875);
    s.y = Math.max(50, s.y + s.vy * dt);
    const pad = s.pads[Math.min(2, s.pad)];
    if (
      previousY + 15 <= pad.y + 3 &&
      s.y + 15 >= pad.y &&
      Math.abs(s.x - pad.x) < 65 &&
      s.vy >= 0 &&
      !s.landingCooldown
    ) {
      if (s.gear && Math.abs(s.vx) < 45 && s.vy < 65) {
        s.landed = 1.8;
        s.y = pad.y - 15;
        s.vx = s.vy = 0;
        s.events.push('decode');
        say(s, 'Cargo delivered. Moving to the next field pad.');
      } else {
        damage(s, Math.ceil(22 * rules.incoming));
        s.vy = -65;
        s.landingCooldown = 1;
        s.y = pad.y - 18;
        say(s, 'Hard contact! Gear down; slow both velocities.');
      }
    }
    if (s.y > 510) {
      damage(s, Math.ceil(35 * rules.incoming));
      s.x = 130;
      s.y = 80;
      s.vx = s.vy = 0;
      say(s, 'Missed the pad. Emergency recovery damaged the hull.');
    }
  }
  const active = s.pads[Math.min(2, s.pad)],
    height = Math.max(0, active.y - 15 - s.y),
    fallTime = (-s.vy + Math.sqrt(s.vy * s.vy + 84 * height)) / 42;
  s.coastImpact = clamp(s.x + s.vx * fallTime, 20, 880);
  s.force = s.fuel;
}
function stepRecon(s, input, dt, press, rules) {
  s.reveal = Math.max(0, s.reveal - dt);
  if (press('special') && s.pulses > 0) {
    s.pulses--;
    s.reveal = 5;
    s.events.push('decode');
  }
  const signal = s.signals.find((n) => distance(n, s.cursor) < 40),
    angle = s.time * 0.46,
    beam = Math.atan2(s.cursor.y - 280, s.cursor.x - 450),
    difference = Math.abs(Math.atan2(Math.sin(beam - angle), Math.cos(beam - angle)));
  s.scanHeld = !!input.attack && !!signal && !signal.uploaded;
  if (s.scanHeld) {
    signal.scan = Math.min(2, signal.scan + dt);
    s.heat += dt * 22;
    s.trace += dt * rules.incoming * (difference < 0.25 ? 28 : s.heat > 80 ? 22 : 1.5);
  } else s.heat -= dt * 30;
  s.heat = clamp(s.heat, 0, 100);
  s.trace = clamp(s.trace - dt * 0.6, 0, 100);
  if (press('interact') && signal) {
    if (signal.scan < 2) say(s, 'Hold scan until this signature reaches 100%.');
    else if (!signal.uploaded) {
      signal.uploaded = true;
      if (signal.frequency >= 40 && signal.frequency <= 60) {
        s.uploads++;
        s.events.push('decode');
        say(s, 'Authentic courier signature uploaded.');
      } else {
        s.trace = clamp(s.trace + Math.ceil(28 * rules.incoming), 0, 100);
        s.events.push('alarm');
        say(s, 'Decoy uploaded. The tracker has narrowed its search.');
      }
    }
  }
  s.force = 100 - s.heat;
  s.hp = 100 - s.trace;
  if (s.trace >= 100) {
    s.status = 'lost';
    s.failureReason = 'objective';
  } else if (s.uploads >= 3) s.status = 'won';
}
export function specialObjective(s) {
  return {
    lander: `Cargo pads ${Math.min(3, s.pad)}/3 · Fuel ${Math.round(s.fuel)}% · ${s.gear ? 'GEAR DOWN' : 'GEAR UP'} · Vx ${Math.round(s.vx)} / Vy ${Math.round(s.vy)}`,
    fleet: `Transport ${Math.ceil(s.transport?.hp)} hull · ${Math.round(((s.transport?.x || 0) / 810) * 100)}% crossed · Relay ${Math.max(0, s.hostiles?.[0]?.hp)} hull`,
    overwatch: `Droids disabled ${s.kills}/10 · Ammo ${s.ammo}/5 · ${s.reload > 0 ? 'RELOADING' : 'R TO RELOAD'} · Convoy ${s.hp}%`,
    recon: `Authentic uploads ${s.uploads}/3 · Heat ${Math.round(s.heat)}% · Trace ${Math.round(s.trace)}% · Pulses ${s.pulses}`,
    holotactics: `Turn ${s.turn} · Selected ${s.pieces?.[s.selected]?.name} · ${s.repairs} repairs · Opponents ${s.opponents?.filter((p) => p.hp > 0).length}`,
  }[s.game];
}
