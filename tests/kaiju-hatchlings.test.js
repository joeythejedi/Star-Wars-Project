import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { buildHatchling, animateHatchling } from '../src/modes/kaiju/kaiju-hatchlings.js';
test('four brood species have juvenile anatomy and travel-driven motion instead of scaled adult rigs', () => {
  const signatures = new Set();
  for (const id of ['acklay', 'rathtar', 'klorslug', 'mynock']) {
    const rig = buildHatchling(
      kaijus.find((b) => b.id === id),
      new THREE.Scene()
    );
    assert(rig.hatchling);
    assert.equal(rig.root.scale.x, 1);
    const box = new THREE.Box3().setFromObject(rig.root);
    assert(box.max.y < 1.8 && box.min.y > -0.2, id);
    signatures.add(
      JSON.stringify([
        rig.limbs.length,
        rig.wings.length,
        rig.feelers.length,
        rig.body.children.map((o) => [o.geometry?.type, o.position.toArray(), o.scale.toArray()]),
      ])
    );
    const s = { time: 1 },
      m = { x: 0, z: 0, windup: 0 };
    animateHatchling(rig, s, m, 0.05);
    m.x = 0.2;
    animateHatchling(rig, s, m, 0.05);
    assert.equal(rig.travel, 0.2);
    const before = rig.travel;
    animateHatchling(rig, s, m, 0);
    assert.equal(rig.travel, before);
    for (let n = 0; n < 60; n++) {
      s.time += 0.05;
      m.z += 0.02;
      animateHatchling(rig, s, m, 0.05);
    }
    rig.root.traverse((o) => {
      assert(
        [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(
          Number.isFinite
        )
      );
      o.geometry?.dispose();
      o.material?.dispose();
    });
  }
  assert.equal(signatures.size, 4);
});
