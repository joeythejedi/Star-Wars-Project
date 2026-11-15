import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
export function addSpecialistDetails(kind, { body, head, weapon, arms }) {
  if (!['crosshair', 'commandos', 'durge', 'bokatan'].includes(kind)) return;
  const steel = material('#343e46', { metalness: 0.65, roughness: 0.4 }),
    blue = material('#49728f'),
    white = material('#d8dedb'),
    red = material('#a44e45'),
    black = material('#14232c');
  const barrel = (length, radius = 0.045) => {
    const b = mesh(
      new THREE.CylinderGeometry(radius, radius, length, 12),
      steel,
      weapon,
      0,
      0.04,
      -0.5 - length / 2
    );
    b.rotation.x = Math.PI / 2;
  };
  if (kind === 'crosshair') {
    const helmet = mesh(new THREE.SphereGeometry(0.275, 18, 14), steel, head, 0, 0.01, -0.015);
    helmet.scale.y = 1.12;
    box(head, black, [0.42, 0.065, 0.045], [0, 0.035, -0.275]);
    box(head, steel, [0.2, 0.15, 0.1], [0, -0.13, -0.25]);
    for (const x of [-0.13, 0.13]) box(head, black, [0.07, 0.08, 0.04], [x, -0.1, -0.275]);
    body.traverse((o) => {
      if (o.material?.color && o.material.color.getHexString() === '3c6e9e')
        o.material.color.set('#58675b');
    });

    body.traverse((o) => {
      if (o.material?.color && o.material.color.getHexString() === 'e3e6df')
        o.material.color.set('#4b5556');
    });
    barrel(1.5);
    box(weapon, steel, [0.16, 0.18, 0.6], [0, 0.02, -0.3]);
    box(weapon, steel, [0.12, 0.2, 0.35], [0, -0.08, 0.23]);
    const scope = mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.42, 12),
      black,
      weapon,
      0,
      0.2,
      -0.26
    );
    scope.rotation.x = Math.PI / 2;
    mesh(
      new THREE.CircleGeometry(0.06, 12),
      material('#8be8be', { emissive: '#53af85', emissiveIntensity: 1 }),
      weapon,
      0,
      0.2,
      -0.48
    ).rotation.y = Math.PI;
    box(head, red, [0.018, 0.23, 0.025], [0.14, 0.08, -0.282]);
    box(head, red, [0.14, 0.018, 0.025], [0.14, 0.08, -0.283]);
    box(body, steel, [0.37, 0.55, 0.2], [0, 1.4, 0.29]);
  }
  if (kind === 'commandos') {
    const helmet = mesh(new THREE.SphereGeometry(0.28, 18, 14), white, head, 0, 0.01, -0.01);
    helmet.scale.y = 1.12;
    box(head, steel, [0.24, 0.13, 0.09], [0, -0.13, -0.25]);

    barrel(0.55);
    box(weapon, steel, [0.22, 0.24, 0.65], [0, 0.02, -0.23]);
    box(body, white, [0.66, 0.52, 0.18], [0, 1.5, -0.23]);
    box(body, steel, [0.5, 0.65, 0.3], [0, 1.4, 0.32]);
    for (const x of [-0.17, 0.17]) box(body, steel, [0.13, 0.2, 0.16], [x, 1.03, -0.25]);
    box(
      head,
      material('#79d6ec', { emissive: '#3d9bbc', emissiveIntensity: 1.5 }),
      [0.42, 0.07, 0.035],
      [0, 0.02, -0.263]
    );
    box(body, material('#e8a35e'), [0.12, 0.45, 0.025], [0.15, 1.5, -0.33]);
  }
  if (kind === 'bokatan') {
    body.userData.jetFlames = [];
    for (const x of [-0.19, 0.19]) {
      const flame = mesh(
        new THREE.ConeGeometry(0.1, 0.65, 10),
        new THREE.MeshBasicMaterial({
          color: '#8de5ff',
          transparent: true,
          opacity: 0.8,
          depthWrite: false,
        }),
        body,
        x,
        0.72,
        0.45
      );
      flame.rotation.x = Math.PI;
      flame.visible = false;
      flame.userData.dynamic = true;
      body.userData.jetFlames.push(flame);
    }

    box(body, blue, [0.58, 0.47, 0.15], [0, 1.52, -0.24]);
    box(body, steel, [0.43, 0.55, 0.3], [0, 1.4, 0.32]);
    for (const x of [-0.19, 0.19]) {
      mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.55, 10), blue, body, x, 1.35, 0.45);
      mesh(new THREE.ConeGeometry(0.1, 0.2, 10), steel, body, x, 1.73, 0.45);
    }
    const helmet = mesh(new THREE.SphereGeometry(0.27, 16, 12), blue, head, 0, 0.02, 0);
    helmet.scale.y = 1.1;
    box(head, black, [0.41, 0.08, 0.05], [0, 0.04, -0.25]);
    box(head, black, [0.08, 0.29, 0.04], [0, -0.08, -0.26]);
    for (const x of [-0.15, 0.15]) {
      const owl = box(head, white, [0.13, 0.045, 0.03], [x, 0.11, -0.25]);
      owl.rotation.z = x < 0 ? -0.4 : 0.4;
    }
    box(head, steel, [0.035, 0.35, 0.04], [0.29, 0.23, 0]);
  }
  if (kind === 'durge') {
    body.scale.set(1.15, 1.12, 1.15);
    head.scale.set(1.1, 1.05, 1.1);
    box(body, steel, [0.79, 0.62, 0.23], [0, 1.5, -0.23]);
    for (const arm of arms) mesh(new THREE.SphereGeometry(0.23, 10, 8), steel, arm, 0, 0, 0);
    const mask = mesh(new THREE.SphereGeometry(0.265, 14, 10), steel, head, 0, 0, -0.03);
    mask.scale.y = 1.15;
    for (const x of [-0.1, 0.1])
      box(
        head,
        material('#e9a657', { emissive: '#cb6b33', emissiveIntensity: 1.1 }),
        [0.09, 0.035, 0.035],
        [x, 0.025, -0.29]
      );
    for (let i = 0; i < 4; i++)
      box(head, black, [0.045, 0.17, 0.035], [(i - 1.5) * 0.065, -0.12, -0.285]);

    box(body, red, [0.25, 0.25, 0.025], [0, 1.6, -0.36]);
  }
}
