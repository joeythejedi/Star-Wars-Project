import { buildChronicleFauna, chronicleFaunaSpecies } from './chronicle-fauna.js';
import { buildFrontierFauna, frontierFaunaSpecies } from './frontier-fauna.js';
import { buildSecondFauna, secondFaunaSpecies } from './second-expansion-fauna.js';
import { THREE, material } from '../geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../../characters/models/frontlines-models.js';
export const expansionFaunaSpecies = [
  'bogwing',
  'mynock',
  'gizka',
  'tooka',
  'voorpak',
  'kaadu',
  'bantha-calf',
  'eopie',
  'lava-flea',
  'aiwha',
];

// Independent joints survive mesh consolidation. Ambient actors never acquire combat colliders.
export function buildExpansionFauna(scene, profile, scale = 1) {
  if (chronicleFaunaSpecies.includes(profile.species))
    return buildChronicleFauna(scene, profile, scale);
  if (frontierFaunaSpecies.includes(profile.species))
    return buildFrontierFauna(scene, profile, scale);
  if (secondFaunaSpecies.includes(profile.species)) return buildSecondFauna(scene, profile, scale);
  const root = new THREE.Group(),
    body = new THREE.Group(),
    head = new THREE.Group();
  const legs = [],
    wings = [],
    antennae = [],
    species = profile.species;
  const hide = material(profile.color),
    accent = material(profile.accent),
    dark = material('#302c30'),
    eye = material('#e4cc8d');
  root.name = profile.name;
  root.scale.setScalar(scale);
  root.add(body);
  body.add(head);
  scene.add(root);
  const tail = new THREE.Group();
  body.add(tail);
  const oval = (parent, mat, size, pos) => ellipsoid(parent, mat, size, pos);
  const eyes = (width, y, z, r = 0.055) => {
    for (const side of [-1, 1]) {
      oval(head, dark, [r * 1.3, r * 1.3, r], [side * width, y, z]);
      oval(head, eye, [r * 0.55, r * 0.7, r * 0.35], [side * width, y, z - r]);
    }
  };
  const leg = (x, y, z, length, thick = 0.08, foot = 0.15) => {
    const joint = new THREE.Group();
    joint.position.set(x, y, z);
    body.add(joint);
    rod(joint, hide, [0, 0, 0], [0, -length * 0.55, 0.07], thick * 1.3, thick);
    rod(joint, accent, [0, -length * 0.55, 0.07], [0, -length, -0.04], thick, thick * 0.65);
    oval(joint, dark, [thick * 1.5, 0.06, foot], [0, -length, -0.1]);
    legs.push(joint);
    return joint;
  };
  const wing = (side, span, depth, y, z, bat = false) => {
    const joint = new THREE.Group();
    joint.position.set(side * 0.2, y, z);
    body.add(joint);
    // Swept membrane with a fingered edge, rather than a solid rectangular paddle.
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(side * span, -depth * 0.25);
    shape.lineTo(side * span * 0.7, depth * 0.5);
    shape.lineTo(side * span * 0.5, depth * 0.25);
    shape.lineTo(side * span * 0.25, depth * 0.7);
    shape.lineTo(0, depth * 0.35);
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), hide);
    mesh.rotation.x = -Math.PI / 2;
    mesh.material = hide.clone();
    mesh.material.side = THREE.DoubleSide;
    joint.add(mesh);
    for (let i = 0; i < 3; i++)
      rod(
        joint,
        accent,
        [0, 0, 0],
        [side * span * (1 - i * 0.3), 0, depth * (i * 0.22 - 0.25)],
        bat ? 0.035 : 0.045,
        0.01
      );
    wings.push(joint);
    return joint;
  };
  if (species === 'bogwing') {
    oval(body, hide, [0.24, 0.23, 0.6], [0, 1.1, 0.1]);
    head.position.set(0, 1.13, -0.42);
    oval(head, accent, [0.18, 0.19, 0.3], [0, 0, 0]);
    eyes(0.14, 0.06, -0.22);
    rod(head, dark, [0, -0.02, -0.22], [0, -0.08, -0.58], 0.085, 0.008);
    for (const s of [-1, 1]) {
      wing(s, 1.05, 0.7, 1.18, 0, true);
      leg(s * 0.1, 1, 0, 0.3, 0.035, 0.09);
    }
    tail.position.set(0, 1.12, 0.5);
    rod(tail, hide, [0, 0, 0], [0, 0.08, 0.8], 0.12, 0.006);
  } else if (species === 'mynock') {
    oval(body, hide, [0.28, 0.25, 0.48], [0, 1.15, 0.1]);
    head.position.set(0, 1.1, -0.36);
    oval(head, hide, [0.22, 0.24, 0.25], [0, 0, 0]);
    eyes(0.16, 0.1, -0.15, 0.04);
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 12), accent);
    mouth.position.set(0, -0.03, -0.25);
    head.add(mouth);
    oval(head, dark, [0.085, 0.085, 0.025], [0, -0.03, -0.26]);
    for (const s of [-1, 1]) {
      wing(s, 1.35, 0.9, 1.23, 0.08, true);
      rod(head, accent, [s * 0.14, 0.16, 0], [s * 0.25, 0.46, 0.1], 0.04, 0.005);
    }
    tail.position.set(0, 1.14, 0.46);
    rod(tail, hide, [0, 0, 0], [0, 0, 0.6], 0.1, 0.015);
  } else if (species === 'gizka') {
    oval(body, hide, [0.3, 0.26, 0.36], [0, 0.35, 0.1]);
    head.position.set(0, 0.42, -0.18);
    oval(head, hide, [0.29, 0.23, 0.24], [0, 0, 0]);
    oval(head, accent, [0.23, 0.09, 0.18], [0, -0.1, -0.14]);
    eyes(0.22, 0.1, -0.15, 0.07);
    for (const s of [-1, 1]) {
      const j = leg(s * 0.22, 0.28, 0.2, 0.22, 0.11, 0.2);
      oval(j, hide, [0.16, 0.15, 0.23], [s * 0.04, -0.01, 0.06]);
      leg(s * 0.15, 0.24, -0.15, 0.19, 0.035, 0.07);
    }
    tail.position.set(0, 0.28, 0.36);
    rod(tail, hide, [0, 0, 0], [0, 0.03, 0.28], 0.1, 0.015);
  } else if (species === 'tooka') {
    oval(body, hide, [0.23, 0.27, 0.47], [0, 0.5, 0.05]);
    head.position.set(0, 0.77, -0.35);
    oval(head, hide, [0.27, 0.24, 0.23], [0, 0, 0]);
    oval(head, accent, [0.17, 0.12, 0.13], [0, -0.1, -0.19]);
    eyes(0.17, 0.03, -0.19, 0.065);
    rod(head, dark, [-0.07, -0.07, -0.29], [0.07, -0.07, -0.29], 0.025);
    for (const s of [-1, 1]) {
      rod(head, hide, [s * 0.18, 0.12, 0.02], [s * 0.35, 0.55, -0.02], 0.13, 0.008);
      rod(head, accent, [s * 0.2, 0.18, -0.03], [s * 0.31, 0.43, -0.07], 0.065, 0.006);
      for (let i = 0; i < 3; i++)
        rod(head, accent, [s * 0.13, -0.1, -0.22], [s * 0.45, -0.07 + i * 0.05, -0.23], 0.007);
      for (const z of [-0.25, 0.3]) leg(s * 0.16, 0.43, z, 0.36, 0.055, 0.1);
    }
    tail.position.set(0, 0.61, 0.42);
    rod(tail, hide, [0, 0, 0], [0, 0.32, 0.45], 0.09, 0.05);
    rod(tail, accent, [0, 0.32, 0.45], [0, 0.63, 0.42], 0.05, 0.012);
    for (let i = 0; i < 3; i++)
      oval(body, accent, [0.24, 0.04, 0.06], [0, 0.75 - i * 0.01, -0.18 + i * 0.19]);
  } else if (species === 'voorpak') {
    oval(body, hide, [0.38, 0.36, 0.4], [0, 0.64, 0]);
    head.position.set(0, 0.73, -0.23);
    oval(head, hide, [0.31, 0.27, 0.28], [0, 0, 0]);
    eyes(0.18, 0.05, -0.23, 0.08);
    oval(head, accent, [0.19, 0.14, 0.1], [0, -0.13, -0.26]);
    oval(head, dark, [0.05, 0.035, 0.025], [0, -0.08, -0.36]);
    for (const s of [-1, 1]) {
      rod(head, hide, [s * 0.22, 0.1, 0.01], [s * 0.36, 0.46, 0.03], 0.12, 0.01);
      for (let i = 0; i < 4; i++)
        leg(s * (0.22 + (i % 2) * 0.04), 0.44, -0.24 + i * 0.15, 0.37, 0.028, 0.07);
    }
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI * 2) / 9;
      oval(
        body,
        hide,
        [0.16, 0.22, 0.18],
        [Math.cos(a) * 0.28, 0.77 + Math.sin(a) * 0.1, Math.sin(a) * 0.25]
      );
    }
  } else if (species === 'kaadu') {
    oval(body, hide, [0.46, 0.5, 0.7], [0, 1.12, 0.16]);
    head.position.set(0, 1.4, -0.4);
    rod(head, hide, [0, 0, 0], [0, 0.78, -0.17], 0.19, 0.12);
    oval(head, hide, [0.23, 0.3, 0.32], [0, 0.87, -0.2]);
    oval(head, accent, [0.18, 0.12, 0.25], [0, 0.72, -0.44]);
    eyes(0.2, 0.95, -0.37, 0.055);
    for (const s of [-1, 1]) {
      leg(s * 0.33, 0.97, 0.16, 0.9, 0.12, 0.29);
      rod(head, accent, [s * 0.13, 1.06, -0.08], [s * 0.21, 1.4, 0.02], 0.075, 0.008);
    }
    tail.position.set(0, 1.21, 0.72);
    rod(tail, hide, [0, 0, 0], [0, 0.2, 0.96], 0.28, 0.015);
  } else if (species === 'bantha-calf') {
    oval(body, hide, [0.7, 0.62, 0.94], [0, 0.94, 0.12]);
    head.position.set(0, 1.03, -0.7);
    oval(head, hide, [0.49, 0.45, 0.43], [0, 0, 0]);
    oval(head, accent, [0.36, 0.21, 0.2], [0, -0.17, -0.39]);
    eyes(0.35, 0.07, -0.28, 0.055);
    for (const s of [-1, 1]) {
      for (const z of [-0.48, 0.6]) leg(s * 0.47, 0.64, z, 0.55, 0.16, 0.22);
      const curve = new THREE.CatmullRomCurve3(
        [
          [s * 0.39, 0.18, 0],
          [s * 0.69, 0.28, 0],
          [s * 0.78, 0.06, -0.13],
          [s * 0.64, -0.13, -0.24],
          [s * 0.52, -0.03, -0.25],
        ].map((p) => new THREE.Vector3(...p))
      );
      head.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.09, 6, false), accent));
      for (let i = 0; i < 8; i++)
        rod(
          body,
          hide,
          [s * 0.5, 1.05, -0.6 + i * 0.2],
          [s * 0.56, 0.34, -0.62 + i * 0.2],
          0.16,
          0.07
        );
    }
    tail.position.set(0, 1.13, 0.92);
    rod(tail, hide, [0, 0, 0], [0, -0.5, 0.3], 0.1, 0.04);
  } else if (species === 'eopie') {
    oval(body, hide, [0.43, 0.54, 0.73], [0, 1.14, 0.18]);
    head.position.set(0, 1.53, -0.39);
    rod(head, hide, [0, 0, 0], [0, 0.53, -0.2], 0.22, 0.17);
    oval(head, hide, [0.26, 0.33, 0.29], [0, 0.57, -0.22]);
    eyes(0.2, 0.64, -0.4, 0.045);
    rod(head, hide, [0, 0.45, -0.43], [0, 0.04, -0.7], 0.16, 0.09);
    oval(head, accent, [0.13, 0.1, 0.13], [0, 0.02, -0.71]);
    for (const s of [-1, 1]) {
      for (const z of [-0.32, 0.61]) leg(s * 0.29, 0.88, z, 0.8, 0.085, 0.15);
      rod(head, accent, [s * 0.18, 0.72, -0.13], [s * 0.38, 0.94, -0.03], 0.09, 0.008);
    }
    tail.position.set(0, 1.2, 0.84);
    rod(tail, hide, [0, 0, 0], [0, -0.38, 0.43], 0.07, 0.02);
  } else if (species === 'lava-flea') {
    oval(body, hide, [0.45, 0.35, 0.65], [0, 0.66, 0.15]);
    head.position.set(0, 0.72, -0.48);
    oval(head, accent, [0.3, 0.25, 0.26], [0, 0, 0]);
    eyes(0.24, 0.08, -0.17, 0.055);
    for (let i = 0; i < 5; i++)
      oval(body, accent, [0.46 - i * 0.035, 0.08, 0.09], [0, 0.96 - i * 0.02, -0.22 + i * 0.19]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const j = leg(s * 0.36, 0.65, -0.26 + i * 0.35, 0.57, 0.07, 0.1);
        j.rotation.z = s * 0.22;
      }
      const a = new THREE.Group();
      head.add(a);
      rod(a, dark, [s * 0.16, 0.17, -0.09], [s * 0.34, 0.56, -0.38], 0.025, 0.008);
      antennae.push(a);
    }
  } else {
    // Aiwha: broad aquatic wings and a long whale-like head.
    oval(body, hide, [0.62, 0.37, 1.2], [0, 1.9, 0.1]);
    head.position.set(0, 1.89, -0.87);
    oval(head, hide, [0.49, 0.31, 0.56], [0, 0, 0]);
    oval(head, accent, [0.43, 0.12, 0.48], [0, -0.2, -0.13]);
    eyes(0.42, 0.04, -0.35, 0.065);
    for (const s of [-1, 1]) wing(s, 1.9, 1.6, 1.96, 0.1);
    tail.position.set(0, 1.9, 1.17);
    rod(tail, hide, [0, 0, 0], [0, -0.06, 1.35], 0.28, 0.045);
    for (const s of [-1, 1]) oval(tail, accent, [0.5, 0.045, 0.25], [s * 0.37, -0.06, 1.25]);
  }
  consolidateRig(body);
  root.userData.dynamic = true;
  root.traverse((p) => {
    p.userData.noCombatCollision = true;
    p.userData.noMovementCollision = true;
  });
  const resting = [...legs, ...wings, ...antennae].map((j) => [j, j.quaternion.clone()]);
  let flight = 0;
  const resetAnimation = () => {
    flight = 0;
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    tail.rotation.set(0, 0, 0);
    resting.forEach(([j, q]) => j.quaternion.copy(q));
  };
  return {
    root,
    body,
    legs,
    resetAnimation,
    animate({ time, phase, moving, mood, dt }) {
      const fleeing = mood === 'fleeing',
        flying = wings.length > 0;
      flight = THREE.MathUtils.damp(flight, flying ? (fleeing ? 1 : 0.3) : 0, 4, dt);
      for (let i = 0; i < legs.length; i++)
        legs[i].rotation.x = moving
          ? Math.sin(phase + (i % 2) * Math.PI + (legs.length === 4 && i > 1 ? Math.PI : 0)) *
            (fleeing ? 0.55 : 0.28)
          : 0;
      wings.forEach((w, i) => {
        w.rotation.z =
          (i === 0 ? 1 : -1) *
          (Math.sin(time * (species === 'aiwha' ? 3 : 10)) * (0.15 + flight * 0.3));
      });
      antennae.forEach((a, i) => (a.rotation.x = Math.sin(time * 2 + i) * 0.12));
      head.rotation.y = Math.sin(time * 0.7) * 0.1;
      head.rotation.x = fleeing ? -0.13 : Math.sin(time * 1.2) * 0.07;
      tail.rotation.y = Math.sin(time * (moving ? 3 : 1.2)) * 0.2;
      body.position.y = flying
        ? flight * 1.1 + Math.sin(time * 2) * 0.09
        : moving
          ? Math.abs(Math.sin(phase)) * (species === 'gizka' ? 0.24 : 0.055)
          : Math.sin(time * 1.7) * 0.015;
      body.rotation.x = flying ? -flight * 0.09 : 0;
    },
  };
}
