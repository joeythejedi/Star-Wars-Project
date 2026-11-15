import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { rod, ellipsoid } from './frontlines-models.js';
export function dressSecondHero(id, head, body, arms, weapon) {
  if (!['sifodyas', 'jocasta', 'zannah', 'marr'].includes(id)) return false;
  const hair = material(id === 'jocasta' ? '#d4d0bf' : id === 'zannah' ? '#b59962' : '#50392d'),
    dark = material('#292f38'),
    trim = material('#b2a27d', { metalness: 0.6 });
  // Replace the base head so inherited brown hair cannot show through these hairstyles.
  for (const child of [...head.children]) {
    child.removeFromParent();
    child.traverse((o) => o.geometry?.dispose());
  }
  if (id !== 'marr') {
    const skin = material({ sifodyas: '#b99a7d', jocasta: '#d6baa1', zannah: '#d0b29a' }[id]);
    ellipsoid(head, skin, [0.25, 0.3, 0.235], [0, 0, 0]);
    ellipsoid(head, skin, [0.045, 0.085, 0.065], [0, -0.005, -0.235]);
    for (const side of [-1, 1]) {
      ellipsoid(head, skin, [0.05, 0.085, 0.055], [side * 0.25, -0.025, 0]);
      ellipsoid(head, material('#ebe5d7'), [0.072, 0.032, 0.025], [side * 0.105, 0.055, -0.219]);
      ellipsoid(
        head,
        material(id === 'zannah' ? '#7d916d' : '#748c97'),
        [0.024, 0.026, 0.015],
        [side * 0.105, 0.055, -0.242]
      );
      const brow = box(head, hair, [0.13, 0.018, 0.018], [side * 0.107, 0.108, -0.22]);
      brow.rotation.z = side * (id === 'zannah' ? 0.12 : -0.04);
    }
    box(head, material('#89655c'), [0.075, 0.012, 0.013], [0, -0.145, -0.205]);
    if (id === 'jocasta')
      for (const side of [-1, 1]) {
        const crease = box(
          head,
          material('#b49c86'),
          [0.07, 0.008, 0.012],
          [side * 0.11, 0.01, -0.225]
        );
        crease.rotation.z = side * 0.15;
      }
  }
  if (id === 'marr') {
    ellipsoid(head, dark, [0.29, 0.36, 0.27], [0, 0, 0]);
    box(head, material('#92949b', { metalness: 0.8 }), [0.4, 0.44, 0.11], [0, -0.03, -0.24]);
    for (const s of [-1, 1]) {
      const eye = box(
        head,
        material('#e98277', { emissive: '#d82a22', emissiveIntensity: 0.8 }),
        [0.13, 0.035, 0.03],
        [s * 0.1, 0.06, -0.315]
      );
      eye.rotation.z = -s * 0.15;
      box(head, dark, [0.055, 0.3, 0.04], [s * 0.15, -0.09, -0.31]);
      ellipsoid(arms[s < 0 ? 0 : 1], dark, [0.31, 0.2, 0.3], [0, 0.03, 0]);
    }
    box(body, dark, [0.78, 0.63, 0.4], [0, 1.55, -0.07]);
    for (let i = 0; i < 4; i++)
      box(body, trim, [0.59 - i * 0.03, 0.025, 0.025], [0, 1.75 - i * 0.1, -0.29]);
    const cape = mesh(
      new THREE.CylinderGeometry(0.32, 0.6, 1.5, 16, 1, true, 0, Math.PI),
      material('#4b424c'),
      body,
      0,
      1.15,
      0.15
    );
    cape.rotation.y = -Math.PI / 2;
    body.scale.set(1.1, 1.06, 1.08);
  } else {
    ellipsoid(head, hair, [0.28, 0.17, 0.25], [0, 0.22, 0.04]);
    if (id === 'sifodyas') {
      ellipsoid(head, hair, [0.18, 0.15, 0.08], [0, -0.22, -0.21]);
      ellipsoid(head, hair, [0.12, 0.13, 0.13], [0, 0.39, 0.1]);
      for (const s of [-1, 1])
        box(body, material('#beaa87'), [0.2, 1.1, 0.06], [s * 0.17, 1.12, -0.25]);
      box(weapon, trim, [0.11, 0.18, 0.11], [0, 0, 0]);
    } else if (id === 'jocasta') {
      for (const s of [-1, 1]) {
        ellipsoid(head, hair, [0.12, 0.13, 0.12], [s * 0.23, 0.13, 0.1]);
        const tabard = box(body, material('#b9a16f'), [0.23, 1.1, 0.06], [s * 0.15, 1.1, -0.24]);
        tabard.rotation.z = s * 0.03;
      }
      box(body, dark, [0.27, 0.4, 0.16], [0.4, 0.9, 0.08]);
      box(body, trim, [0.3, 0.04, 0.18], [0.4, 1.12, 0.08]);
      for (let i = 0; i < 3; i++)
        box(body, trim, [0.18, 0.025, 0.02], [0.4, 0.85 + i * 0.08, -0.01]);
    } else {
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++)
          ellipsoid(
            head,
            hair,
            [0.065, 0.075, 0.065],
            [s * 0.24, -0.04 - i * 0.1, 0.12 + Math.sin(i) * 0.02]
          );
      for (const s of [-1, 1]) {
        const panel = box(body, material('#694046'), [0.22, 1.1, 0.08], [s * 0.18, 1.08, -0.23]);
        panel.rotation.z = s * 0.07;
      }
      rod(weapon, trim, [0, 0, 0.1], [0, 0, 0.5], 0.055);
      const rear = new THREE.Group();
      rear.name = 'zannah-rear-blade';
      weapon.add(rear);
      rod(
        rear,
        material('#ffe0df', { emissive: '#db656a', emissiveIntensity: 4 }),
        [0, 0, 0.5],
        [0, 0, 2.1],
        0.025
      );
      const halo = rod(
        rear,
        new THREE.MeshBasicMaterial({
          color: '#db656a',
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        }),
        [0, 0, 0.5],
        [0, 0, 2.1],
        0.065
      );
      halo.castShadow = false;

      box(body, dark, [0.65, 0.14, 0.4], [0, 1.1, 0]);
    }
  }
  return true;
}
