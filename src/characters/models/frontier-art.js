import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
export function dressFrontierHero(kind, head, body, arms, weapon) {
  const steel = material('#95a8b8', { metalness: 0.75, roughness: 0.35 }),
    dark = material('#151c24'),
    blue = material('#2864a6'),
    leather = material('#473b32');
  if (kind === 'jango') {
    for (const part of [...head.children]) {
      part.traverse((o) => o.geometry?.dispose());
      head.remove(part);
    }
    const helmet = mesh(new THREE.SphereGeometry(0.32, 24, 18), steel, head, 0, 0.04, 0);
    helmet.scale.y = 1.15;
    box(head, blue, [0.53, 0.08, 0.055], [0, 0.13, -0.285]);
    box(head, dark, [0.52, 0.075, 0.06], [0, 0.07, -0.3]);
    box(head, dark, [0.09, 0.35, 0.07], [0, -0.08, -0.3]);
    for (const side of [-1, 1]) {
      box(head, steel, [0.12, 0.34, 0.22], [side * 0.27, -0.08, -0.12]);
      box(body, steel, [0.28, 0.4, 0.1], [side * 0.18, 1.65, -0.25]);
      box(arms[side < 0 ? 0 : 1], steel, [0.27, 0.25, 0.29], [0, -0.1, 0]);
    }
    box(head, steel, [0.045, 0.47, 0.045], [0.34, 0.24, 0]);
    box(body, blue, [0.64, 0.85, 0.38], [0, 1.48, 0.32]);
    for (const side of [-1, 1]) {
      mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.85, 12), steel, body, side * 0.25, 1.45, 0.51);
      box(body, dark, [0.18, 0.15, 0.2], [side * 0.25, 0.95, 0.51]);
    }
  }
  if (kind === 'cadbane') {
    for (const part of [...head.children]) {
      part.traverse((o) => o.geometry?.dispose());
      head.remove(part);
    }
    const skin = material('#558da1'),
      eye = material('#b92e35', { emissive: '#681c22', emissiveIntensity: 0.4 });
    const face = mesh(new THREE.SphereGeometry(0.29, 24, 18), skin, head);
    face.scale.set(0.88, 1.25, 0.92);
    for (const side of [-1, 1]) {
      const socket = mesh(
        new THREE.SphereGeometry(0.095, 14, 10),
        dark,
        head,
        side * 0.13,
        0.06,
        -0.23
      );
      socket.scale.set(1.2, 0.75, 0.6);
      const iris = mesh(
        new THREE.SphereGeometry(0.06, 14, 10),
        eye,
        head,
        side * 0.13,
        0.06,
        -0.275
      );
      iris.scale.z = 0.4;
      box(head, steel, [0.055, 0.24, 0.055], [side * 0.23, -0.2, -0.07]);
    }
    box(head, dark, [0.25, 0.025, 0.04], [0, -0.18, -0.255]);
    const hat = mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.28, 32), leather, head, 0, 0.41, 0);
    hat.rotation.z = 0.04;
    const brim = mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.045, 40), leather, head, 0, 0.26, 0);
    brim.scale.z = 0.85;
    for (const side of [-1, 1]) {
      box(body, leather, [0.27, 0.9, 0.12], [side * 0.23, 0.72, 0.06]);
      box(arms[side < 0 ? 0 : 1], steel, [0.16, 0.25, 0.17], [0, -0.55, 0]);
    }
  }
  if (kind === 'savage') {
    for (const part of [...head.children]) {
      part.traverse((o) => o.geometry?.dispose());
      head.remove(part);
    }
    const gold = material('#d5b33e'),
      horn = material('#d1c3a0');
    mesh(new THREE.SphereGeometry(0.31, 24, 18), gold, head);
    for (const side of [-1, 1]) {
      box(head, dark, [0.07, 0.35, 0.08], [side * 0.15, 0.015, -0.265]);
      box(head, material('#e98724'), [0.09, 0.04, 0.03], [side * 0.12, 0.035, -0.305]);
    }
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const spike = mesh(
        new THREE.ConeGeometry(0.055, 0.26, 10),
        horn,
        head,
        Math.cos(angle) * 0.23,
        0.23,
        Math.sin(angle) * 0.2
      );
      spike.rotation.z = -Math.cos(angle) * 0.5;
    }
    for (const side of [-1, 1]) box(body, steel, [0.34, 0.38, 0.1], [side * 0.18, 1.65, -0.24]);
    body.scale.set(1.18, 1.12, 1.14);
    // A second emitter and blade use the same articulated weapon as the primary blade.
    box(weapon, steel, [0.09, 0.09, 0.35], [0, 0, 0.25]);
    const blade = mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 1.7, 10),
      material('#ffe8d5', { emissive: '#ff4830', emissiveIntensity: 4 }),
      weapon,
      0,
      0,
      1.25
    );
    blade.rotation.x = Math.PI / 2;
  }
  if (['anakin', 'obiwan', 'dooku', 'padme', 'ventress'].includes(kind)) {
    const tone = material(kind === 'ventress' ? '#b7b8ad' : '#b28c72');
    const nose = mesh(new THREE.SphereGeometry(0.055, 12, 8), tone, head, 0, -0.025, -0.265);
    nose.scale.set(0.7, 1.2, 1.4);
    box(head, material('#694e46'), [0.11, 0.012, 0.012], [0, -0.16, -0.257]);
    for (const side of [-1, 1]) {
      const brow = box(head, dark, [0.105, 0.018, 0.015], [side * 0.115, 0.105, -0.252]);
      brow.rotation.z = -side * 0.12;
    }
    for (let i = 0; i < 4; i++)
      box(body, leather, [0.012, 0.44, 0.012], [-0.15 + i * 0.1, 1.54, -0.3]);
  }
  if (kind === 'jango' || kind === 'cadbane') {
    const flames = [];
    for (const side of [-1, 1]) {
      const flame = mesh(
        new THREE.ConeGeometry(kind === 'jango' ? 0.13 : 0.09, 0.65, 12),
        new THREE.MeshBasicMaterial({
          color: '#8be7ff',
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
        body,
        side * (kind === 'jango' ? 0.25 : 0.2),
        kind === 'jango' ? 0.65 : -0.15,
        kind === 'jango' ? 0.51 : 0.03
      );
      flame.rotation.x = Math.PI;
      flame.visible = false;
      flames.push(flame);
    }
    body.userData.jetFlames = flames;
  }
  // Small readable costume details are shared across the roster, not large new silhouettes.
  for (const side of [-1, 1]) box(body, leather, [0.13, 0.16, 0.1], [side * 0.28, 1.08, -0.23]);
  box(body, steel, [0.12, 0.09, 0.04], [0, 1.08, -0.28]);
}
