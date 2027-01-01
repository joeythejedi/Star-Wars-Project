import { infantryHead, warbullFace, warbullTrunk } from './profile-studies.js';
import { dressDroid } from './droid-studies.js';
import { THREE, mesh, box, material } from '../../world/geometry/frontlines-primitives.js';
import {
  buildHero,
  ellipsoid,
  rod,
  wornMaterial,
  addContactShadow,
  finishActorRig,
} from '../../characters/models/frontlines-models.js';
import { createEnemy } from '../../combat/frontlines-enemies.js';
import { buildKaiju } from '../kaiju/kaiju-models.js';
import { kaijuById } from '../kaiju/kaiju-content.js';
import { shell, plate, sweep } from '../../characters/models/sculpted-forms.js';
import { surfaceStudy } from './study-finishes.js';

// Each shot records aim height, forward offset and the vertical/horizontal
// space needed for the model. Both versions share those exact measurements.
const infantryShot = {
  scale: 1,
  angle: -0.48,
  elevation: 0.09,
  full: [1.23, 0, 3.08, 2.28],
  detail: [1.803, 0.08, 1.39, 1.814],
};
export const studies = {
  heavy: {
    ...infantryShot,
    title: 'Heavy droid',
    summary:
      'Layered breastplates, a protected sensor and twin wrist cannons. Rotate to see the cooling fins on the back.',
  },
  droid: {
    ...infantryShot,
    title: 'B1 battle droid',
    angle: -0.84,
    detail: [2.153, 0.14, 0.705, 0.92],
    summary:
      'Inspect the sloping head, inset optics and narrow lower bill. Turn to see the neck pistons.',
  },
  sniper: {
    ...infantryShot,
    title: 'Sniper droid',
    angle: -0.84,
    detail: [2.153, 0.14, 0.705, 0.92],
    summary:
      'A recessed rangefinder, longer aerial and barrel collars distinguish the sniper from the standard infantry model.',
  },
  spider: {
    scale: 0.91,
    angle: -0.57,
    elevation: 0.215,
    full: [1.055, 0, 3.68, 4.32],
    detail: [1.1, 0.36, 1.536, 1.923],
    title: 'Spider droid',
    summary:
      'The original steel hull and single antenna return with recessed plating, an optical lens and twin pistons.',
  },
  commandos: {
    scale: 1,
    angle: 0.43,
    elevation: 0.07,
    full: [1.25, 0, 2.96, 1.86],
    detail: [1.965, 0.02, 1.11, 1.42],
    title: 'Commando',
    summary:
      'Compare the helmet profile, overlapping chest plates, scuffed finish and field equipment. Turn to inspect the pack.',
  },
  probe: {
    scale: 1.22,
    angle: -0.51,
    elevation: 0.13,
    full: [1.844, 0, 3.39, 2.53],
    detail: [2.032, 0.06, 1.59, 1.82],
    title: 'Probe droid',
    summary:
      'Twin cameras sit on separate collars above a rotary tool rack. Look underneath for the articulated claws and wiring.',
  },
  reek: {
    scale: 0.234,
    angle: 0.722,
    elevation: 0.132,
    full: [1.056, 0.7, 2.97, 3.94],
    detail: [1.311, 1.54, 1.62, 2.27],
    title: 'Reek warbull',
    summary:
      'Look along the new muzzle at the upright nasal horn. The two side horns still break independently.',
  },
};

// The steel reference predates the yellow prototype (5220d2b).
function originalSpider(root) {
  const legs = [],
    body = new THREE.Group();
  root.add(body);
  const steel = wornMaterial('#687982', 0.7),
    dark = wornMaterial('#30383d', 0.55),
    red = material('#e96f46', { emissive: '#c63e21', emissiveIntensity: 2 });
  const joint = (parent, x, y, z, r) => ellipsoid(parent, dark, [r, r, r], [x, y, z]);
  ellipsoid(body, steel, [0.83, 0.65, 0.72], [0, 1.05, 0]);
  const band = mesh(new THREE.TorusGeometry(0.73, 0.055, 8, 24), dark, body, 0, 1.05, 0);
  band.rotation.x = Math.PI / 2;
  ellipsoid(body, red, [0.18, 0.15, 0.08], [0, 1.25, -0.69]);
  rod(body, dark, [0, 1.0, -0.6], [0, 0.95, -1.7], 0.085);
  rod(body, steel, [0, 0.95, -1.2], [0, 0.95, -1.6], 0.12);
  rod(body, steel, [0, 1.6, 0.15], [0, 2.5, 0.15], 0.035);
  ellipsoid(body, dark, [0.14, 0.06, 0.14], [0, 2.5, 0.15]);
  for (const side of [-1, 1])
    for (const front of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.55, 0.95, front * 0.45);
      legs.push(leg);
      body.add(leg);
      rod(leg, steel, [0, 0, 0], [side * 0.65, 0.04, front * 0.25], 0.1);
      joint(leg, side * 0.65, 0.04, front * 0.25, 0.15);
      rod(leg, dark, [side * 0.65, 0.04, front * 0.25], [side * 0.95, -0.88, front * 0.5], 0.065);
      box(leg, steel, [0.24, 0.1, 0.4], [side * 0.95, -0.9, front * 0.5]);
    }
  finishActorRig(body);
  addContactShadow(root, 1);
  return { root, body, legs, kind: 'spider', arms: [], knees: [], weapon: new THREE.Group() };
}

function fieldGear({ head, arms, elbows, legs, body, weapon }) {
  const steel = wornMaterial('#56636c', 0.62),
    ivory = wornMaterial('#eee9d8', 0.24),
    blue = wornMaterial('#3c6e9e', 0.29);
  const joint = material('#14202b', { roughness: 0.49, metalness: 0.37 }),
    amber = wornMaterial('#ff922e', 0.33);
  const light = material('#a4f3ff', { emissive: '#23caff', emissiveIntensity: 2 });
  // Shorter face guard, extended cowl and a recessed optical slit.
  head.scale.set(0.944, 0.934, 1);
  shell(
    head,
    blue,
    [0, 0, 0],
    [
      [0.045, 0.204, 0.233, -0.024, 0.027],
      [0.076, 0.218, 0.261, -0.026, 0.029],
      [0.099, 0.215, 0.24, -0.021, 0.028],
      [0.12, 0.201, 0.213, 0, 0.022],
    ],
    0.705,
    32
  );
  shell(
    head,
    steel,
    [0, 0, 0],
    [
      [0.03, 0.193, 0.231, -0.021, 0.033],
      [0.044, 0.209, 0.234, -0.026, 0.036],
      [0.058, 0.212, 0.231, -0.026, 0.037],
    ],
    0.72,
    32
  );
  shell(
    head,
    ivory,
    [0, 0, 0],
    [
      [-0.206, 0.106, 0.139, -0.014, 0.017],
      [-0.2, 0.138, 0.169, -0.014, 0.018],
      [-0.158, 0.17, 0.184, -0.017, 0.038],
      [-0.134, 0.164, 0.15, 0, 0.041],
    ],
    0.68,
    24
  );
  plate(
    head,
    ivory,
    [0, -0.12, -0.241],
    [
      [-0.069, -0.046],
      [-0.052, 0.044],
      [0, 0.075],
      [0.052, 0.044],
      [0.069, -0.046],
      [0.048, -0.062],
      [-0.048, -0.062],
    ],
    0.023
  );
  plate(
    head,
    joint,
    [0, -0.127, -0.262],
    [
      [-0.047, -0.033],
      [-0.038, 0.029],
      [0, 0.046],
      [0.038, 0.029],
      [0.047, -0.033],
    ],
    0.008,
    0.004
  );
  for (let i = -2; i <= 2; i++) box(head, steel, [0.007, 0.05, 0.01], [i * 0.015, -0.129, -0.272]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      box(
        head,
        joint,
        [0.012, 0.033, 0.01],
        [s * (0.115 + i * 0.017), -0.094 + i * 0.009, -0.207 + i * 0.015]
      ).rotation.y = -s * 0.704;
    }
    sweep(
      head,
      light,
      [
        [s * 0.003, -0.013, -0.243],
        [s * 0.092, -0.006, -0.233],
        [s * 0.145, 0.009, -0.199],
        [s * 0.182, 0.025, -0.151],
      ],
      0.008,
      0.004
    );
    sweep(
      head,
      blue,
      [
        [s * 0.064, 0.09, -0.237],
        [s * 0.061, 0.17, -0.193],
        [s * 0.059, 0.229, -0.08],
        [s * 0.062, 0.223, 0.073],
        [s * 0.062, 0.149, 0.176],
      ],
      0.012,
      0.012,
      20
    );
    sweep(
      head,
      joint,
      [
        [s * 0.064, -0.178, -0.227],
        [s * 0.157, -0.153, -0.154],
        [s * 0.198, -0.083, -0.029],
      ],
      0.02,
      0.017
    );
    rod(head, steel, [s * 0.229, -0.01, 0], [s * 0.244, -0.01, 0], 0.041);
    rod(head, joint, [s * 0.239, -0.01, 0], [s * 0.248, -0.01, 0], 0.024);
    const i = s > 0 ? 1 : 0;
    const arm = arms[i],
      wrist = elbows[i];
    shell(
      arm,
      steel,
      [0, 0, 0],
      [
        [-0.137, 0.134, 0.16],
        [-0.119, 0.16, 0.188],
        [-0.096, 0.163, 0.187],
      ],
      0.73,
      24
    );
    shell(
      arm,
      ivory,
      [0, 0, 0],
      [
        [0.036, 0.164, 0.176],
        [0.058, 0.162, 0.168],
        [0.124, 0.118, 0.133],
        [0.16, 0.063, 0.064],
        [0.16, 0, 0],
      ],
      0.77,
      24
    );
    const panel = plate(
      arm,
      blue,
      [s * 0.158, -0.03, 0],
      [
        [-0.115, 0.067],
        [0.102, 0.074],
        [0.11, -0.023],
        [0.02, -0.094],
        [-0.08, -0.06],
      ],
      0.021
    );
    panel.rotation.y = (s * Math.PI) / 2;
    for (let n = -1; n <= 1; n++)
      box(arm, ivory, [0.012, 0.016, 0.084], [s * 0.181, -0.026 + n * 0.031, 0]);
    box(wrist, joint, [0.096, 0.184, 0.044], [0, -0.16, -0.096]).rotation.x = 0.107;
    for (let j = 0; j < 4; j++)
      box(
        wrist,
        j === 0 ? light : steel,
        [0.065, 0.018, 0.014],
        [0, -0.102 - j * 0.033, -0.128 + j * 0.004]
      );
    for (const y of [-0.194, -0.233]) {
      rod(legs[i], joint, [0, y, 0], [0, y + 0.028, 0], 0.161);
    }
    const lower = plate(
      body,
      ivory,
      [s * 0.141, 1.553, -0.226],
      [
        [-0.12, 0.025],
        [0.103, 0.091],
        [0.092, 0.011],
        [-0.032, -0.066],
        [-0.093, -0.071],
      ].map(([x, y]) => [s * x, y]),
      0.026
    );
    lower.rotation.y = -s * 0.265;
    for (let n = 0; n < 3; n++) {
      const pouch = box(
        body,
        steel,
        [0.079, 0.158, 0.076],
        [s * (0.09 + n * 0.085), 1.117, -0.219 + n * 0.017]
      );
      pouch.rotation.y = -s * 0.188;
      box(
        body,
        joint,
        [0.064, 0.024, 0.016],
        [s * (0.09 + n * 0.085), 1.124, -0.261 + n * 0.017]
      ).rotation.y = pouch.rotation.y;
    }
    sweep(
      body,
      joint,
      [
        [s * 0.209, 1.805, 0.348],
        [s * 0.297, 1.639, 0.381],
        [s * 0.266, 1.416, 0.316],
        [s * 0.131, 1.303, 0.274],
      ],
      0.028,
      0.028
    );
    for (let n = 0; n < 4; n++)
      box(body, steel, [0.057, 0.016, 0.051], [s * 0.198, 1.49 + n * 0.034, 0.44]);
  }
  for (let n = 0; n < 6; n++)
    box(weapon, joint, [0.152, 0.045, 0.013], [0, 0.047, -0.046 - n * 0.036]).rotation.x = 0.285;
  box(weapon, amber, [0.152, 0.028, 0.039], [0, 0.043, -0.3]);
  rod(body, steel, [-0.179, 1.843, 0.315], [-0.196, 2.204, 0.364], 0.021, 0.01);
  rod(body, joint, [-0.196, 2.201, 0.364], [-0.207, 2.323, 0.384], 0.01, 0.005);
}

function surveyRig(body) {
  const alloy = wornMaterial('#7c898f', 0.67),
    dark = wornMaterial('#2d383f', 0.52),
    rim = wornMaterial('#aebac0', 0.71);
  const glass = material('#301015', {
    roughness: 0.13,
    metalness: 0.84,
    emissive: '#b2090a',
    emissiveIntensity: 0.4,
  });
  const beam = material('#fff0ca', { emissive: '#ff3910', emissiveIntensity: 3.1 });
  shell(
    body,
    dark,
    [0, 1.7, 0],
    [
      [-0.228, 0.359, 0.36],
      [-0.122, 0.521, 0.505],
      [0.078, 0.493, 0.48],
      [0.133, 0.441, 0.45],
    ],
    0.879,
    32
  );
  for (const y of [1.609, 1.821])
    mesh(new THREE.TorusGeometry(0.482, 0.017, 6, 40), rim, body, 0, y, 0).rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    const x = side * 0.184;
    for (const [r, z, m] of [
      [0.157, -0.496, dark],
      [0.125, -0.533, rim],
      [0.106, -0.547, dark],
      [0.089, -0.563, glass],
    ])
      rod(body, m, [x, 1.742, -0.324], [x, 1.742, z], r * (side < 0 ? 1 : 0.77));
    ellipsoid(body, beam, [0.037, 0.037, 0.014], [x, 1.742, -0.565]);
    rod(body, dark, [side * 0.358, 1.546, 0], [side * 0.617, 0.774, -0.112], 0.074, 0.037);
    rod(body, alloy, [side * 0.38, 1.462, -0.01], [side * 0.527, 1.047, -0.077], 0.082, 0.065);
    ellipsoid(body, alloy, [0.082, 0.082, 0.082], [side * 0.619, 0.777, -0.112]);
    for (const f of [-1, 1])
      sweep(
        body,
        dark,
        [
          [side * 0.626, 0.792, -0.112],
          [side * 0.669, 0.648, -0.112 + f * 0.121],
          [side * 0.575, 0.467, -0.112 + f * 0.064],
        ],
        0.044,
        0.007
      );
    sweep(
      body,
      dark,
      [
        [side * 0.196, 1.454, 0.152],
        [side * 0.365, 0.946, 0.207],
        [side * 0.596, 0.782, -0.096],
      ],
      0.018,
      0.013
    );
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9;
    box(
      body,
      alloy,
      [0.091, 0.172, 0.074],
      [0.412 * Math.sin(a), 1.516, 0.412 * Math.cos(a)]
    ).rotation.y = a;
    if (i > 6 && i < 12) continue;
    box(
      body,
      alloy,
      [0.113, 0.115, 0.086],
      [0.498 * Math.sin(a), 1.713, 0.498 * Math.cos(a)]
    ).rotation.y = a;
  }
  for (const [y, r, m] of [
    [1.311, 0.236, dark],
    [1.366, 0.317, alloy],
    [1.427, 0.363, dark],
    [2, 0.126, dark],
    [2.053, 0.082, rim],
    [2.114, 0.052, dark],
  ])
    rod(body, m, [0, y, 0], [0, y + 0.055, 0], r);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.164;
    rod(body, dark, [x, 1.354, 0], [x, 1.189, 0], 0.062);
    rod(body, alloy, [x, 1.199, 0], [x, 0.96 + Math.abs(x), 0], 0.032);
  }
  rod(body, dark, [0, 2.56, 0], [0, 2.616, 0], 0.036);
}

// Use the same geometry in the turntable and the arena. Apply details
// before the combat rig bakes its skin and binds the weapon to the wrist.
export function studyRig(id, after, scene, build = 'weathered') {
  const detailed = build !== 'profile';
  const finish = build === 'weathered';
  if (id === 'reek') {
    const bull = buildKaiju(kaijuById(id), scene, undefined, {
      buildTrunk: after ? warbullTrunk : undefined,
      buildFace: after ? warbullFace(detailed) : undefined,
    });
    if (after) {
      bull.tails[0].scale.set(0.64, 0.78, 0.573);
      for (const leg of bull.legs) leg.scale.set(0.89, 1, 0.925);
    }
    bull.root.position.z = 0;
    addContactShadow(bull.root, 3.85);
    if (after && finish) surfaceStudy(bull, true);
    return bull;
  }
  if (id === 'commandos') {
    const hero = buildHero(id, scene);
    if (after) {
      fieldGear(hero);
      surfaceStudy(hero, false);
    }
    return hero;
  }
  if (id === 'spider' && !after) {
    const root = new THREE.Group();
    scene.add(root);
    return originalSpider(root);
  }
  const thin = id === 'droid' || id === 'sniper';
  const enemy = createEnemy(id, scene, {
    buildHead: after && thin ? infantryHead(id === 'sniper', detailed) : undefined,
  });
  if (thin && !detailed) return enemy;
  if (after && id !== 'spider') {
    if (id === 'probe') surveyRig(enemy.body);
    else dressDroid(enemy);
    finishActorRig(enemy.body);
    if (!thin || finish) surfaceStudy(enemy, false);
  }
  return enemy;
}

export function makeStudy(id, after, build) {
  const root = new THREE.Group();
  const rig = studyRig(id, after, root, build);
  if (id !== 'reek') root.rotation.y = Math.PI;
  if (id === 'commandos') {
    rig.arms[1].rotation.x = 0.31;
    rig.elbows[1].rotation.x = 0.467;
    rig.weapon.rotation.x = -1.08;
    rig.arms[0].rotation.z = -0.085;
    rig.legs[0].rotation.z = -0.096;
    rig.legs[1].rotation.z = 0.096;
  } else if (['heavy', 'sniper', 'droid'].includes(id)) {
    rig.arms[1].rotation.x = 0.58;
    rig.weapon.rotation.x = -0.91;
    rig.arms[0].rotation.z = -0.08;
    rig.legs[0].rotation.z = -0.116;
    rig.legs[1].rotation.z = 0.116;
  }
  return root;
}
