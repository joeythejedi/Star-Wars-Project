import { THREE, mesh, box, material } from '../../world/geometry/frontlines-primitives.js';
import { rod, wornMaterial, ellipsoid } from './frontlines-models.js';
import { shell, plate, sweep } from './sculpted-forms.js';

// Keep the gait pivot aligned to the body. The strut assembly faces diagonally out.
function strut(body, side, front, { steel, dark, ochre }) {
  const hip = new THREE.Group(),
    leg = new THREE.Group();
  body.add(hip);
  hip.position.set(side * 0.55, 0.95, front * 0.45);
  hip.add(leg);
  leg.rotation.y = Math.atan2(-front * 0.64, side * 0.88);
  plate(
    leg,
    dark,
    [0, 0, 0],
    [
      [-0.11, 0.08],
      [0.48, 0.535],
      [0.692, 0.531],
      [0.645, 0.22],
      [0.05, -0.14],
    ],
    0.217,
    0.024
  );
  plate(
    leg,
    ochre,
    [0, 0, 0],
    [
      [0.045, 0.218],
      [0.457, 0.589],
      [0.609, 0.593],
      [0.502, 0.397],
      [0.16, 0.103],
    ],
    0.245,
    0.016
  );
  rod(leg, steel, [0.136, -0.049, 0], [0.537, 0.141, 0], 0.055);
  rod(leg, dark, [0.55, 0.397, 0], [1.06, -0.819, 0], 0.124, 0.066);
  rod(leg, steel, [0.508, 0.278, 0], [0.833, -0.666, 0], 0.049);
  rod(leg, steel, [0.863, -0.35, 0], [1.055, -0.811, 0], 0.076);
  plate(
    leg,
    ochre,
    [0, 0, 0],
    [
      [0.571, 0.418],
      [0.851, 0.267],
      [1.015, -0.445],
      [0.851, -0.382],
      [0.666, 0.016],
    ],
    0.221,
    0.026
  );
  plate(
    leg,
    dark,
    [0, 0, 0],
    [
      [0.832, -0.176],
      [0.974, -0.23],
      [0.984, -0.295],
      [0.852, -0.252],
    ],
    0.261,
    0.006
  );
  for (const [x, y, r] of [
    [0.619, 0.395, 0.191],
    [1.031, -0.79, 0.112],
  ]) {
    rod(leg, dark, [x, y, -0.181], [x, y, 0.181], r);
    rod(leg, steel, [x, y, -0.196], [x, y, 0.196], r * 0.722);
    rod(leg, dark, [x, y, -0.203], [x, y, 0.203], r * 0.416);
  }
  plate(
    leg,
    dark,
    [0, 0, 0],
    [
      [0.888, -0.931],
      [0.94, -0.781],
      [1.092, -0.722],
      [1.279, -0.931],
    ],
    0.232,
    0.016
  );
  return hip;
}

export function buildSentry(body, legs, { dark, steel, red }) {
  const ochre = wornMaterial('#e69b34', 0.43);
  const lens = material('#48060c', {
    metalness: 0.55,
    roughness: 0.19,
    emissive: '#e90e08',
    emissiveIntensity: 0.6,
  });
  shell(
    body,
    dark,
    [0, 0, 0],
    [
      [0.507, 0, 0],
      [0.532, 0.428, 0.502],
      [0.718, 0.661, 0.693],
      [1.346, 0.762, 0.723],
      [1.596, 0.58, 0.605],
      [1.672, 0, 0],
    ],
    0.724
  );
  shell(
    body,
    steel,
    [0, 0, 0],
    [
      [0.816, 0.671, 0.706],
      [0.899, 0.753, 0.743],
      [1.069, 0.76, 0.747],
      [1.097, 0.714, 0.718],
    ],
    0.64
  );
  shell(
    body,
    ochre,
    [0, 0, 0],
    [
      [1.381, 0.748, 0.731, 0, 0.013],
      [1.454, 0.782, 0.786, 0, -0.035],
      [1.669, 0.616, 0.641, 0.02],
      [1.766, 0.414, 0.458, 0.021],
      [1.775, 0, 0],
    ],
    0.7
  );
  rod(body, dark, [0, 1.766, 0.03], [0, 1.812, 0.03], 0.324);
  rod(body, steel, [0, 1.812, 0.03], [0, 1.855, 0.03], 0.244);
  // Recessed optical drum and collar.
  for (const [r, z, m] of [
    [0.306, -0.798, dark],
    [0.234, -0.841, steel],
    [0.189, -0.86, dark],
    [0.14, -0.88, lens],
  ]) {
    rod(body, m, [0, 1.349, -0.576], [0, 1.349, z], r);
  }
  mesh(new THREE.TorusGeometry(0.144, 0.013, 6, 24), red, body, 0, 1.349, -0.883);
  ellipsoid(body, red, [0.075, 0.075, 0.036], [0, 1.349, -0.881], 12);
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) legs.push(strut(body, s, f, { steel, dark, ochre }));
    box(body, dark, [0.249, 0.146, 0.172], [s * 0.426, 1.302, -0.657]).rotation.y = -s * 0.38;
    for (let j = 0; j < 3; j++)
      box(
        body,
        red,
        [0.036, 0.057, 0.044],
        [s * (0.348 + j * 0.06), 1.309, -0.775 + j * 0.023]
      ).rotation.y = -s * 0.38;
    sweep(
      body,
      dark,
      [
        [s * 0.18, 0.787, -0.731],
        [s * 0.404, 0.617, -0.661],
        [s * 0.62, 0.783, -0.363],
        [s * 0.636, 1.176, -0.289],
      ],
      0.042,
      0.042
    );
    box(body, steel, [0.241, 0.514, 0.284], [s * 0.379, 1.231, 0.651]);
    for (let i = 0; i < 5; i++)
      box(body, dark, [0.189, 0.043, 0.044], [s * 0.379, 1.089 + i * 0.075, 0.795]).rotation.x =
        0.35;
    rod(body, dark, [s * 0.414, 1.576, 0.287], [s * 0.452, 1.882, 0.323], 0.079, 0.048);
    rod(
      body,
      steel,
      [s * 0.452, 1.856, 0.323],
      [s * 0.526, 2.293 + s * 0.173, 0.416],
      0.026,
      0.014
    );
    box(body, red, [0.041, 0.061, 0.04], [s * 0.526, 2.293 + s * 0.173, 0.416]);
  }
  rod(body, dark, [0, 0.916, -0.508], [0, 0.916, -1.673], 0.139, 0.081);
  rod(body, steel, [0, 0.916, -0.728], [0, 0.916, -1.088], 0.177, 0.151);
  for (let i = 0; i < 4; i++)
    rod(body, dark, [0, 0.916, -0.816 - i * 0.077], [0, 0.916, -0.844 - i * 0.077], 0.184);
  rod(body, ochre, [0, 0.916, -1.151], [0, 0.916, -1.236], 0.126);
  rod(body, steel, [0, 0.916, -1.36], [0, 0.916, -1.667], 0.13);
  rod(body, dark, [0, 0.916, -1.65], [0, 0.916, -1.692], 0.093);
  rod(body, lens, [0, 0.916, -1.683], [0, 0.916, -1.697], 0.061);
}
