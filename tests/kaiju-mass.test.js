import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { buildKaiju, animateKaiju } from '../src/modes/kaiju/kaiju-models.js';
import { createKaiju, beginKaiju, hitKaijuTarget } from '../src/modes/kaiju/kaiju-simulation.js';
import { kaijuMassProfiles } from '../src/modes/kaiju/kaiju-weight.js';
function fixture(id) {
  const s = createKaiju({ beast: id, difficulty: 'training' });
  beginKaiju(s);
  s.transition = 0;
  s.attack = null;
  return { s, rig: buildKaiju(s.beast, new THREE.Scene()) };
}
function dispose(rig) {
  const geometry = new Set(),
    materials = new Set(),
    textures = new Set();
  rig.root.traverse((o) => {
    if (o.geometry) geometry.add(o.geometry);
    if (o.material) materials.add(o.material);
  });
  for (const m of materials) {
    for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
    m.dispose();
  }
  geometry.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
}
function pose(rig) {
  const values = [];
  rig.root.traverse((o) =>
    values.push(...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray())
  );
  return values;
}
test('every creature has finite mass, gait and stride; movement and pause leave simulation untouched', () => {
  assert.deepEqual(Object.keys(kaijuMassProfiles).sort(), kaijus.map((b) => b.id).sort());
  assert(new Set(Object.values(kaijuMassProfiles).map((p) => p.gait)).size >= 7);
  for (const beast of kaijus) {
    const { s, rig } = fixture(beast.id);
    for (let i = 0; i < 18; i++) {
      s.boss.x += 0.04;
      s.time += 0.05;
      const before = structuredClone(s);
      animateKaiju(rig, s, 0.05);
      assert.deepEqual(s, before);
      assert(pose(rig).every(Number.isFinite), beast.id);
    }
    const before = pose(rig),
      phase = rig.weightMotion.phase,
      speed = rig.weightMotion.speed;
    for (let i = 0; i < 12; i++) animateKaiju(rig, s, 0);
    const paused = pose(rig);
    assert.equal(paused.length, before.length);
    assert(
      paused.every((v, i) => Math.abs(v - before[i]) < 1e-8),
      beast.id + ' pause pose'
    );
    assert.equal(rig.weightMotion.phase, phase);
    assert.equal(rig.weightMotion.speed, speed);
    dispose(rig);
  }
});
test('bipeds, quadrupeds and articulated crawlers plant actual feet while moving without stretching beyond anatomy', () => {
  for (const id of ['rancor', 'wampa', 'gorog', 'reek', 'krykna', 'acklay']) {
    const { s, rig } = fixture(id);
    assert(rig.feet.length >= 2);
    if (id === 'krykna') assert.equal(rig.feet.length, 8);
    let contacts = 0;
    const world = new THREE.Vector3();
    for (let i = 0; i < 45; i++) {
      s.boss.z += 0.06;
      s.time += 0.05;
      animateKaiju(rig, s, 0.05);
      rig.root.updateMatrixWorld(true);
      for (const f of rig.feet) {
        assert(f.hip.scale.x <= 1.080001);
        if (f.planted && rig.weightMotion.speed > 0.8) {
          contacts++;
          assert(f.foot.getWorldPosition(world).distanceTo(f.anchor) < 0.2, id + ' foot slides');
        }
      }
    }
    assert(contacts > 20);
    s.attack = { name: 'leap', age: 0, duration: 3, id: 'review' };
    animateKaiju(rig, s, 0.05);
    assert(
      rig.feet.every((f) => !f.planted && !f.applied),
      'airborne attacks retain free feet'
    );
    dispose(rig);
  }
});
test('injury recoils away from the actual attacker, preserves wear, ignores armour and phase resets, and never cancels attacks', () => {
  for (const sign of [-1, 1]) {
    const { s, rig } = fixture('rancor');
    s.player.x = s.boss.x + sign * 10;
    s.player.z = s.boss.z;
    s.bossYaw = 0;
    animateKaiju(rig, s, 0.05);
    const base = rig.body.position.x,
      original = rig.surfaces.skin.color.clone();
    s.phaseHp -= 40;
    animateKaiju(rig, s, 0.05);
    assert((rig.body.position.x - base) * sign < 0);
    assert(rig.creatureReaction.pulse > 0);
    assert(rig.creatureReaction.wear > 0);
    assert(rig.surfaces.skin.color.getHex() !== original.getHex());
    const wear = rig.creatureReaction.wear;
    for (let i = 0; i < 20; i++) animateKaiju(rig, s, 0.05);
    assert(Math.abs(rig.body.position.x - base) < 1e-9);
    assert.equal(rig.creatureReaction.wear, wear);
    s.phase++;
    s.phaseHp = 50;
    animateKaiju(rig, s, 0.05);
    assert.equal(rig.creatureReaction.pulse, 0);
    assert.equal(rig.creatureReaction.wear, wear);
    s.arena = true;
    s.phase++;
    s.phaseHp -= 10;
    animateKaiju(rig, s, 0.05);
    assert(
      rig.creatureReaction.wear > wear,
      'Arena continuous HP damage remains real across a stage boundary'
    );
    s.attack = { name: 'fist', age: 0, duration: 4, id: 'test' };
    s.phaseHp -= 10;
    const before = structuredClone(s);
    animateKaiju(rig, s, 0.05);
    assert.deepEqual(s, before);
    assert(rig.creatureReaction.offsets.armX.every((n) => n === 0));
    dispose(rig);
  }
});

test('rejected armour creates no injury, while an actual weak-point hit changes the body and small hits remain readable', () => {
  const { s, rig } = fixture('wampa');
  animateKaiju(rig, s, 0.05);
  assert.equal(hitKaijuTarget(s, 'weak', 10), false);
  animateKaiju(rig, s, 0.05);
  assert.equal(rig.creatureReaction.wear, 0);
  assert.equal(rig.creatureReaction.pulse, 0);
  s.completed = s.beast.phases[s.phase].count;
  s.recovery = 3;
  assert(hitKaijuTarget(s, 'weak', 10));
  animateKaiju(rig, s, 0.05);
  assert(rig.creatureReaction.pulse > 0);
  assert(rig.creatureReaction.wear > 0);
  dispose(rig);
});

test('scripted Exogorth frost keeps its authored colour and roughness over injury wear', () => {
  const { s, rig } = fixture('exogorth');
  animateKaiju(rig, s, 0.05);
  s.phaseHp -= 80;
  animateKaiju(rig, s, 0.05);
  assert(rig.creatureReaction.wear > 0);
  s.phase = 2;
  s.completed = 1;
  animateKaiju(rig, s, 0.05);
  assert(Math.abs(rig.surfaces.skin.roughness - (0.9 - 0.5 / s.beast.phases[2].count)) < 1e-10);
  const expected = new THREE.Color(s.beast.color).lerp(
    new THREE.Color('#b2d7e4'),
    0.8 / s.beast.phases[2].count
  );
  assert(rig.surfaces.skin.color.equals(expected));
  dispose(rig);
});
