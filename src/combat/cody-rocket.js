import { THREE, material, mesh } from '../world/geometry/frontlines-primitives.js';
export function createCodyRocket(scene, origin, target, duration = 1.2, freezeOnInteract = true) {
  const root = new THREE.Group();
  root.name = '212th-guided-rocket';
  scene.add(root);
  const steel = material('#87929a', { metalness: 0.7 }),
    dark = material('#34424c'),
    fire = material('#ffd48a', {
      emissive: '#ff6b20',
      emissiveIntensity: 2.5,
      transparent: true,
      opacity: 0.9,
    });
  mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.65, 12), steel, root, 0, 0, 0);
  mesh(new THREE.ConeGeometry(0.095, 0.24, 12), dark, root, 0, 0.445, 0);
  for (let i = 0; i < 4; i++) {
    const fin = mesh(new THREE.BoxGeometry(0.025, 0.24, 0.25), steel, root, 0, -0.25, 0);
    fin.rotation.y = (i * Math.PI) / 2;
  }
  const exhaust = mesh(new THREE.ConeGeometry(0.12, 0.65, 10), fire, root, 0, -0.65, 0);
  exhaust.rotation.z = Math.PI;
  for (let i = 0; i < 5; i++) {
    const smoke = mesh(
      new THREE.SphereGeometry(0.09 + i * 0.03, 8, 6),
      material('#c2c4be', { transparent: true, opacity: 0.35 - i * 0.045 }),
      root,
      0,
      -1 - i * 0.25,
      0
    );
    smoke.scale.y = 1.5;
  }
  root.position.copy(origin);
  return {
    mesh: root,
    life: duration,
    max: duration,
    origin: origin.clone(),
    target: target.clone().add(new THREE.Vector3(0, 1, 0)),
    size: 1,
    codyRocket: true,
    freezeOnInteract,
  };
}
export function stepCodyRocket(effect) {
  const t = Math.max(0, Math.min(1, 1 - effect.life / effect.max)),
    point = effect.origin.clone().lerp(effect.target, t);
  point.y += Math.sin(Math.PI * t) * 1.8;
  const ahead = effect.origin.clone().lerp(effect.target, Math.min(1, t + 0.01));
  ahead.y += Math.sin(Math.PI * Math.min(1, t + 0.01)) * 1.8;
  const direction = ahead.sub(point);
  if (direction.lengthSq() > 0.000001)
    effect.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  effect.mesh.position.copy(point);
}
export function createCodyExplosion(scene, point) {
  const root = new THREE.Group();
  root.name = '212th-impact-burst';
  scene.add(root);
  root.position.copy(point).add(new THREE.Vector3(0, 0.6, 0));
  for (let i = 0; i < 7; i++) {
    const flame = mesh(
      new THREE.SphereGeometry(i ? 0.3 : 0.55, 10, 8),
      material(i % 2 ? '#ffae45' : '#ffe2a0', {
        emissive: '#ff7329',
        emissiveIntensity: 1.8,
        transparent: true,
        opacity: 0.85,
      }),
      root,
      Math.sin(i * 2.4) * 0.55,
      (i % 3) * 0.2,
      Math.cos(i * 2.4) * 0.55
    );
    flame.userData.explosion = true;
  }
  return { mesh: root, life: 0.5, max: 0.5, size: 1, codyExplosion: true, fixed: true };
}
