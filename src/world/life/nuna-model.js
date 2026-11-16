import { THREE, material } from '../geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../../characters/models/frontlines-models.js';
// A ground bird: short feathered wings, a long bare neck and broad three-toed feet.
export function buildNuna(scene, profile, scale = 1) {
  const root = new THREE.Group(),
    body = new THREE.Group(),
    head = new THREE.Group(),
    legs = [],
    wings = [],
    tail = new THREE.Group();
  root.name = profile.name;
  root.scale.setScalar(scale);
  root.add(body);
  scene.add(root);
  const feather = material(profile.color),
    skin = material(profile.accent),
    dark = material('#283128'),
    beak = material('#c6ad62'),
    eye = material('#dfbd61');
  ellipsoid(body, feather, [0.39, 0.37, 0.53], [0, 0.62, 0.05]);
  rod(body, skin, [0, 0.76, -0.29], [0, 1.05, -0.48], 0.12, 0.085);
  head.position.set(0, 1.05, -0.48);
  body.add(head);
  ellipsoid(head, skin, [0.19, 0.22, 0.23], [0, 0.03, -0.04]);
  ellipsoid(head, beak, [0.17, 0.07, 0.22], [0, -0.04, -0.23]);
  rod(head, dark, [-0.13, -0.05, -0.38], [0.13, -0.05, -0.38], 0.009);
  for (const side of [-1, 1]) {
    ellipsoid(head, dark, [0.055, 0.062, 0.035], [side * 0.172, 0.1, -0.13]);
    ellipsoid(head, eye, [0.032, 0.039, 0.014], [side * 0.19, 0.1, -0.14]);
    const wing = new THREE.Group();
    wing.position.set(side * 0.3, 0.68, 0.05);
    body.add(wing);
    ellipsoid(wing, feather, [0.13, 0.23, 0.38], [side * 0.07, -0.04, 0.03]);
    for (let i = 0; i < 3; i++)
      rod(
        wing,
        skin,
        [side * 0.1, 0.02, 0.05 + i * 0.08],
        [side * 0.15, -0.15, 0.3 + i * 0.055],
        0.018,
        0.008
      );
    wings.push(wing);
    const leg = new THREE.Group();
    leg.position.set(side * 0.2, 0.48, 0.02);
    body.add(leg);
    rod(leg, skin, [0, 0, 0], [0, -0.2, 0.09], 0.06, 0.045);
    rod(leg, skin, [0, -0.2, 0.09], [0, -0.43, -0.04], 0.045, 0.03);
    for (const toe of [-1, 0, 1])
      rod(
        leg,
        beak,
        [0, -0.43, -0.04],
        [toe * 0.075, -0.45, -0.24 + Math.abs(toe) * 0.04],
        0.022,
        0.008
      );
    legs.push(leg);
  }
  tail.position.set(0, 0.7, 0.45);
  body.add(tail);
  for (let i = -2; i <= 2; i++)
    ellipsoid(tail, feather, [0.07, 0.16, 0.23], [i * 0.07, 0.07, 0.15]);
  consolidateRig(body);
  root.userData.dynamic = true;
  root.traverse((o) => {
    o.userData.noCombatCollision = true;
    o.userData.noMovementCollision = true;
  });
  return {
    root,
    body,
    head,
    legs,
    wings,
    animate({ time, phase, moving, mood }) {
      const alarm = mood === 'fleeing',
        stride = time * (alarm ? 19 : 11) + phase;
      body.position.y = moving ? Math.abs(Math.sin(stride)) * (alarm ? 0.065 : 0.025) : 0;
      legs.forEach(
        (l, i) =>
          (l.rotation.x = moving ? Math.sin(stride + i * Math.PI) * (alarm ? 0.65 : 0.35) : 0)
      );
      head.rotation.x = moving
        ? Math.sin(stride) * 0.07
        : Math.max(0, Math.sin(time * 1.3 + phase)) * 0.55;
      head.rotation.y = moving ? 0 : Math.sin(time * 0.8 + phase) * 0.18;
      wings.forEach(
        (w, i) => (w.rotation.z = (i ? 1 : -1) * (alarm ? 0.25 + Math.sin(stride) * 0.12 : 0.03))
      );
      tail.rotation.y = Math.sin(stride * 0.5) * (moving ? 0.1 : 0.025);
    },
    resetAnimation() {
      body.position.y = 0;
      head.rotation.set(0, 0, 0);
      tail.rotation.set(0, 0, 0);
      for (const joint of [...legs, ...wings]) joint.rotation.set(0, 0, 0);
    },
  };
}
