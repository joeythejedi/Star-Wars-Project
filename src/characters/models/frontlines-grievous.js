import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { rod, ellipsoid, addContactShadow, consolidateRig } from './frontlines-models.js';

export function buildGrievous(scene) {
  const root = new THREE.Group(),
    body = new THREE.Group(),
    flipPivot = new THREE.Group();
  root.add(flipPivot);
  const modelOffset = new THREE.Group();
  flipPivot.position.y = 1.45;
  modelOffset.position.y = -1.45;
  flipPivot.add(modelOffset);
  modelOffset.add(body);
  scene.add(root);
  const bone = material('#c6c4af', { metalness: 0.3 }),
    steel = material('#434c50', { metalness: 0.8 }),
    dark = material('#202629'),
    gold = material('#dbb552', { emissive: '#765015', emissiveIntensity: 0.6 });
  ellipsoid(body, bone, [0.36, 0.54, 0.23], [0, 1.9, 0]);
  ellipsoid(body, dark, [0.27, 0.31, 0.27], [0, 1.72, -0.12]);
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++)
      rod(
        body,
        bone,
        [side * 0.08, 1.5 + i * 0.13, -0.3],
        [side * 0.43, 1.7 + i * 0.12, -0.16],
        0.045
      );
  const head = new THREE.Group();
  head.position.set(0, 2.63, -0.18);
  body.add(head);
  ellipsoid(head, bone, [0.27, 0.42, 0.2], [0, 0, 0]);
  box(head, dark, [0.42, 0.12, 0.08], [0, 0.08, -0.18]);
  for (const side of [-1, 1]) {
    ellipsoid(head, gold, [0.075, 0.032, 0.035], [side * 0.13, 0.095, -0.23]);
    rod(head, bone, [side * 0.23, -0.08, 0], [side * 0.16, -0.38, -0.13], 0.065);
  }
  for (let i = 0; i < 4; i++)
    box(head, dark, [0.018, 0.18, 0.025], [(i - 1.5) * 0.05, -0.23, -0.19]);
  const legs = [],
    knees = [],
    ankles = [],
    arms = [],
    elbows = [],
    sabers = [],
    blades = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.25, 1.45, 0);
    body.add(leg);
    legs.push(leg);
    rod(leg, steel, [0, 0, 0], [side * 0.12, -0.55, 0.13], 0.085);
    ellipsoid(leg, bone, [0.15, 0.36, 0.12], [side * 0.06, -0.26, 0.04]);
    const knee = new THREE.Group();
    knee.position.set(side * 0.12, -0.55, 0.13);
    leg.add(knee);
    knees.push(knee);
    rod(knee, steel, [0, 0, 0], [-side * 0.09, -0.74, -0.2], 0.075);
    ellipsoid(knee, bone, [0.12, 0.38, 0.1], [-side * 0.04, -0.35, -0.1]);
    const ankle = new THREE.Group();
    ankle.position.set(-side * 0.09, -0.74, -0.2);
    knee.add(ankle);
    ankles.push(ankle);
    for (const toe of [-1, 0, 1]) rod(ankle, bone, [0, 0, 0], [toe * 0.13, -0.09, -0.29], 0.035);
  }
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? -1 : 1,
      upper = i < 2;
    const arm = new THREE.Group();
    arm.position.set(side * 0.44, upper ? 2.25 : 1.95, 0.02);
    arm.rotation.z = side * (upper ? 0.7 : 1.15);
    body.add(arm);
    arms.push(arm);
    rod(arm, steel, [0, 0, 0], [0, -0.47, 0], 0.055);
    ellipsoid(arm, bone, [0.11, 0.27, 0.09], [0, -0.2, 0]);
    const elbow = new THREE.Group();
    elbow.position.y = -0.47;
    arm.add(elbow);
    elbows.push(elbow);
    rod(elbow, steel, [0, 0, 0], [0, -0.45, 0], 0.055);
    ellipsoid(elbow, bone, [0.09, 0.23, 0.08], [0, -0.23, 0]);
    const saber = new THREE.Group();
    arm.add(saber);
    saber.position.set(0, -0.96, 0);
    sabers.push(saber);
    rod(saber, steel, [0, 0, 0.12], [0, 0, -0.2], 0.055);
    const colour = i % 2 ? '#70e98f' : '#78bfff';
    const blade = rod(
      saber,
      material('#edfff8', { emissive: colour, emissiveIntensity: 3 }),
      [0, 0, -0.23],
      [0, 0, -1.95],
      0.029
    );
    rod(
      saber,
      new THREE.MeshBasicMaterial({
        color: colour,
        transparent: true,
        opacity: 0.23,
        depthWrite: false,
      }),
      [0, 0, -0.23],
      [0, 0, -1.95],
      0.075
    );
    blades.push(blade);
  }
  consolidateRig(body);
  addContactShadow(root);
  return {
    kind: 'grievous',
    head,
    root,
    body,
    flipPivot,
    arms,
    elbows,
    legs,
    knees,
    ankles,
    sabers,
    blade: blades[0],
    weapon: sabers[0],
    isForce: false,
    phase: 0,
    hp: 100,
    stun: 0,
    cooldown: 0,
    dead: false,
    defending: false,
  };
}

export function animateGrievous(actor, time, moving, attacking, guarding) {
  actor.body.position.y =
    Math.abs(Math.sin(actor.presentationMotion?.phase ?? time * 9)) * 0.04 * Math.min(1, moving);
  actor.body.rotation.set(0.16, 0, 0);
  actor.legs.forEach(
    (leg, i) =>
      (leg.rotation.x =
        Math.sin((actor.presentationMotion?.phase ?? time * 9) + i * Math.PI) * moving * 0.45)
  );
  actor.arms.forEach((arm, i) => {
    const side = i % 2 ? -1 : 1;
    arm.rotation.set(
      actor.defending
        ? time * 24 + (i * Math.PI) / 2
        : guarding
          ? 1
          : attacking
            ? 1 + Math.sin(attacking * Math.PI + i) * 0.6
            : 0.25,
      actor.defending ? Math.sin(time * 16 + i) * 0.8 : 0,
      side * (i < 2 ? 0.7 : 1.15)
    );
    actor.sabers[i].rotation.set(
      actor.defending ? time * 18 + i : 0,
      attacking ? Math.sin(attacking * Math.PI) * 1.6 : side * 0.65,
      0
    );
  });
}
