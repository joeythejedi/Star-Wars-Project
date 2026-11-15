import { kaijuAttackActions } from '../src/modes/kaiju/kaiju-choreography.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { kaijus, kaijuDifficulties } from '../src/modes/kaiju/kaiju-content.js';
import { buildKaiju, animateKaiju } from '../src/modes/kaiju/kaiju-models.js';
import { createKaiju, beginKaiju, stepKaiju, setKaijuPaused } from '../src/modes/kaiju/kaiju-simulation.js';
import { drawKaijuAttack } from '../src/modes/kaiju/kaiju-attack-effects.js';
import {
  buildInteractionProp,
  updateInteractionProp,
  stationMechanics,
} from '../src/modes/kaiju/kaiju-interaction-props.js';
const live = (id, name, difficulty = 'training') => {
  const s = createKaiju({ beast: id, difficulty });
  s.beast = structuredClone(s.beast);
  if (name) s.beast.phases[0].attacks = [name];
  beginKaiju(s);
  for (let i = 0; i < 61; i++) stepKaiju(s, {}, 0.05);
  s.transition = 0;
  s.recovery = 0;
  s.nextAttack = 0;
  stepKaiju(s, {}, 0.05);
  return s;
};
function at(s, age) {
  s.attack.age = age;
  s.hazards.forEach((h) => (h.age = age));
}
function finite(root) {
  root.traverse((o) =>
    assert(
      [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(
        Number.isFinite
      )
    )
  );
}
function dispose(root) {
  const mats = new Set(),
    textures = new Set();
  root.traverse((o) => {
    o.geometry?.dispose();
    if (o.material) mats.add(o.material);
  });
  mats.forEach((m) => {
    Object.values(m).forEach((v) => {
      if (v?.isTexture) textures.add(v);
    });
    m.dispose();
  });
  textures.forEach((t) => t.dispose());
}
test('Gorog connected fists reach their committed impacts exactly when damage begins, at every difficulty', () => {
  for (const d of Object.keys(kaijuDifficulties)) {
    const s = live('gorog', 'double-fist', d),
      rig = buildKaiju(s.beast, new THREE.Scene());
    for (const [i, h] of s.hazards.entries()) {
      at(s, h.warning);
      animateKaiju(rig, s, 0.05);
      rig.root.updateMatrixWorld(true);
      const wrist = rig.arms[i].strikeArm.hand.getWorldPosition(new THREE.Vector3());
      assert(
        wrist.distanceTo(new THREE.Vector3(h.x, 1, h.z)) < 0.15,
        `${d} fist ${i}: ${wrist.toArray()}`
      );
    }
    at(s, 0);
    animateKaiju(rig, s, 0.05);
    rig.root.updateMatrixWorld(true);
    assert(
      rig.arms[0].strikeArm.hand.getWorldPosition(new THREE.Vector3()).y > 2,
      'arm must recover from the floor'
    );
    dispose(rig.root);
  }
});
test('every Kaiju’s authored attacks produce finite physical effects before and during its real damage window without floor disks', () => {
  const seen = new Set();
  for (const beast of kaijus)
    for (const name of new Set(beast.phases.flatMap((p) => p.attacks))) {
      assert(kaijuAttackActions[name], `${beast.id}: ${name} needs body choreography`);
      seen.add(name);
      const s = live(beast.id, name),
        rig = buildKaiju(s.beast, new THREE.Scene());
      assert(s.hazards.length, name);
      for (const fraction of [0.4, 0.9, 1.05]) {
        at(s, s.hazards[0].warning * fraction);
        animateKaiju(rig, s, 0.05);
        finite(rig.root);
        const group = new THREE.Group();
        s.hazards.forEach((h) => drawKaijuAttack(s, h, group));
        finite(group);
        group.traverse((o) =>
          assert(
            !['CircleGeometry', 'PlaneGeometry', 'RingGeometry'].includes(o.geometry?.type),
            `${name} must not rely on floor disks`
          )
        );
        // Direct melee is carried by the creature; other attacks must have a physical carrier.
        if (s.hazards[0].acid || s.hazards[0].falling || s.hazards[0].shape === 'ring')
          assert(group.children.length, name);
        dispose(group);
      }
      dispose(rig.root);
    }
  assert(seen.size >= 45);
});
test('animation and physical effects never mutate combat state; pause preserves the exact strike', () => {
  const s = live('gorog', 'fist'),
    rig = buildKaiju(s.beast, new THREE.Scene());
  at(s, s.hazards[0].warning * 0.9);
  const snapshot = structuredClone(s);
  for (let i = 0; i < 120; i++) animateKaiju(rig, s, 0.05);
  assert.deepEqual(s, snapshot);
  setKaijuPaused(s, true);
  const frozen = structuredClone(s);
  stepKaiju(s, { x: 1 }, 1);
  assert.deepEqual(s, frozen);
  const group = new THREE.Group();
  s.hazards.forEach((h) => drawKaijuAttack(s, h, group));
  assert.deepEqual(s, frozen);
  dispose(group);
  dispose(rig.root);
});
test('full-scale F stations have distinct substantial silhouettes, reachable service faces and visible completion changes', () => {
  const signatures = new Set();
  for (const m of stationMechanics) {
    const s = live('gorog');
    s.beast.phases[0].mechanic = m;
    const t = { id: 'counter', x: 10, y: 1.2, z: 10, done: false },
      group = new THREE.Group();
    assert(buildInteractionProp(s, t, group));
    const b = new THREE.Box3().setFromObject(group),
      size = b.getSize(new THREE.Vector3());
    assert(size.x >= 3 && size.y >= 2, m);
    assert(b.max.z < 1, 'service point must remain in front of the machinery');
    signatures.add(`${size.toArray().map((v) => v.toFixed(2))}:${group.children.length}`);
    s.interaction = { id: t.id, progress: 0.8 };
    updateInteractionProp(group, s, t, 0.1);
    assert(group.userData.stationGlow.emissiveIntensity > 0.6);
    t.done = true;
    updateInteractionProp(group, s, t, 0.1);
    assert.equal(group.userData.stationGlow.emissiveIntensity, 0.15);
    finite(group);
    dispose(group);
  }
  assert(signatures.size >= 10, 'stations must have genuinely varied machinery');
});

test('Gorax tree club lands along its committed lane before the secondary shockwave', () => {
  const s = live('gorax', 'timber-slam'),
    rig = buildKaiju(s.beast, new THREE.Scene()),
    h = s.hazards.find((h) => h.timber);
  at(s, h.warning);
  animateKaiju(rig, s, 0.05);
  rig.root.updateMatrixWorld(true);
  const club = rig.root.getObjectByName('gorax-club'),
    tip = club.localToWorld(new THREE.Vector3(0, 0, 11));
  assert(tip.distanceTo(new THREE.Vector3(h.end.x, 1, h.end.z)) < 0.3, tip.toArray().join(','));
  dispose(rig.root);
});

test('biting creatures open a hinged lower jaw and snap it shut at contact without stretching the skull', () => {
  const s = live('rancor', 'bite'),
    rig = buildKaiju(s.beast, new THREE.Scene()),
    h = s.hazards[0];
  at(s, h.warning * 0.65);
  animateKaiju(rig, s, 0.05);
  const open = rig.jaw.lowerJaw.rotation.x;
  at(s, h.warning);
  animateKaiju(rig, s, 0.05);
  assert(open > 0.6);
  assert(rig.jaw.lowerJaw.rotation.x < 0.1);
  assert.equal(rig.jaw.scale.y, 1);
  assert.equal(rig.jaw.lowerJaw.parent, rig.jaw);
  dispose(rig.root);
});
