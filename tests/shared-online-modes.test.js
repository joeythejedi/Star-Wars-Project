import { chooseArenaArrival } from '../src/modes/arena/arena-arrivals.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { getBattleDifficulty } from '../src/combat/frontlines-difficulty.js';
import {
  arenaRosters,
  arenaWavePlan,
  arenaHeroFamily,
  arenaPerkAllowed,
} from '../src/modes/arena/arena-shared-content.js';
import { arenaPerks, arenaOffers } from '../src/modes/arena/survival-arena-rules.js';
import { createSurvivalArenaLayout } from '../src/modes/arena/survival-arena-layouts.js';
import { createOnlineArenaLayout } from '../src/modes/online/online-arena-layouts.js';
import {
  onlineMaps,
  onlineDuelMaps,
  onlineProfile,
  onlinePerks,
  onlineFloorAt,
  solidAt,
} from '../src/modes/online/online-rules.js';
import {
  createOnlineMatch,
  stepOnlineMatch,
  onlineSnapshot,
  onlineInput,
} from '../src/modes/online/online-simulation.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
const players = [
  { id: 'a', hero: 'rex', name: 'A' },
  { id: 'b', hero: 'vader', name: 'B' },
];
test('co-op uses the identical layout function and every arena has several valid distributed gates', () => {
  assert.equal(createOnlineArenaLayout, createSurvivalArenaLayout);
  for (const [id] of onlineMaps) {
    const l = createOnlineArenaLayout(id);
    assert.ok(l.encounters.length >= 8, id);
    const directions = new Set(
      l.encounters.map(([x, z]) => Math.floor((Math.atan2(x, z + 5) + Math.PI) / (Math.PI / 2)))
    );
    assert.ok(directions.size >= 3, id);
    const recent = [],
      chosen = [];
    const s = createOnlineMatch({ mode: 'coop', map: id }, players);
    for (let i = 0; i < 4; i++)
      chosen.push(
        chooseArenaArrival(
          l,
          [{ x: 0, z: -5 }],
          [],
          (p) => !solidAt(s.solids, p.x, p.z, 0.65),
          recent
        )
      );
    assert.equal(
      new Set(chosen.map((p) => p.x + ':' + p.z)).size,
      4,
      id + ' rotates clear gates even after kills'
    );
  }
});
test('every co-op wave and encounter modifier is the canonical Arena plan, with no smaller online roster', () => {
  assert.equal(onlinePerks, arenaPerks);
  assert.ok(arenaRosters.troops.length > 40);
  assert.ok(arenaRosters.kaijus.length > 20);
  for (const difficulty of ['easy', 'normal', 'hard', 'nightmare'])
    for (const modifier of ['standard', 'rivals', 'beasts'])
      for (const wave of [1, 2, 3, 4, 6, 8, 14, 15, 24, 40]) {
        const s = createOnlineMatch(
          { mode: 'coop', map: 'geonosis', difficulty, modifier },
          players,
          () => 0.2
        );
        s.wave = wave - 1;
        s.stage = 'upgrade';
        s.players.forEach((p) => (p.choice = 'supplies'));
        stepOnlineMatch(s, 0.05);
        assert.deepEqual(
          s.plan,
          arenaWavePlan(wave, difficulty === 'normal' ? 'medium' : difficulty, modifier, () => 0.2)
        );
      }
});
test('every hero uses the single-player base health, primary damage, energy cost and cooldown', () => {
  for (const [id, h] of Object.entries(heroes))
    for (const difficulty of ['easy', 'normal', 'hard', 'nightmare']) {
      const p = onlineProfile(id, 'coop', difficulty),
        d = getBattleDifficulty(difficulty === 'normal' ? 'medium' : difficulty);
      assert.equal(p.health, Math.round((h.health || 100) * d.health), id);
      assert.equal(p.damage, (h.damage || 40) * d.damage, id);
      assert.equal(p.power.cost, h.cost, id);
      assert.equal(p.power.cooldown, h.cooldown, id);
      const offers = arenaOffers(
        {},
        () => 0.2,
        (perk) => arenaPerkAllowed(id, perk),
        arenaHeroFamily(id)
      );
      assert.equal(offers.length, 3);
    }
});
test('all Boss Battle maps have connected, valid human fighter arrivals', () => {
  assert.ok(onlineDuelMaps.length > 70);
  for (const [map] of onlineDuelMaps) {
    const s = createOnlineMatch({ mode: 'duel', map, rounds: 5 }, players);
    for (const p of s.players) {
      assert.equal(onlineFloorAt(s.solids, p.x, p.z, 0.65), 0, map);
      assert.ok(!solidAt(s.solids, p.x, p.z, 0.65), map);
    }
    assert.equal(typeof s.solids.map, 'function');
    assert.equal(s.duelMatch.snapshot().needed, 3);
  }
});
test('every Arena creature runs the same authored three-phase controller and publishes plain renderer snapshots', () => {
  for (const id of arenaRosters.kaijus) {
    const s = createOnlineMatch(
      { mode: 'coop', map: 'geonosis', difficulty: 'hard' },
      players,
      () => 0.2
    );
    s.stage = 'combat';
    s.wave = 6;
    s.queue = [{ type: 'kaiju', id }];
    for (const p of s.players) p.hp = p.maxHp = 1e7;
    for (let i = 0; i < 80; i++) stepOnlineMatch(s, 0.05);
    const e = s.enemies.find((e) => e.type === 'kaiju');
    assert.ok(e, id);
    assert.equal(e.arenaGiant.state.arena, true, id);
    assert.equal(
      e.arenaGiant.state.beast,
      kaijus.find((b) => b.id === id)
    );
    e.hp = e.maxHp * 0.2;
    stepOnlineMatch(s, 0.05);
    assert.equal(e.kaiju.phase, 2, id);
    assert.equal(e.arenaGiant.state.transition, 0, id);
    const snapshot = onlineSnapshot(s);
    assert.ok(!snapshot.enemies[0].arenaGiant);
    assert.doesNotThrow(() => JSON.stringify(snapshot));
  }
});

test('every troop and rival runs shared decisions without leaking headless actors into snapshots', () => {
  for (const type of ['troop', 'hero'])
    for (const id of arenaRosters[type === 'troop' ? 'troops' : 'heroes']) {
      const s = createOnlineMatch(
        { mode: 'coop', map: 'geonosis', difficulty: 'normal' },
        players,
        () => 0.2
      );
      s.stage = 'combat';
      s.wave = 1;
      s.queue = [{ type, id }];
      for (const p of s.players) p.hp = p.maxHp = 1e7;
      for (let i = 0; i < 65; i++) stepOnlineMatch(s, 0.05);
      for (const p of s.players) Object.assign(p, { x: 0, y: 0, z: 12 });
      const foe = s.enemies.find((e) => e.kind === id);
      if (foe) Object.assign(foe, { x: 0, y: 0, z: 0 });
      for (let i = 0; i < 440; i++) stepOnlineMatch(s, 0.05);
      assert.ok(
        s.enemies.some((e) => e.kind === id),
        id
      );
      const snapshot = onlineSnapshot(s);
      assert.doesNotThrow(() => JSON.stringify(snapshot), id);
      for (const e of snapshot.enemies) {
        assert.ok(!e.npc, id);
        assert.ok(Number.isFinite(e.x) && Number.isFinite(e.z) && Number.isFinite(e.hp), id);
      }
    }
});

test('ranged cadences use personal weapon intervals and Talzin fires her physical orb and held green secondary', () => {
  for (const [id, h] of Object.entries(heroes))
    if (h.fireInterval && !onlineProfile(id).saber)
      assert.equal(onlineProfile(id).cadence, h.fireInterval, id);
  const s = createOnlineMatch(
    { mode: 'coop', map: 'geonosis' },
    [
      { id: 'a', hero: 'talzin' },
      { id: 'b', hero: 'rex' },
    ],
    () => 0.2
  );
  s.stage = 'combat';
  s.wave = 1;
  s.queue = [{ type: 'troop', id: 'droid' }];
  s.spawnClock = 999;
  const p = s.players[0];
  p.x = 0;
  p.z = 12;
  onlineInput(s, p.id, { seq: 1, x: 0, z: 0, yaw: 0, pitch: 0, fire: true });
  stepOnlineMatch(s, 0.05);
  const orb = s.bolts.find((b) => b.kind === 'ichor');
  assert.ok(orb);
  assert.equal(Math.hypot(orb.vx, orb.vy, orb.vz), 37);
  assert(p.energy < 100);
  p.attack = 0;
  onlineInput(s, p.id, { seq: 2, x: 0, z: 0, yaw: 0, pitch: 0, guard: true });
  stepOnlineMatch(s, 0.05);
  assert.ok(s.events.some((e) => e.type === 'lightning' && e.color === '#67ef8a'));
  assert(!p.guard);
});

test('ordinary commandos close for warned melee and droidekas roll without shields, then deploy and recharge', () => {
  function setup(id) {
    const s = createOnlineMatch({ mode: 'coop', map: 'geonosis' }, players, () => 0.2);
    s.stage = 'combat';
    s.wave = 1;
    s.queue = [{ type: 'troop', id }];
    for (let i = 0; i < 65; i++) stepOnlineMatch(s, 0.05);
    s.queue = [{ type: 'troop', id: 'droid' }];
    s.spawnClock = 999;
    const e = s.enemies[0];
    Object.assign(e, { x: 0, y: 0, z: 0 });
    s.players.forEach((p, i) =>
      Object.assign(p, { x: i ? 10 : 0, z: i ? 20 : 2, hp: 1e6, maxHp: 1e6 })
    );
    return { s, e };
  }
  const { s, e } = setup('commando');
  e.npc.cooldown = 0;
  for (let i = 0; i < 20; i++) stepOnlineMatch(s, 0.05);
  assert(s.events.some((x) => x.type === 'swing' && x.owner === e.id));
  assert(s.players[0].hp < 1e6);
  assert(!s.bolts.some((b) => b.owner === e.id));
  const d = setup('droideka');
  d.s.players.forEach((p) => Object.assign(p, { x: 0, z: 30 }));
  stepOnlineMatch(d.s, 0.05);
  assert(d.e.rolling);
  assert.equal(d.e.shield, 0);
  d.s.players.forEach((p) => Object.assign(p, { x: d.e.x, z: d.e.z + 10 }));
  for (let i = 0; i < 30; i++) stepOnlineMatch(d.s, 0.05);
  assert(!d.e.rolling);
  assert(d.e.shield > 0);
});
