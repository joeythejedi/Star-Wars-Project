import { THREE, material, box, mesh } from './geonosis-world.js';

export function createActor(kind, scene) {
  const root = new THREE.Group();
  scene.add(root);
  const droid = kind === 'droid' || kind === 'heavy' || kind === 'boss';
  const armor = material(
    kind === 'rex'
      ? '#e4e2d9'
      : kind === 'anakin'
        ? '#302a27'
        : kind === 'boss'
          ? '#645d69'
          : kind === 'heavy'
            ? '#525d65'
            : '#bdac84'
  );
  const black = material('#202529'),
    blue = material('#3e78b1');
  const body = new THREE.Group();
  root.add(body);
  box(body, armor, [droid ? 0.55 : 0.78, 0.85, 0.42], [0, 1.6, 0]);
  box(body, black, [0.65, 0.18, 0.44], [0, 1.11, 0]);
  const head = mesh(
    new THREE.SphereGeometry(0.31, 12, 10),
    kind === 'anakin' ? material('#c99772') : armor,
    body,
    0,
    2.25,
    0
  );
  if (kind === 'anakin') {
    const hair = mesh(
      new THREE.SphereGeometry(0.33, 10, 8),
      material('#49362a'),
      body,
      0,
      2.39,
      0.04
    );
    hair.scale.y = 0.65;
    box(body, black, [0.72, 0.75, 0.35], [0, 0.93, 0.12]);
  } else if (kind === 'rex') {
    box(body, black, [0.5, 0.1, 0.16], [0, 2.28, -0.27]);
    box(body, blue, [0.1, 0.55, 0.55], [0, 2.32, 0]);
    box(body, blue, [0.74, 0.17, 0.46], [0, 1.8, 0]);
    box(body, black, [0.65, 0.4, 0.45], [0, 0.87, 0]);
  } else {
    head.scale.set(0.65, 0.7, 1.5);
    box(body, black, [0.24, 0.06, 0.08], [0, 2.25, -0.43]);
  }
  const legs = [],
    arms = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.22, 1.02, 0);
    body.add(leg);
    box(leg, armor, [0.23, 0.72, 0.26], [0, -0.35, 0]);
    box(leg, black, [0.26, 0.27, 0.42], [0, -0.84, -0.07]);
    legs.push(leg);
    const arm = new THREE.Group();
    arm.position.set(side * 0.49, 1.95, 0);
    body.add(arm);
    box(arm, armor, [0.23, 0.69, 0.25], [0, -0.3, 0]);
    mesh(new THREE.SphereGeometry(0.15, 8, 6), black, arm, 0, -0.72, 0);
    arms.push(arm);
    if (kind === 'rex') box(arm, blue, [0.28, 0.18, 0.28], [0, -0.08, 0]);
  }
  const weapon = new THREE.Group();
  arms[1].add(weapon);
  weapon.position.set(0, -0.65, -0.1);
  let blade;
  if (kind === 'anakin' || kind === 'boss') {
    const hilt = mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.32, 8),
      material('#aaaeb2', { metalness: 0.8, roughness: 0.3 }),
      weapon,
      0,
      0,
      0
    );
    hilt.rotation.x = Math.PI / 2;
    const saberColor = kind === 'boss' ? '#c783ff' : '#6acfff';
    blade = mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 1.75, 8),
      material('#e5f8ff', { emissive: saberColor, emissiveIntensity: 4 }),
      weapon,
      0,
      0,
      -1.02
    );
    blade.rotation.x = Math.PI / 2;
    const halo = mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 1.8, 8),
      new THREE.MeshBasicMaterial({
        color: saberColor,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      }),
      weapon,
      0,
      0,
      -1.02
    );
    halo.rotation.x = Math.PI / 2;
    const light = new THREE.PointLight(saberColor, 2, 4);
    weapon.add(light);
    if (kind === 'boss') {
      const second = blade.clone();
      second.position.z = 1.02;
      weapon.add(second);
    }
  } else {
    box(weapon, black, [0.13, 0.19, 0.7], [0, 0, -0.25]);
    box(weapon, black, [0.08, 0.12, 0.5], [0, 0.04, -0.7]);
  }
  return {
    root,
    body,
    arms,
    legs,
    weapon,
    kind,
    blade,
    phase: Math.random() * 6,
    hp: kind === 'boss' ? 240 : kind === 'heavy' ? 95 : 45,
    cooldown: 0,
    stun: 0,
    dead: false,
  };
}
export function animateActor(actor, time, moving, attacking = 0, guarding = false) {
  const stride = Math.sin(time * 10 + actor.phase) * Math.min(moving, 1) * 0.65;
  actor.legs[0].rotation.x = stride;
  actor.legs[1].rotation.x = -stride;
  actor.body.position.y = Math.abs(Math.sin(time * 10 + actor.phase)) * 0.05 * Math.min(moving, 1);
  actor.arms[0].rotation.x = guarding ? 1.1 : -stride * 0.5;
  actor.arms[1].rotation.x =
    actor.kind === 'anakin' ? (guarding ? 1.1 : attacking ? 1.0 : -0.25) : 0.95;
  actor.arms[1].rotation.z = attacking ? Math.sin(attacking * Math.PI) * 1.4 : guarding ? -0.5 : 0;
  actor.weapon.rotation.x = actor.kind === 'anakin' || actor.kind === 'boss' ? 0 : -0.95;
  actor.weapon.rotation.y = attacking
    ? Math.sin(attacking * Math.PI) * 1.5
    : actor.kind === 'anakin'
      ? -0.65
      : 0;
  if (actor.kind === 'anakin' && !attacking && !guarding) actor.arms[1].rotation.z = -0.35;
}
