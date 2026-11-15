import { THREE, material, box, mesh } from '../world/geometry/frontlines-primitives.js';
import { wreckingPoint, wreckingImpact } from './wrecking-charge.js';
export function createWreckingChargeVisuals(scene) {
  const root = new THREE.Group();
  root.name = 'physical-demolition-charge';
  root.visible = false;
  scene.add(root);
  const metal = material('#697578', { metalness: 0.7 }),
    dark = material('#283438'),
    warning = material('#da6742', { emissive: '#b54229', emissiveIntensity: 1 });
  const crate = new THREE.Group();
  root.add(crate);
  box(crate, metal, [0.85, 0.62, 0.68], [0, 0, 0]);
  for (const side of [-1, 1]) {
    box(crate, dark, [0.12, 0.72, 0.78], [side * 0.24, 0, 0]);
    box(crate, dark, [0.13, 0.2, 0.4], [side * 0.48, 0, 0]);
  }
  box(crate, warning, [0.17, 0.14, 0.05], [0, 0.08, -0.36]);
  const sparks = Array.from({ length: 12 }, (_, i) =>
    mesh(new THREE.TetrahedronGeometry(0.12 + (i % 3) * 0.045), i % 3 ? warning : metal, root)
  );
  root.traverse((o) => {
    o.userData.noCombatCollision = true;
    o.userData.noMovementCollision = true;
  });
  return {
    root,
    update(v) {
      root.visible = !!v && v.hero === 'wrecker' && v.elapsed < v.duration;
      if (!root.visible) return;
      const elapsed = v.rockAge ?? v.elapsed,
        hit = v.rockHit ?? elapsed >= wreckingImpact;
      const point =
        v.rockPoint ||
        wreckingPoint(
          new THREE.Vector3(v.origin.x, (v.origin.y || 0) + 2.25, v.origin.z),
          v.target,
          elapsed
        );
      root.position.copy(point);
      crate.visible = !hit;
      crate.rotation.set(elapsed * 1.7, elapsed * 0.8, elapsed * 0.5);
      const age = Math.max(0, elapsed - wreckingImpact);
      sparks.forEach((s, i) => {
        s.visible = hit && age < 0.45;
        if (!s.visible) return;
        const a = i * 2.4;
        s.position.set(
          Math.cos(a) * age * 7,
          0.25 + age * (4 + (i % 3)) - age * age * 10,
          Math.sin(a) * age * 7
        );
        s.scale.setScalar(1 - age / 0.45);
        s.rotation.set(age * 5, a, age * 4);
      });
    },
    dispose() {
      root.removeFromParent();
      const geos = new Set(),
        mats = new Set();
      root.traverse((o) => {
        if (o.geometry) geos.add(o.geometry);
        if (o.material) mats.add(o.material);
      });
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
