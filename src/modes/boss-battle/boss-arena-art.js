import { THREE, mesh, material } from '../../world/geometry/frontlines-primitives.js';
export function createBossArenaVisual(scene, profile, zone) {
  const root = new THREE.Group();
  scene.add(root);
  root.position.set(zone.point.x, 0, zone.point.z);
  const ring = mesh(
    new THREE.TorusGeometry(zone.radius, 0.08, 6, 40),
    new THREE.MeshBasicMaterial({ color: '#ffcf7b', transparent: true, opacity: 0.9 }),
    root,
    0,
    0.12,
    0
  );
  ring.rotation.x = -Math.PI / 2;
  const plume = mesh(
    profile.kind === 'volcanic'
      ? new THREE.ConeGeometry(zone.radius * 0.65, 5, 12)
      : profile.kind === 'storm'
        ? new THREE.CylinderGeometry(0.18, 0.8, 12, 12)
        : profile.kind === 'organic'
          ? new THREE.SphereGeometry(zone.radius * 0.65, 14, 10)
          : new THREE.CylinderGeometry(zone.radius * 0.45, zone.radius * 0.45, 12, 12),
    material(profile.color, {
      emissive: profile.color,
      emissiveIntensity: 1,
      transparent: true,
      opacity: 0.55,
    }),
    root,
    0,
    profile.kind === 'volcanic' ? 2 : profile.kind === 'storm' ? 6 : 1.5,
    0
  );
  root.traverse((o) => {
    o.userData.noMovementCollision = true;
    o.userData.noCombatCollision = true;
  });
  return {
    root,
    update(z) {
      plume.visible = z.warning <= 0;
      ring.material.color.set(z.warning > 0 ? '#ffcf7b' : profile.color);
      ring.material.opacity = z.warning > 0 ? 0.55 + Math.sin(z.warning * 12) * 0.25 : 0.8;
      plume.scale.setScalar(1 + Math.sin(z.active * 12) * 0.08);
    },
    dispose() {
      root.removeFromParent();
      root.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
    },
  };
}
