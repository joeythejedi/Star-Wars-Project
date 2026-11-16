import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { consolidateRig } from '../src/characters/models/frontlines-models.js';
import { buildKaijuLandmark, animateKaijuLandmark, kaijuLandmarks } from '../src/modes/kaiju/kaiju-landmarks.js';
import { collectKaijuScenery } from '../src/modes/kaiju/kaiju-scenery.js';
test('all 27 settings have distinct landmarks outside playable routes and retained animated joints after batching', () => {
  assert.deepEqual(Object.keys(kaijuLandmarks).sort(), kaijus.map((b) => b.id).sort());
  const shapes = new Set();
  for (const beast of kaijus) {
    const scene = new THREE.Group(),
      root = buildKaijuLandmark(beast, scene);
    let meshes = 0;
    const signature = [];
    root.traverse((o) => {
      if (o.isMesh) {
        meshes++;
        signature.push([
          o.geometry.type,
          o.geometry.parameters,
          o.position.toArray(),
          o.scale.toArray(),
          o.material.color.getHex(),
        ]);
      }
    });
    assert(meshes > 0, beast.id + ' landmark failed to build');
    shapes.add(JSON.stringify(signature));
    const bounds = new THREE.Box3().setFromObject(root);
    assert(bounds.max.z < -beast.radius - 5, beast.id + ' intrudes on route');
    assert.deepEqual(collectKaijuScenery([root], beast.radius), []);
    consolidateRig(root);
    animateKaijuLandmark(root, 0);
    const first = (root.userData.landmarkMotion || []).map((m) => [
      ...m.object.position.toArray(),
      ...m.object.rotation.toArray(),
    ]);
    animateKaijuLandmark(root, 4);
    root.traverse((o) =>
      assert(
        [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(
          Number.isFinite
        ),
        beast.id
      )
    );
    if (first.length) {
      assert(
        root.userData.landmarkMotion.every((m) => m.object.parent && m.object.children.length)
      );
      assert.notDeepEqual(
        root.userData.landmarkMotion.map((m) => [
          ...m.object.position.toArray(),
          ...m.object.rotation.toArray(),
        ]),
        first,
        beast.id + ' animated scenery froze during batching'
      );
    }
    const geometries = new Set(),
      materials = new Set();
    root.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material) materials.add(o.material);
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }
  assert.equal(shapes.size, 27);
});
