import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';

export function dressTarfful(kind, head, body, arms, weapon) {
  if (kind !== 'tarfful') return;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#6c523d';
  context.fillRect(0, 0, 128, 256);
  let seed = 71;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 1000; i++) {
    const x = random() * 128,
      y = random() * 256;
    context.strokeStyle = ['#453a2e', '#907350', '#b09061', '#5b4433'][i % 4];
    context.lineWidth = 0.5 + random();
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + 1, y + 5, x + (random() - 0.5) * 5, y + 7 + random() * 10);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const fur = material('#e8deca', { roughness: 1, map: texture });
  const light = material('#a17b53', { roughness: 1 });
  const dark = material('#342a24');
  const metal = material('#8c9291', { metalness: 0.75 });
  const leather = material('#4b3830', { roughness: 0.9 });
  const oval = (parent, mat, size, position) => {
    const part = mesh(new THREE.SphereGeometry(1, 16, 12), mat, parent, ...position);
    part.scale.set(...size);
    return part;
  };
  body.scale.setScalar(1.14);
  const weaponParts = new Set();
  weapon.traverse((o) => weaponParts.add(o));
  body.traverse((o) => {
    if (!weaponParts.has(o) && o.isMesh && o.material?.color && !o.material.transparent)
      o.material = fur;
  });
  for (const child of [...head.children]) {
    child.traverse((o) => o.geometry?.dispose());
    head.remove(child);
  }
  oval(head, fur, [0.3, 0.39, 0.25], [0, 0.04, 0]);
  oval(head, light, [0.22, 0.16, 0.12], [0, -0.12, -0.21]);
  oval(head, dark, [0.11, 0.065, 0.06], [0, -0.04, -0.29]);
  for (const side of [-1, 1]) {
    oval(head, dark, [0.085, 0.045, 0.035], [side * 0.12, 0.11, -0.23]);
    oval(head, material('#c5a366'), [0.028, 0.023, 0.025], [side * 0.12, 0.11, -0.26]);
    const brow = box(head, light, [0.2, 0.065, 0.08], [side * 0.12, 0.17, -0.23]);
    brow.rotation.z = side * 0.18;
    for (let i = 0; i < 4; i++) {
      const braid = mesh(
        new THREE.CylinderGeometry(0.045, 0.025, 0.56 + i * 0.07, 7),
        i % 2 ? light : fur,
        head,
        side * (0.23 + i * 0.018),
        -0.23 - i * 0.015,
        0.03 + i * 0.045
      );
      braid.rotation.z = side * 0.12;
      mesh(
        new THREE.TorusGeometry(0.047, 0.012, 5, 10),
        metal,
        head,
        side * (0.23 + i * 0.018),
        -0.36 - i * 0.045,
        0.03 + i * 0.045
      ).rotation.x = Math.PI / 2;
    }
    oval(body, fur, [0.28, 0.19, 0.28], [side * 0.34, 1.9, 0]);
    for (let i = 0; i < 5; i++) {
      const tuft = mesh(
        new THREE.ConeGeometry(0.08, 0.3, 5),
        i % 2 ? light : fur,
        arms[side === -1 ? 0 : 1],
        side * 0.04,
        -0.08 - i * 0.13,
        0.1
      );
      tuft.rotation.z = Math.PI;
    }
  }
  box(head, dark, [0.16, 0.025, 0.02], [0, -0.22, -0.32]);
  // A diagonal ammunition harness and carved shoulder plates identify the chieftain.
  const strap = box(body, leather, [0.17, 0.92, 0.09], [0, 1.55, -0.27]);
  strap.rotation.z = -0.55;
  for (let i = 0; i < 5; i++)
    box(body, metal, [0.14, 0.07, 0.08], [-0.17 + i * 0.085, 1.86 - i * 0.145, -0.33]);
  for (const side of [-1, 1]) {
    const plate = box(body, metal, [0.22, 0.1, 0.39], [side * 0.32, 1.98, 0]);
    plate.rotation.z = side * 0.15;
    box(body, leather, [0.13, 0.4, 0.1], [side * 0.26, 1.29, -0.22]);
  }
  // Bowcaster limbs and weighted tips are carried by the animated weapon joint.
  box(weapon, metal, [0.78, 0.055, 0.08], [0, 0.035, -0.4]);
  for (const side of [-1, 1]) oval(weapon, metal, [0.09, 0.09, 0.09], [side * 0.41, 0.035, -0.4]);
  box(weapon, leather, [0.15, 0.1, 0.45], [0, 0.025, -0.15]);
}
