import { alienFace } from './alien-faces.js';
import { species, speciesOf } from './species.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { hash } from './screenplay.js';

function joint(parent, x, y, z) {
  const g = new THREE.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
// The performers face +Z. Each limb has a pivot at the actual joint.
export function performer(person) {
  const root = new THREE.Group(),
    body = joint(root, 0, 0.94, 0),
    head = joint(body, 0, 0.67, 0);
  const seed = hash(person.name);
  const type = speciesOf(person),
    shape = species[type];
  const alien = !shape.hair && type !== 'Droid';
  const robes = person.outfit === 'Robes';
  const robot = type === 'Droid',
    guard = person.outfit === 'Sentinel',
    hood = person.outfit === 'Traveller',
    formal = person.outfit === 'Envoy',
    pilot = person.outfit === 'Pilot';
  const plate = material(person.color, { metalness: 0.27, roughness: 0.42 }),
    dark = material('#1c2231'),
    trim = material('#373b4a', { metalness: 0.4 }),
    gold = material('#e2aa68', { metalness: 0.42 }),
    white = material('#e4dcd0'),
    skin = material(person.skin),
    hair = material(person.hair),
    glass = material('#0c1620', { roughness: 0.09, metalness: 0.62 });
  const lamp = new THREE.MeshBasicMaterial({ color: robot ? '#ffb060' : '#89f4ff' });
  const oval = (p, m, x, y, z, w, h, d) => {
    const o = mesh(new THREE.SphereGeometry(1, 18, 12), m, p, x, y, z);
    o.scale.set(w, h, d);
    return o;
  };
  const tube = (p, m, x, y, z, a, b, h) =>
    mesh(new THREE.CylinderGeometry(a, b, h, 14), m, p, x, y, z);
  const strap = (p, m, x, y, z, w, h, d, angle = 0) => {
    const o = box(p, m, [w, h, d], [x, y, z]);
    o.rotation.z = angle;
    return o;
  };
  const limbs = [],
    brows = [],
    eyes = [];
  const height = (shape.height ?? (guard ? 1.08 : 0.99 + (seed % 6) / 100)) * (person.stature || 1);
  const width = shape.width || 1;
  root.scale.set(width, height, width);
  oval(body, dark, 0, 0, 0, 0.22, 0.15, 0.155);
  tube(body, robot ? trim : dark, 0, 0.29, 0, 0.247, 0.184, 0.54).scale.z = 0.69;
  tube(body, plate, 0, 0.41, 0, 0.278, 0.213, 0.305).scale.z = 0.68;
  tube(body, dark, 0, 0.6, 0, 0.11, 0.13, 0.16);
  tube(body, guard ? white : trim, 0, 0.55, 0, 0.205, 0.23, 0.08).scale.z = 0.86;
  tube(body, trim, 0, 0.075, 0, 0.218, 0.22, 0.09).scale.z = 0.79;
  strap(body, gold, 0, 0.075, 0.172, 0.115, 0.071, 0.025);
  for (const side of [-1, 1]) {
    strap(body, dark, side * 0.106, 0.39, 0.158, 0.048, 0.38, 0.04, -side * 0.23);
    strap(body, gold, side * 0.106, 0.39, 0.183, 0.056, 0.033, 0.009, -side * 0.23);
    strap(body, trim, side * 0.174, 0.07, 0.119, 0.092, 0.125, 0.067).rotation.y = side * 0.59;
    const arm = joint(body, side * 0.284, 0.485, 0),
      elbow = joint(arm, 0, -0.32, 0);
    oval(arm, guard ? white : plate, 0, -0.055, 0, 0.12, 0.145, 0.142);
    tube(arm, dark, 0, -0.22, 0, 0.089, 0.074, 0.24);
    tube(arm, plate, 0, -0.164, 0, 0.097, 0.092, 0.053);
    oval(elbow, dark, 0, 0, 0, 0.081, 0.084, 0.08);
    tube(elbow, guard || robot ? plate : trim, 0, -0.15, 0, 0.089, 0.065, 0.235);
    tube(elbow, gold, 0, -0.245, 0, 0.072, 0.072, 0.024);
    oval(elbow, dark, 0, -0.325, 0, 0.073, 0.104, 0.083);
    oval(elbow, trim, -side * 0.058, -0.31, 0.048, 0.027, 0.054, 0.029);
    const leg = joint(body, side * 0.127, 0, 0),
      knee = joint(leg, 0, -0.42, 0);
    tube(leg, dark, 0, -0.2, 0, 0.12, 0.088, 0.41);
    tube(leg, trim, 0, -0.21, 0, 0.115, 0.11, 0.052);
    oval(knee, guard ? white : trim, 0, 0, 0.04, 0.1, 0.116, 0.09);
    tube(knee, robot ? plate : dark, 0, -0.22, 0, 0.09, 0.079, 0.4);
    tube(knee, trim, 0, -0.121, 0, 0.103, 0.098, 0.062);
    oval(knee, dark, 0, -0.436, 0.043, 0.105, 0.083, 0.171);
    limbs.push({ side, arm, elbow, leg, knee });
  }
  const cape = joint(body, 0, 0.52, -0.134);
  if (hood || formal || guard || robes) {
    const cloth = mesh(
      new THREE.CylinderGeometry(0.274, 0.47, 1.31, 16, 1, true, Math.PI / 2, Math.PI),
      formal ? plate : dark,
      cape,
      0,
      -0.632,
      0.098
    );
    cloth.material.side = THREE.DoubleSide;
    cloth.scale.z = 0.74;
  }
  if (formal || hood || robes) tube(body, plate, 0, -0.29, 0, 0.205, 0.36, 0.68).scale.z = 0.77;
  if (pilot || guard || robot) {
    strap(body, trim, 0, 0.38, 0.19, 0.152, 0.15, 0.045);
    for (let i = 0; i < 3; i++)
      strap(body, i === 0 ? lamp : gold, 0, 0.42 - i * 0.041, 0.215, 0.093, 0.017, 0.006);
    if (!guard) {
      strap(body, trim, 0, 0.31, -0.197, 0.372, 0.52, 0.178);
      for (const s of [-1, 1]) tube(body, plate, s * 0.154, 0.28, -0.267, 0.06, 0.06, 0.48);
      for (let i = 0; i < 3; i++)
        strap(body, i === 0 ? lamp : dark, 0, 0.44 - i * 0.07, -0.29, 0.148, 0.019, 0.018);
    }
  }
  if (robes) {
    const robe = material(person.color, { roughness: 0.98 });
    tube(body, robe, 0, 0.319, 0, 0.275, 0.193, 0.49).scale.z = 0.8;
    for (const s of [-1, 1]) {
      strap(body, dark, s * 0.059, 0.362, 0.204, 0.085, 0.442, 0.024, -s * 0.36);
      strap(body, gold, s * 0.084, 0.364, 0.218, 0.012, 0.421, 0.009, -s * 0.36);
      strap(body, dark, s * 0.061, -0.289, 0.226, 0.105, 0.687, 0.025, -s * 0.036).rotation.x =
        -0.164;
    }
    tube(body, dark, 0, 0.11, 0, 0.218, 0.211, 0.094).scale.z = 0.967;
    strap(body, gold, 0, 0.113, 0.214, 0.105, 0.059, 0.013);
  }
  let alienMouth;
  if (alien) {
    alienMouth = alienFace(type, { head, skin, glass, gold, white, oval, joint, eyes, brows });
  } else if (guard || robot) {
    oval(head, guard ? plate : trim, 0, 0.127, 0, 0.218, 0.256, 0.215);
    oval(head, glass, 0, 0.124, 0.092, 0.213, 0.14, 0.158);
    for (const side of [-1, 1]) {
      oval(head, gold, side * 0.209, 0.102, 0, 0.039, 0.085, 0.086);
      strap(head, trim, side * 0.215, 0.102, 0, 0.068, 0.08, 0.086);
      strap(
        head,
        guard ? white : plate,
        side * 0.12,
        0.024,
        0.151,
        0.076,
        0.14,
        0.05,
        -side * 0.5
      ).rotation.y = side * 0.56;
    }
    if (robot) {
      for (const side of [-1, 1]) oval(head, lamp, side * 0.082, 0.13, 0.232, 0.036, 0.036, 0.02);
      tube(head, trim, 0.16, 0.36, 0, 0.013, 0.013, 0.31);
      oval(head, lamp, 0.16, 0.52, 0, 0.024, 0.024, 0.024);
    } else {
      for (let i = -6; i <= 6; i++)
        strap(
          head,
          lamp,
          i * 0.026,
          0.139,
          0.25 - i * i * 0.00139,
          0.027,
          0.015,
          0.009
        ).rotation.y = i * 0.118;
      strap(head, plate, 0, -0.015, 0.191, 0.12, 0.084, 0.05);
    }
  } else {
    oval(head, skin, 0, 0.12, 0, 0.191, 0.246, 0.184);
    oval(head, skin, 0, 0.042, 0.028, 0.157, 0.159, 0.14);
    oval(head, skin, 0, 0.044, 0.173, 0.024, 0.039, 0.022);
    for (const s of [-1, 1]) {
      oval(head, skin, s * 0.188, 0.088, 0, 0.033, 0.058, 0.037);
      const eye = joint(head, s * 0.078, 0.093, 0.167);
      eye.rotation.y = s * 0.37;
      oval(eye, white, 0, 0, 0, 0.036, 0.019, 0.011);
      oval(
        eye,
        type === 'Chiss' ? new THREE.MeshBasicMaterial({ color: '#ff3e33' }) : glass,
        0,
        0,
        0.009,
        0.015,
        0.019,
        0.007
      );
      oval(eye, white, -0.005, 0.006, 0.016, 0.004, 0.004, 0.003);
      eyes.push(eye);
      brows.push(strap(head, hair, s * 0.077, 0.135, 0.17, 0.083, 0.014, 0.012));
      brows.at(-1).rotation.y = s * 0.41;
    }
    oval(head, hair, 0, 0.217, -0.051, 0.206, 0.186, 0.19);
    for (let i = -3; i <= 3; i++) {
      const lock = oval(
        head,
        hair,
        i * 0.047,
        0.284 - Math.abs(i) * 0.015,
        0.091 - i * i * 0.008,
        0.072,
        0.128,
        0.092
      );
      lock.rotation.z = -0.75;
    }
    if (hood) {
      const cowl = mesh(
        new THREE.SphereGeometry(0.285, 22, 16, Math.PI * 0.8, Math.PI * 1.4),
        plate,
        head,
        0,
        0.12,
        0
      );
      cowl.material.side = THREE.DoubleSide;
      cowl.scale.y = 1.3;
      tube(body, plate, 0, 0.593, 0, 0.233, 0.281, 0.13);
    } else if (pilot) {
      for (const s of [-1, 1]) {
        oval(head, trim, s * 0.198, 0.115, 0, 0.046, 0.089, 0.085);
        oval(head, gold, s * 0.229, 0.115, 0, 0.019, 0.06, 0.061);
      }
      oval(head, hair, 0, 0.252, -0.211, 0.132, 0.131, 0.11);
    } else if (formal) {
      tube(head, gold, 0, 0.225, 0, 0.214, 0.214, 0.031);
    }
  }
  const mouth =
    alienMouth ||
    oval(
      head,
      guard || robot ? lamp : hair,
      0,
      guard || robot ? -0.011 : -0.025,
      guard || robot ? 0.218 : 0.163,
      0.041,
      0.006,
      0.007
    );
  const hand = limbs[0].elbow;
  const gun = joint(hand, 0, -0.33, 0),
    blade = joint(hand, 0, -0.325, 0);
  strap(gun, trim, 0, -0.102, 0.072, 0.095, 0.396, 0.116);
  strap(gun, lamp, 0, -0.311, 0.072, 0.063, 0.038, 0.069);
  const bolt = strap(gun, lamp, 0, 0, 0.072, 0.05, 0.55, 0.05);
  const steel = tube(blade, trim, 0, 0, 0, 0.042, 0.042, 0.32);
  steel.rotation.x = Math.PI / 2;
  const beam = tube(blade, lamp, 0, 0, 0.679, 0.017, 0.024, 1.05);
  beam.rotation.x = Math.PI / 2;
  const glow = new THREE.PointLight('#61dafe', 0, 1.65);
  blade.add(glow);
  glow.position.z = 0.4;
  const shadow = mesh(
    new THREE.CircleGeometry(0.32, 32),
    new THREE.MeshBasicMaterial({
      color: '#101022',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
    root,
    0,
    0.012,
    0
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.y = 0.6;
  function pose(action, mood, time, t, talking, playing, level) {
    const walks = action === 'Walk' || action === 'Run';
    const step = walks
      ? Math.sin(t * Math.PI * 2 * (action === 'Run' ? 4 : 3)) * Math.min(1, 10 * t, 10 * (1 - t))
      : 0;
    const gesture = Math.sin(Math.PI * t),
      strike = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.21) * 3)));
    const wave = Math.sin(time * 2.9 + (seed % 8));
    const down = action === 'Kneel' ? Math.min(1, 4 * t) : 0,
      fall = action === 'Fall' ? THREE.MathUtils.smoothstep(t, 0.15, 0.55) : 0;
    body.position.y = 0.94 + Math.abs(step) * 0.038 + wave * 0.005 - down * 0.355 - fall * 0.697;
    body.rotation.set(
      (action === 'Run' ? 0.19 : 0) - fall * 1.49,
      step * 0.1 + (action === 'Strike' ? strike * 0.7 : 0),
      0
    );
    head.rotation.set(
      (action === 'Nod' ? Math.sin(t * 12) * 0.17 : mood === 'Sad' ? 0.21 : 0) + 0.036 * wave,
      0.065 * Math.sin(time * 1.8),
      talking ? wave * 0.06 : 0
    );
    eyes.forEach(
      (e) => (e.scale.y = playing && (time + 0.31 + (seed % 3)) % 3.6 < 0.125 ? 0.12 : 1)
    );
    brows.forEach(
      (o, i) =>
        (o.rotation.z =
          (i ? 1 : -1) *
          (mood === 'Angry' ? 0.31 : mood === 'Afraid' || mood === 'Sad' ? -0.29 : 0.065))
    );
    mouth.scale.y =
      talking && !guard && !robot
        ? 0.009 + (level ?? Math.abs(Math.sin(time * 15))) * 0.012
        : 0.005;
    cape.rotation.x = 0.14 + wave * 0.027 + Math.abs(step) * 0.16;
    gun.visible = ['Shoot', 'Aim'].includes(action);
    bolt.visible = action === 'Shoot' && t > 0.39 && t < 0.61;
    bolt.position.y = -0.38 - (t - 0.39) * 17;
    blade.visible = ['Strike', 'Ignite', 'Guard'].includes(action);
    blade.scale.z = action === 'Ignite' ? Math.min(1, 0.01 + 3 * t) : 1;
    glow.intensity = blade.visible ? 1 : 0;
    for (const { side, arm, leg, knee, elbow } of limbs) {
      leg.rotation.x = side * step * 0.55 - (side === 1 ? 1.55 : 0) * down;
      knee.rotation.x = Math.max(0, -side * step) * 0.87 + down * 1.53;
      arm.rotation.set(side * step * 0.54 - 0.09, 0, side * 0.13);
      elbow.rotation.x = -0.17 - (talking ? 0.36 + 0.26 * wave * side : 0);
      if (side !== -1) continue;
      if (action === 'Point' || action === 'Reach') {
        arm.rotation.x = -0.09 - gesture * 1.2;
        elbow.rotation.x = -0.31;
      }
      if (gun.visible) {
        arm.rotation.x = -1.22;
        elbow.rotation.x = -0.35;
      }
      if (blade.visible) {
        arm.rotation.x = action === 'Strike' ? -1.98 + strike * 1.4 : -0.54;
        elbow.rotation.x = -0.48;
        blade.rotation.x = action === 'Strike' ? 0.16 : action === 'Guard' ? -0.54 : 0;
        arm.rotation.z = action === 'Guard' ? 0.37 : -0.26;
      }
    }
  }
  return { root, hand, head, pitchSign: 1, pose, height, crown: shape.crown || 0 };
}
