import { THREE, material, mesh } from '../../world/geometry/frontlines-primitives.js';
const shape = {
  mace: [1.06, 1],
  aayla: [0.9, 0.98],
  kit: [1.03, 1.04],
  kiadi: [0.96, 1.06],
  luminara: [0.92, 1],
  shaakti: [0.96, 1.02],
  quinlan: [1.08, 1.02],
  gallia: [0.94, 1],
  saesee: [1.09, 1.05],
  aurra: [0.91, 1.02],
  krell: [1.1, 1.02],
  hondo: [0.98, 0.98],
  bossk: [1.12, 1.05],
  tambor: [1.12, 1.02],
  poggle: [0.88, 1.05],
  crosshair: [0.91, 1.03],
  durge: [1.18, 1.08],
  bokatan: [0.94, 1],
  hunter: [1.04, 1],
  tech: [0.91, 1.02],
  wrecker: [1.08, 1.03],
  ventress: [0.9, 1.02],
  dooku: [0.94, 1.05],
  plagueis: [0.88, 1.03],
  padme: [0.92, 1],
  sidious: [0.95, 0.98],
};
export function refineHeroSilhouette(kind, { body, head, arms }) {
  const [width, headHeight] = shape[kind] || [1, 1];
  body.scale.x *= width;
  head.scale.y *= headHeight;
  // Upper-arm anatomy and garment cuffs add form without changing weapon or foot endpoints.
  if (['mace', 'quinlan', 'kit', 'saesee', 'durge', 'wrecker', 'savage'].includes(kind))
    for (const arm of arms)
      for (const part of arm.children)
        if (part.isMesh && part.geometry.type === 'SphereGeometry') part.scale.x *= 1.08;
  if (kind === 'kit') {
    const glint = material('#b9c6ba', { roughness: 0.2 });
    for (const side of [-1, 1]) {
      const eye = mesh(
        new THREE.SphereGeometry(1, 12, 8),
        glint,
        head,
        side * 0.115 + 0.025,
        0.073,
        -0.247
      );
      eye.scale.set(0.015, 0.021, 0.008);
    }
  }
  if (kind === 'poggle') {
    const dark = material('#504232');
    for (const side of [-1, 1]) {
      const ridge = mesh(
        new THREE.CylinderGeometry(0.018, 0.033, 0.24, 8),
        dark,
        head,
        side * 0.12,
        0.14,
        -0.24
      );
      ridge.rotation.z = side * 0.5;
      const cheek = mesh(
        new THREE.SphereGeometry(1, 12, 8),
        material('#987d50'),
        head,
        side * 0.15,
        -0.09,
        -0.21
      );
      cheek.scale.set(0.06, 0.1, 0.08);
    }
  }
  if (kind === 'saesee')
    for (const side of [-1, 1]) {
      const horn = mesh(
        new THREE.ConeGeometry(0.045, 0.19, 10),
        material('#c7b18c'),
        head,
        side * 0.3,
        0.07,
        0.02
      );
      horn.rotation.z = side * 2.5;
    }
}
