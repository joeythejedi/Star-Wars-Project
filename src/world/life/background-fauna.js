import { THREE, material } from '../geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../../characters/models/frontlines-models.js';
export function buildBackgroundFauna(scene, profile, scale = 1) {
  const root = new THREE.Group(),
    body = new THREE.Group(),
    head = new THREE.Group(),
    tail = new THREE.Group(),
    legs = [],
    wings = [];
  root.name = profile.name;
  root.scale.setScalar(scale);
  root.add(body);
  body.add(head, tail);
  scene.add(root);
  const hide = material(profile.color),
    detail = material(profile.accent),
    dark = material('#26312c'),
    ivory = material('#dcd4b8');
  const hound = profile.species === 'kath-hound',
    glider = profile.species === 'mesa-glider';
  ellipsoid(body, hide, hound ? [0.38, 0.4, 0.78] : [0.25, 0.29, 0.4], [0, hound ? 0.72 : 0.55, 0]);
  head.position.set(0, hound ? 0.98 : 0.82, hound ? -0.67 : -0.3);
  ellipsoid(head, hide, hound ? [0.27, 0.25, 0.35] : [0.2, 0.22, 0.23], [0, 0, 0]);
  ellipsoid(head, detail, hound ? [0.21, 0.13, 0.28] : [0.12, 0.1, 0.15], [
    0,
    -0.1,
    hound ? -0.27 : -0.17,
  ]);
  for (const side of [-1, 1]) {
    ellipsoid(head, dark, [0.04, 0.05, 0.035], [side * (hound ? 0.21 : 0.14), 0.045, -0.2]);
    ellipsoid(
      head,
      hide,
      [0.07, glider ? 0.13 : 0.2, 0.06],
      [side * (hound ? 0.2 : 0.17), 0.25, 0.05]
    );
    if (hound) rod(head, ivory, [side * 0.23, 0.13, 0], [side * 0.37, 0.4, 0.07], 0.07, 0.01);
    if (glider) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.15, 0.64, 0);
      body.add(wing);
      ellipsoid(wing, detail, [0.56, 0.025, 0.38], [side * 0.43, 0, 0.1]);
      rod(wing, hide, [0, 0, 0], [side * 0.92, 0.02, -0.15], 0.03, 0.012);
      wings.push(wing);
    }
    for (const z of hound ? [-0.42, 0.44] : [0.16]) {
      const leg = new THREE.Group();
      leg.position.set(side * (hound ? 0.25 : 0.17), hound ? 0.67 : 0.43, z);
      body.add(leg);
      ellipsoid(leg, hide, [hound ? 0.12 : 0.13, 0.22, 0.14], [0, -0.08, 0.04]);
      rod(leg, detail, [0, -0.12, 0.03], [0, -(hound ? 0.57 : 0.34), -0.08], 0.055, 0.035);
      ellipsoid(leg, dark, [0.09, 0.05, hound ? 0.17 : 0.14], [0, -(hound ? 0.59 : 0.36), -0.13]);
      legs.push(leg);
    }
    if (!hound)
      rod(body, hide, [side * 0.21, 0.69, -0.15], [side * 0.17, 0.48, -0.32], 0.04, 0.025);
  }
  tail.position.set(0, hound ? 0.85 : 0.53, hound ? 0.64 : 0.3);
  rod(tail, hide, [0, 0, 0], [0, 0.14, hound ? 0.72 : 0.95], hound ? 0.09 : 0.07, 0.015);
  if (hound)
    for (let i = 0; i < 5; i++)
      ellipsoid(body, detail, [0.29, 0.025, 0.07], [0, 1.08 - i * 0.015, -0.35 + i * 0.18]);
  consolidateRig(body);
  root.userData.dynamic = true;
  root.traverse((o) => {
    o.userData.noCombatCollision = true;
    o.userData.noMovementCollision = true;
  });
  let flight = 0,
    flap = 0;
  return {
    root,
    body,
    legs,
    animate({ time, phase, moving, mood, dt = 0.016 }) {
      const alarm = mood === 'fleeing';
      head.rotation.y = Math.sin(time * 0.7) * 0.16;
      head.rotation.x = !moving && !alarm ? Math.sin(time * 1.2) * 0.16 : 0;
      tail.rotation.y = Math.sin(time * 2.2) * 0.22;
      if (glider) {
        flight = THREE.MathUtils.damp(flight, alarm ? 1 : 0, 5, dt);
        flap += dt * (3 + flight * 6);
        body.position.y =
          flight * 0.8 + (1 - flight) * (moving ? 0.2 : 0) + Math.sin(time * 4) * flight * 0.1;
        wings.forEach((w, i) => (w.rotation.z = (i === 0 ? -1 : 1) * Math.sin(flap) * 0.25));
      } else body.position.y = moving ? Math.abs(Math.sin(phase)) * (hound ? 0.045 : 0.16) : 0;
    },
    resetAnimation() {
      flight = flap = 0;
      head.rotation.set(0, 0, 0);
      tail.rotation.set(0, 0, 0);
      body.position.y = 0;
      legs.forEach((l) => l.rotation.set(0, 0, 0));
      wings.forEach((w) => w.rotation.set(0, 0, 0));
    },
  };
}
