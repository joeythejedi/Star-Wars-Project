import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { sweep, shell } from '../../characters/models/sculpted-forms.js';
import { registerArm } from './kaiju-choreography.js';

function sideHorns(head, horns, { bone, carapace }, joint) {
  for (const s of [-1, 1]) {
    const horn = joint(head, [0, 0, 0]);
    horns.push(horn);
    // Run through the existing breakable targets at (+/-2.6, 6.2, 6.5).
    sweep(
      horn,
      carapace,
      [
        [s * 1.39, 0.669, 0],
        [s * 1.992, 1, 0.77],
        [s * 2.334, 1.278, 1.24],
      ],
      0.953,
      0.766,
      9,
      14
    );
    sweep(
      horn,
      bone,
      [
        [s * 1.946, 1, 0.816],
        [s * 2.6, 1.4, 1.7],
        [s * 3.573, 1.746, 2.138],
        [s * 4.035, 2.418, 2.078],
        [s * 4.137, 3.431, 1.633],
      ],
      0.765,
      0.004,
      22,
      16
    );
    const collar = mesh(
      new THREE.TorusGeometry(0.687, 0.098, 6, 16),
      carapace,
      horn,
      s * 2.29,
      1.216,
      1.271
    );
    collar.rotation.set(-0.403, s * 0.676, 0);
  }
}

function face(
  head,
  { skin, shade, light, bone, eye, dark, flesh, carapace },
  { ellipsoid, joint }
) {
  ellipsoid(head, skin, [0, 0.13, -0.33], [2.2, 1.81, 2.12]);
  ellipsoid(head, shade, [0, 0.64, 0.73], [1.58, 1.32, 1.29]);
  ellipsoid(head, skin, [0, 0.11, 1.65], [1.21, 0.99, 1.23]);
  ellipsoid(head, dark, [0, -0.73, 1.55], [1.36, 0.62, 1.46]);
  const jaw = joint(head, [0, -0.76, 0.68]);
  const chin = (jaw.lowerJaw = joint(jaw, [0, 0, 0]));
  ellipsoid(chin, shade, [0, -0.574, 0.89], [1.48, 0.611, 1.48]);
  ellipsoid(chin, flesh, [0, -0.27, 1.177], [1.36, 0.273, 1.192]);
  ellipsoid(chin, carapace, [0, -0.62, 1.714], [1.18, 0.46, 0.86]);
  ellipsoid(head, shade, [0, -0.185, 2.195], [1.341, 0.523, 1.067]);
  ellipsoid(head, carapace, [0, 0.073, 2.659], [1.07, 0.502, 0.622]);
  // A fan of overlapping scales follows the bridge of the nose.
  for (let i = 0; i < 4; i++) {
    const scale = ellipsoid(
      head,
      carapace,
      [0, 0.576 + i * 0.437, 2.325 - i * 0.56],
      [0.57 + i * 0.144, 0.289, 0.718]
    );
    scale.rotation.x = 0.62;
  }
  for (const s of [-1, 1]) {
    // Layered jowls and a heavy orbital ridge frame the eye.
    for (let i = 0; i < 3; i++) {
      const cheek = ellipsoid(
        head,
        i === 1 ? shade : carapace,
        [s * (1.618 + i * 0.104), -0.59 + i * 0.343, 0.776 - i * 0.228],
        [0.485, 0.608, 1.207]
      );
      cheek.rotation.set(0.299, s * -0.453, s * 0.35);
      sweep(
        head,
        carapace,
        [
          [s * 1.732, i * 0.391 - 0.643, 0.705],
          [s * 2.264, i * 0.457 - 0.665, 0.025],
          [s * 2.761, i * 0.539 - 0.513, -0.879],
        ],
        0.403,
        0.003,
        7,
        7
      );
    }
    const socket = ellipsoid(head, dark, [s * 1.245, 0.52, 1.573], [0.622, 0.348, 0.408]);
    socket.rotation.set(0, s * 0.576, s * 0.374);
    const iris = ellipsoid(head, eye, [s * 1.338, 0.5, 1.796], [0.325, 0.158, 0.171]);
    iris.rotation.set(0, s * 0.576, s * 0.374);
    ellipsoid(head, dark, [s * 1.418, 0.509, 1.923], [0.039, 0.118, 0.048]).rotation.y = s * 0.57;
    sweep(
      head,
      carapace,
      [
        [s * 0.499, 0.632, 2.076],
        [s * 1.278, 0.978, 1.652],
        [s * 1.979, 1.453, 0.711],
      ],
      0.216,
      0.456,
      10,
      12
    );
    sweep(
      head,
      shade,
      [
        [s * 0.948, 0.163, 1.909],
        [s * 1.425, 0.245, 1.646],
        [s * 1.908, 0.552, 0.919],
      ],
      0.164,
      0.266
    );
    ellipsoid(head, dark, [s * 0.558, 0.047, 3.134], [0.282, 0.184, 0.167]).rotation.z = s * 0.357;
    sweep(
      head,
      light,
      [
        [s * 0.309, 0.154, 3.185],
        [s * 0.607, 0.298, 3.124],
        [s * 0.93, 0.168, 2.936],
      ],
      0.057,
      0.097
    );
    sweep(
      chin,
      bone,
      [
        [s * 1.051, -0.617, 1.602],
        [s * 1.351, -0.142, 1.932],
        [s * 1.489, 0.591, 2.142],
      ],
      0.255,
      0.008
    );
    for (let i = 0; i < 5; i++) {
      const x = s * (0.109 + i * 0.212),
        z = 3.051 - i * i * 0.021;
      sweep(
        head,
        bone,
        [
          [x, -0.475, z],
          [x, -0.673, z + 0.027],
          [x, -0.84 - (i === 3 ? 0.249 : 0.028), z - 0.014],
        ],
        0.132,
        0.004,
        4,
        7
      );
    }
  }
  return jaw;
}

function warHarness(body, harness, { metal, carapace, clasp }, joint) {
  // Set buckles on the same three landmarks as the shootable phase targets.
  for (const [x, y, z] of [
    [-2.9, 4.8, -3],
    [2.9, 4.8, 0],
    [0, 6.8, 3],
  ]) {
    const belt = joint(body, [0, 0, z]);
    harness.push(belt);
    const band = mesh(new THREE.TorusGeometry(2.724, 0.171, 8, 28), metal, belt, 0, 4, 0);
    band.scale.set(1.065, 1, 1.86);
    for (const d of [-0.25, 0.25]) {
      const edge = mesh(new THREE.TorusGeometry(2.802, 0.06, 6, 28), carapace, belt, 0, 4, d);
      edge.scale.x = 1.062;
    }
    const buckle = joint(belt, [x, y, 0]);
    buckle.rotation.z = -Math.atan2(x, y - 4);
    box(buckle, metal, [1.117, 0.413, 0.906], [0, 0, 0]);
    box(buckle, carapace, [0.803, 0.174, 0.79], [0, 0.213, 0]);
    box(buckle, clasp, [0.59, 0.13, 0.562], [0, 0.297, 0]);
    // Only the complete belt detaches, so batch its hardware with the band.
    for (const part of [...buckle.children]) belt.attach(part);
    belt.remove(buckle);
  }
}

function trunk(body, { skin, shade, carapace }, { ellipsoid, muscle }) {
  ellipsoid(body, skin, [0, 4, -0.8], [2.949, 2.67, 5.865]);
  ellipsoid(body, shade, [0, 2.893, 0.309], [2.359, 1.382, 3.788]);
  ellipsoid(body, skin, [0, 4.585, 2.378], [2.744, 2.11, 2.809]);
  ellipsoid(body, shade, [0, 3.387, 2.73], [2.393, 1.842, 2.04]);
  for (let i = 0; i < 8; i++) {
    const z = 2.255 - i * 1.038,
      y = 6.671 - 0.075 * (i - 2) ** 2;
    const ridge = muscle(body, carapace, [0, y - 0.17, z], [1.523 - i * 0.081, 0.513, 0.941]);
    ridge.rotation.x = 0.398;
    sweep(
      body,
      carapace,
      [
        [0, y - 0.147, z],
        [0, y + 0.633, z - 0.377],
        [0, y + 1.654 - i * 0.146, z - 1.091],
      ],
      0.582 - i * 0.035,
      0.004,
      7,
      7
    );
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = 2.011 - i * 1.199,
        y = 5.811 - 0.09 * (i - 2) ** 2;
      const scute = muscle(body, shade, [s * 1.806, y, z], [1.068, 0.434, 0.97]);
      scute.rotation.set(0.421, 0, -s * 0.626);
      sweep(
        body,
        carapace,
        [
          [s * 1.853, y, z],
          [s * 2.301, y + 0.427, z - 0.414],
          [s * 2.778, y + 0.888, z - 1.117],
        ],
        0.386,
        0.002,
        6,
        6
      );
    }
  }
}

export function buildWarbull({
  buildTrunk = trunk,
  buildFace = face,
  body,
  mats,
  joint,
  ellipsoid,
  legs,
  tails,
  heads,
  horns,
  harness,
}) {
  const { skin, shade, bone, eye } = mats;
  // Use a smaller grid on repeated plates and muscle groups. Reserve the
  // larger spherical meshes for the trunk and silhouette of the head.
  const detail = new THREE.SphereGeometry(1, 12, 8);
  function muscle(parent, mat, at, size) {
    const part = mesh(detail.clone(), mat, parent, ...at);
    part.scale.set(...size);
    return part;
  }
  const carapace = shade.clone();
  carapace.color.set('#3e3033');
  carapace.roughness = 0.482;
  const clasp = material('#ff4030', { emissive: '#f31709', emissiveIntensity: 1.8 });
  skin.color.set('#933f29');
  shade.color.set('#632e24');
  eye.emissiveIntensity = 2.8;
  buildTrunk(body, { skin, shade, carapace }, { ellipsoid, muscle });
  for (const s of [-1, 1]) {
    for (const z of [-3, 2]) {
      const leg = joint(body, [s * 2.3, 3.5, z]);
      legs.push(leg);
      const knee = joint(leg, [0, -1.6, 0]),
        foot = joint(knee, [s * 0.3, -1.408, 0.8]);
      registerArm(leg, knee, foot);
      muscle(leg, skin, [0, -0.158, 0], [1.12, 1.61, 1.453]);
      muscle(leg, skin, [s * 0.262, -0.828, -0.309], [0.963, 1.29, 0.989]);
      muscle(leg, carapace, [s * 0.69, -0.325, -0.048], [0.671, 1.224, 1.158]).rotation.z =
        -s * 0.148;
      muscle(knee, skin, [0.14 * s, -0.427, 0.14], [0.855, 1.312, 0.953]).rotation.x = -0.378;
      muscle(knee, skin, [0.33 * s, -0.147, 0.673], [0.818, 0.847, 0.567]);
      shell(
        foot,
        skin,
        [0, 0, 0],
        [
          [-0.489, 0, 0],
          [-0.489, 0.852, 1.105],
          [-0.225, 1.005, 1.192],
          [0.215, 0.912, 1.127, -0.134],
          [0.663, 0.562, 0.723, -0.329],
        ],
        0.81
      );
      for (let i = -1; i <= 1; i++) {
        ellipsoid(foot, skin, [i * 0.566, -0.145, 0.744], [0.391, 0.345, 0.633]);
        sweep(
          foot,
          bone,
          [
            [i * 0.546, -0.119, 1.024],
            [i * 0.594, -0.176, 1.342],
            [i * 0.701, -0.473, 1.755 - 0.232 * Math.abs(i)],
          ],
          0.239,
          0.007,
          5,
          6
        );
      }
    }
  }
  const tail = joint(body, [0, 4, -6]);
  tails.push(tail);
  sweep(
    tail,
    shade,
    [
      [0, 0, 0.733],
      [1.254, -0.359, -2.022],
      [3, -1, -5],
      [5, -1.6, -10],
      [1, -2, -14],
    ],
    1.084,
    0.048,
    26,
    12
  );
  for (let i = 0; i < 6; i++) {
    const x = 0.719 * i;
    sweep(
      tail,
      carapace,
      [
        [x, -i * 0.193, -i * 1.264],
        [x, 0.963 - i * 0.232, -i * 1.264 - 0.216],
        [x, 1.825 - i * 0.315, -i * 1.264 - 0.901],
      ],
      0.387 - i * 0.034,
      0.002,
      6,
      6
    );
  }
  detail.dispose();
  warHarness(body, harness, { ...mats, carapace, clasp }, joint);
  const head = joint(body, [0, 4.8, 4.8]);
  heads.push(head);
  sideHorns(head, horns, { bone, carapace }, joint);
  const jaw = buildFace(head, { ...mats, carapace }, { ellipsoid, joint });
  return { head, jaw };
}
