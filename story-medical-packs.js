import { THREE, box, material } from './frontlines-primitives.js';
export function medicalPackLocations(api) {
  const [sx, sz] = api.spawn();
  const queue = [{ x: sx, z: sz }],
    seen = new Set(),
    candidates = [];
  // Flood the actual ground: a remote cache must still be reachable without teleporting.
  for (let i = 0; i < queue.length && i < 6000; i++) {
    const p = queue[i],
      key = `${p.x},${p.z}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const y = api.floor(p.x, p.z);
    if (y === null || !api.safe(p.x, p.z, y)) continue;
    if (
      Math.hypot(p.x - sx, p.z - sz) > 24 &&
      Math.hypot(p.x - api.exit()[0], p.z - api.exit()[1]) > 12
    )
      candidates.push({ ...p, y });
    for (const [dx, dz] of [
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ]) {
      const x = p.x + dx,
        z = p.z + dz;
      if (Math.abs(x) > 46 || z < -50 || z > 40 || seen.has(`${x},${z}`)) continue;
      const mid = api.floor(p.x + dx / 2, p.z + dz / 2),
        next = api.floor(x, z);
      if (
        mid !== null &&
        next !== null &&
        Math.abs(y - next) < 0.4 &&
        api.safe(p.x + dx / 2, p.z + dz / 2, mid)
      )
        queue.push({ x, z });
    }
  }
  candidates.sort((a, b) => Math.hypot(b.x - sx, b.z - sz) - Math.hypot(a.x - sx, a.z - sz));
  const first = candidates[0];
  if (!first) return [];
  const second = candidates.find((p) => Math.hypot(p.x - first.x, p.z - first.z) > 35);
  return second ? [first, second] : [first];
}
export function createStoryMedicalPacks(scene, api) {
  const group = new THREE.Group();
  group.name = 'story-medical-packs';
  scene.add(group);
  let packs = [],
    collected = new Set();
  function reset() {
    group.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) o.material.dispose();
    });
    group.clear();
    collected.clear();
    packs = [];
    if (!api.enabled()) return;
    packs = medicalPackLocations(api).map((p, id) => {
      const root = new THREE.Group();
      root.position.set(p.x, p.y, p.z);
      group.add(root);
      box(root, material('#d9e8df'), [0.8, 0.5, 0.55], [0, 0.28, 0]);
      const green = material('#6cf4ad', { emissive: '#36c784', emissiveIntensity: 0.6 });
      box(root, green, [0.4, 0.1, 0.03], [0, 0.29, -0.29]);
      box(root, green, [0.1, 0.32, 0.03], [0, 0.29, -0.3]);
      return { ...p, id, root };
    });
  }
  return {
    reset,
    update(dt, p, canCollect) {
      for (const cache of packs)
        if (
          !collected.has(cache.id) &&
          canCollect &&
          Math.hypot(p.x - cache.x, p.y - cache.y, p.z - cache.z) < 1.7
        ) {
          collected.add(cache.id);
          cache.root.visible = false;
          api.heal();
        }
    },
    snapshot: () => [...collected],
    restore(ids) {
      collected = new Set(
        (Array.isArray(ids) ? ids : []).filter((id) => Number.isInteger(id) && id >= 0 && id < 2)
      );
      for (const p of packs) p.root.visible = !collected.has(p.id);
    },
  };
}
