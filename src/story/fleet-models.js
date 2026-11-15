import { THREE, box, mesh, material } from '../world/geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../characters/models/frontlines-models.js';

export function buildRepublicGunship() {
  const root = new THREE.Group();
  const hull = material('#c8cbbf', { metalness: 0.45, roughness: 0.58 });
  const red = material('#803e36', { metalness: 0.3, roughness: 0.62 });
  const dark = material('#26323a', { metalness: 0.55 });
  const glass = material('#203e48', { metalness: 0.7, roughness: 0.16 });
  const steel = material('#7a8589', { metalness: 0.75, roughness: 0.4 });
  const glow = new THREE.MeshBasicMaterial({ color: '#a1e9f0' });
  // Open troop bay, rounded nose and tandem cockpit establish the LAAT silhouette.
  box(root, hull, [2.5, 0.55, 6.2], [0, -0.45, 0.5]);
  box(root, hull, [2.65, 0.45, 4.7], [0, 1.3, 0.8]);
  box(root, red, [2.6, 1.9, 0.35], [0, 0.4, 3]);
  ellipsoid(root, hull, [1.2, 0.95, 1.8], [0, 0.1, -2.1], 24);
  for (const [z, y] of [
    [-2.7, 0.8],
    [-1.5, 1.2],
  ]) {
    ellipsoid(root, dark, [0.63, 0.56, 0.84], [0, y, z], 24);
    ellipsoid(root, glass, [0.56, 0.5, 0.78], [0, y + 0.04, z - 0.02], 24);
    rod(root, hull, [0, y + 0.5, z + 0.2], [0, y + 0.1, z - 0.76], 0.035);
  }
  for (const side of [-1, 1]) {
    for (const z of [-0.7, 2.4]) box(root, hull, [0.16, 1.6, 0.18], [side * 1.2, 0.45, z]);
    box(root, dark, [0.13, 0.08, 3.5], [side * 1.15, 0.65, 0.85]);
    const outline = new THREE.Shape();
    [
      [side * 1, -0.2],
      [side * 5.6, 1.3],
      [side * 5.3, 2.4],
      [side * 1, 1.8],
    ].forEach(([x, z], i) => (i ? outline.lineTo(x, z) : outline.moveTo(x, z)));
    outline.closePath();
    const wing = mesh(
      new THREE.ExtrudeGeometry(outline, {
        depth: 0.15,
        bevelEnabled: true,
        bevelSize: 0.08,
        bevelThickness: 0.04,
        bevelSegments: 2,
      }),
      red,
      root,
      0,
      1.25,
      0
    );
    wing.rotation.x = Math.PI / 2;
    // Two long engines, with dark intakes and inset illuminated exhaust throats.
    const engine = mesh(
      new THREE.CylinderGeometry(0.46, 0.53, 4.2, 20),
      hull,
      root,
      side * 1.35,
      1.9,
      1
    );
    engine.rotation.x = Math.PI / 2;
    for (const [z, surface, radius] of [
      [-1.12, dark, 0.38],
      [3.12, dark, 0.43],
      [3.14, glow, 0.29],
    ]) {
      const disc = mesh(
        new THREE.CylinderGeometry(radius, radius, 0.05, 20),
        surface,
        root,
        side * 1.35,
        1.9,
        z
      );
      disc.rotation.x = Math.PI / 2;
    }
    ellipsoid(root, steel, [0.52, 0.52, 0.52], [side * 2.7, 0.3, 0.2], 20);
    ellipsoid(root, glass, [0.46, 0.43, 0.44], [side * 2.7, 0.3, -0.05], 20);
    rod(root, steel, [side * 2.7, 0.25, -0.35], [side * 2.7, 0.25, -1.2], 0.07);
    rod(root, hull, [side * 1.1, 0.7, 0.2], [side * 2.7, 0.3, 0.2], 0.12);
    box(root, red, [0.05, 0.35, 1.3], [side * 1.15, -0.1, -1.8]);
    rod(root, steel, [side * 0.85, -0.5, -1], [side * 1.1, -1.2, -0.7], 0.08);
    box(root, dark, [0.3, 0.1, 1.4], [side * 1.1, -1.25, -0.7]);
    box(root, glow, [0.12, 0.08, 0.25], [side * 5.35, 1.35, 1.7]);
    rod(root, dark, [side * 0.7, -0.25, -3], [side * 0.7, -0.25, -4.2], 0.075);
  }
  consolidateRig(root);
  return root;
}
