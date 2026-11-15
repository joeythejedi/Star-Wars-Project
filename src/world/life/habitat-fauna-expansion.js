import { THREE, material } from '../geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../../characters/models/frontlines-models.js';

// Original fauna for three additional biomes. The animated groups survive rig consolidation.
export function buildExpandedHabitatWildlife(scene, profile, scale = 1) {
  const root = new THREE.Group(),
    body = new THREE.Group(),
    legs = [],
    wings = [];
  root.name = profile.name;
  root.scale.setScalar(scale);
  root.add(body);
  scene.add(root);
  const hide = material(profile.color),
    detail = material(profile.accent),
    dark = material('#273b42'),
    pale = material('#e2eee5');
  const head = new THREE.Group(),
    tail = new THREE.Group();
  let throat = null;
  body.add(head, tail);

  if (profile.species === 'sporewing') {
    ellipsoid(body, hide, [0.27, 0.27, 0.68], [0, 0.8, 0.14]);
    for (let i = 0; i < 4; i++)
      ellipsoid(body, detail, [0.27 - i * 0.025, 0.09, 0.13], [0, 0.84, 0.14 + i * 0.27]);
    head.position.set(0, 0.86, -0.48);
    ellipsoid(head, hide, [0.24, 0.21, 0.25], [0, 0, -0.13]);
    for (const side of [-1, 1]) {
      ellipsoid(head, dark, [0.065, 0.07, 0.045], [side * 0.18, 0.07, -0.26]);
      rod(head, detail, [side * 0.1, 0.15, -0.2], [side * 0.35, 0.43, -0.46], 0.025, 0.008);
      const wing = new THREE.Group();
      wing.position.set(side * 0.21, 0.99, -0.03);
      body.add(wing);
      ellipsoid(wing, detail, [0.66, 0.035, 0.42], [side * 0.52, 0, -0.12]);
      ellipsoid(wing, pale, [0.28, 0.018, 0.23], [side * 0.65, 0.025, -0.15]);
      rod(wing, hide, [0, 0, 0], [side * 1.04, 0, -0.13], 0.024, 0.005);
      wings.push(wing);
      for (let i = 0; i < 2; i++) {
        const leg = new THREE.Group();
        leg.position.set(side * 0.2, 0.7, -0.24 + i * 0.35);
        body.add(leg);
        rod(leg, dark, [0, 0, 0], [side * 0.25, -0.27, -0.1], 0.035, 0.012);
        legs.push(leg);
      }
    }
    tail.position.set(0, 0.79, 0.69);
    rod(tail, hide, [0, 0, 0], [0, 0.08, 0.4], 0.11, 0.012);
  } else if (profile.species === 'bog-hopper') {
    ellipsoid(body, hide, [0.48, 0.39, 0.7], [0, 0.8, 0.2]);
    ellipsoid(body, detail, [0.36, 0.17, 0.5], [0, 0.57, -0.06]);
    head.position.set(0, 0.93, -0.46);
    ellipsoid(head, hide, [0.44, 0.33, 0.39], [0, 0, -0.17]);
    throat = new THREE.Group();
    throat.position.set(0, -0.24, -0.33);
    head.add(throat);
    ellipsoid(throat, detail, [0.3, 0.18, 0.24], [0, 0, 0]);
    for (const side of [-1, 1]) {
      ellipsoid(head, hide, [0.16, 0.18, 0.15], [side * 0.3, 0.21, -0.31]);
      ellipsoid(head, dark, [0.085, 0.09, 0.05], [side * 0.31, 0.25, -0.43]);
      ellipsoid(head, pale, [0.025, 0.025, 0.016], [side * 0.29, 0.28, -0.48]);
      for (let i = 0; i < 2; i++) {
        const leg = new THREE.Group();
        const hind = i === 1;
        leg.position.set(side * (hind ? 0.43 : 0.34), hind ? 0.78 : 0.63, hind ? 0.56 : -0.32);
        body.add(leg);
        rod(
          leg,
          hide,
          [0, 0, 0],
          [side * (hind ? 0.36 : 0.17), hind ? -0.22 : -0.3, hind ? 0.29 : -0.06],
          hind ? 0.19 : 0.085,
          0.07
        );
        rod(
          leg,
          detail,
          [side * (hind ? 0.36 : 0.17), hind ? -0.22 : -0.3, hind ? 0.29 : -0.06],
          [side * (hind ? 0.48 : 0.2), -0.7, hind ? 0.15 : -0.18],
          hind ? 0.095 : 0.05,
          0.025
        );
        legs.push(leg);
      }
    }
    tail.position.set(0, 0.88, 0.8);
    rod(tail, hide, [0, 0, 0], [0, -0.09, 0.55], 0.16, 0.018);
  } else if (profile.species === 'frost-burrower') {
    ellipsoid(body, hide, [0.39, 0.27, 0.78], [0, 0.47, 0.18]);
    for (let i = 0; i < 5; i++) {
      const z = -0.36 + i * 0.28;
      rod(body, pale, [0, 0.64, z], [0, 0.93 + (i % 2) * 0.13, z + 0.08], 0.12, 0.008);
      ellipsoid(body, detail, [0.2, 0.045, 0.08], [0, 0.7, z]);
    }
    head.position.set(0, 0.47, -0.48);
    ellipsoid(head, hide, [0.34, 0.24, 0.32], [0, 0, -0.16]);
    for (const side of [-1, 1]) {
      ellipsoid(head, dark, [0.06, 0.06, 0.04], [side * 0.22, 0.09, -0.35]);
      rod(head, detail, [side * 0.15, 0.16, -0.27], [side * 0.33, 0.34, -0.5], 0.035, 0.008);
      for (let i = 0; i < 3; i++) {
        const leg = new THREE.Group();
        leg.position.set(side * 0.29, 0.45, -0.33 + i * 0.37);
        body.add(leg);
        rod(leg, hide, [0, 0, 0], [side * 0.3, 0.04, 0.07], 0.07, 0.045);
        rod(leg, detail, [side * 0.3, 0.04, 0.07], [side * 0.45, -0.38, 0.09], 0.05, 0.012);
        legs.push(leg);
      }
    }
    tail.position.set(0, 0.46, 0.84);
    rod(tail, hide, [0, 0, 0], [0, 0.08, 0.52], 0.17, 0.015);
    rod(tail, pale, [0, 0.08, 0.52], [0, 0.16, 0.74], 0.06, 0.005);
  } else {
    throw new Error('Unknown expanded habitat species: ' + profile.species);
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
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    tail.rotation.set(0, 0, 0);
    throat?.scale.set(1, 1, 1);
    legs.forEach((leg) => leg.rotation.set(0, 0, 0));
    wings.forEach((wing, i) => (wing.rotation.z = (i === 0 ? -1 : 1) * 0.2));
  };
  resetAnimation();
  return {
    root,
    body,
    legs,
    resetAnimation,
    animate({ time, phase, moving, mood, dt }) {
      const frightened = mood === 'fleeing';
      if (profile.species === 'sporewing') {
        flight = THREE.MathUtils.damp(flight, frightened && moving ? 1 : 0, 5, dt);
        body.position.y = 0.18 + flight * 0.75 + Math.sin(time * 3) * 0.07;
        body.rotation.z = Math.sin(time * 1.6) * 0.06;
        wings.forEach((wing, i) => {
          const side = i === 0 ? -1 : 1;
          wing.rotation.z = side * (0.25 + Math.sin(time * (8 + flight * 12)) * 0.65);
        });
        legs.forEach((leg, i) => {
          leg.rotation.x = Math.sin(time * 5 + i * Math.PI) * 0.14;
        });
        head.rotation.x = Math.sin(time * 2.4) * 0.08;
        tail.rotation.y = Math.sin(time * 2) * 0.14;
      } else if (profile.species === 'bog-hopper') {
        const hop = moving ? Math.max(0, Math.sin(phase * 0.55)) ** 2 : 0;
        body.position.y = hop * (frightened ? 0.46 : 0.18);
        body.rotation.x = -hop * 0.13;
        legs.forEach((leg, i) => {
          leg.rotation.x = (i % 2 ? -1 : 1) * hop * 0.55;
        });
        head.rotation.x = -hop * 0.15;
        throat.scale.y = 1 + (moving ? 0.04 : 0.18) * (0.5 + 0.5 * Math.sin(time * 2.8));
        tail.rotation.y = Math.sin(time * 1.8) * 0.13;
      } else {
        legs.forEach((leg, i) => {
          leg.rotation.y = moving ? Math.sin(phase * 1.3 + (i % 2) * Math.PI) * 0.26 : 0;
          leg.rotation.z = moving ? Math.sin(phase * 1.3 + i) * 0.11 : 0;
        });
        body.position.y = moving ? Math.sin(phase * 2.6) * 0.025 : 0;
        head.rotation.x = moving ? -0.06 : Math.sin(time * 1.1) * 0.09;
        tail.rotation.y = Math.sin(time * 1.9) * 0.16;
      }
    },
  };
}
