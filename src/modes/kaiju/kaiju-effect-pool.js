import { THREE, material } from '../../world/geometry/frontlines-primitives.js';
const constructors = [
  'BoxGeometry',
  'SphereGeometry',
  'CylinderGeometry',
  'ConeGeometry',
  'TorusGeometry',
  'RingGeometry',
  'DodecahedronGeometry',
];
// Geometry belongs to a draw slot: mutable arc/wave vertices cannot be shared between objects.
export function createKaijuEffectPool(parent, { geometryLimit = 256 } = {}) {
  let cursor = 0,
    frame = 0,
    createdGeometries = 0,
    createdMeshes = 0;
  const nodes = [],
    cache = new Map(),
    types = { ...THREE };
  function geometry(type, args) {
    const key = `${cursor}:${type}:${JSON.stringify(args)}`;
    let entry = cache.get(key);
    if (!entry) {
      const value = new THREE[type](...args);
      value.userData.kaijuPool = true;
      entry = {
        value,
        position: value.attributes.position.array.slice(),
        normal: value.attributes.normal?.array.slice(),
        version: value.attributes.position.version,
      };
      cache.set(key, entry);
      createdGeometries++;
    }
    const value = entry.value,
      position = value.attributes.position;
    if (position.version !== entry.version) {
      position.array.set(entry.position);
      position.needsUpdate = true;
      if (entry.normal) {
        value.attributes.normal.array.set(entry.normal);
        value.attributes.normal.needsUpdate = true;
      }
      value.boundingSphere = null;
      value.boundingBox = null;
      entry.version = position.version;
    }
    entry.frame = frame;
    return value;
  }
  for (const type of constructors)
    types[type] = function (...args) {
      return geometry(type, args);
    };
  function mesh(geo, surface, group, x = 0, y = 0, z = 0) {
    let node = nodes[cursor++];
    if (!node) {
      node = new THREE.Mesh(geo, surface);
      nodes.push(node);
      group.add(node);
      createdMeshes++;
    } else {
      if (node.geometry !== geo && !node.geometry.userData.kaijuPool) node.geometry.dispose();
      node.geometry = geo;
      if (node.material.type !== surface.type) {
        node.material.dispose();
        node.material = surface;
      } else {
        const changed =
          node.material.toneMapped !== surface.toneMapped ||
          node.material.side !== surface.side ||
          node.material.transparent !== surface.transparent;
        node.material.copy(surface);
        surface.dispose();
        if (changed) node.material.needsUpdate = true;
      }
    }
    node.visible = true;
    node.position.set(x, y, z);
    node.rotation.set(0, 0, 0);
    node.scale.set(1, 1, 1);
    node.name = '';
    node.castShadow = node.receiveShadow = true;
    return node;
  }
  return {
    tools: { THREE: types, mesh, material },
    begin() {
      frame++;
      cursor = 0;
    },
    end() {
      for (let i = cursor; i < nodes.length; i++) nodes[i].visible = false;
      for (const [key, entry] of cache) {
        if (cache.size <= geometryLimit) break;
        if (entry.frame !== frame) {
          entry.value.dispose();
          cache.delete(key);
        }
      }
    },
    stats: () => ({
      createdGeometries,
      createdMeshes,
      cachedGeometries: cache.size,
      meshes: nodes.length,
      active: cursor,
    }),
    dispose() {
      for (const node of nodes) {
        node.material.dispose();
        if (!node.geometry.userData.kaijuPool) node.geometry.dispose();
        parent.remove(node);
      }
      for (const entry of cache.values()) entry.value.dispose();
      cache.clear();
      nodes.length = 0;
    },
  };
}
