import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
const oval = (parent, surface, size, pos) => {
  const o = mesh(new THREE.SphereGeometry(1, 18, 12), surface, parent, ...pos);
  o.scale.set(...size);
  return o;
};
export function dressHuntersWitchesHero(kind, head, body, arms, weapon) {
  if (!['talzin', 'embo'].includes(kind)) return;
  const witch = kind === 'talzin',
    skin = material(witch ? '#c6d1ad' : '#8c9174'),
    dark = material('#252d2b'),
    red = material('#74373e'),
    metal = material('#9caa99', { metalness: 0.65, roughness: 0.36 });
  body.traverse((o) => {
    if (o.isMesh && o.material?.color) {
      const c = o.material.color.getHexString();
      if (c === '38312d') o.material.color.set(witch ? '#73343e' : '#606556');
      if (c === 'c3987c') o.material.color.set(witch ? '#c6d1ad' : '#8c9174');
    }
  });
  for (const part of [...head.children]) {
    part.traverse((o) => o.geometry?.dispose());
    head.remove(part);
  }
  oval(head, skin, [witch ? 0.23 : 0.21, witch ? 0.32 : 0.35, 0.22], [0, 0, 0]);
  for (const side of [-1, 1]) {
    oval(head, dark, [0.105, 0.052, 0.035], [side * 0.1, 0.055, -0.205]);
    oval(
      head,
      material(witch ? '#8bed8b' : '#e9d68b', {
        emissive: witch ? '#3a8b4e' : '#786126',
        emissiveIntensity: 0.4,
      }),
      [0.045, 0.018, 0.025],
      [side * 0.1, 0.055, -0.234]
    );
  }
  if (witch) {
    oval(head, red, [0.07, 0.22, 0.025], [0, -0.015, -0.22]);
    for (const side of [-1, 1]) {
      const horn = mesh(new THREE.ConeGeometry(0.2, 0.9, 7), red, head, side * 0.28, 0.44, 0.035);
      horn.rotation.z = -side * 0.24;
      oval(head, red, [0.12, 0.38, 0.1], [side * 0.24, -0.05, 0.04]);
    }
    box(head, red, [0.42, 0.19, 0.3], [0, 0.3, 0.05]);
    mesh(new THREE.CylinderGeometry(0.23, 0.64, 1.45, 24), red, body, 0, 0.98, 0.04);
    for (const side of [-1, 1]) oval(body, dark, [0.32, 0.13, 0.27], [side * 0.36, 1.94, 0.03]);
    for (let i = 0; i < 5; i++) box(body, metal, [0.04, 0.08, 0.025], [0, 1.74 - i * 0.13, -0.31]);
    oval(
      weapon,
      material('#72df91', { emissive: '#319b62', emissiveIntensity: 1.4 }),
      [0.11, 0.11, 0.11],
      [0, 0, -0.12]
    );
  } else {
    oval(head, dark, [0.205, 0.13, 0.08], [0, -0.18, -0.2]);
    for (let i = 0; i < 4; i++)
      box(head, skin, [0.014, 0.13, 0.025], [-0.105 + i * 0.07, -0.17, -0.28]);
    const hat = new THREE.Group();
    hat.name = 'embo-hat';
    head.add(hat);
    hat.position.y = 0.4;
    const brim = mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.07, 36), metal, hat);
    mesh(new THREE.ConeGeometry(0.44, 0.18, 28), metal, hat, 0, 0.11, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rib = box(
        hat,
        dark,
        [0.015, 0.013, 0.64],
        [Math.sin(a) * 0.33, 0.046, Math.cos(a) * 0.33]
      );
      rib.rotation.y = a;
    }
    hat.traverse((o) => (o.userData.dynamic = true));
    for (const side of [-1, 1]) box(body, metal, [0.26, 0.46, 0.08], [side * 0.17, 1.6, -0.25]);
    box(body, dark, [0.48, 0.85, 0.07], [0, 0.77, -0.22]);
    // Bowcaster's distinctive transverse arms and tip spheres sit on the weapon rig.
    box(weapon, metal, [0.65, 0.045, 0.07], [0, 0.04, -0.38]);
    for (const side of [-1, 1])
      oval(weapon, metal, [0.075, 0.075, 0.075], [side * 0.34, 0.04, -0.38]);
    brim.name = 'hat-brim';
  }
}
