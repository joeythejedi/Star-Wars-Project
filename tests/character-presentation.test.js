import { animateCharacterFace } from '../src/characters/models/character-face.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createActor, animateActor } from '../src/characters/models/shared-character-actors.js';
import { updateCharacterSkin } from '../src/characters/models/character-skin.js';
import { finishCombatMotion } from '../src/combat/combat-motion.js';
import { animateLocomotion } from '../src/combat/frontlines-motion.js';
import { characterAbilityGesture } from '../src/characters/animation/character-presentation.js';
import { solveTwoBoneLimb } from '../src/characters/animation/character-footwork.js';
import { poseCharacterDance, clearCharacterDance } from '../src/characters/animation/character-dances.js';
import { poseCharacterDefeat } from '../src/characters/animation/character-defeat-motion.js';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
const paint = new Proxy(
  {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) };
const actor = (id = 'rex') => createActor(id, new THREE.Scene(), { authored: false });
function frame(
  a,
  t,
  {
    moving = 0,
    attack = 0,
    guard = false,
    reload = -1,
    grounded = true,
    working = false,
    floorAt = () => 0,
    vertical = 0,
  } = {}
) {
  animateActor(a, t, moving, attack, guard, reload);
  a.presentationControls = { grounded, working, floorAt };
  animateLocomotion(a, 0.016, {
    moving,
    sprinting: moving > 1,
    vertical,
    grounded,
    landing: false,
    yaw: a.root.rotation.y,
  });
  finishCombatMotion(a, t, { attack, guard, working });
  updateCharacterSkin(a);
}
function finite(a) {
  a.root.traverse((o) =>
    assert(
      [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(
        Number.isFinite
      ),
      a.kind
    )
  );
}
function dispose(a) {
  const mats = new Set(),
    textures = new Set();
  a.root.traverse((o) => {
    o.geometry?.dispose();
    if (o.material) mats.add(o.material);
  });
  for (const m of mats) {
    for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
    m.dispose();
  }
  textures.forEach((t) => t.dispose());
}
test('all forty rigs have finite direction-aware strides, ground soles, upright roots and immutable gameplay values', () => {
  const styles = new Set();
  for (const id of Object.keys(heroes)) {
    const a = actor(id);
    a.presentationTestHealth = 73;
    frame(a, 0);
    for (let i = 1; i <= 90; i++) {
      a.root.position.x += i < 45 ? 0.025 : -0.015;
      a.root.position.z -= 0.025;
      a.root.rotation.y = Math.sin(i * 0.015) * 0.3;
      frame(a, i / 60, { moving: i < 45 ? 1.3 : 1 });
      finite(a);
      assert.equal(a.root.rotation.x, 0);
      assert.equal(a.root.rotation.z, 0);
    }
    assert.equal(a.presentationTestHealth, 73);
    styles.add(a.presentationMotion.profile.style);
    assert.equal(a.motionSoles.length, 2, id);
    assert(a.presentationMotion.phase > 0);
    const phase = a.presentationMotion.phase;
    for (let i = 91; i < 140; i++) frame(a, i / 60, { moving: 1 });
    assert.equal(a.presentationMotion.phase, phase, 'blocked movement cannot keep cycling feet');
    assert(a.presentationMotion.weight < 0.001);
    const before = a.root.position.clone();
    for (let i = 0; i < 50; i++) poseCharacterDefeat(a, 0.02);
    assert.deepEqual(a.root.position, before);
    finite(a);
    dispose(a);
  }
  assert(styles.size >= 5);
});
test('two-bone feet meet supported targets without stretching bones or moving roots; unsupported ground releases plants', () => {
  const a = actor(),
    hip = a.legs[0],
    knee = a.knees[0],
    ankle = a.ankles[0],
    root = a.root.position.clone();
  a.root.updateMatrixWorld(true);
  const goal = new THREE.Vector3(-0.18, 0.2, -0.23);
  assert(solveTwoBoneLimb(hip, knee, ankle, goal, new THREE.Quaternion()));
  a.root.updateMatrixWorld(true);
  assert(ankle.getWorldPosition(new THREE.Vector3()).distanceTo(goal) < 0.001);
  assert.deepEqual(a.root.position, root);
  assert.deepEqual(hip.scale.toArray(), [1, 1, 1]);
  frame(a, 0);
  frame(a, 0.02, { floorAt: () => null });
  assert(a.presentationMotion.feet.every((f) => !f));
  frame(a, 0.04, { grounded: false, vertical: 5 });
  assert.equal(a.presentationMotion.feet.length, 0);
  dispose(a);
});
test('planted feet resist idle turning, teleport resets them and skin updates are idempotent', () => {
  const a = actor('vader');
  frame(a, 0);
  frame(a, 0.02);
  const old = a.presentationMotion.feet.map((f) => f.plant.clone());
  a.root.rotation.y = 0.08;
  frame(a, 0.04);
  for (let i = 0; i < 2; i++) assert(a.presentationMotion.feet[i].plant.distanceTo(old[i]) < 0.001);
  const pose = a.legs[0].quaternion.clone();
  updateCharacterSkin(a);
  assert(a.legs[0].quaternion.angleTo(pose) < 0.00001);
  a.root.position.x = 20;
  frame(a, 0.06);
  assert(a.presentationMotion.feet.every((f) => !f || f.plant.x > 19));
  dispose(a);
});
test('cloth pins stay attached while hems trail movement, pauses freeze it, and dances/defeat retain control of their joints', () => {
  const a = actor('vader');
  frame(a, 0);
  const parts = a.secondaryMotion.parts;
  assert(parts.length > 0);
  const c = parts[0],
    positions = c.part.geometry.attributes.position;
  for (let i = 1; i < 40; i++) {
    a.root.position.z -= 0.08;
    frame(a, i / 60, { moving: 1.2 });
  }
  let moved = false;
  for (let i = 0; i < positions.count; i++) {
    const weight = (c.high - c.rest[i * 3 + 1]) / (c.high - c.low);
    if (weight < 0.0001) assert.equal(positions.getZ(i), c.rest[i * 3 + 2]);
    else if (
      Math.hypot(
        positions.getX(i) - c.rest[i * 3],
        positions.getY(i) - c.rest[i * 3 + 1],
        positions.getZ(i) - c.rest[i * 3 + 2]
      ) > 0.01
    )
      moved = true;
  }
  assert(moved);
  const array = positions.array.slice();
  updateCharacterSkin(a);
  assert.deepEqual(positions.array, array);
  poseCharacterDance(a, 'vader', 'victory', 0.9);
  const dance = a.arms[0].quaternion.clone();
  updateCharacterSkin(a);
  assert(a.arms[0].quaternion.angleTo(dance) < 0.00001);
  clearCharacterDance(a);
  const root = a.root.position.clone();
  for (let i = 0; i < 60; i++) poseCharacterDefeat(a, 0.02);
  assert.deepEqual(a.root.position, root);
  assert(a.presentationDefeat.time > 1);
  finite(a);
  dispose(a);
});
test('ability gestures give primary weapons and guard/reload priority; float-jump poses preserve the no-flip characters', () => {
  for (const id of ['vader', 'sidious', 'plagueis', 'vizsla']) {
    const a = actor(id);
    characterAbilityGesture(a, 0, 1);
    if (id === 'sidious') a.spinning = true;
    frame(a, 0.2, { grounded: false, vertical: 8 });
    assert(a.arms.some((arm) => Math.abs(arm.rotation.x) > 0.5));
    assert.equal(a.flipPivot.rotation.x, 0);
    a.spinning = false;
    frame(a, 0.3, { attack: 0.8 });
    assert(a.presentationMotion.attack === 0.8);
    frame(a, 0.4, { guard: true });
    assert(a.presentationMotion.guard);
    frame(a, 0.5, { working: true });
    assert.equal(a.presentationAction, null);
    finite(a);
    dispose(a);
  }
});

test('strafing keeps each planted boot on its own side instead of crossing through the other leg', () => {
  const a = actor('rex');
  frame(a, 0);
  for (let i = 1; i < 100; i++) {
    a.root.position.x += 0.04;
    frame(a, i / 60, { moving: 1 });
    a.root.updateMatrixWorld(true);
    const feet = a.ankles.map((foot) =>
      a.root.worldToLocal(foot.getWorldPosition(new THREE.Vector3()))
    );
    assert(feet[0].x < -0.02 && feet[1].x > 0.02, JSON.stringify(feet.map((v) => v.toArray())));
  }
  dispose(a);
});
test('boot soles align to gentle slopes and cloth trails backwards in body space even on a rotated cape mesh', () => {
  const a = actor('vader');
  frame(a, 0);
  for (let i = 1; i < 35; i++) {
    a.root.position.z -= 0.06;
    frame(a, i / 60, { moving: 1, floorAt: (x, z) => x * 0.08 });
  }
  a.root.updateMatrixWorld(true);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(
    a.ankles[0].getWorldQuaternion(new THREE.Quaternion())
  );
  assert(up.dot(new THREE.Vector3(-0.08, 1, 0).normalize()) > 0.98);
  const c = a.secondaryMotion.parts[0],
    positions = c.part.geometry.attributes.position;
  let index = 0;
  for (let i = 1; i < positions.count; i++)
    if (c.rest[i * 3 + 1] < c.rest[index * 3 + 1]) index = i;
  const rest = new THREE.Vector3(...c.rest.slice(index * 3, index * 3 + 3)),
    deformed = new THREE.Vector3().fromBufferAttribute(positions, index);
  c.part.localToWorld(rest);
  c.part.localToWorld(deformed);
  assert(
    deformed.z - rest.z > 0.02,
    'cape must trail along the hero’s back, regardless of mesh rotation'
  );
  dispose(a);
});

test('rifle users support the receiver with the free hand, yield that arm to reload, and unarmed ship poses relax both arms', () => {
  const a = actor('cody');
  frame(a, 0);
  for (let i = 1; i < 35; i++) frame(a, i / 60);
  a.root.updateMatrixWorld(true);
  const grip = a.weapon.localToWorld(new THREE.Vector3(0, -0.03, -0.05)),
    hand = a.wrists[0].getWorldPosition(new THREE.Vector3());
  assert(hand.distanceTo(grip) < 0.25, 'support hand must stay near the actual receiver');
  const hold = a.arms[0].quaternion.clone();
  frame(a, 0.7, { reload: 0.4 });
  assert(a.arms[0].quaternion.angleTo(hold) > 0.05, 'reload needs its own free-hand pose');
  animateActor(a, 0.8, 0);
  a.weapon.visible = false;
  a.presentationControls = { grounded: true, unarmed: true, floorAt: () => 0 };
  updateCharacterSkin(a);
  assert(Math.abs(a.arms[1].rotation.x) < 0.1);
  dispose(a);
});
test('presentation time never jumps through a long paused interval, and robot wheels stop when blocked', () => {
  const a = actor('vader');
  frame(a, 1);
  frame(a, 1.02);
  const time = a.presentationMotion.clock;
  frame(a, 101.02);
  assert(a.presentationMotion.clock - time < 0.051);
  finite(a);
  dispose(a);
  const d = actor('droideka');
  d.rolling = true;
  animateActor(d, 0, 1);
  animateActor(d, 0.1, 1);
  assert.equal(Math.abs(d.root.userData.wheel.rotation.x), 0);
  d.root.position.z = -0.1;
  animateActor(d, 0.12, 1);
  const wheel = d.root.userData.wheel.rotation.x;
  assert(wheel < 0);
  animateActor(d, 0.14, 1);
  assert.equal(d.root.userData.wheel.rotation.x, wheel);
  dispose(d);
});

test('ambient joints blend towards new poses instead of freezing or snapping, without moving collision roots', async () => {
  const { finishAmbientMotion } = await import('../src/world/life/ambient-motion.js');
  const root = new THREE.Group(),
    body = new THREE.Group(),
    leg = new THREE.Group();
  root.add(body);
  body.add(leg);
  const a = { root, body, mood: 'idle' };
  finishAmbientMotion(a, 0.016);
  leg.rotation.x = 0.8;
  finishAmbientMotion(a, 0.05);
  assert(leg.rotation.x > 0 && leg.rotation.x < 0.8);
  const previous = leg.rotation.x;
  leg.rotation.x = 0.8;
  finishAmbientMotion(a, 0.05);
  assert(leg.rotation.x > previous);
  assert.deepEqual(root.position.toArray(), [0, 0, 0]);
});

test('walk contacts release smoothly into toe-off instead of pinning a leg beyond its reach', () => {
  const a = actor('rex');
  let previous = null,
    max = 0;
  for (let i = 0; i < 160; i++) {
    a.root.position.z -= 0.04;
    frame(a, i / 60, { moving: 1 });
    a.root.updateMatrixWorld(true);
    const feet = a.ankles.map((k) => k.getWorldPosition(new THREE.Vector3()));
    if (previous) for (let j = 0; j < 2; j++) max = Math.max(max, feet[j].distanceTo(previous[j]));
    previous = feet;
  }
  assert(max < 0.22, `foot pose jumped ${max}m in one frame`);
  dispose(a);
});

test('extra Harch/Besalisk arms and Geonosian wings participate in motion and return to a stable idle', () => {
  for (const id of ['trench', 'krell', 'poggle']) {
    const a = actor(id);
    frame(a, 0);
    assert(a.auxiliaryMotion.length > 0, id);
    const before = a.auxiliaryMotion.map((j) => j.node.quaternion.clone());
    for (let i = 1; i < 25; i++) {
      a.root.position.z -= 0.04;
      frame(a, i / 60, { moving: 1, attack: 0.6 });
    }
    assert(
      a.auxiliaryMotion.some((j, i) => j.node.quaternion.angleTo(before[i]) > 0.02),
      id
    );
    finite(a);
    dispose(a);
  }
});

test('speaking mouth meshes remain visible and animated after actor skinning', () => {
  const a = actor('mace');
  assert(a.skin && a.face);
  assert(a.face.opening.visible && a.face.lip.visible);
  const before = a.face.opening.scale.y;
  animateCharacterFace(a, 0.05, { speaker: 'mace', level: 0.8 });
  updateCharacterSkin(a);
  assert(a.face.opening.scale.y > before);
  assert(a.face.opening.visible && a.face.lip.visible);
  assert(a.face.opening.userData.dynamic);
  dispose(a);
});
