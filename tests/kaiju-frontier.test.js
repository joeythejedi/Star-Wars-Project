import test from 'node:test';
import assert from 'node:assert/strict';
import { frontierKaijus, frontierAnatomy, frontierReady } from '../src/modes/kaiju/kaiju-frontier.js';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  currentPhase,
  fireKaiju,
  hitKaijuTarget,
  weakPoint,
  setKaijuPaused,
} from '../src/modes/kaiju/kaiju-simulation.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { kaijuRecordKey, readKaijuRecords, recordKaijuClear } from '../src/modes/kaiju/kaiju-records.js';
const advance = (s, n, input = {}) => {
  for (let i = 0; i < Math.ceil(n / 0.05); i++) stepKaiju(s, input, 0.05);
};
const live = (id) => {
  const s = createKaiju({ beast: id, difficulty: 'training', saber: 'vader' });
  beginKaiju(s);
  advance(s, 3);
  s.player.invulnerable = 999;
  return s;
};
test('five additions append after the original fifteen, each with its own arena and counter sequence', () => {
  assert.deepEqual(
    kaijus.slice(15, 20).map((k) => k.id),
    ['oggdo', 'terentatek', 'drexl', 'colo', 'fambaa']
  );
  assert.equal(new Set(frontierKaijus.map((k) => k.biome)).size, 5);
  for (const k of frontierKaijus) {
    assert.equal(k.phases.length, 3);
    assert.equal(new Set(k.phases.map((p) => p.role)).size, 2);
    assert(frontierAnatomy[k.id]);
  }
});
test('Oggdo tongue nodes require a committed lash and cannot be cut or interacted past the opening', () => {
  const s = live('oggdo'),
    t = s.targets[0];
  assert(!hitKaijuTarget(s, t.id, 120));
  advance(s, 1.7, { interact: true });
  assert.equal(s.completed, 0);
  s.attackIndex = 0;
  s.nextAttack = 0;
  s.attack = null;
  stepKaiju(s, {}, 0.05);
  assert.equal(s.attack.name, 'tongue-lash');
  assert(s.hazards.some((h) => h.tongue));
  assert(hitKaijuTarget(s, t.id, 120));
  assert(t.done);
  assert.equal(s.completed, 1);
});
test('Terentatek runes require the pulse recovery and numbered order, and its hide resists Force Choke', () => {
  const s = live('terentatek');
  s.recovery = 5;
  s.nextAttack = 8;
  s.recoveryFrom = 'claw';
  assert(!hitKaijuTarget(s, s.targets[0].id, 120));
  s.recoveryFrom = 'sith-pulse';
  assert(!hitKaijuTarget(s, s.targets[1].id, 120));
  assert(hitKaijuTarget(s, s.targets[0].id, 120));
  assert(hitKaijuTarget(s, s.targets[1].id, 120));
  // Reach the saber stage through the same bounded phase handoff used in play.
  assert(hitKaijuTarget(s, s.targets[2].id, 120));
  while (s.phase === 0) hitKaijuTarget(s, 'weak', 120);
  advance(s, 4.2);
  s.player.invulnerable = 999;
  s.recovery = 20;
  s.nextAttack = 25;
  for (const t of s.targets) hitKaijuTarget(s, t.id, 120);
  const weak = weakPoint(s);
  Object.assign(s.player, { x: weak.x, z: weak.z + 5, yaw: Math.PI });
  const hp = s.phaseHp;
  stepKaiju(s, { ability: true }, 0.05);
  assert.equal(s.phaseHp, hp);
  assert.equal(s.team.saber.energy, 100);
  assert.equal(s.team.saber.cooldown, 0);
  assert.match(s.message, /FORCE RESISTANT/);
});
test('new machinery requires the actual attack recovery, holds cancel, and pause/F preserve their locks', () => {
  for (const [beast, phase, opening] of [
    ['oggdo', 2, 'acid'],
    ['terentatek', 2, 'roar'],
    ['drexl', 0, 'swoop'],
    ['colo', 0, 'hydrojet'],
  ]) {
    const s = live(beast);
    s.phase = phase;
    const def = currentPhase(s);
    s.targets = Array.from({ length: def.count }, (_, i) => ({
      id: `fixture-${i}`,
      x: i * 5,
      z: 20,
      y: 1,
      hp: 80,
      done: false,
      armed: false,
    }));
    s.completed = 0;
    const t = s.targets[0];
    Object.assign(s.player, { x: t.x, z: t.z });
    s.attack = null;
    s.recovery = 6;
    s.nextAttack = 9;
    s.recoveryFrom = 'wrong';
    advance(s, 1.8, { interact: true });
    assert(!t.done, beast);
    s.recovery = 5;
    s.recoveryFrom = opening;
    advance(s, 0.8, { interact: true });
    assert(s.interaction?.progress > 0);
    stepKaiju(s, {}, 0.05);
    assert.equal(s.interaction, null);
    const p = { ...s.player };
    advance(s, 0.5, { interact: true, x: 1, z: 1, jump: true, dodge: true, ability: true });
    assert.equal(s.player.x, p.x);
    assert.equal(s.player.z, p.z);
    assert(!fireKaiju(s, t.id));
    setKaijuPaused(s, true);
    const frozen = structuredClone(s);
    advance(s, 2, { interact: true });
    assert.deepEqual(s, frozen);
    setKaijuPaused(s, false);
    s.recovery = 5;
    advance(s, 1.7, { interact: true });
    assert(t.done, beast);
  }
});
test('Drexl dives move the creature and attached sacs together, while Colo stays in its moonpool', () => {
  const d = live('drexl');
  d.phase = 2;
  const anchors = frontierAnatomy.drexl[2];
  d.targets = anchors.map((p, i) => ({
    id: `sac-${i}`,
    x: p[0],
    y: p[1],
    z: p[2],
    done: false,
    hp: 80,
  }));
  d.nextAttack = 0;
  d.attackIndex = 0;
  stepKaiju(d, {}, 0.05);
  assert.equal(d.attack.name, 'swoop');
  const start = { ...d.boss };
  advance(d, 2.2);
  assert(Math.hypot(d.boss.x - start.x, d.boss.z - start.z) > 1);
  assert(d.targets[0].y > anchors[0][1]);
  const c = live('colo');
  Object.assign(c.player, { x: 0, z: -7 });
  advance(c, 0.05);
  assert.equal(c.boss.x, 0);
  assert.equal(c.boss.z, -7);
  assert(Math.hypot(c.player.x - c.boss.x, c.player.z - c.boss.z) >= c.beast.bodyRadius + 2 - 0.01);
});
test('new victories append records without replacing existing encounters or touching campaign data', () => {
  const data = new Map([
      [
        kaijuRecordKey,
        JSON.stringify({ version: 1, encounters: { 'gorog:standard': { best: 123, clears: 4 } } }),
      ],
      ['outer-rim-fleet-v1', 'untouched'],
      ['outer-rim-campaign-v2', 'untouched'],
    ]),
    storage = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
  for (const beast of frontierKaijus) {
    const s = live(beast.id);
    s.status = 'won';
    s.time = 180;
    assert(recordKaijuClear(s, storage));
    assert(!recordKaijuClear(s, storage));
  }
  const r = readKaijuRecords(storage);
  assert.deepEqual(r.encounters['gorog:standard'], { best: 123, clears: 4 });
  assert.equal(Object.keys(r.encounters).length, 6);
  assert.equal(data.get('outer-rim-fleet-v1'), 'untouched');
  assert.equal(data.get('outer-rim-campaign-v2'), 'untouched');
});
