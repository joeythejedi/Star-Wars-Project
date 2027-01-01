import { createImpactEffects } from '../src/combat/impact-effects.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createActor, animateActor } from '../src/characters/models/shared-character-actors.js';
import { animateLocomotion, applyCombatPose } from '../src/combat/frontlines-motion.js';
import {
  characterDances,
  poseCharacterDance,
  clearCharacterDance,
} from '../src/characters/animation/character-dances.js';
import { createCodyRocket, stepCodyRocket } from '../src/combat/cody-rocket.js';

// Geometry and joints are real; raster texture painting is irrelevant to these pose checks.
const paint = new Proxy(
  {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) };

test('all playable character rigs have two distinct authored dances that preserve collision roots and restore joints', () => {
  assert.deepEqual(Object.keys(characterDances).sort(), Object.keys(heroes).sort());
  const names = new Set(),
    motions = new Set();
  for (const id of Object.keys(heroes)) {
    const scene = new THREE.Scene(),
      actor = createActor(id, scene, { authored: false });
    if (id === 'poggle') {
      let wings = 0;
      actor.body.traverse((o) => {
        if (o.userData.performanceWing) wings++;
      });
      assert.equal(wings, 2, 'wing pivots survive model batching');
    }
    actor.root.position.set(4, 0, 8);
    actor.root.rotation.y = 0.7;
    const root = actor.root.matrix.clone(),
      position = actor.root.position.clone(),
      yaw = actor.root.rotation.y;
    for (const kind of ['arrival', 'victory']) {
      const clip = characterDances[id][kind];
      names.add(clip.name);
      motions.add(JSON.stringify(clip.beats));
      const initial = actor.body.rotation.clone(),
        arms = actor.arms.map((a) => a.rotation.clone());
      for (let n = 0; n <= 20; n++) {
        poseCharacterDance(actor, id, kind, (clip.duration * n) / 20);
        assert.deepEqual(actor.root.position.toArray(), position.toArray(), id);
        assert.equal(actor.root.rotation.y, yaw, id);
        actor.root.traverse((o) => {
          assert(o.position.toArray().every(Number.isFinite), id);
          assert([o.rotation.x, o.rotation.y, o.rotation.z].every(Number.isFinite), id);
        });
      }
      clearCharacterDance(actor);
      assert.deepEqual(actor.body.rotation.toArray(), initial.toArray(), id);
      actor.arms.forEach((arm, i) =>
        assert.deepEqual(arm.rotation.toArray(), arms[i].toArray(), id)
      );
    }
    assert(actor.root.matrix.equals(root));
  }
  assert.equal(names.size, Object.keys(heroes).length * 2);
  assert.equal(motions.size, Object.keys(heroes).length * 2);
});
test('Grievous returns upright after defence and repeated turning attacks instead of accumulating roll', () => {
  const actor = createActor('grievous', new THREE.Scene(), { authored: false });
  for (let n = 0; n < 1800; n++) {
    actor.defending = n < 360;
    animateActor(actor, n / 60, 1, (n % 45) / 45, false);
    applyCombatPose(actor, (n % 45) / 45, false);
    animateLocomotion(actor, 1 / 60, {
      moving: 1,
      sprinting: false,
      vertical: 0,
      grounded: true,
      landing: false,
      yaw: n * 0.08,
    });
    assert(Math.abs(actor.body.rotation.z) < 0.13, 'bounded lean');
  }
  actor.defending = false;
  animateActor(actor, 40, 0, 0, false);
  assert.equal(actor.body.rotation.z, 0);
  assert.equal(actor.body.rotation.y, 0);
});
test('Cody rockets have a shaped body, fins and exhaust, follow a finite arc and finish at the marked impact', () => {
  const scene = new THREE.Scene(),
    origin = new THREE.Vector3(0, 1.4, 0),
    target = new THREE.Vector3(0, 0, -20);
  const rocket = createCodyRocket(scene, origin, target);
  assert(rocket.mesh.children.length >= 10);
  for (let n = 0; n <= 20; n++) {
    rocket.life = rocket.max * (1 - n / 20);
    stepCodyRocket(rocket);
    assert(rocket.mesh.position.toArray().every(Number.isFinite));
  }
  assert(rocket.mesh.position.distanceTo(target.clone().add(new THREE.Vector3(0, 1, 0))) < 0.001);
  const before = scene.children.length;
  const effects = createImpactEffects(scene);
  for (let i = 0; i < 30; i++) effects.blast(target);
  assert.equal(scene.children.length, before + 2);
  assert(
    scene.children
      .slice(before)
      .every((layer) => layer.visible && layer.geometry.instanceCount <= 384)
  );
  effects.update(3);
  assert(scene.children.slice(before).every((layer) => !layer.visible));
  effects.dispose();
  assert.equal(scene.children.length, before);
  assert.deepEqual(origin.toArray(), [0, 1.4, 0]);
  assert.deepEqual(target.toArray(), [0, 0, -20]);
});
