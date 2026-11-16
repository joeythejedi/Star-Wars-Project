import { buildNuna } from './nuna-model.js';
import { buildChronicleFauna, chronicleFaunaSpecies } from './chronicle-fauna.js';
import { buildFrontierFauna, frontierFaunaSpecies } from './frontier-fauna.js';
import { buildSecondFauna, secondFaunaSpecies } from './second-expansion-fauna.js';
import { buildExpansionFauna, expansionFaunaSpecies } from './expansion-fauna.js';
import { buildBackgroundFauna } from './background-fauna.js';
import { THREE, material } from '../geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../../characters/models/frontlines-models.js';
import { buildExpandedHabitatWildlife } from './habitat-fauna-expansion.js';

// Original articulated fauna, built locally without image or model downloads.
export function buildHabitatWildlife(scene, profile, scale = 1) {
  if (profile.species === 'nuna') return buildNuna(scene, profile, scale);
  if (chronicleFaunaSpecies.includes(profile.species))
    return buildChronicleFauna(scene, profile, scale);
  if (frontierFaunaSpecies.includes(profile.species))
    return buildFrontierFauna(scene, profile, scale);
  if (secondFaunaSpecies.includes(profile.species)) return buildSecondFauna(scene, profile, scale);
  if (expansionFaunaSpecies.includes(profile.species))
    return buildExpansionFauna(scene, profile, scale);
  if (['kath-hound', 'scurrier', 'mesa-glider'].includes(profile.species))
    return buildBackgroundFauna(scene, profile, scale);
  if (['sporewing', 'bog-hopper', 'frost-burrower'].includes(profile.species))
    return buildExpandedHabitatWildlife(scene, profile, scale);
  const root = new THREE.Group(),
    body = new THREE.Group(),
    legs = [];
  root.name = profile.name;
  root.add(body);
  root.scale.setScalar(scale);
  scene.add(root);
  const hide = material(profile.color),
    detail = material(profile.accent),
    dark = material('#28392d'),
    eye = material('#d9ba75'),
    white = material('#e5dcc6');
  let head,
    tail,
    wings = [];
  if (profile.species === 'blurrg') {
    ellipsoid(body, hide, [0.73, 0.64, 0.95], [0, 0.95, 0.15]);
    head = new THREE.Group();
    head.position.set(0, 1.08, -0.65);
    body.add(head);
    ellipsoid(head, hide, [0.65, 0.65, 0.63], [0, 0.25, -0.2]);
    ellipsoid(head, detail, [0.56, 0.24, 0.38], [0, -0.1, -0.65]);
    rod(head, dark, [-0.4, 0.02, -0.91], [0.4, 0.02, -0.91], 0.025);
    for (const side of [-1, 1]) {
      ellipsoid(head, dark, [0.13, 0.12, 0.1], [side * 0.48, 0.52, -0.56]);
      ellipsoid(head, eye, [0.07, 0.065, 0.04], [side * 0.49, 0.53, -0.64]);
      ellipsoid(head, dark, [0.065, 0.045, 0.04], [side * 0.23, 0.17, -0.84]);
      const leg = new THREE.Group();
      leg.position.set(side * 0.52, 0.85, 0.3);
      body.add(leg);
      ellipsoid(leg, hide, [0.3, 0.42, 0.35], [0, -0.12, 0]);
      rod(leg, detail, [0, -0.3, 0], [side * 0.05, -0.68, -0.2], 0.11);
      ellipsoid(leg, dark, [0.2, 0.1, 0.34], [side * 0.05, -0.72, -0.3]);
      legs.push(leg);
      rod(body, detail, [side * 0.62, 1, -0.38], [side * 0.77, 0.72, -0.65], 0.06, 0.03);
    }
    tail = new THREE.Group();
    tail.position.set(0, 1, 0.8);
    body.add(tail);
    rod(tail, hide, [0, 0, 0], [0, 0.22, 1.2], 0.31, 0.025);
    for (let i = 0; i < 4; i++)
      ellipsoid(body, detail, [0.12, 0.09, 0.1], [0, 1.57 - i * 0.04, -0.15 + i * 0.28]);
  } else if (profile.species === 'peko') {
    ellipsoid(body, hide, [0.32, 0.38, 0.65], [0, 0.79, 0]);
    ellipsoid(body, detail, [0.25, 0.25, 0.32], [0, 0.77, -0.3]);
    head = new THREE.Group();
    head.position.set(0, 1.06, -0.38);
    body.add(head);
    rod(head, hide, [0, 0, 0], [0, 0.38, -0.18], 0.11, 0.13);
    ellipsoid(head, hide, [0.18, 0.2, 0.22], [0, 0.4, -0.21]);
    rod(head, detail, [0, 0.36, -0.35], [0, 0.27, -0.73], 0.11, 0.015);
    for (const side of [-1, 1]) {
      ellipsoid(head, dark, [0.04, 0.05, 0.04], [side * 0.15, 0.45, -0.32]);
      rod(head, white, [side * 0.07, 0.55, -0.16], [side * 0.12, 0.86, 0.05], 0.045, 0.008);
      const leg = new THREE.Group();
      leg.position.set(side * 0.14, 0.62, 0.04);
      body.add(leg);
      rod(leg, detail, [0, 0, 0], [0, -0.55, 0], 0.035);
      rod(leg, detail, [0, -0.55, 0], [0, -0.57, -0.22], 0.035, 0.015);
      legs.push(leg);
      const wing = new THREE.Group();
      wing.position.set(side * 0.27, 0.9, 0.04);
      body.add(wing);
      ellipsoid(wing, hide, [0.5, 0.055, 0.42], [side * 0.42, 0, 0.12]);
      for (let i = 0; i < 4; i++)
        rod(
          wing,
          i % 2 ? white : hide,
          [side * 0.4, 0, 0.08 + i * 0.13],
          [side * (0.9 - i * 0.07), 0, 0.25 + i * 0.14],
          0.08,
          0.015
        );
      wings.push(wing);
    }
    tail = new THREE.Group();
    tail.position.set(0, 0.88, 0.5);
    body.add(tail);
    for (const side of [-1, 0, 1]) rod(tail, hide, [0, 0, 0], [side * 0.16, 0.06, 1], 0.08, 0.015);
  } else if (profile.species === 'varactyl') {
    // Long-necked, feather-crested Utapau climbers; each leg and the tail move independently.
    ellipsoid(body, hide, [0.42, 0.42, 0.74], [0, 0.92, 0.15]);
    ellipsoid(body, detail, [0.33, 0.16, 0.47], [0, 0.68, 0.08]);
    head = new THREE.Group();
    head.position.set(0, 1.12, -0.42);
    body.add(head);
    rod(head, hide, [0, 0, 0], [0, 0.52, -0.4], 0.19, 0.13);
    ellipsoid(head, hide, [0.25, 0.23, 0.3], [0, 0.57, -0.47]);
    ellipsoid(head, detail, [0.2, 0.12, 0.3], [0, 0.47, -0.72]);
    for (const side of [-1, 1]) {
      ellipsoid(head, dark, [0.065, 0.07, 0.045], [side * 0.21, 0.64, -0.59]);
      ellipsoid(head, eye, [0.035, 0.04, 0.025], [side * 0.24, 0.65, -0.61]);
      for (let i = 0; i < 4; i++)
        rod(
          head,
          i % 2 ? detail : white,
          [side * 0.11, 0.73, -0.35 + i * 0.11],
          [side * (0.22 + i * 0.03), 1.12 - i * 0.07, -0.33 + i * 0.15],
          0.055,
          0.008
        );
      for (const z of [-0.38, 0.52]) {
        const leg = new THREE.Group();
        leg.position.set(side * 0.31, 0.81, z);
        body.add(leg);
        ellipsoid(leg, hide, [0.17, 0.31, 0.19], [0, -0.18, 0]);
        rod(leg, hide, [0, -0.35, 0], [side * 0.09, -0.73, -0.08], 0.09);
        for (let toe = -1; toe <= 1; toe++)
          rod(
            leg,
            dark,
            [side * 0.09, -0.73, -0.08],
            [side * 0.1 + toe * 0.1, -0.76, -0.28],
            0.025,
            0.008
          );
        legs.push(leg);
      }
    }
    tail = new THREE.Group();
    tail.position.set(0, 1.05, 0.7);
    body.add(tail);
    rod(tail, hide, [0, 0, 0], [0, 0.12, 1.18], 0.23, 0.045);
    for (let i = 0; i < 5; i++)
      rod(
        tail,
        i % 2 ? detail : white,
        [0, 0.12, 0.58 + i * 0.13],
        [(i - 2) * 0.13, 0.3 + i * 0.055, 1.15 + i * 0.09],
        0.055,
        0.008
      );
  } else {
    ellipsoid(body, hide, [0.39, 0.27, 0.58], [0, 0.54, 0.28]);
    ellipsoid(body, detail, [0.26, 0.2, 0.29], [0, 0.5, -0.34]);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        ellipsoid(
          body,
          eye,
          [0.04, 0.045, 0.035],
          [side * (0.06 + i * 0.065), 0.57 + i * 0.018, -0.59 + i * 0.035]
        );
      rod(body, dark, [side * 0.11, 0.44, -0.52], [side * 0.14, 0.27, -0.67], 0.04, 0.008);
      for (let i = 0; i < 4; i++) {
        const leg = new THREE.Group();
        leg.position.set(side * 0.22, 0.53, -0.36 + i * 0.23);
        body.add(leg);
        const bend = (i - 1.5) * 0.25;
        rod(leg, hide, [0, 0, 0], [side * 0.55, 0.14, bend], 0.055, 0.04);
        rod(leg, detail, [side * 0.55, 0.14, bend], [side * 0.84, -0.49, bend * 1.6], 0.04, 0.012);
        legs.push(leg);
      }
    }
    for (let i = 0; i < 3; i++)
      ellipsoid(body, detail, [0.25, 0.035, 0.06], [0, 0.79 - i * 0.02, 0.1 + i * 0.2]);
  }
  consolidateRig(body);
  root.userData.dynamic = true;
  root.traverse((part) => {
    part.userData.noCombatCollision = true;
    part.userData.noMovementCollision = true;
  });
  let flight = 0;
  const resetAnimation = () => {
    flight = 0;
    body.position.y = 0;
    body.rotation.x = 0;
    head?.rotation.set(0, 0, 0);
    tail?.rotation.set(0, 0, 0);
    legs.forEach((leg) => leg.rotation.set(0, 0, 0));
    wings.forEach((wing, i) => {
      wing.rotation.z = (i === 0 ? 1 : -1) * 1.05;
    });
  };
  resetAnimation();
  return {
    root,
    body,
    legs,
    animate({ time, phase, moving, mood, dt }) {
      const frightened = mood === 'fleeing';
      if (profile.species === 'blurrg') {
        legs.forEach((leg, i) => {
          leg.rotation.x = moving ? Math.sin(phase + i * Math.PI) * 0.35 : 0;
        });
        head.rotation.x = moving ? -0.07 : -0.12 - Math.sin(time * 1.1) * 0.12;
        tail.rotation.y = Math.sin(phase * 0.5 + time * 0.6) * 0.18;
        body.position.y = moving ? Math.abs(Math.sin(phase)) * (frightened ? 0.18 : 0.05) : 0;
      } else if (profile.species === 'peko') {
        flight = THREE.MathUtils.damp(flight, frightened && moving ? 1 : 0, 5, dt);
        wings.forEach((wing, i) => {
          const side = i === 0 ? -1 : 1;
          wing.rotation.z = -side * ((1 - flight) * 1.05 + Math.sin(time * 18) * flight * 0.65);
        });
        legs.forEach((leg, i) => {
          leg.rotation.x =
            flight * 0.8 + (1 - flight) * (moving ? Math.sin(phase + i * Math.PI) * 0.32 : 0);
        });
        body.position.y = flight * 1.4;
        body.rotation.x = -flight * 0.15;
        head.rotation.x = flight > 0.2 ? 0 : -Math.max(0, Math.sin(time * 1.7)) * 0.65;
        tail.rotation.x = flight * 0.2;
      } else if (profile.species === 'varactyl') {
        legs.forEach((leg, i) => {
          leg.rotation.x = moving
            ? Math.sin(phase + (i % 2) * Math.PI + (i > 1 ? Math.PI : 0)) * 0.4
            : 0;
        });
        head.rotation.x = frightened ? -0.18 : Math.sin(time * 1.3) * 0.08;
        head.rotation.y = Math.sin(time * 0.7) * 0.12;
        tail.rotation.y = Math.sin(phase * 0.35 + time * 0.8) * 0.25;
        body.position.y = moving ? Math.abs(Math.sin(phase)) * (frightened ? 0.12 : 0.05) : 0;
      } else {
        legs.forEach((leg, i) => {
          leg.rotation.y = moving ? Math.sin(phase * 1.4 + (i % 2) * Math.PI) * 0.23 : 0;
          leg.rotation.z = moving
            ? Math.max(0, Math.sin(phase * 1.4 + (i % 2) * Math.PI)) * (i < 4 ? -0.13 : 0.13)
            : 0;
        });
        body.rotation.x = 0;
        body.position.y = moving ? Math.sin(phase * 2.8) * 0.025 : 0;
      }
    },
    resetAnimation,
  };
}
