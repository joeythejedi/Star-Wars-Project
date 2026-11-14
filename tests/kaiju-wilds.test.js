import test from 'node:test';
import assert from 'node:assert/strict';
import { wildsKaijus, prepareWildsProps } from '../src/modes/kaiju/kaiju-wilds.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import {
  targetReady,
  createKaiju,
  beginKaiju,
  stepKaiju,
  currentPhase,
  hitKaijuTarget,
  fireKaiju,
  vulnerable,
  activeHealth,
  setKaijuPaused,
} from '../src/modes/kaiju/kaiju-simulation.js';
import { kaijuRecordKey, recordKaijuClear, readKaijuRecords } from '../src/modes/kaiju/kaiju-records.js';
const advance = (s, n, input = {}) => {
  for (let i = 0; i < Math.ceil(n / 0.05); i++) stepKaiju(s, input, 0.05);
};
const live = (id) => {
  const s = createKaiju({ beast: id, difficulty: 'training' });
  beginKaiju(s);
  advance(s, 3);
  s.player.invulnerable = 999;
  s.nextAttack = 999;
  return s;
};
const hold = (s, t, n = 1.7) => {
  Object.assign(s.player, { x: t.x, z: t.z });
  advance(s, n, { interact: true });
};
test('five new encounters append after the earlier twenty without changing old identifiers or phase order', () => {
  assert.deepEqual(
    kaijus.slice(20, 25).map((k) => k.id),
    ['krykna', 'mudhorn', 'gorax', 'klorslug', 'mynock']
  );
  assert.deepEqual(
    kaijus.slice(15, 20).map((k) => k.id),
    ['oggdo', 'terentatek', 'drexl', 'colo', 'fambaa']
  );
  assert.equal(new Set(wildsKaijus.map((k) => k.biome)).size, 5);
  for (const k of wildsKaijus) {
    assert.equal(k.phases.length, 3);
    assert.equal(new Set(k.phases.map((p) => p.role)).size, 2);
  }
});
test('Mynock feeder pairs expire, reject unrelated partners, pause safely, and count only complete matching pairs', () => {
  const s = live('mynock'),
    [a, b, c, d] = s.targets;
  assert(!hitKaijuTarget(s, a.id, 120));
  hold(s, a);
  assert(a.armed);
  assert.equal(s.completed, 0);
  assert(!vulnerable(s));
  const link = s.powerLink.id;
  hold(s, c);
  assert.equal(s.powerLink.id, link);
  assert(!c.armed);
  assert.equal(s.interaction, null);
  setKaijuPaused(s, true);
  const frozen = structuredClone(s);
  advance(s, 100, { interact: true });
  assert.deepEqual(s, frozen);
  setKaijuPaused(s, false);
  advance(s, 13);
  assert.equal(s.powerLink, null);
  assert(!a.armed);
  assert.equal(s.completed, 0);
  hold(s, a);
  hold(s, b);
  assert(a.done && b.done);
  assert.equal(s.completed, 2);
  assert(!vulnerable(s));
  const completed = s.completed;
  hold(s, a);
  assert.equal(s.completed, completed);
  hold(s, c);
  hold(s, d);
  assert.equal(s.completed, 4);
  assert(vulnerable(s));
  assert.equal(s.powerLink, null);
});
test('partial paired holds cancel on release and F still locks movement, dodge, attacks and abilities', () => {
  const s = live('mynock'),
    t = s.targets[0];
  hold(s, t, 0.8);
  assert(s.interaction?.progress > 0.5);
  stepKaiju(s, {}, 0.05);
  assert.equal(s.interaction, null);
  assert(!t.armed);
  const start = { ...s.player };
  advance(s, 0.3, { interact: true, x: 1, z: 1, jump: true, dodge: true, ability: true });
  assert.equal(s.player.x, start.x);
  assert.equal(s.player.z, start.z);
  assert.equal(s.player.y, 0);
  assert.equal(s.team.blaster.energy, 100);
  assert.equal(s.team.blaster.cooldown, 0);
  assert(!fireKaiju(s, t.id));
  assert.equal(s.completed, 0);
});
test('sonic beacons accept any order during the correct recovery; steam and gantries require their named recovery', () => {
  for (const [id, phase, opening] of [
    ['krykna', 2, 'sonic-hiss'],
    ['mudhorn', 2, 'mud-fling'],
    ['gorax', 0, 'timber-slam'],
  ]) {
    const s = live(id);
    s.phase = phase;
    const p = currentPhase(s);
    s.targets = Array.from({ length: p.count }, (_, i) => ({
      id: `t-${i}`,
      x: i * 8,
      z: 20,
      y: 1,
      hp: 80,
      done: false,
      armed: false,
    }));
    s.completed = 0;
    s.attack = null;
    s.recovery = 6;
    s.recoveryFrom = 'wrong';
    hold(s, s.targets[0]);
    assert(!s.targets[0].done, id);
    s.recovery = 6;
    s.recoveryFrom = opening;
    if (id === 'krykna') {
      hold(s, s.targets[1]);
      assert(s.targets[1].done);
      const completed = s.completed;
      hold(s, s.targets[1]);
      assert.equal(s.completed, completed);
      s.recovery = 6;
    }
    hold(s, s.targets[0]);
    assert(s.targets[0].done, id);
    assert(!hitKaijuTarget(s, s.targets[1].id, 120));
  }
});
test('web anchors and carapace plates open only during their active attack, and spore vents cannot use a recovery instead', () => {
  for (const [id, name] of [
    ['krykna', 'webcast'],
    ['klorslug', 'molt'],
  ]) {
    const s = live(id),
      t = s.targets[0];
    assert(!hitKaijuTarget(s, t.id, 120));
    s.recovery = 0;
    s.attack = { name, age: 0, duration: 6, from: { ...s.boss }, to: { ...s.player } };
    assert(hitKaijuTarget(s, t.id, 120));
    assert(t.done);
  }
  const s = live('klorslug');
  s.phase = 2;
  s.targets = [{ id: 'vent', x: 0, z: 20, y: 1, done: false, armed: false, hp: 80 }];
  s.completed = 0;
  s.recovery = 6;
  s.recoveryFrom = 'spore-roar';
  hold(s, s.targets[0]);
  assert(!s.targets[0].done);
  s.attack = { name: 'spore-roar', age: 0, duration: 6, from: { ...s.boss }, to: { ...s.player } };
  hold(s, s.targets[0]);
  assert(s.targets[0].done);
});
test('ion blooms drain energy once per damaging hazard, while dodge and pause prevent drain', () => {
  for (const dodging of [false, true]) {
    const s = live('mynock');
    s.player.invulnerable = 0;
    s.player.dodge = dodging ? 20 : 0;
    Object.assign(s.player, { x: 10, z: 0 });
    s.attackIndex = 0;
    s.nextAttack = 0;
    stepKaiju(s, {}, 0.05);
    assert.equal(s.attack.name, 'ion-bloom');
    const h = s.hazards[0];
    assert(h.energyDrain > 0);
    const hp = activeHealth(s).hp;
    advance(s, h.warning + 0.08);
    if (dodging) {
      assert.equal(activeHealth(s).hp, hp);
      assert.equal(activeHealth(s).energy, 100);
    } else {
      assert(activeHealth(s).hp < hp);
      assert(activeHealth(s).energy < 90);
      const e = activeHealth(s).energy;
      advance(s, 0.2);
      assert(activeHealth(s).energy >= e, 'same persistent ring cannot drain repeatedly');
    }
    setKaijuPaused(s, true);
    const frozen = structuredClone(s);
    advance(s, 3);
    assert.deepEqual(s, frozen);
  }
});
test('new brood calls are bounded and targetable, and successful records preserve existing battles and campaign saves', () => {
  for (const id of ['klorslug', 'mynock']) {
    const s = live(id);
    s.broodClock = 0;
    s.recovery = 0;
    stepKaiju(s, {}, 0.05);
    assert.equal(s.minions.length, 2);
    assert(s.minions.every((m) => m.name.includes(id === 'mynock' ? 'Mynock' : 'slug')));
    s.broodClock = 0;
    advance(s, 3);
    assert.equal(s.minions.length, 2);
    const m = s.minions[0];
    s.powerLink = id === 'mynock' ? { id: s.targets[0].id, expires: s.phaseTime + 10 } : null;
    assert(targetReady(s, m), 'helper enemies remain targetable outside boss counter openings');
    assert(hitKaijuTarget(s, m.id, 120));
    assert.equal(s.minions.length, 1);
  }
  const data = new Map([
      [
        kaijuRecordKey,
        JSON.stringify({ version: 1, encounters: { 'oggdo:standard': { best: 100, clears: 2 } } }),
      ],
      ['outer-rim-fleet-v1', 'untouched'],
    ]),
    storage = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
  for (const k of wildsKaijus) {
    const s = live(k.id);
    s.status = 'won';
    s.time = 230;
    assert(recordKaijuClear(s, storage));
    assert(!recordKaijuClear(s, storage));
  }
  const records = readKaijuRecords(storage);
  assert.deepEqual(records.encounters['oggdo:standard'], { best: 100, clears: 2 });
  assert.equal(Object.keys(records.encounters).length, 6);
  assert.equal(data.get('outer-rim-fleet-v1'), 'untouched');
});
