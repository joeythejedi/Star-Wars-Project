import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { finishCombatMotion } from '../src/combat/combat-motion.js';
function actor(kind = 'obiwan') {
  const root = new THREE.Group(),
    body = new THREE.Group(),
    arms = [new THREE.Group(), new THREE.Group()],
    head = new THREE.Group(),
    weapon = new THREE.Group();
  root.add(body);
  body.add(head, ...arms);
  arms[1].add(weapon);
  const legs = [new THREE.Group(), new THREE.Group()];
  body.add(...legs);
  return {
    kind,
    root,
    body,
    arms,
    head,
    weapon,
    legs,
    knees: [new THREE.Group(), new THREE.Group()],
    elbows: [new THREE.Group(), new THREE.Group()],
    isForce: true,
    combo: 0,
    hp: 100,
    energy: 50,
  };
}
function baseline(a) {
  for (const j of [a.body, a.head, ...a.arms, ...a.legs, ...a.elbows, ...a.knees, a.weapon]) {
    j.rotation.set(0, 0, 0);
    j.position.set(0, 0, 0);
  }
}
test('final skeleton blending removes idle/guard snaps and converges independently of frame rate', () => {
  const sample = (fps) => {
    const a = actor();
    finishCombatMotion(a, 0);
    for (let i = 1; i <= fps; i++) {
      baseline(a);
      a.arms[1].rotation.x = 1.2;
      finishCombatMotion(a, i / fps, { guard: true });
      if (i === 1) assert(a.arms[1].rotation.x > 0 && a.arms[1].rotation.x < 1.2);
    }
    return a.arms[1].quaternion;
  };
  assert(sample(60).angleTo(sample(120)) < 1e-6);
});
test('duel saber wind-ups reach a large follow-through, settle smoothly and cannot move or roll the gameplay root', () => {
  const a = actor('vader');
  a.root.position.set(4, 0, 7);
  a.root.rotation.y = 1.2;
  const before = a.root.matrix.clone();
  a.root.updateMatrix();
  const root = a.root.matrix.clone();
  let wind, impact;
  for (let i = 0; i <= 60; i++) {
    baseline(a);
    finishCombatMotion(a, i / 60, { castKind: 'strike', castProgress: Math.max(0.001, i / 60) });
    if (i === 39) wind = a.arms[1].rotation.z;
    if (i === 60) impact = a.arms[1].rotation.z;
  }
  assert(wind > 0.5 && impact < -0.3, 'wind-up and release must cross through the strike');
  baseline(a);
  finishCombatMotion(a, 1.02);
  assert(Math.abs(a.arms[1].rotation.z) > 0.2, 'follow-through survives the cast timer ending');
  for (let i = 2; i < 120; i++) {
    baseline(a);
    finishCombatMotion(a, 1 + i / 60);
  }
  assert(Math.abs(a.arms[1].rotation.z) < 0.001);
  a.root.updateMatrix();
  assert.deepEqual(a.root.matrix, root);
  assert.equal(a.hp, 100);
  assert.equal(a.energy, 50);
});
test('F work flushes animation momentum, and Grievous spin joints retain their authored rotations', () => {
  const a = actor('grievous');
  finishCombatMotion(a, 0);
  a.defending = true;
  for (let i = 1; i <= 200; i++) {
    baseline(a);
    a.arms[0].rotation.x = i * 0.4;
    const authored = a.arms[0].quaternion.clone();
    finishCombatMotion(a, i / 60, { attack: 1 });
    assert(a.arms[0].quaternion.angleTo(authored) < 1e-6);
    assert.equal(a.root.rotation.x, 0);
    assert.equal(a.root.rotation.z, 0);
  }
  a.defending = false;
  baseline(a);
  finishCombatMotion(a, 4, { working: true, castKind: 'strike', castProgress: 0.8 });
  assert.equal(a.body.rotation.y, 0);
  assert.equal(a.arms[1].rotation.z, 0);
  assert.equal(a.combatMotion.joints.size, 0);
});

test('duel grenade flight follows the actual cast clock, cancels with its owner and never draws a floor marker', async () => {
  const { duelWindup, stepDuelWindup } = await import('../src/modes/boss-battle/boss-battle-presentation.js');
  const a = actor('rex');
  a.duelCycle = 1;
  a.castTime = 2;
  const scene = new THREE.Scene(),
    target = new THREE.Vector3(8, 0, -10);
  const cue = duelWindup(scene, a, target, 4, 2, '#78caff', 'grenade');
  assert(cue);
  stepDuelWindup(cue);
  const held = cue.mesh.position.clone();
  a.castTime = 0.2;
  stepDuelWindup(cue);
  assert(cue.mesh.position.distanceTo(target) < held.distanceTo(target));
  const frozen = cue.mesh.position.clone();
  cue.life -= 0.1;
  stepDuelWindup(cue);
  assert.deepEqual(cue.mesh.position, frozen, 'presentation must not outrun a frozen cast');
  a.duelCycle++;
  stepDuelWindup(cue);
  assert.equal(cue.life, 0);
  assert.equal(duelWindup(scene, a, target, 3, 1, '#fff', 'strike'), null);
  cue.mesh.geometry.dispose();
  cue.mesh.material.dispose();
});
