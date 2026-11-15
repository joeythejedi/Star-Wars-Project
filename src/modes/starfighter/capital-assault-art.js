import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { capitalWallBoxes, capitalAssault } from './capital-assault-rules.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
export function buildAssaultCapital(side) {
  const root = new THREE.Group(),
    hull = new THREE.MeshStandardMaterial({
      color: side === 'light' ? '#a7b4be' : '#677a88',
      roughness: 0.65,
      metalness: 0.45,
    }),
    dark = new THREE.MeshStandardMaterial({ color: '#172734', roughness: 0.7 }),
    trim = new THREE.MeshStandardMaterial({
      color: side === 'light' ? '#934c43' : '#58688f',
      metalness: 0.5,
      roughness: 0.55,
    }),
    white = new THREE.MeshBasicMaterial({ color: '#b5eaff' }),
    blue = new THREE.MeshBasicMaterial({ color: '#54d5ff' }),
    amber = new THREE.MeshBasicMaterial({ color: '#ffb63b' });
  const box = (x, y, z, w, h, d, m = hull, parent = root) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  for (const c of capitalWallBoxes({ x: 0, y: 0, z: 0, inward: 1, phase: 'exposed', dead: false }))
    box(c.x, c.y, c.z, c.w * 2, c.h * 2, c.d * 2);
  // The nose is an actual opening, framed by luminous ribs and a sliding blast door.
  for (const sign of [-1, 1]) {
    box(sign * 21, 0, 101, 2, 31, 5, trim);
    box(0, sign * 15.5, 101, 44, 3, 5, trim);
    box(sign * 19.6, 0, 103, 0.6, 28, 0.5, blue);
    box(0, sign * 13.6, 103, 39, 0.6, 0.5, blue);
    box(sign * 42, 36, 0, 24, 3, 175, trim);
    for (let z = -80; z <= 80; z += 20) {
      box(sign * 58, 0, z, 5, 48, 4, trim);
      box(sign * 16, -13.6, z, 1, 0.2, 11, white);
      box(sign * 19.7, 0, z, 0.3, 20, 1, white);
    }
    for (let i = 0; i < 3; i++) {
      const engine = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 8, 16), dark);
      engine.rotation.x = Math.PI / 2;
      engine.position.set(sign * (29 + i * 11), 0, -102);
      root.add(engine);
      const glow = new THREE.Mesh(new THREE.CircleGeometry(5, 18), blue);
      glow.position.set(sign * (29 + i * 11), 0, -106.1);
      glow.rotation.y = Math.PI;
      root.add(glow);
    }
  }
  // Raised command bridge, flanking flight decks and gun batteries give the hangar a carrier silhouette.
  box(0, 47, -14.8, 31, 9, 0.6, blue);
  box(0, 62, -37, 5, 7, 5, trim);
  box(0, 70, -37, 1, 10, 1, white);
  for (const sign of [-1, 1]) {
    box(sign * 80, 5.2, -25, 34, 0.5, 135, trim);
    box(sign * 80, -4, 50.3, 30, 5, 0.5, blue);
    for (let z = -70; z <= 25; z += 30) {
      box(sign * 83, 8, z, 11, 6, 11, dark);
      for (const side of [-1, 1]) {
        box(sign * 83 + side * 2, 10, z + 10, 1.4, 1.4, 17, trim);
        box(sign * 83 + side * 2, 10, z + 18.6, 1.1, 1.1, 0.4, white);
      }
    }
    box(sign * 39, 36.2, 0, 9, 0.4, 170, trim);
  }
  const doors = [];
  for (const sign of [-1, 1]) {
    const door = box(sign * 10, 0, 97, 20, 28, 6, dark);
    door.userData.dynamic = true;
    doors.push({ door, sign });
    box(0, 0, -85, 36, 22, 3, dark);
  }
  const core = new THREE.Group();
  core.position.z = capitalAssault.core;
  root.add(core);
  const coreMaterial = new THREE.MeshBasicMaterial({
    color: '#fb6954',
    transparent: true,
    opacity: 0.9,
  });
  core.add(new THREE.Mesh(new THREE.IcosahedronGeometry(7, 2), coreMaterial));
  for (const angle of [0, Math.PI / 2]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(9, 0.8, 8, 40), trim);
    ring.rotation.y = angle;
    core.add(ring);
  }
  for (const sign of [-1, 1]) box(0, sign * 11, capitalAssault.core, 12, 5, 12, dark);
  const arrows = [];
  for (let z = -15; z < 96; z += 18) {
    const arrow = new THREE.Group();
    arrow.position.set(0, -13.7, z);
    for (const sign of [-1, 1]) {
      const beam = box(sign * 2, 0, 0, 5, 0.15, 0.7, amber, arrow);
      beam.rotation.y = sign * 0.65;
    }
    arrows.push(arrow);
    root.add(arrow);
  }
  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 20),
    new THREE.MeshBasicMaterial({
      color: '#67b8ff',
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  shield.scale.set(140, 90, 160);
  root.add(shield);
  shield.userData.dynamic = true;
  core.userData.dynamic = true;
  arrows.forEach((a) => (a.userData.dynamic = true));
  consolidateRig(root);
  root.userData.assault = { doors, core, coreMaterial, shield, arrows };
  return root;
}
export function animateAssaultCapital(root, c, time) {
  const { doors, core, coreMaterial, shield, arrows } = root.userData.assault;
  const progress =
    c.phase === 'opening'
      ? 1 - c.phaseTime / capitalAssault.opening
      : ['exposed', 'evacuate'].includes(c.phase)
        ? 1
        : 0;
  doors.forEach(({ door, sign }) => (door.position.x = sign * (10 + 22 * progress)));
  shield.visible = c.phase === 'shield' && !c.dead;
  shield.material.opacity = 0.055 + Math.sin(time * 2) * 0.015;
  core.rotation.y = time * 0.8;
  core.rotation.z = Math.sin(time) * 0.1;
  coreMaterial.color.set(
    c.phase === 'exposed' ? '#ff7252' : c.phase === 'evacuate' ? '#ff303c' : '#739cff'
  );
  coreMaterial.opacity = 0.75 + Math.sin(time * 9) * 0.2;
  arrows.forEach((a, i) => {
    a.rotation.y = c.phase === 'evacuate' ? Math.PI : 0;
    a.visible = progress > 0.5 && (c.phase !== 'evacuate' || Math.sin(time * 8 + i * 0.3) > -0.2);
  });
}
