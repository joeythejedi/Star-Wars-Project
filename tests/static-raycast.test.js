import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { partitionStaticRaycast } from '../src/world/geometry/static-raycast.js';

test('partitioned floor rays preserve hit points, faces, UVs, object identity and near/far clipping', () => {
  const geometry = new THREE.PlaneGeometry(260, 260, 45, 45);
  geometry.rotateX(-Math.PI / 2);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setY(i, Math.sin(p.getX(i) * 0.1) * Math.cos(p.getZ(i) * 0.1) * 3);
  geometry.computeVertexNormals();
  const floor = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  floor.position.set(4, 2, -6);
  floor.rotation.y = 0.3;
  floor.updateMatrixWorld(true);
  const original = floor.raycast,
    restore = partitionStaticRaycast(floor);
  for (let i = 0; i < 80; i++) {
    const ray = new THREE.Raycaster(
      new THREE.Vector3(Math.sin(i * 1.3) * 145, 10, Math.cos(i * 0.7) * 145),
      new THREE.Vector3(0.1, -1, 0.05).normalize(),
      i % 2 ? 0 : 20,
      i % 3 ? 30 : 0.5
    );
    const expected = [];
    original.call(floor, ray, expected);
    expected.sort((a, b) => a.distance - b.distance);
    const actual = ray.intersectObject(floor, false);
    assert.equal(actual.length, expected.length);
    for (let j = 0; j < actual.length; j++) {
      assert(actual[j].point.distanceTo(expected[j].point) < 1e-6);
      assert.equal(actual[j].object, floor);
      assert.equal(actual[j].faceIndex, expected[j].faceIndex);
      assert(actual[j].uv.distanceTo(expected[j].uv) < 1e-6);
    }
  }
  restore();
  assert.equal(floor.raycast, original);
});
