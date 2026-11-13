import { THREE } from './frontlines-primitives.js';

// Keep one rendered floor, but raycast small patches instead of its entire triangle grid.
export function partitionStaticRaycast(mesh, divisions = 8) {
  const geometry = mesh.geometry;
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox,
    position = geometry.attributes.position;
  const width = bounds.max.x - bounds.min.x,
    depth = bounds.max.z - bounds.min.z;
  if (!width || !depth) return;
  const buckets = new Map(),
    point = new THREE.Vector3();
  const count = geometry.index?.count ?? position.count;
  for (let offset = 0; offset < count; offset += 3) {
    const indices = [0, 1, 2].map((i) =>
      geometry.index ? geometry.index.getX(offset + i) : offset + i
    );
    let x = 0,
      z = 0;
    for (const index of indices) {
      point.fromBufferAttribute(position, index);
      x += point.x;
      z += point.z;
    }
    const column = Math.min(
      divisions - 1,
      Math.floor(((x / 3 - bounds.min.x) / width) * divisions)
    );
    const row = Math.min(divisions - 1, Math.floor(((z / 3 - bounds.min.z) / depth) * divisions));
    const key = row * divisions + column;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { indices: [], faces: [], bounds: new THREE.Box3() };
      buckets.set(key, bucket);
    }
    bucket.indices.push(...indices);
    bucket.faces.push(offset / 3);
    for (const index of indices)
      bucket.bounds.expandByPoint(point.fromBufferAttribute(position, index));
  }
  const patches = [...buckets.values()].map((bucket) => {
    const patch = new THREE.BufferGeometry();
    patch.attributes = { ...geometry.attributes };
    patch.setIndex(bucket.indices);
    patch.boundingBox = bucket.bounds;
    patch.boundingSphere = bucket.bounds.getBoundingSphere(new THREE.Sphere());
    const proxy = new THREE.Mesh(patch, mesh.material);
    proxy.matrixWorld = mesh.matrixWorld;
    return { proxy, faces: bucket.faces };
  });
  const original = mesh.raycast;
  mesh.raycast = function (raycaster, hits) {
    for (const { proxy, faces } of patches) {
      proxy.material = this.material;
      const start = hits.length;
      proxy.raycast(raycaster, hits);
      for (let i = start; i < hits.length; i++) {
        hits[i].object = this;
        hits[i].faceIndex = faces[hits[i].faceIndex];
      }
    }
  };
  return () => {
    mesh.raycast = original;
    for (const { proxy } of patches) proxy.geometry.dispose();
  };
}
