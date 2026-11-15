import test from 'node:test';
import assert from 'node:assert/strict';
import { expandedKaijus, expansionInteractionReady } from '../src/modes/kaiju/kaiju-expansion.js';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  hitKaijuTarget,
  targetReady,
  currentPhase,
} from '../src/modes/kaiju/kaiju-simulation.js';
import { kaijuRecordKey, recordKaijuClear, readKaijuRecords } from '../src/modes/kaiju/kaiju-records.js';
const advance = (s, seconds, input = {}) => {
  for (let i = 0; i < Math.ceil(seconds / 0.05); i++) stepKaiju(s, input, 0.05);
};
function live(id) {
  const s = createKaiju({ beast: id, difficulty: 'training' });
  beginKaiju(s);
  advance(s, 3);
  s.player.invulnerable = 100;
  return s;
}
function reach(s, wanted) {
  for (let phase = 0; phase < wanted; phase++) {
    for (const t of s.targets) {
      if (currentPhase(s).mechanic === 'relay') {
        Object.assign(s.player, { x: t.x, z: t.z });
        advance(s, 1.7, { interact: true });
      } else {
        s.recovery = 10;
        hitKaijuTarget(s, t.id, 100);
      }
      assert.equal(t.done, true);
    }
    s.recovery = 30;
    while (s.phase === phase) assert.equal(hitKaijuTarget(s, 'weak', 120), true);
    advance(s, 4.2);
    s.player.invulnerable = 100;
  }
}
test('the five additions have independent encounter scripts rather than duplicating the original creatures', () => {
  assert.deepEqual(
    expandedKaijus.map((k) => k.id),
    ['roggwart', 'rathtar', 'summa', 'gundark', 'mythosaur']
  );
  assert.equal(new Set(expandedKaijus.map((k) => k.biome)).size, 5);
  for (const k of expandedKaijus) {
    assert.equal(k.phases.length, 3);
    assert.equal(k.phases[1].role, k.id === 'gundark' ? 'blaster' : 'saber');
  }
});
test('command relays accept any order once each and cannot be completed by shooting', () => {
  const s = live('roggwart'),
    [first, later] = s.targets;
  Object.assign(s.player, { x: later.x, z: later.z });
  advance(s, 1.8, { interact: true });
  assert.equal(s.completed, 1);
  assert.equal(later.done, true);
  advance(s, 1.8, { interact: true });
  assert.equal(s.completed, 1);
  assert.equal(hitKaijuTarget(s, first.id, 100), false);
  Object.assign(s.player, { x: first.x, z: first.z });
  advance(s, 1.8, { interact: true });
  assert.equal(first.done, true);
  assert.equal(expansionInteractionReady(s, later), false);
  assert.equal(s.completed, 2);
});
test('transformers, bulkheads and plasma vents require their specific opening before a held interaction counts', () => {
  for (const [id, window] of [
    ['roggwart', 'tail'],
    ['rathtar', 'roll'],
    ['summa', 'pull'],
  ]) {
    const s = live(id);
    reach(s, 2);
    const t = s.targets[0];
    Object.assign(s.player, { x: t.x, z: t.z });
    s.attack = null;
    s.nextAttack = 30;
    s.recovery = 10;
    s.recoveryFrom = 'rock';
    advance(s, 1.8, { interact: true });
    assert.equal(t.done, false, `${id} accepted a wrong window`);
    if (window === 'pull')
      s.attack = { name: 'pull', age: 0, duration: 5, from: { ...s.boss }, to: { ...s.player } };
    else s.recoveryFrom = window;
    advance(s, 1.8, { interact: true });
    assert.equal(t.done, true, `${id} rejected its real opening`);
  }
});
test('tether spools only catch a Mythosaur that has just finished an actual breach', () => {
  const s = live('mythosaur'),
    t = s.targets[0];
  s.recovery = 4;
  s.recoveryFrom = 'tail';
  assert.equal(targetReady(s, t), false);
  assert.equal(hitKaijuTarget(s, t.id, 100), false);
  s.attack = null;
  s.nextAttack = 0;
  s.attackIndex = 0;
  advance(s, 0.05);
  assert.equal(s.attack.name, 'breach');
  advance(s, 3);
  assert.equal(s.recoveryFrom, 'breach');
  assert.equal(targetReady(s, t), true);
  hitKaijuTarget(s, t.id, 26);
  assert.equal(t.done, true);
  assert.equal(s.completed, 1);
});
test('gravity wells pull before discharge, respect the F lock, and keep the leviathan anchored', () => {
  const s = live('summa');
  s.nextAttack = 0;
  advance(s, 0.05);
  const h = s.hazards[0];
  s.player.x = h.x + 5;
  s.player.z = h.z;
  const hp = s.team.blaster.hp,
    x = s.player.x;
  advance(s, 0.2);
  assert.ok(s.player.x < x);
  assert.equal(s.team.blaster.hp, hp);
  const locked = s.player.x;
  advance(s, 0.2, { interact: true });
  assert.equal(s.player.x, locked);
  assert.equal(s.boss.x, 0);
  assert.equal(s.boss.z, -7);
});
test('expanded creature records append without changing legacy wins or story saves', () => {
  const data = new Map([
    [
      kaijuRecordKey,
      JSON.stringify({ version: 1, encounters: { 'gorog:training': { best: 123, clears: 4 } } }),
    ],
    ['outer-rim-campaign-v2', 'legacy chronicle'],
  ]);
  const storage = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) },
    s = live('roggwart');
  s.status = 'won';
  s.time = 145;
  recordKaijuClear(s, storage);
  const records = readKaijuRecords(storage);
  assert.deepEqual(records.encounters['gorog:training'], { best: 123, clears: 4 });
  assert.equal(records.encounters['roggwart:training'].best, 145);
  assert.equal(data.get('outer-rim-campaign-v2'), 'legacy chronicle');
});

test('the Rathtar rolls around its centre of mass without vanishing below the cargo deck', async () => {
  const { THREE } = await import('../src/world/geometry/frontlines-primitives.js');
  const { buildKaiju, animateKaiju } = await import('../src/modes/kaiju/kaiju-models.js');
  const s = live('rathtar'),
    rig = buildKaiju(s.beast, new THREE.Scene());
  for (let i = 0; i <= 20; i++) {
    s.time = i * 0.1;
    s.attack = { name: 'roll', age: (i / 20) * 3, duration: 3 };
    animateKaiju(rig, s, 0.05);
    rig.root.updateMatrixWorld(true);
    const center = rig.body.localToWorld(new THREE.Vector3(0, 5, 0));
    assert.ok(center.y > 4.7 && center.y < 5.3, `rolling mass left the floor: ${center.y}`);
    assert.ok(
      Math.hypot(center.x - s.boss.x, center.z - s.boss.z) < 0.2,
      'roll pivot drifted away from its collision body'
    );
  }
  const surfaces = new Set(),
    textures = new Set();
  rig.root.traverse((o) => {
    o.geometry?.dispose();
    if (o.material) {
      surfaces.add(o.material);
      for (const t of Object.values(o.material)) if (t?.isTexture) textures.add(t);
    }
  });
  surfaces.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
});
