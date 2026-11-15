import { THREE, material } from '../geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../../characters/models/frontlines-models.js';
export const frontierFaunaSpecies = ['veermok', 'energy-spider', 'bordok'];
export function buildFrontierFauna(scene, p, scale = 1) {
  const root = new THREE.Group(),
    body = new THREE.Group(),
    head = new THREE.Group(),
    legs = [];
  root.name = p.name;
  root.add(body);
  body.add(head);
  root.scale.setScalar(scale);
  scene.add(root);
  const skin = material(p.color),
    accent = material(p.accent),
    eye = material('#201e19');
  const oval = (g, m, s, v) => ellipsoid(g, m, s, v);
  const limb = (x, y, z, length, spread = 0) => {
    const j = new THREE.Group();
    j.position.set(x, y, z);
    body.add(j);
    rod(j, skin, [0, 0, 0], [spread, -length * 0.5, 0.12], 0.11);
    rod(j, accent, [spread, -length * 0.5, 0.12], [spread * 1.4, -length, 0], 0.085);
    legs.push(j);
  };
  if (p.species === 'veermok') {
    oval(body, skin, [0.57, 0.8, 0.42], [0, 1, 0]);
    head.position.set(0, 1.72, -0.18);
    oval(head, skin, [0.38, 0.36, 0.33], [0, 0, 0]);
    oval(head, accent, [0.25, 0.2, 0.18], [0, -0.1, -0.28]);
    for (const side of [-1, 1]) {
      limb(side * 0.5, 1.48, 0, 1.1, side * 0.25);
      limb(side * 0.28, 0.75, 0.12, 0.7, 0);
      oval(head, skin, [0.15, 0.18, 0.08], [side * 0.38, 0.05, 0]);
    }
  } else if (p.species === 'energy-spider') {
    oval(body, skin, [0.55, 0.35, 0.72], [0, 0.48, 0.26]);
    head.position.set(0, 0.45, -0.55);
    oval(head, accent, [0.3, 0.24, 0.3], [0, 0, 0]);
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++)
        limb(side * 0.38, 0.5, -0.5 + i * 0.3, 0.48, side * (0.55 + Math.sin(i) * 0.2));
    for (let i = 0; i < 3; i++)
      oval(
        body,
        material(p.accent, { emissive: p.accent, emissiveIntensity: 0.4 }),
        [0.16, 0.08, 0.15],
        [0, 0.79, 0.05 + i * 0.22]
      );
  } else {
    oval(body, skin, [0.56, 0.67, 1], [0, 1.1, 0]);
    head.position.set(0, 1.5, -1.02);
    oval(head, skin, [0.34, 0.4, 0.5], [0, 0, 0]);
    rod(head, accent, [0, -0.15, -0.35], [0, -0.55, -0.57], 0.14, 0.09);
    for (const side of [-1, 1]) {
      for (const z of [-0.65, 0.65]) limb(side * 0.4, 0.85, z, 0.8);
      oval(head, accent, [0.12, 0.29, 0.09], [side * 0.28, 0.43, 0.03]);
    }
    rod(body, skin, [0, 1.35, 0.9], [0, 0.8, 1.4], 0.08, 0.035);
  }
  for (const side of [-1, 1])
    oval(
      head,
      eye,
      [0.065, 0.065, 0.04],
      [side * (p.species === 'energy-spider' ? 0.13 : 0.21), 0.08, -0.3]
    );
  const rest = legs.map((j) => j.quaternion.clone());
  consolidateRig(root);
  root.traverse((o) => {
    o.userData.noCombatCollision = true;
    o.userData.noMovementCollision = true;
  });
  return {
    root,
    body,
    legs,
    resetAnimation() {
      legs.forEach((j, i) => j.quaternion.copy(rest[i]));
      body.position.y = 0;
      head.rotation.set(0, 0, 0);
    },
    animate({ time, phase, moving, mood }) {
      legs.forEach((j, i) => (j.rotation.x = moving ? Math.sin(phase + i * Math.PI) * 0.35 : 0));
      body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.04 : Math.sin(time * 1.5) * 0.012;
      head.rotation.y = Math.sin(time * 0.8) * 0.1;
      if (mood === 'fleeing') head.rotation.x = -0.12;
      else head.rotation.x = 0;
    },
  };
}
