import { clothMaterial } from './character-surfaces.js';
import { markCloth } from '../animation/character-secondary-motion.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';

export function dressVader(kind, head, body, arms) {
  if (kind !== 'vader') return;
  const armor = material('#11151b', { metalness: 0.65, roughness: 0.28 });
  const cloth = clothMaterial('#16171c');
  const silver = material('#8a9297', { metalness: 0.85 });
  const gloves = material('#14171b', { roughness: 0.65 });
  body.traverse((part) => {
    if (!part.isMesh || !part.material?.color) return;
    const color = part.material.color.getHexString();
    if (color === '38312d') part.material = cloth;
    if (color === 'c3987c' || color === '352a25') part.material = gloves;
  });
  for (const part of [...head.children]) {
    part.traverse((o) => o.geometry?.dispose());
    head.remove(part);
  }
  const dome = mesh(new THREE.SphereGeometry(0.33, 28, 20), armor, head, 0, 0.08, 0.02);
  dome.scale.y = 1.1;
  mesh(new THREE.CylinderGeometry(0.25, 0.42, 0.4, 24, 1, true), armor, head, 0, -0.16, 0.04);
  for (const side of [-1, 1]) {
    const eye = box(
      head,
      material('#331f28', { metalness: 0.7 }),
      [0.16, 0.09, 0.05],
      [side * 0.105, 0.04, -0.29]
    );
    eye.rotation.z = -side * 0.2;
    const cheek = box(head, armor, [0.12, 0.2, 0.12], [side * 0.14, -0.12, -0.26]);
    cheek.rotation.z = side * 0.28;
    mesh(new THREE.SphereGeometry(0.05, 12, 8), silver, head, side * 0.1, -0.26, -0.29);
    box(body, armor, [0.29, 0.17, 0.44], [side * 0.29, 1.94, 0]);
    box(arms[side === -1 ? 0 : 1], armor, [0.18, 0.27, 0.2], [0, -0.5, 0]);
  }
  const mask = mesh(new THREE.ConeGeometry(0.15, 0.25, 3), armor, head, 0, -0.14, -0.31);
  mask.rotation.z = Math.PI;
  for (let i = 0; i < 5; i++)
    box(head, silver, [0.012, 0.12, 0.018], [-0.06 + i * 0.03, -0.15, -0.39]);
  box(body, armor, [0.39, 0.37, 0.08], [0, 1.52, -0.27]);
  for (let i = 0; i < 4; i++)
    box(
      body,
      material(i % 2 ? '#7195a1' : '#ce3936', { emissive: i % 2 ? '#2a5560' : '#9d1b19' }),
      [0.055, 0.1, 0.02],
      [-0.12 + i * 0.08, 1.52, -0.32]
    );
  const cape = mesh(
    new THREE.CylinderGeometry(0.4, 0.72, 1.7, 24, 1, true, 0, Math.PI),
    cloth,
    body,
    0,
    1.12,
    0.15
  );
  cape.rotation.y = -Math.PI / 2;
  markCloth(cape);
  box(body, armor, [0.56, 0.12, 0.38], [0, 1.09, 0]);
}
