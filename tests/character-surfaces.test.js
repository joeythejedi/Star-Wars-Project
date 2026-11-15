import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { clothMaterial, tailoredHeroDetails } from '../src/characters/models/character-surfaces.js';
test('woven surfaces retain colour and own deterministic disposable maps; tailored details keep joints separate', () => {
  const a = clothMaterial('#654321'),
    b = clothMaterial('#654321');
  assert.equal(a.color.getHexString(), '654321');
  assert.notEqual(a.map, b.map);
  assert.deepEqual(a.map.image.data, b.map.image.data);
  assert.equal(a.map, a.bumpMap);
  assert(a.roughness > 0.9);
  for (const kind of ['mace', 'obiwan', 'dooku', 'vader']) {
    const head = new THREE.Group(),
      body = new THREE.Group();
    tailoredHeroDetails(kind, head, body);
    assert(body.children.length > 2);
    const bounds = new THREE.Box3().setFromObject(body);
    assert(bounds.min.y > 0.2 && bounds.max.y < 2.1);
    for (const root of [head, body])
      root.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
  }
  for (const m of [a, b]) {
    m.map.dispose();
    m.dispose();
  }
});
