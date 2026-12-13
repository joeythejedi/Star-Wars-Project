import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createActor } from '../src/characters/models/shared-character-actors.js';
import { createBladeDuelPresentation } from '../src/combat/blade-duel-presentation.js';
import { createBladeDuel, bladeDuelEligible } from '../src/combat/blade-duel-rules.js';
import { setVizslaWeapon } from '../src/characters/runtime/vizsla-weapons.js';
const paint = new Proxy(
  {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) };
test('every eligible actual hero rig performs and restores the entire finish without root drift or inverted poses', () => {
  const paths = new Map();
  for (const hero of Object.keys(heroes).filter(bladeDuelEligible))
    for (const variant of [0, 1, 2]) {
      const scene = new THREE.Scene(),
        camera = new THREE.PerspectiveCamera();
      const a = createActor(hero, scene, { authored: false }),
        b = createActor('obiwan', scene, { authored: false });
      if (hero === 'vizsla') setVizslaWeapon(a, true);
      b.root.position.z = -2.1;
      const tendrils = a.weapon?.getObjectByName('durge-primary-tendrils');
      const originalScale = tendrils?.scale.clone();
      const pos = a.root.position.clone(),
        rot = a.root.quaternion.clone(),
        body = a.body.quaternion.clone();
      const view = createBladeDuelPresentation(scene, camera),
        d = createBladeDuel({
          fighters: [
            { id: 'a', hero },
            { id: 'b', hero: 'obiwan' },
          ],
          kind: 'clash',
        });
      view.update(d, (id) => (id === 'a' ? a : b), 0.04);
      d.phase = 'finish';
      d.winner = 0;
      d.finisherVariant = variant;
      const trajectory = [];
      for (let i = 0; i < 114; i++) {
        d.phaseTime = i * 0.04;
        view.update(d, (id) => (id === 'a' ? a : b), 0.04);
        assert(a.root.position.equals(pos));
        assert([...a.body.quaternion].every(Number.isFinite), hero);
        if ([10, 28, 60, 96].includes(i))
          trajectory.push(
            a.body.quaternion.toArray(),
            a.flipPivot.quaternion.toArray(),
            ...(a.arms || []).map((j) => j.quaternion.toArray())
          );
      }
      const seen = paths.get(hero) || new Set();
      seen.add(JSON.stringify(trajectory));
      paths.set(hero, seen);
      for (const boundary of [0.8, 1.5]) {
        d.phaseTime = boundary - 0.0001;
        view.update(d, (id) => (id === 'a' ? a : b), 0.04);
        a.root.updateMatrixWorld(true);
        const before = a.body.getWorldQuaternion(new THREE.Quaternion()).normalize();
        d.phaseTime = boundary + 0.0001;
        view.update(d, (id) => (id === 'a' ? a : b), 0.04);
        a.root.updateMatrixWorld(true);
        assert(
          before.angleTo(a.body.getWorldQuaternion(new THREE.Quaternion()).normalize()) < 0.01,
          hero + ' continuous turn at ' + boundary
        );
      }
      // Scaled costumes can shear world matrices; compare unit rotations.
      if (a.weapon)
        for (const boundary of [3.2, 3.85]) {
          d.phaseTime = boundary - 0.0001;
          view.update(d, (id) => (id === 'a' ? a : b), 0.04);
          scene.updateMatrixWorld(true);
          const before = a.weapon.getWorldQuaternion(new THREE.Quaternion()).normalize();
          d.phaseTime = boundary + 0.0001;
          view.update(d, (id) => (id === 'a' ? a : b), 0.04);
          scene.updateMatrixWorld(true);
          assert(
            before.angleTo(a.weapon.getWorldQuaternion(new THREE.Quaternion()).normalize()) < 0.02,
            hero +
              ' variant ' +
              variant +
              ' continuous weapon contact at ' +
              boundary +
              ': ' +
              before.angleTo(a.weapon.getWorldQuaternion(new THREE.Quaternion()).normalize())
          );
        }
      d.phaseTime = 3.85;
      view.update(d, (id) => (id === 'a' ? a : b), 0.04);
      scene.updateMatrixWorld(true);
      if (a.weapon && b.head) {
        const direction = new THREE.Vector3(0, 0, -1).transformDirection(a.weapon.matrixWorld);
        const target = b.head.getWorldPosition(new THREE.Vector3());
        target.y -= 0.35;
        target.sub(a.weapon.getWorldPosition(new THREE.Vector3())).normalize();
        assert(
          direction.dot(target) > 0.99,
          hero + ' finishing weapon faces actual victim at impact'
        );
      }
      view.reset();
      assert(a.root.quaternion.equals(rot), hero);
      assert(a.body.quaternion.equals(body), hero);
      assert(!a.performanceActive);
      if (tendrils)
        assert(tendrils.scale.equals(originalScale), 'Durge restores living weapon scale');
      if (hero === 'vizsla') assert(a.blasterMode);
      view.dispose();
    }
  for (const [hero, set] of paths)
    assert.equal(set.size, 3, hero + ' distinct animated trajectories');
});
