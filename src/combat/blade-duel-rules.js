import { canSaberGuard } from '../characters/runtime/hero-guard.js';
export const bladeDuelChance = 0.075;
export const bladeDuelGames = [
  'clash',
  'targets',
  'parry',
  'guard',
  'footwork',
  'riposte',
  'feint',
  'sequence',
  'tempo',
  'sidestep',
];
export const bladeDuelNames = {
  sequence: 'TWIN GUARD',
  tempo: 'THREE BEAT EXCHANGE',
  sidestep: 'SLIP & STRIKE',
  clash: 'SABER LOCK',
  targets: 'STRIKE & DEFEND',
  parry: 'PRECISION PARRY',
  guard: 'GUARD EXCHANGE',
  footwork: 'DODGE & COUNTER',
  riposte: 'PARRY & RIPOSTE',
  feint: 'READ THE FEINT',
};
export const bladeDuelEligible = (hero) => canSaberGuard(hero, false);
export const bladeDuelDamage = (remaining) => Math.min(remaining, Math.max(30, remaining * 0.25));
export function bladeDuelSkill(difficulty) {
  const tier =
    {
      training: 0,
      easy: 0,
      story: 0,
      normal: 1,
      medium: 1,
      standard: 1,
      hard: 2,
      master: 3,
      expert: 2,
      onslaught: 3,
      veteran: 2,
      nightmare: 3,
      legend: 3,
      grandmaster: 3,
    }[difficulty] ?? 1;
  return {
    clickRate: [3.5, 6, 9, 12][tier],
    accuracy: [0.48, 0.68, 0.83, 0.94][tier],
    reaction: [0.55, 0.37, 0.24, 0.15][tier],
    window: [0.28, 0.22, 0.17, 0.13][tier],
  };
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function createBladeDuel({
  id = 1,
  fighters,
  difficulty = 'medium',
  kind,
  random = Math.random,
}) {
  if (
    !Array.isArray(fighters) ||
    fighters.length !== 2 ||
    fighters[0].id === fighters[1].id ||
    !fighters.every((f) => bladeDuelEligible(f.hero))
  )
    return null;
  const seed = Math.floor(random() * 0xffffffff) >>> 0;
  const d = {
    id,
    kind: bladeDuelGames.includes(kind)
      ? kind
      : bladeDuelGames[
          Math.min(bladeDuelGames.length - 1, Math.floor(random() * bladeDuelGames.length))
        ],
    fighters: fighters.map((f) => ({ ...f })),
    phase: 'intro',
    phaseTime: 0,
    time: 0,
    turn: 0,
    serial: 0,
    attacker: 0,
    scores: [0, 0],
    clicks: [0, 0],
    circles: [],
    count: 3,
    radius: 0.065,
    winner: null,
    finisherVariant: null,
    impact: false,
    done: false,
    skill: bladeDuelSkill(difficulty),
    _seed: seed || 1234567,
    _inputs: [
      { seq: -1, last: -1 },
      { seq: -1, last: -1 },
    ],
    _ai: {},
  };
  return d;
}
function rand(d) {
  d._seed = (Math.imul(d._seed, 1664525) + 1013904223) >>> 0;
  return d._seed / 4294967296;
}
function phase(d, name) {
  d.phase = name;
  d.phaseTime = 0;
  d.serial++;
  d._ai = {};
}
function finish(d, winner) {
  d.winner = winner;
  // Authority chooses once; both network renderers receive the same variant.
  d.finisherVariant = winner === null ? null : Math.floor(rand(d) * 3);
  phase(d, 'finish');
}
function compare(d) {
  if (d.scores[0] === d.scores[1]) {
    if (d.turn >= 20) finish(d, null);
    else nextExchange(d);
  } else finish(d, d.scores[0] > d.scores[1] ? 0 : 1);
}
function nextExchange(d) {
  d.defender = d.turn % 2;
  d.direction = ['up', 'right', 'down', 'left'][Math.floor(rand(d) * 4)];
  d.safeLane = Math.floor(rand(d) * 3);
  d.feint = rand(d) < 0.35;
  d.riposteReady = false;
  d.falseDirection = { up: 'down', down: 'up', left: 'right', right: 'left' }[d.direction];
  d.beats = 0;
  d.secondDirection = { up: 'right', right: 'down', down: 'left', left: 'up' }[d.direction];
  d.responded = false;
  d.success = false;
  phase(d, 'exchange');
}
function exchangeResult(d, success) {
  const i = success ? d.defender : 1 - d.defender;
  d.scores[i]++;
  d.success = success;
  d.responded = true;
}
function patternTurn(d) {
  d.circles = [];
  d.radius = Math.max(0.028, 0.065 * Math.pow(0.91, d.turn));
  d.count = 3 + d.turn;
  phase(d, 'place');
}
export function bladeDuelAction(d, id, input) {
  if (!d || d.done || !input || !Number.isSafeInteger(input.seq)) return false;
  const i = d.fighters.findIndex((f) => f.id === id);
  if (i < 0) return false;
  const gate = d._inputs[i];
  if (input.seq <= gate.seq) return false;
  gate.seq = input.seq;
  if (d.time - gate.last < 0.045) return false;
  if (d.phase === 'clash' && input.type === 'click') {
    gate.last = d.time;
    d.clicks[i]++;
    return true;
  }
  if (
    d.phase === 'place' &&
    i === d.attacker &&
    input.type === 'click' &&
    d.circles.length < d.count
  ) {
    if (
      !Number.isFinite(input.x) ||
      !Number.isFinite(input.y) ||
      input.x < 0.07 ||
      input.x > 0.93 ||
      input.y < 0.08 ||
      input.y > 0.92
    )
      return false;
    if (
      d.circles.some((c) => Math.hypot(((c.x - input.x) * 16) / 9, c.y - input.y) < d.radius * 2.25)
    )
      return false;
    gate.last = d.time;
    d.circles.push({ x: input.x, y: input.y, hit: false });
    return true;
  }
  if (d.phase === 'defend' && i === 1 - d.attacker && input.type === 'click') {
    if (!Number.isFinite(input.x) || !Number.isFinite(input.y)) return false;
    gate.last = d.time;
    const c = d.circles.find(
      (c) => !c.hit && Math.hypot(((c.x - input.x) * 16) / 9, c.y - input.y) <= d.radius
    );
    if (c) c.hit = true;
    if (d.circles.every((c) => c.hit)) {
      d.scores[i]++;
      d.turn++;
      d.attacker = 1 - d.attacker;
      patternTurn(d);
    }
    return !!c;
  }
  if (d.phase === 'exchange' && i === d.defender && !d.responded) {
    if (d.kind === 'sequence' && input.type === 'guard') {
      const target = d.beats === 0 ? 0.5 : 1.15;
      if (
        input.direction !== (d.beats === 0 ? d.direction : d.secondDirection) ||
        Math.abs(d.phaseTime - target) > d.skill.window + 0.12
      )
        exchangeResult(d, false);
      else if (++d.beats === 2) exchangeResult(d, true);
    } else if (d.kind === 'tempo' && input.type === 'click') {
      if (Math.abs(d.phaseTime - [0.4, 0.85, 1.3][d.beats]) > d.skill.window)
        exchangeResult(d, false);
      else if (++d.beats === 3) exchangeResult(d, true);
    } else if (d.kind === 'sidestep' && input.type === 'lane') {
      if (input.lane !== d.safeLane || d.phaseTime < 0.35 || d.phaseTime > 0.85)
        exchangeResult(d, false);
      else d.riposteReady = true;
    } else if (d.kind === 'sidestep' && input.type === 'click')
      exchangeResult(d, d.riposteReady && Math.abs(d.phaseTime - 1.25) <= d.skill.window + 0.08);
    else if (d.kind === 'riposte' && input.type === 'click') {
      const target = d.riposteReady ? 1.25 : 0.65;
      if (Math.abs(d.phaseTime - target) >= d.skill.window) exchangeResult(d, false);
      else if (d.riposteReady) exchangeResult(d, true);
      else d.riposteReady = true;
    } else if (d.kind === 'feint' && input.type === 'guard') {
      exchangeResult(d, d.phaseTime >= 0.8 && input.direction === d.direction);
    } else if (d.kind === 'parry' && input.type === 'click')
      exchangeResult(d, Math.abs(d.phaseTime - 0.95) < d.skill.window);
    else if (d.kind === 'guard' && input.type === 'guard')
      exchangeResult(d, input.direction === d.direction);
    else if (
      d.kind === 'footwork' &&
      input.type === 'lane' &&
      Number.isInteger(input.lane) &&
      input.lane >= 0 &&
      input.lane <= 2
    )
      exchangeResult(d, input.lane === d.safeLane && d.phaseTime > (d.feint ? 0.75 : 0.25));
    else return false;
    gate.last = d.time;
    return true;
  }
  return false;
}
function ai(d, dt) {
  for (let i = 0; i < 2; i++) {
    if (!d.fighters[i].ai) continue;
    const key = i + ':' + d.serial;
    const a = (d._ai[key] ||= {
      next: d.skill.reaction,
      fail: rand(d) > d.skill.accuracy * Math.pow(0.97, d.turn),
      index: 0,
      jitter: rand(d),
    });
    const act = (input) =>
      bladeDuelAction(d, d.fighters[i].id, { seq: d._inputs[i].seq + 1, ...input });
    if (d.phase === 'clash' && d.phaseTime >= a.next) {
      act({ type: 'click' });
      a.next += (1 / d.skill.clickRate) * (0.9 + rand(d) * 0.2);
    } else if (d.phase === 'place' && i === d.attacker && d.phaseTime >= a.next) {
      act({ type: 'click', x: 0.1 + rand(d) * 0.8, y: 0.12 + rand(d) * 0.76 });
      a.next += 0.16;
    } else if (d.phase === 'defend' && i !== d.attacker && d.phaseTime >= a.next) {
      const target = d.circles.find((c) => !c.hit);
      if (target && !a.fail) act({ type: 'click', x: target.x, y: target.y });
      a.next += d.skill.reaction;
    } else if (d.phase === 'exchange' && i === d.defender && !d.responded) {
      if (['sequence', 'tempo', 'sidestep'].includes(d.kind)) {
        if (d.kind === 'sequence' && d.phaseTime >= (a.fail ? 0.1 : d.beats === 0 ? 0.5 : 1.15))
          act({ type: 'guard', direction: d.beats === 0 ? d.direction : d.secondDirection });
        if (d.kind === 'tempo' && d.phaseTime >= (a.fail ? 0.1 : [0.4, 0.85, 1.3][d.beats]))
          act({ type: 'click' });
        if (d.kind === 'sidestep') {
          if (!d.riposteReady && d.phaseTime >= (a.fail ? 0.1 : 0.5))
            act({ type: 'lane', lane: d.safeLane });
          else if (d.riposteReady && d.phaseTime >= 1.25) act({ type: 'click' });
        }
        continue;
      }
      const when =
        d.kind === 'riposte'
          ? a.fail
            ? 0.2
            : d.riposteReady
              ? 1.25
              : 0.65
          : d.kind === 'feint'
            ? a.fail
              ? 0.35
              : 0.9
            : d.kind === 'parry'
              ? a.fail
                ? 0.45
                : 0.95 + (a.jitter - 0.5) * d.skill.window
              : d.kind === 'footwork'
                ? a.fail
                  ? 0.1
                  : 0.9
                : d.skill.reaction;
      if (d.phaseTime >= when)
        act(
          ['guard', 'feint'].includes(d.kind)
            ? {
                type: 'guard',
                direction: a.fail
                  ? ['up', 'right', 'down', 'left'].find((x) => x !== d.direction)
                  : d.direction,
              }
            : d.kind === 'footwork'
              ? { type: 'lane', lane: a.fail ? (d.safeLane + 1) % 3 : d.safeLane }
              : { type: 'click' }
        );
    }
  }
}
export function stepBladeDuel(d, dt) {
  if (!d || d.done || !Number.isFinite(dt) || dt <= 0) return;
  dt = clamp(dt, 0, 0.05);
  d.time += dt;
  d.phaseTime += dt;
  if (d.phase === 'intro' && d.phaseTime >= 2) {
    if (d.kind === 'clash') phase(d, 'clash');
    else if (d.kind === 'targets') patternTurn(d);
    else nextExchange(d);
  }
  ai(d, dt);
  if (d.phase === 'clash' && d.phaseTime >= 5) {
    if (d.clicks[0] === d.clicks[1] && !d.overtime) {
      d.overtime = true;
      phase(d, 'clash');
    } else finish(d, d.clicks[0] === d.clicks[1] ? null : d.clicks[0] > d.clicks[1] ? 0 : 1);
  } else if (d.phase === 'place' && (d.circles.length === d.count || d.phaseTime >= 5)) {
    if (d.circles.length !== d.count) finish(d, 1 - d.attacker);
    else phase(d, 'defend');
  } else if (d.phase === 'defend' && d.phaseTime >= Math.max(2.4, 5 - d.turn * 0.18))
    finish(d, d.attacker);
  else if (d.phase === 'exchange' && d.phaseTime >= 1.7) {
    if (!d.responded) exchangeResult(d, false);
    d.turn++;
    if (d.turn >= 10 && d.turn % 2 === 0) compare(d);
    else nextExchange(d);
  }
  if (d.time > 120 && d.phase !== 'finish')
    finish(d, d.scores[0] === d.scores[1] ? null : d.scores[0] > d.scores[1] ? 0 : 1);
  if (d.phase === 'finish') {
    if (d.phaseTime >= 3.85) d.impact = true;
    if (d.phaseTime >= 4.5) d.done = true;
  }
}
export function publicBladeDuel(d) {
  if (!d) return null;
  return Object.fromEntries(Object.entries(d).filter(([k]) => !k.startsWith('_')));
}
