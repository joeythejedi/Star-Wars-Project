import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { poseSaber } from '../src/combat/saber-combat.js';
import { createHeroAbilityVisuals } from '../src/characters/effects/hero-ability-visuals.js';

test('guard holds the saber in front of the torso and covers three attack directions without detaching it', () => {
  const arms = [new THREE.Group(), new THREE.Group()],
    elbows = [new THREE.Group(), new THREE.Group()];
  const weapon = new THREE.Group(),
    body = new THREE.Group();
  arms[1].position.set(0.39, 1.84, 0);
  elbows[1].position.set(0, -0.39, 0);
  weapon.position.set(0, -0.35, -0.06);
  body.add(arms[1]);
  arms[1].add(elbows[1]);
  elbows[1].add(weapon);
  const actor = { blade: {}, kind: 'anakin', arms, elbows, weapon, body };
  for (const direction of ['left', 'high', 'right']) {
    poseSaber(actor, 0, null, true, direction);
    body.updateMatrixWorld(true);
    const hilt = weapon.getWorldPosition(new THREE.Vector3());
    assert(hilt.z < -0.35, 'hilt ahead of the body');
    assert(Math.abs(hilt.x) < 0.3, 'hilt drawn inward into the ready-weapon space');
    assert(hilt.y > 1.1 && hilt.y < 1.7, 'hands remain at chest height');
    assert.equal(weapon.parent, elbows[1]);
  }
});
test('Plo Force Judgment branches and energy stay yellow, and the shared pool resets for other heroes', () => {
  const fx = createHeroAbilityVisuals(new THREE.Scene());
  const visual = {
    hero: 'plo',
    origin: { x: 0, y: 0, z: 0 },
    target: { x: 0, y: 1, z: -8 },
    elapsed: 0.3,
    duration: 1.5,
  };
  fx.update(visual);
  let lines = 0;
  fx.root.traverse((o) => {
    if (o.isLineSegments && o.visible) {
      lines++;
      assert.equal(o.material.color.getHexString(), 'ffe26b');
    }
  });
  assert(lines > 0);
  fx.update({ ...visual, hero: 'sidious' });
  fx.root.traverse((o) => {
    if (o.isLineSegments && o.visible) assert.equal(o.material.color.getHexString(), 'd5b9ff');
  });
  fx.dispose();
});

test('camera collision rejects distant scenery before detailed footprint raycasts', async () => {
  const { constrainCamera, cameraCollisionCandidates } = await import('../src/combat/battle-targeting.js');
  const target = new THREE.Vector3(0, 1.7, 0),
    desired = new THREE.Vector3(0, 2, 6);
  const near = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 0.3), new THREE.MeshBasicMaterial());
  near.position.z = 3;
  near.updateMatrixWorld(true);
  const far = new THREE.Mesh(new THREE.SphereGeometry(5, 64, 64), new THREE.MeshBasicMaterial());
  far.position.x = 80;
  far.updateMatrixWorld(true);
  let distantRaycasts = 0;
  far.raycast = () => distantRaycasts++;
  assert.deepEqual(cameraCollisionCandidates(target, desired, [near, far]), [near]);
  const clipped = constrainCamera(target, desired.clone(), [near, far], new THREE.Raycaster());
  assert(clipped.z < 3 && clipped.z > 2);
  assert.equal(distantRaycasts, 0);
  near.position.x = 20;
  near.updateMatrixWorld(true);
  assert.deepEqual(cameraCollisionCandidates(target, desired, [near, far]), []);
});
