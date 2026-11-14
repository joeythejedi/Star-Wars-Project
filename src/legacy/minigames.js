import { stepDeployment, deploymentDeadline } from '../story/strategy.js';
import { createArena } from './arena.js';
import { getMission, getDifficulty, missionDeadline } from '../story/campaign.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const objections = [
  {
    concern: 'Our doctors fear weapons hidden in the medical crates.',
    choices: [
      'Allow neutral inspection of every shipment.',
      'Demand immediate access without inspection.',
      'Offer the delegates military ranks.',
    ],
    answer: 0,
  },
  {
    concern: 'We cannot afford to fund aid without knowing where it goes.',
    choices: [
      'Keep every payment secret.',
      'Publish an independently audited supply ledger.',
      'Promise unlimited credits after the war.',
    ],
    answer: 1,
  },
  {
    concern: 'Local communities have no voice in how supplies are shared.',
    choices: [
      'Let the largest army decide.',
      'Send supplies only to the capital.',
      'Give local relief councils seats on the board.',
    ],
    answer: 2,
  },
  {
    concern: 'Our pilots will not fly without a safe passage agreement.',
    choices: [
      'Arrange a limited monitored relief corridor.',
      'Ask them to fly through the battle unescorted.',
      'Delay the shipment indefinitely.',
    ],
    answer: 0,
  },
  {
    concern: 'A single corrupt official could redirect the entire relief fund.',
    choices: [
      'Give that official complete discretion.',
      'Require two independent authorizations for spending.',
      'Remove all spending records.',
    ],
    answer: 1,
  },
  {
    concern: 'Our civilians need medicine, not an expanded military presence.',
    choices: [
      'Replace the clinics with garrisons.',
      'Cancel the relief fund.',
      'Ring-fence the fund for civilian medical supplies.',
    ],
    answer: 2,
  },
];
export const gameControls = {
  diplomacy:
    'E reviews evidence (two uses) · A/D or ←/→ selects a response · Space or F confirms · Mouse/touch: select a response card, then confirm · P pauses',
  containment:
    'A/D or ←/→ moves the gold needle · Follow the erratic blue field · No action button needed · P pauses',
  splice:
    'WASD / arrows selects a circuit · Space rotates it · F runs the splice · Connect IN to OUT through three circuits · P pauses',
  speeder:
    'A/D or ←/→ changes lane · Space jumps low orange barriers · Avoid tall red containers · P pauses',
};
export function createMinigame(...args) {
  const s = createArena(...args),
    m = getMission(s.chapterId);
  return Object.assign(s, {
    kind: 'minigame',
    game: m.game,
    hp: 100,
    maxHp: 100,
    selection: 0,
    round: 0,
    feedback: '',
    feedbackTime: 0,
    held: false,
    moveHeld: false,
    lane: 1,
    jump: 0,
    jumpCooldown: 0,
    traffic: [],
    spawnClock: 1.8,
    charge: 0.5,
    stable: 0,
    heat: 0,
    fieldCenter: 0.5,
    fieldTarget: 0.5,
    fieldVelocity: 0,
    surgeClock: 0.4,
    spliceStage: 0,
    spliceSelection: 4,
    spliceSubmitHeld: false,
    board: createBoard(s),
    questionOffset: m.id === 'padme-vote' ? 2 : 0,
    responseClock: getDifficulty(s.difficultyId).responseWindow,
    responseOrder: [0, 1, 2].sort(() => random(s) - 0.5),
    evidence: 2,
    evidenceHeld: false,
    hint: null,
    iceClock: 9,
    ice: null,
  });
}
function lose(s, damage) {
  s.hp = Math.max(0, s.hp - damage);
  s.events.push('hit');
  if (!s.hp) {
    s.status = 'lost';
    s.failureReason = 'objective';
  }
}
export function stepMinigame(s, input, elapsed) {
  if (s.status !== 'active') return s;
  const dt = clamp(elapsed, 0, 0.05),
    m = getMission(s.chapterId),
    difficulty = getDifficulty(s.difficultyId);
  s.time += dt;
  s.events = [];
  stepDeployment(s, dt);
  if (s.time >= deploymentDeadline(missionDeadline(m, s.difficultyId), m, s.deadlineScale || 1)) {
    s.status = 'lost';
    s.failureReason = 'deadline';
    return s;
  }
  const direction = Math.sign(input.x || 0),
    pressed = !!(input.attack || input.interact);
  if (s.game === 'diplomacy') {
    if (input.special && !s.evidenceHeld && s.evidence > 0) {
      s.evidence--;
      const q = objections[(s.round + s.questionOffset) % objections.length];
      s.hint = s.responseOrder.indexOf(q.answer);
      s.events.push('decode');
    }
    s.evidenceHeld = !!input.special;
    if (s.feedbackTime > 0) {
      s.feedbackTime -= dt;
      if (s.feedbackTime <= 0 && s.round >= 4) s.status = 'won';
    } else {
      s.responseClock -= dt;
      if (s.responseClock <= 0) {
        lose(s, Math.ceil(25 * difficulty.incoming));
        s.feedback = 'The response window closed. Confidence damaged.';
        s.feedbackTime = 1.2;
        s.responseClock = difficulty.responseWindow;
        s.held = pressed;
        s.moveHeld = !!direction;
        return s;
      }
      if (input.aim && (input.aim.x !== s.lastAimX || input.aim.y !== s.lastAimY)) {
        if (input.aim.y >= 265 && input.aim.y <= 420)
          s.selection = clamp(Math.floor((input.aim.x - 45) / 270), 0, 2);
        s.lastAimX = input.aim.x;
        s.lastAimY = input.aim.y;
      }
      if (direction && !s.moveHeld) s.selection = (s.selection + direction + 3) % 3;
      if (pressed && !s.held) {
        const question = objections[(s.round + s.questionOffset) % objections.length];
        if (s.responseOrder[s.selection] === question.answer) {
          s.round++;
          s.hint = null;
          s.responseOrder = [0, 1, 2].sort(() => random(s) - 0.5);
          s.feedback = 'Agreement secured.';
          s.events.push('parry');
        } else {
          lose(s, Math.ceil(25 * difficulty.incoming));
          s.feedback = 'Trust damaged. Address the concern directly.';
        }
        s.feedbackTime = 1.2;
        s.responseClock = difficulty.responseWindow;
      }
    }
  } else if (s.game === 'containment') {
    s.surgeClock -= dt;
    if (s.surgeClock <= 0) {
      s.fieldTarget = 0.16 + random(s) * 0.68;
      s.surgeClock =
        (0.4 + random(s) * 0.9) / ((difficulty.containmentSpeed / 0.65) * (m.containmentRate || 1));
    }
    const speed = difficulty.containmentSpeed * (m.containmentRate || 1),
      desired = clamp((s.fieldTarget - s.fieldCenter) * 4, -speed, speed);
    s.fieldVelocity += (desired - s.fieldVelocity) * Math.min(1, dt * 9);
    s.fieldCenter = clamp(s.fieldCenter + s.fieldVelocity * dt, 0.14, 0.86);
    s.charge = clamp(s.charge + direction * 0.85 * dt, 0, 1);
    const gap = Math.abs(s.charge - s.fieldCenter);
    if (gap < difficulty.containmentWidth) {
      s.stable += dt;
      s.hp = Math.min(100, s.hp + dt * 2);
    } else s.hp = Math.max(0, s.hp - dt * 9 * difficulty.incoming);
    s.force = Math.round(clamp(1 - gap, 0, 1) * 100);
    if (s.hp <= 0) {
      s.status = 'lost';
      s.failureReason = 'objective';
    } else if (s.stable >= (m.containmentGoal || 18)) s.status = 'won';
  } else if (s.game === 'splice') {
    s.feedbackTime = Math.max(0, s.feedbackTime - dt);
    if (m.difficulty >= 2 && !s.practice) {
      s.iceClock -= dt;
      if (s.ice) {
        s.ice.warning -= dt;
        if (s.ice.warning <= 0) {
          const tile = s.board[s.ice.tile];
          tile.rotation = (tile.rotation + 1) % 4;
          s.ice = null;
          s.feedback = 'ICE rerouted a circuit. Recheck the lit path.';
          s.feedbackTime = 1.5;
        }
      } else if (s.iceClock <= 0) {
        s.ice = { tile: Math.floor(random(s) * 12), warning: 1.2 };
        s.iceClock = s.difficultyId === 'nightmare' ? 7 : 11;
      }
    }
    const vertical = Math.sign(input.y || 0),
      moving = direction || vertical;
    if (moving && !s.moveHeld) {
      let row = Math.floor(s.spliceSelection / 4),
        col = s.spliceSelection % 4;
      col = clamp(col + direction, 0, 3);
      row = clamp(row + vertical, 0, 2);
      s.spliceSelection = row * 4 + col;
    }
    if (input.aim && (input.aim.x !== s.lastAimX || input.aim.y !== s.lastAimY)) {
      const col = Math.floor((input.aim.x - 210) / 120),
        row = Math.floor((input.aim.y - 125) / 100);
      if (col >= 0 && col < 4 && row >= 0 && row < 3) s.spliceSelection = row * 4 + col;
      s.lastAimX = input.aim.x;
      s.lastAimY = input.aim.y;
    }
    if (input.attack && !s.held) {
      s.board[s.spliceSelection].rotation = (s.board[s.spliceSelection].rotation + 1) % 4;
      s.events.push('parry');
    }
    if (input.interact && !s.spliceSubmitHeld) {
      if (traceCircuit(s.board).complete) {
        s.spliceStage++;
        s.feedback = 'Circuit accepted. Droid access expanding.';
        s.events.push('decode');
        if (s.spliceStage >= 3) s.status = 'won';
        else {
          s.board = createBoard(s);
          s.spliceSelection = 4;
          s.ice = null;
          s.iceClock = 9;
        }
      } else {
        lose(s, Math.ceil(20 * difficulty.incoming));
        s.feedback = 'Circuit open. Security countermeasure triggered.';
        s.events.push('alarm');
      }
      s.feedbackTime = 1.5;
    }
    s.force = Math.round((s.spliceStage / 3) * 100);
    s.held = !!input.attack;
    s.spliceSubmitHeld = !!input.interact;
    s.moveHeld = !!moving;
    return s;
  } else {
    if (direction && !s.moveHeld) s.lane = clamp(s.lane + direction, 0, 2);
    s.jump = Math.max(0, s.jump - dt);
    s.jumpCooldown = Math.max(0, s.jumpCooldown - dt);
    if (pressed && !s.held && !s.jumpCooldown) {
      s.jump = 0.8;
      s.jumpCooldown = 1.15;
      s.events.push('dash');
    }
    s.spawnClock -= dt;
    if (s.spawnClock <= 0) {
      const n = s.spawned++;
      s.traffic.push({
        lane: (n * 7 + Math.floor(n / 3)) % 3,
        y: -80,
        low: n % 3 !== 0,
        hit: false,
      });
      s.spawnClock = difficulty.trafficInterval;
    }
    for (const obstacle of s.traffic) {
      const before = obstacle.y;
      obstacle.y += dt * (200 + s.time * 2) * difficulty.trafficSpeed;
      if (!obstacle.hit && before < 430 && obstacle.y >= 430) {
        obstacle.hit = true;
        if (obstacle.lane === s.lane && !(obstacle.low && s.jump > 0))
          lose(s, Math.ceil(28 * difficulty.incoming));
      }
    }
    s.traffic = s.traffic.filter((o) => o.y < 620);
    s.force = Math.round((1 - s.jumpCooldown / 1.15) * 100);
    if (s.time >= 40 && s.hp > 0) s.status = 'won';
  }
  s.held = pressed;
  s.moveHeld = !!direction;
  return s;
}
export function minigameObjective(s) {
  return s.game === 'diplomacy'
    ? `Diplomatic agreements ${Math.min(4, s.round)}/4 · Confidence ${Math.ceil(s.hp)}% · Response ${Math.ceil(s.responseClock)}s`
    : s.game === 'containment'
      ? `Stable containment ${s.stable.toFixed(1)}/${getMission(s.chapterId).containmentGoal || 18}s · ${Math.abs(s.fieldVelocity) < 0.08 ? 'FIELD HESITATING' : s.fieldVelocity > 0 ? 'FIELD MOVING RIGHT' : 'FIELD MOVING LEFT'}`
      : s.game === 'splice'
        ? `Droid access ${s.spliceStage}/3 · Select, rotate, then F to run · Integrity ${Math.ceil(s.hp)}%`
        : `Delivery run · ${Math.max(0, Math.ceil(40 - s.time))}s remaining · Integrity ${Math.ceil(s.hp)}%`;
}
function text(ctx, content, x, y, size = 16, color = '#d8e7ed') {
  ctx.font = `${size}px monospace`;
  ctx.fillStyle = color;
  ctx.fillText(content, x, y);
}
function wrap(ctx, content, x, y, width) {
  let line = '',
    row = 0;
  for (const word of content.split(' ')) {
    if (ctx.measureText(line + word).width > width) {
      ctx.fillText(line, x, y + row * 23);
      line = '';
      row++;
    }
    line += word + ' ';
  }
  ctx.fillText(line, x, y + row * 23);
}
export function drawMinigame(ctx, s) {
  ctx.fillStyle = '#09121e';
  ctx.fillRect(0, 0, 900, 560);
  ctx.strokeStyle = '#294557';
  ctx.lineWidth = 1;
  for (let x = 0; x < 900; x += 45) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 560);
    ctx.stroke();
  }
  text(
    ctx,
    {
      diplomacy: 'DIPLOMATIC CHANNEL / PADMÉ AMIDALA',
      containment: 'EXPERIMENTAL CONTAINMENT / DARTH PLAGUEIS',
      speeder: 'CORUSCANT SKYLANES / AHSOKA TANO',
      splice: 'DROID INTERFACE / CIRCUIT SPLICING',
    }[s.game],
    35,
    42,
    14,
    '#e7c795'
  );
  if (s.game === 'diplomacy') {
    const q = objections[(Math.min(s.round, 3) + s.questionOffset) % objections.length];
    text(ctx, `COMMITMENTS ${Math.min(4, s.round)}/4`, 35, 83, 13, '#8cd8ca');
    text(ctx, 'DELEGATE CONCERN', 45, 143, 12, '#8daec7');
    ctx.font = '19px monospace';
    ctx.fillStyle = '#edf1f4';
    wrap(ctx, q.concern, 45, 181, 795);
    ctx.fillStyle = '#203445';
    ctx.fillRect(45, 233, 790, 4);
    ctx.fillStyle = s.responseClock < 5 ? '#ed9b83' : '#88c8d9';
    ctx.fillRect(
      45,
      233,
      (790 * s.responseClock) / getDifficulty(s.difficultyId).responseWindow,
      4
    );
    s.responseOrder
      .map((i) => q.choices[i])
      .forEach((choice, i) => {
        ctx.fillStyle = s.selection === i ? '#243f50' : '#101f2e';
        ctx.fillRect(45 + i * 270, 265, 250, 155);
        ctx.strokeStyle = s.selection === i ? '#ebc18a' : '#385163';
        ctx.strokeRect(45 + i * 270, 265, 250, 155);
        text(ctx, `RESPONSE ${i + 1}`, 60 + i * 270, 292, 11, '#ebc18a');
        ctx.font = '14px monospace';
        ctx.fillStyle = '#dfebf1';
        wrap(ctx, choice, 60 + i * 270, 323, 215);
      });
    text(
      ctx,
      s.hint !== null
        ? `EVIDENCE SUPPORTS RESPONSE ${s.hint + 1} · ${s.evidence} REVIEWS LEFT`
        : s.feedbackTime > 0
          ? s.feedback
          : `Select a response; E reviews evidence (${s.evidence} left).`,
      45,
      470,
      15,
      '#b4d9d1'
    );
  } else if (s.game === 'containment') {
    const m = getMission(s.chapterId),
      rules = getDifficulty(s.difficultyId),
      center = s.fieldCenter,
      half = rules.containmentWidth;
    ctx.fillStyle = '#152b3d';
    ctx.fillRect(90, 240, 720, 70);
    ctx.fillStyle = '#419fbb';
    ctx.fillRect(90 + (center - half) * 720, 240, half * 1440, 70);
    ctx.strokeStyle = '#f2d3a0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(90 + s.charge * 720, 215);
    ctx.lineTo(90 + s.charge * 720, 335);
    ctx.stroke();
    text(ctx, 'KEEP THE GOLD NEEDLE INSIDE THE BLUE FIELD', 110, 175, 17);
    text(
      ctx,
      `STABLE ${s.stable.toFixed(1)} / ${(m.containmentGoal || 18).toFixed(1)} SECONDS`,
      110,
      390,
      22,
      '#b4d9d1'
    );
    text(ctx, 'A / D TO FOLLOW — EXPECT SUDDEN REVERSALS', 110, 435, 16, '#e7c795');
  } else if (s.game === 'splice') {
    drawCircuit(ctx, s);
  } else {
    for (let lane = 0; lane < 3; lane++) {
      ctx.fillStyle = lane % 2 ? '#203149' : '#18283d';
      ctx.fillRect(190 + lane * 175, 65, 170, 480);
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = '#7eabc44d';
        ctx.fillRect(270 + lane * 175, 70 + ((i * 80 + s.time * 210) % 470), 3, 30);
      }
    }
    for (const o of s.traffic) {
      ctx.fillStyle = o.low ? '#dcaa70' : '#d36f75';
      ctx.fillRect(211 + o.lane * 175, o.y - 22, 125, o.low ? 24 : 64);
      text(ctx, o.low ? 'JUMP' : 'AVOID', 230 + o.lane * 175, o.y - 4, 11, '#18202c');
    }
    const x = 275 + s.lane * 175,
      y = 443 - Math.sin((s.jump / 0.8) * Math.PI) * 48;
    ctx.fillStyle = '#0008';
    ctx.beginPath();
    ctx.ellipse(x, 460, 42, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8bd6eb';
    ctx.beginPath();
    ctx.moveTo(x, y - 36);
    ctx.lineTo(x + 33, y + 25);
    ctx.lineTo(x - 33, y + 25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eeaf87';
    ctx.fillRect(x - 9, y - 4, 18, 18);
    text(ctx, `${Math.max(0, Math.ceil(40 - s.time))}s`, 780, 95, 25, '#b4d9d1');
  }
  text(ctx, s.game === 'splice' ? 'WASD / ARROWS' : 'A / D  ← →', 35, 535, 12, '#8db5ce');
  text(
    ctx,
    s.game === 'diplomacy'
      ? 'SPACE / F: CONFIRM'
      : s.game === 'containment'
        ? 'FOLLOW WITH A / D'
        : s.game === 'splice'
          ? 'SPACE: ROTATE / F: RUN'
          : 'SPACE: JUMP',
    410,
    535,
    12,
    '#8db5ce'
  );
}

function random(s) {
  s.seed = (s.seed * 1664525 + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
function createBoard(s) {
  const board = Array.from({ length: 12 }, () => ({
    type: 'straight',
    rotation: Math.floor(random(s) * 4),
  }));
  for (const id of [4, 0, 1, 5, 6, 10, 11, 7])
    board[id] = { type: 'elbow', rotation: Math.floor(random(s) * 4) };
  return board;
}
function ports(tile) {
  return (tile.type === 'elbow' ? [0, 1] : [0, 2]).map((d) => (d + tile.rotation) % 4);
}
export function traceCircuit(board) {
  let x = 0,
    y = 1,
    entry = 3;
  const lit = [],
    visited = new Set(),
    delta = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
  for (let i = 0; i < 24; i++) {
    const id = y * 4 + x,
      key = id + ':' + entry;
    if (visited.has(key)) break;
    visited.add(key);
    const directions = ports(board[id]);
    if (!directions.includes(entry)) break;
    lit.push(id);
    const out = directions.find((d) => d !== entry);
    if (x === 3 && y === 1 && out === 1) return { lit, complete: true };
    x += delta[out][0];
    y += delta[out][1];
    if (x < 0 || x > 3 || y < 0 || y > 2) break;
    entry = (out + 2) % 4;
  }
  return { lit, complete: false };
}
function drawCircuit(ctx, s) {
  const trace = traceCircuit(s.board);
  text(ctx, `ACCESS LAYERS ${s.spliceStage}/3`, 45, 85, 15, '#94d9c7');
  text(ctx, 'IN', 158, 280, 16, '#94d9c7');
  text(ctx, 'OUT', 710, 280, 16, trace.complete ? '#94d9c7' : '#bc91a4');
  ctx.strokeStyle = '#94d9c7';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(180, 275);
  ctx.lineTo(210, 275);
  ctx.stroke();
  for (let id = 0; id < 12; id++) {
    const col = id % 4,
      row = Math.floor(id / 4),
      x = 210 + col * 120,
      y = 125 + row * 100;
    ctx.fillStyle =
      s.ice?.tile === id ? '#68453b' : id === s.spliceSelection ? '#29455b' : '#132638';
    ctx.fillRect(x + 3, y + 3, 114, 94);
    ctx.strokeStyle = id === s.spliceSelection ? '#eac88f' : '#38546b';
    ctx.lineWidth = id === s.spliceSelection ? 2 : 1;
    ctx.strokeRect(x + 3, y + 3, 114, 94);
    ctx.strokeStyle = trace.lit.includes(id) ? '#94e2cd' : '#7198b5';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (const port of ports(s.board[id])) {
      const d = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ][port];
      ctx.beginPath();
      ctx.moveTo(x + 60, y + 50);
      ctx.lineTo(x + 60 + d[0] * 54, y + 50 + d[1] * 44);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#e9cca0';
    ctx.beginPath();
    ctx.arc(x + 60, y + 50, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  text(
    ctx,
    s.feedbackTime > 0
      ? s.feedback
      : trace.complete
        ? 'Route connected. Press F to run the splice.'
        : 'Route the signal from IN to OUT. Space rotates the selected tile.',
    45,
    470,
    14,
    trace.complete ? '#94e2cd' : '#c5d5e2'
  );
}
