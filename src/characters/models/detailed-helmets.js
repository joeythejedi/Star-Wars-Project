import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
const panel = (parent, surface, points, z) => {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return mesh(
    new THREE.ExtrudeGeometry(s, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
      steps: 1,
    }),
    surface,
    parent,
    0,
    0,
    z
  );
};
export function refineSpecialistHelmet(kind, head) {
  if (!['crosshair', 'bokatan', 'commandos'].includes(kind)) return;
  for (const c of [...head.children]) {
    c.traverse((o) => o.geometry?.dispose());
    head.remove(c);
  }
  const dark = material('#111b21', { roughness: 0.38 }),
    shell = material(
      kind === 'bokatan' ? '#537a95' : kind === 'commandos' ? '#b3beb8' : '#303a40',
      { metalness: 0.55, roughness: 0.48 }
    ),
    trim = material(kind === 'bokatan' ? '#c2c2ae' : kind === 'commandos' ? '#a56537' : '#974e49'),
    glass = material(kind === 'commandos' ? '#78cfe5' : '#101a23', {
      metalness: 0.65,
      roughness: 0.18,
      emissive: kind === 'commandos' ? '#22697c' : '#000000',
      emissiveIntensity: 0.4,
    });
  mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.32, 12), shell, head, 0, 0.03, 0.01);
  const crown = mesh(
    new THREE.SphereGeometry(0.25, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    shell,
    head,
    0,
    0.18,
    0.01
  );
  crown.scale.z = 0.9;
  panel(
    head,
    shell,
    [
      [-0.24, 0.12],
      [0.24, 0.12],
      [0.23, -0.1],
      [0.16, -0.24],
      [-0.16, -0.24],
      [-0.23, -0.1],
    ],
    -0.235
  );
  panel(
    head,
    glass,
    [
      [-0.225, 0.08],
      [0.225, 0.08],
      [0.22, 0.015],
      [0.045, -0.015],
      [0.035, -0.225],
      [-0.035, -0.225],
      [-0.045, -0.015],
      [-0.22, 0.015],
    ],
    -0.273
  );
  for (const side of [-1, 1]) {
    panel(
      head,
      shell,
      [
        [side * 0.22, -0.04],
        [side * 0.09, -0.09],
        [side * 0.07, -0.22],
        [side * 0.17, -0.22],
        [side * 0.23, -0.12],
      ],
      -0.277
    );
    const ear = mesh(
      new THREE.CylinderGeometry(0.064, 0.064, 0.085, 10),
      dark,
      head,
      side * 0.265,
      -0.025,
      0.035
    );
    ear.rotation.z = Math.PI / 2;
    for (let i = 0; i < 3; i++)
      box(head, dark, [0.035, 0.012, 0.02], [side * (0.13 + i * 0.027), -0.17, -0.3]);
  }
  if (kind === 'bokatan')
    for (const side of [-1, 1])
      panel(
        head,
        trim,
        [
          [side * 0.225, 0.155],
          [side * 0.09, 0.115],
          [side * 0.1, 0.075],
          [side * 0.21, 0.1],
        ],
        -0.29
      );
  if (kind === 'commandos') box(head, trim, [0.065, 0.25, 0.02], [0, 0.22, -0.23]);
  if (kind === 'crosshair') {
    box(head, trim, [0.018, 0.16, 0.014], [0.135, 0.08, -0.294]);
    box(head, trim, [0.14, 0.017, 0.014], [0.135, 0.08, -0.294]);
    const stalk = box(head, dark, [0.025, 0.36, 0.025], [-0.28, 0.24, 0.04]);
    box(head, dark, [0.13, 0.05, 0.09], [-0.28, 0.43, -0.02]);
  }
}
