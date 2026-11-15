import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createBladeDuel,
  stepBladeDuel,
  bladeDuelAction,
  bladeDuelDamage,
  bladeDuelEligible,
  bladeDuelSkill,
  publicBladeDuel,
  bladeDuelGames,
} from '../src/combat/blade-duel-rules.js';
import {
  createOnlineMatch,
  stepOnlineMatch,
  hurtOnline,
  onlineSnapshot,
  onlineBladeDuelAction,
} from '../src/modes/online/online-simulation.js';
const make = (kind, ai = false, difficulty = 'medium') =>
  createBladeDuel({
    kind,
    difficulty,
    random: () => 0.123,
    fighters: [
      { id: 'a', hero: 'anakin', ai },
      { id: 'b', hero: 'durge', ai },
    ],
  });
const tick = (d, seconds) => {
  for (let t = 0; t < seconds; t += 0.02) stepBladeDuel(d, 0.02);
};
test('eligibility includes saber-bearing ranged heroes and Durge, excludes riflemen and monsters', () => {
  for (const h of ['durge', 'vizsla', 'sidious', 'plagueis', 'anakin'])
    assert(bladeDuelEligible(h));
  for (const h of ['rex', 'crosshair', 'rancor', null]) assert(!bladeDuelEligible(h));
  assert.equal(bladeDuelDamage(400), 100);
  assert.equal(bladeDuelDamage(80), 30);
  assert.equal(bladeDuelDamage(10), 10);
});
test('all five AI contests terminate, private state stays off the wire, difficulty increases competence', () => {
  for (const kind of bladeDuelGames) {
    const d = make(kind, true);
    tick(d, 130);
    assert(d.done, kind);
    assert(!Object.keys(publicBladeDuel(d)).some((k) => k.startsWith('_')));
  }
  assert(bladeDuelSkill('easy').clickRate < bladeDuelSkill('nightmare').clickRate);
  assert(bladeDuelSkill('easy').accuracy < bladeDuelSkill('nightmare').accuracy);
});
test('five-second clash rejects duplicate, outsider and flood inputs and delays damage to the real final hit', () => {
  const d = make('clash');
  tick(d, 2.02);
  assert.equal(d.phase, 'clash');
  assert(!bladeDuelAction(d, 'outsider', { seq: 1, type: 'click' }));
  assert(bladeDuelAction(d, 'a', { seq: 1, type: 'click' }));
  assert(!bladeDuelAction(d, 'a', { seq: 1, type: 'click' }));
  assert(!bladeDuelAction(d, 'a', { seq: 2, type: 'click' }));
  tick(d, 5);
  assert.equal(d.phase, 'finish');
  assert.equal(d.winner, 0);
  assert(!d.impact);
  tick(d, 3.7);
  assert(!d.impact);
  tick(d, 0.2);
  assert(d.impact);
  assert(!d.done);
  tick(d, 0.7);
  assert(d.done);
});
test('strike placement alternates after successful defence, grows and shrinks without duplicate targets', () => {
  const d = make('targets');
  tick(d, 2.02);
  let seq = 0;
  for (const [x, y] of [
    [0.2, 0.2],
    [0.5, 0.5],
    [0.8, 0.8],
  ]) {
    assert(bladeDuelAction(d, 'a', { seq: ++seq, type: 'click', x, y }));
    tick(d, 0.1);
  }
  tick(d, 0.02);
  assert.equal(d.phase, 'defend');
  assert(!bladeDuelAction(d, 'a', { seq: 99, type: 'click', x: 0.2, y: 0.2 }));
  for (const c of [...d.circles]) {
    assert(bladeDuelAction(d, 'b', { seq: ++seq, type: 'click', x: c.x, y: c.y }));
    tick(d, 0.1);
  }
  assert.equal(d.attacker, 1);
  assert.equal(d.count, 4);
  assert(d.radius < 0.065);
  assert.equal(d.scores[1], 1);
  tick(d, 5.1);
  assert.equal(d.winner, 0);
});
test('server freezes all battle clocks and applies exact once-only reward through shields and protection', () => {
  const s = createOnlineMatch(
    { mode: 'duel', map: 'geonosis', difficulty: 'normal' },
    [
      { id: 'a', hero: 'anakin' },
      { id: 'b', hero: 'obiwan' },
    ],
    () => 0
  );
  s.stage = 'combat';
  s.solids = [];
  const [a, b] = s.players;
  a.x = b.x = 0;
  a.z = 0;
  b.z = -2;
  a.y = b.y = 0;
  a.vy = b.vy = 0;
  a.ability = 7;
  b.hp = 200;
  b.maxHp = 200;
  hurtOnline(s, b, 1, a, false, false, a, true);
  assert(s.bladeDuel);
  const d = s.bladeDuel;
  d.kind = 'clash';
  const before = s.time;
  for (let i = 0; i < 41; i++) stepOnlineMatch(s, 0.05);
  assert(onlineBladeDuelAction(s, 'a', d.id, { seq: 1, type: 'click' }));
  assert(!onlineBladeDuelAction(s, 'fake', d.id, { seq: 2, type: 'click' }));
  assert(!onlineBladeDuelAction(s, 'a', d.id + 1, { seq: 2, type: 'click' }));
  b.shield = 100;
  b.soresu = 5;
  b.dodge = 5;
  for (let i = 0; i < 100; i++) stepOnlineMatch(s, 0.05);
  assert.equal(b.hp, 200);
  assert.equal(a.ability, 7);
  assert.equal(s.time, before);
  while (s.bladeDuel) stepOnlineMatch(s, 0.05);
  assert.equal(b.hp, 150);
  assert.equal(b.shield, 100);
  assert.equal(s.time, before);
  assert.equal(s.bladeDuel, null);
  assert.equal(onlineSnapshot(s).bladeDuel, null);
  assert(s.nextBladeDuel > before);
});

test('7.5 percent contact roll, cooldown and eligibility cannot be bypassed by ranged-only or distant units', () => {
  const s = createOnlineMatch(
    { mode: 'duel', map: 'geonosis', difficulty: 'normal' },
    [
      { id: 'a', hero: 'sidious' },
      { id: 'b', hero: 'plagueis' },
    ],
    () => 0.076
  );
  s.stage = 'combat';
  s.solids = [];
  const [a, b] = s.players;
  Object.assign(a, { x: 0, z: 0, y: 0, vy: 0 });
  Object.assign(b, { x: 0, z: -2, y: 0, vy: 0 });
  hurtOnline(s, b, 1, a, false, false, a, true);
  assert(!s.bladeDuel);
  s.random = () => 0.0749;
  hurtOnline(s, b, 1, a, false, false, a, true);
  assert(s.bladeDuel);
  s.bladeDuel = null;
  s.nextBladeDuel = s.time + 15;
  hurtOnline(s, b, 1, a, false, false, a, true);
  assert(!s.bladeDuel);
  s.nextBladeDuel = 0;
  b.hero = 'rex';
  hurtOnline(s, b, 1, a, false, false, a, true);
  assert(!s.bladeDuel);
  b.hero = 'durge';
  b.z = -10;
  hurtOnline(s, b, 1, a, false, false, a, true);
  assert(!s.bladeDuel);
  b.z = -2;
  a.input.revive = true;
  hurtOnline(s, b, 1, a, false, false, a, true);
  assert(!s.bladeDuel);
});

test('a lethal co-op contest downs its loser once and suspends bleedout until the finisher ends', () => {
  const s = createOnlineMatch(
    { mode: 'coop', map: 'arena-geonosis', difficulty: 'normal' },
    [
      { id: 'a', hero: 'anakin' },
      { id: 'b', hero: 'rex' },
    ],
    () => 0
  );
  s.stage = 'combat';
  s.solids = [];
  s.queue = [];
  const player = s.players[0];
  Object.assign(player, { x: 0, z: 0, y: 0, vy: 0, hp: 20 });
  const rival = {
    id: 'rival',
    hero: 'obiwan',
    x: 0,
    z: -2,
    y: 0,
    vy: 0,
    hp: 400,
    maxHp: 400,
    perks: {},
  };
  s.enemies = [rival];
  hurtOnline(s, player, 1, rival, false, false, rival, true);
  const d = s.bladeDuel;
  assert(d);
  d.phase = 'finish';
  d.winner = 0;
  d.phaseTime = 3.84;
  stepOnlineMatch(s, 0.05);
  assert(player.down);
  assert.equal(player.hp, 0);
  assert.equal(player.bleedout, 25);
  const events = s.events.filter((e) => e.type === 'down').length;
  while (s.bladeDuel) stepOnlineMatch(s, 0.05);
  assert.equal(s.events.filter((e) => e.type === 'down').length, events);
  assert.equal(player.bleedout, 25);
  assert.equal(s.stage, 'combat');
});
