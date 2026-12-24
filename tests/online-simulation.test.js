import test from 'node:test';
import assert from 'node:assert/strict';
import {
  onlineHeroes,
  onlinePerks,
  onlineProfile,
  onlineSolids,
  cleanOnlineInput,
  solidAt,
  clearOnline,
} from '../src/modes/online/online-rules.js';
import {
  createOnlineMatch,
  stepOnlineMatch,
  onlineInput,
  hurtOnline,
  chooseOnlinePerk,
  onlineSnapshot,
  clearOnlineInputs,
} from '../src/modes/online/online-simulation.js';
import { createOnlineNavigation } from '../src/modes/online/online-navigation.js';
import { crewRoster, archiveContacts } from '../src/ui/crew-roster.js';
const input = (seq, extra = {}) => ({
  seq,
  x: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  fire: false,
  guard: false,
  revive: false,
  jump: 0,
  ability: 0,
  dodge: 0,
  reload: 0,
  ...extra,
});
const match = (mode = 'duel', a = 'rex', b = 'barriss') => {
  const s = createOnlineMatch(
    { mode, map: 'geonosis', difficulty: 'normal' },
    [
      { id: 'p1', hero: a, name: 'One' },
      { id: 'p2', hero: b, name: 'Two' },
    ],
    () => 0.2
  );
  s.stage = 'combat';
  if (mode === 'coop') {
    s.wave = 1;
    s.queue = [{ type: 'troop', id: 'droid' }];
    s.spawnClock = 1000;
  }
  return s;
};
const faceOff = (s) => {
  const [p, t] = s.players;
  Object.assign(p, { x: -12, y: 0, z: 25, yaw: 0 });
  Object.assign(t, { x: -12, y: 0, z: 15, yaw: Math.PI });
};
const tick = (s, n = 1) => {
  for (let i = 0; i < n; i++) stepOnlineMatch(s, 0.05);
};
const keep = (s, id, extra, n) => {
  for (let i = 0; i < n; i++) {
    const p = s.players.find((p) => p.id === id);
    onlineInput(s, id, input(p.input.seq + 1, extra));
    tick(s);
  }
};
test('online roster has all current explicit loadouts, and base archive roster retains the two mission archives', () => {
  assert.equal(onlineHeroes.length, 65);
  for (const id of onlineHeroes) {
    const p = onlineProfile(id);
    assert(p.power.cost >= 0 && p.power.cooldown > 0);
    assert(Number.isFinite(p.damage));
  }
  assert.deepEqual(
    crewRoster.light.map((p) => p.id),
    ['yularen', 'satine']
  );
  assert.deepEqual(crewRoster.dark, []);
  assert(archiveContacts.every((p) => p.archive));
});
test('untrusted inputs cannot supply health, positions, velocity, damage, nonfinite aim or speed; duplicate actions rejected', () => {
  const s = match(),
    p = s.players[0];
  const start = { x: p.x, z: p.z, hp: p.hp };
  assert.equal(cleanOnlineInput(input(0, { yaw: NaN })), null);
  assert.equal(onlineInput(s, p.id, input(1, { x: 1e6, z: 1e6, hp: 99999, damage: 99999 })), true);
  tick(s);
  assert(Math.hypot(p.x - start.x, p.z - start.z) < 0.4);
  assert.equal(p.hp, start.hp);
  assert.equal(onlineInput(s, p.id, input(1, { x: 0 })), false);
  keep(s, p.id, { jump: 1 }, 2);
  const count = p.jumps;
  keep(s, p.id, { jump: 1 }, 2);
  assert.equal(p.jumps, count);
});
test('stale movement/fire stops without a release message; cover blocks actual swept bolts', () => {
  const s = match(),
    p = s.players[0],
    t = s.players[1];
  onlineInput(s, p.id, input(1, { x: 1 }));
  tick(s, 20);
  assert(p.x < 3);
  p.x = -10;
  p.z = -7;
  t.x = 10;
  t.z = -7;
  p.yaw = -Math.PI / 2;
  t.y = 0;
  keep(s, p.id, { fire: true }, 60);
  assert.equal(t.hp, t.maxHp);
  assert(!clearOnline(p, t, s.solids));
  assert(s.bolts.length < 128);
});
test('actual blaster shots settle two duel rounds once; mutual defeats do not invent a winner', () => {
  const s = match();
  faceOff(s);
  s.players[1].hp = 20;
  keep(s, 'p1', { fire: true }, 20);
  assert.equal(s.stage, 'round');
  assert.equal(s.players[0].score, 1);
  tick(s, 130);
  assert.equal(s.stage, 'combat');
  faceOff(s);
  s.players[1].hp = 20;
  keep(s, 'p1', { fire: true }, 30);
  assert.equal(s.stage, 'ended');
  assert.equal(s.winner, 'p1');
  tick(s, 40);
  assert.equal(s.players[0].score, 2);
  const tie = match();
  hurtOnline(tie, tie.players[0], 300, tie.players[1], true);
  hurtOnline(tie, tie.players[1], 300, tie.players[0], true);
  tick(tie);
  assert.equal(tie.stage, 'round');
  assert(tie.players.every((p) => p.score === 0));
});
test('saber guard is directional and costs energy; blaster aiming does not block damage', () => {
  const s = match('duel', 'anakin', 'rex'),
    p = s.players[0],
    t = s.players[1];
  onlineInput(s, p.id, input(1, { guard: true }));
  tick(s);
  const before = p.energy,
    hp = p.hp;
  t.x = p.x;
  t.z = p.z - 8;
  hurtOnline(s, p, 40, t);
  assert(p.hp > hp - 10);
  assert(p.energy < before);
  t.z = p.z + 8;
  hurtOnline(s, p, 40, t);
  assert(p.hp <= hp - 40);
  onlineInput(s, t.id, input(1, { guard: true }));
  tick(s);
  assert(!t.guard);
  const targetHp = t.hp;
  hurtOnline(s, t, 20, p);
  assert.equal(t.hp, targetHp - 20);
});
test('F revival locks movement, attack, jump and E, resets on release/distance/damage, and cannot revive a dead casualty', () => {
  const s = match('coop', 'rex', 'barriss'),
    [helper, t] = s.players;
  helper.x = 0;
  t.x = 1;
  helper.z = t.z = 0;
  hurtOnline(s, t, 300, helper, true);
  assert(t.down);
  keep(s, helper.id, { revive: true, x: 1, fire: true, ability: 1, jump: 1 }, 20);
  assert.equal(helper.x, 0);
  assert.equal(helper.y, 0);
  assert.equal(helper.cooldown, 0);
  assert.equal(s.bolts.length, 0);
  assert(t.reviveProgress > 0);
  keep(s, helper.id, {}, 1);
  assert.equal(t.reviveProgress, 0);
  keep(s, helper.id, { revive: true }, 20);
  hurtOnline(s, helper, 1, { x: 0, z: 1 }, true);
  tick(s);
  assert.equal(t.reviveProgress, 0);
  keep(s, helper.id, { revive: true }, 70);
  assert(!t.down);
  assert(t.hp >= t.maxHp * 0.4);
  assert(t.dodge > 0);
  hurtOnline(s, t, 300, helper, true);
  t.dodge = 0;
  hurtOnline(s, t, 300, helper, true);
  tick(s, 510);
  assert(t.dead);
  keep(s, helper.id, { revive: true }, 70);
  assert(t.dead);
});
test('both teammates down ends run; healing cannot resurrect; wave rewards require one valid choice per player', () => {
  const s = match('coop', 'barriss', 'rex'),
    [p, t] = s.players;
  p.x = t.x = 0;
  p.z = 0;
  t.z = -2;
  hurtOnline(s, t, 300, p, true);
  keep(s, p.id, { ability: 1 }, 1);
  assert(t.down);
  assert.equal(p.energy, 100);
  hurtOnline(s, p, 300, t, true);
  tick(s);
  assert.equal(s.stage, 'ended');
  const w = match('coop');
  for (let wave = 1; wave <= 3; wave++) {
    assert.equal(w.wave, wave);
    w.stage = 'combat';
    w.queue = [];
    tick(w);
    if (wave < 3) assert.equal(w.stage, 'countdown');
  }
  assert(w.players.every((p) => p.offers.length === 3));
  assert.equal(w.stage, 'upgrade');
  const ids = w.players.map((p) => p.offers[0]);
  assert.equal(chooseOnlinePerk(w, 'p1', 'bogus'), false);
  assert(chooseOnlinePerk(w, 'p1', ids[0]));
  assert.equal(chooseOnlinePerk(w, 'p1', ids[0]), false);
  tick(w);
  assert.equal(w.stage, 'upgrade');
  assert(chooseOnlinePerk(w, 'p2', ids[1]));
  tick(w);
  assert.equal(w.wave, 4);
  assert.equal(w.stage, 'countdown');
});
test('every online power has actual bounded effects, respects cover, and never consumes energy without a required target', () => {
  for (const hero of onlineHeroes) {
    const s = match('duel', hero, 'rex'),
      p = s.players[0],
      t = s.players[1];
    p.x = t.x = -12;
    p.z = 25;
    t.z = 23;
    if (hero === 'commandos') {
      s.companions[0].dead = true;
      s.companions[0].hp = 0;
    }
    p.yaw = 0;
    t.hp = 200;
    p.hp = Math.min(50, p.maxHp - 30);
    onlineInput(s, p.id, input(1, { ability: 1 }));
    tick(s);
    assert(p.cooldown > 0, hero);
    assert(onlineProfile(hero).power.cost === 0 || p.energy < 100, hero);
    assert(
      s.events.some((e) => e.type === 'ability'),
      hero
    );
    assert(t.hp >= 0 && t.hp <= 200, hero);
    for (let i = 0; i < 200; i++) assert(Number.isFinite(p[k(i)]));
  }
  const s = match('duel', 'vader');
  s.players[1].x = 40;
  keep(s, 'p1', { ability: 1 }, 1);
  assert.equal(s.players[0].energy, 100);
  assert.equal(s.players[0].cooldown, 0);
  function k(i) {
    return ['hp', 'energy', 'x', 'y', 'z'][i % 5];
  }
});
test('medical triage prefers the wounded teammate; ricochet hits three clear targets without shooting through cover', () => {
  const s = match('coop', 'barriss', 'rex'),
    p = s.players[0],
    t = s.players[1];
  p.x = t.x = 0;
  p.z = 3;
  t.z = 0;
  p.hp = 150;
  t.hp = 50;
  keep(s, p.id, { ability: 1 }, 1);
  assert.equal(t.hp, 85);
  assert.equal(p.hp, 150);
  const r = match('coop', 'crosshair', 'rex');
  r.players[0].x = 0;
  r.players[0].z = 8;
  r.enemies = [0, 1, 2].map((i) => ({
    id: 'e' + i,
    x: i,
    y: 0,
    z: 0,
    hp: 150,
    maxHp: 150,
    radius: 0.65,
    dead: false,
    fireClock: 999,
    stun: 0,
    choked: 0,
    attack: 0,
    type: 'troop',
    kind: 'droid',
    damage: 0,
  }));
  keep(r, 'p1', { ability: 1 }, 1);
  assert(r.enemies.every((e) => e.hp === 150 - onlineProfile('crosshair').power.damage));
  assert.equal(r.events.filter((e) => e.type === 'beam').length, 3);
});
test('jumping clears a continuous giant shockwave; grounded players are hit once, with cover respected', () => {
  const s = match('coop'),
    p = s.players[0],
    t = s.players[1];
  p.x = 0;
  p.z = 8;
  t.x = 0;
  t.z = 8;
  t.y = 2;
  t.vy = 1;
  s.enemies = [
    {
      id: 'e',
      x: 0,
      y: 0,
      z: 0,
      hp: 100,
      maxHp: 100,
      dead: false,
      stun: 100,
      choked: 0,
      attack: 0,
    },
  ];
  s.hazards = [
    {
      id: 1,
      type: 'wave',
      owner: 'e',
      x: 0,
      z: 0,
      age: 0.6,
      duration: 1.5,
      radius: 7.2,
      hit: [],
      damage: 30,
    },
  ];
  tick(s, 2);
  assert.equal(p.hp, p.maxHp - 30);
  assert.equal(t.hp, t.maxHp);
  tick(s, 4);
  assert.equal(p.hp, p.maxHp - 30);
});
test('navigation routes around solid walls and never walks an enemy through them; snapshots omit input/private state', () => {
  const solids = onlineSolids('geonosis'),
    nav = createOnlineNavigation(solids),
    p = { x: -24, z: 8, y: 0, radius: 0.65 },
    target = { x: -24, z: -22 };
  for (let i = 0; i < 600; i++) {
    nav.step(p, target, 5, 0.05);
    assert(!solidAt(solids, p.x, p.z, 0.6));
  }
  assert(Math.hypot(p.x - target.x, p.z - target.z) < 4);
  const s = match();
  onlineInput(s, 'p1', input(1, { fire: true }));
  tick(s);
  clearOnlineInputs(s);
  const snapshot = onlineSnapshot(s);
  assert(!('input' in snapshot.players[0]));
  assert(!JSON.stringify(snapshot).includes('token'));
  assert(!snapshot.players[0].guard);
});

test('Bad Batch support fires real friendly bolts from clear helper positions and expires while its owner is down', () => {
  const s = match('coop', 'echo', 'rex'),
    p = s.players[0];
  p.x = 0;
  p.z = 10;
  s.enemies = [
    {
      id: 'support-target',
      x: 0,
      y: 0,
      z: 0,
      hp: 1000,
      maxHp: 1000,
      radius: 0.65,
      dead: false,
      fireClock: 999,
      stun: 999,
      choked: 0,
      attack: 0,
      type: 'troop',
      kind: 'droid',
      damage: 0,
    },
  ];
  keep(s, p.id, { ability: 1 }, 1);
  assert(p.support > 4);
  assert(s.bolts.some((b) => b.owner === p.id && b.team === 'player' && Math.abs(b.x - p.x) > 1));
  hurtOnline(s, p, 1000, s.enemies[0], true);
  tick(s, 110);
  assert.equal(p.support, 0);
});

test('capped builds keep their bonuses and receive truthful resupply offers in long survival runs', () => {
  const s = match('coop');
  s.wave = 3;
  s.queue = [];
  for (const p of s.players) {
    p.perks = Object.fromEntries(
      onlinePerks.filter((p) => Number.isFinite(p.cap)).map((p) => [p.id, p.cap])
    );
    p.hp = 100;
    p.energy = 20;
  }
  tick(s);
  assert.equal(s.stage, 'upgrade');
  for (const p of s.players) {
    assert.deepEqual([...p.offers].sort(), ['barrier', 'lifeline', 'supplies']);
    const energy = p.energy;
    assert(chooseOnlinePerk(s, p.id, 'supplies'));
    assert.equal(p.perks.damage, 12);
    assert.equal(p.hp, Math.min(p.maxHp, 100 + 18 + 60 + 18));
    assert.equal(p.energy, Math.min(100, energy + 25));
  }
});

test('downed airborne teammates fall, and a grounded rescuer can revive on elevated cover', () => {
  const s = match('coop'),
    [p, t] = s.players;
  const platform = s.solids.find((w) => w.h === 1.4);
  p.x = t.x = platform.x;
  p.z = t.z = platform.z;
  p.y = t.y = platform.h;
  p.vy = t.vy = 0;
  p.jumps = t.jumps = 0;
  hurtOnline(s, t, 1000, p, true);
  keep(s, p.id, { revive: true }, 65);
  assert(!t.down);
  t.dodge = 0;
  t.y = 5;
  t.vy = 0;
  t.jumps = 1;
  hurtOnline(s, t, 1000, p, true);
  tick(s, 20);
  assert(t.y < 5);
  assert(t.y >= 1.4);
});

test('Soresu protects Obi-Wan from every direction without manual guard and expires normally', () => {
  const s = match('duel', 'obiwan', 'rex'),
    [p, t] = s.players;
  keep(s, p.id, { ability: 1 }, 1);
  assert(p.soresu > 5);
  assert(!p.guard);
  assert(p.cooldown > 17);
  const hp = p.hp;
  for (const z of [p.z - 8, p.z + 8]) {
    t.z = z;
    hurtOnline(s, p, 50, t, true);
    assert.equal(p.hp, hp);
  }
  keep(s, p.id, {}, 125);
  assert.equal(p.soresu, 0);
  hurtOnline(s, p, 20, t, true);
  assert.equal(p.hp, hp - 20);
});
test('front-facing projectile guard fully stops damage even with depleted energy', () => {
  const s = match('duel', 'anakin', 'rex'),
    [p, t] = s.players;
  p.guard = true;
  p.energy = 0;
  t.x = p.x + 8;
  t.z = p.z - 3;
  const hp = p.hp;
  hurtOnline(s, p, 20, t, false, true);
  assert.equal(p.hp, hp);
  t.z = p.z + 8;
  hurtOnline(s, p, 20, t, false, true);
  assert.equal(p.hp, hp - 20);
});

test('hurt events preserve actual fractional health loss and clamp overkill for shared voice thresholds', () => {
  const s = match('coop', 'rex', 'obiwan'),
    p = s.players[0],
    source = { x: p.x, z: p.z - 3 };
  const before = p.hp;
  hurtOnline(s, p, 0.2, source, true);
  hurtOnline(s, p, 0.2, source, true);
  let events = s.events.filter((e) => e.type === 'hit' && e.owner === p.id);
  assert(Math.abs(events.reduce((sum, e) => sum + e.amount, 0) - (before - p.hp)) < 1e-8);
  assert(events.every((e) => e.amount > 0 && e.amount < 1));
  hurtOnline(s, p, 9999, source, true);
  events = s.events.filter((e) => e.type === 'hit' && e.owner === p.id);
  assert(Math.abs(events.reduce((sum, e) => sum + e.amount, 0) - before) < 1e-8);
});

test('Fast track and Legendary airdrop give teammates independent reward waves', () => {
  const s = match('coop'),
    [a, b] = s.players;
  const clearWave = () => {
    s.stage = 'combat';
    s.queue = [];
    tick(s);
  };
  s.wave = 3;
  clearWave();
  a.offers = ['fastTrack'];
  b.offers = ['legendDrop'];
  assert(chooseOnlinePerk(s, a.id, 'fastTrack'));
  assert(chooseOnlinePerk(s, b.id, 'legendDrop'));
  tick(s);
  assert.equal(s.wave, 4);
  clearWave();
  assert.deepEqual(a.offers, []);
  assert.equal(b.offers.length, 3);
  assert(b.offers.some((id) => onlinePerks.find((p) => p.id === id).rarity === 'Legendary'));
  assert(chooseOnlinePerk(s, b.id, b.offers[1]));
  tick(s);
  assert.equal(s.wave, 5);
  clearWave();
  assert.equal(a.offers.length, 3);
  assert.deepEqual(b.offers, []);
  assert.equal(b.rewards.next, 6);
});
