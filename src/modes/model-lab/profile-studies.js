import { material } from '../../world/geometry/frontlines-primitives.js';
import { ellipsoid, rod } from '../../characters/models/frontlines-models.js';
import { shell, sweep } from '../../characters/models/sculpted-forms.js';

// A lengthwise loft. Each station describes [depth, half width, crown, underside].
// Use smooth curves between stations, including along the underside of a jaw.
// The two rigs face opposite directions, so rows always run from -Z to +Z.
function loft(parent, surface, stations, power, sides, steps) {
  const rows = [];
  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[Math.max(0, i - 1)],
      b = stations[i],
      c = stations[i + 1],
      d = stations[Math.min(stations.length - 1, i + 2)];
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const [z, w, top, bottom] = b.map((value, k) => {
        const delta = c[k] - value;
        const slope = (u, v) => (u * v <= 0 ? 0 : (2 * u * v) / (u + v));
        return (
          value +
          delta * t * t * (3 - 2 * t) +
          t * (1 - t) * ((1 - t) * slope(value - a[k], delta) - t * slope(delta, d[k] - c[k]))
        );
      });
      rows.push([z, w, (top - bottom) / 2, -(top + bottom) / 2]);
    }
  }
  const [z, w, top, bottom] = stations.at(-1);
  rows.push([z, w, (top - bottom) / 2, -(top + bottom) / 2]);
  const part = shell(parent, surface, [0, 0, 0], rows, power, sides);
  part.rotation.x = Math.PI / 2;
  return part;
}

export function infantryHead(sniper, detailed) {
  return (body, { tan, dark, steel, red }) => {
    const black = material('#080f14', { roughness: 0.24, metalness: 0.32 });
    const trim = tan.clone();
    trim.color.multiplyScalar(0.63);
    const shellRows = [
      [-0.512, 0, 2.06, 2.06],
      [-0.51, 0.049, 2.092, 2.031],
      [-0.486, 0.061, 2.122, 2.024],
      [-0.407, 0.067, 2.169, 2.031],
      [-0.304, 0.081, 2.237, 2.076],
      [-0.241, 0.104, 2.293, 2.126],
      [-0.177, 0.127, 2.354, 2.141],
      [-0.085, 0.137, 2.383, 2.128],
      [0.032, 0.131, 2.366, 2.134],
      [0.122, 0.099, 2.331, 2.167],
      [0.177, 0.054, 2.291, 2.215],
      [0.193, 0, 2.256, 2.256],
    ];
    loft(body, tan, shellRows, 0.71, detailed ? 32 : 16, detailed ? 4 : 2);
    rod(body, dark, [-0.125, 2.144, -0.052], [0.125, 2.144, -0.052], 0.063);
    for (const s of [-1, 1]) {
      // The lenses follow the narrowing sides of the shell, above the long lower bill.
      function inset(mat, x, y, z, w, h, depth) {
        const part = ellipsoid(body, mat, [w, h, depth], [s * x, y, z]);
        part.rotation.set(0.555, -s * 0.82, s * 0.08, 'YXZ');
      }
      inset(trim, 0.08, 2.239, -0.237, 0.046, 0.058, 0.024);
      inset(black, 0.087, 2.245, -0.245, 0.037, 0.047, 0.019);
      rod(body, tan, [s * 0.109, 2.144, -0.052], [s * 0.137, 2.144, -0.052], 0.055);
      if (!detailed) continue;
      rod(body, steel, [s * 0.137, 2.144, -0.052], [s * 0.143, 2.144, -0.052], 0.036);
      rod(body, dark, [s * 0.143, 2.144, -0.052], [s * 0.146, 2.144, -0.052], 0.014);
      rod(body, steel, [s * 0.052, 1.79, -0.047], [s * 0.082, 2.111, -0.076], 0.013);
      sweep(
        body,
        dark,
        [
          [s * 0.041, 1.81, 0.027],
          [s * 0.067, 1.914, 0.057],
          [s * 0.065, 2.055, 0.036],
          [s * 0.065, 2.17, 0.018],
        ],
        0.012,
        0.011
      );
      // Back casing seam, recessed vents and a separate lower lip.
      sweep(
        body,
        trim,
        [
          [s * 0.134, 2.212, -0.061],
          [s * 0.137, 2.275, -0.044],
          [s * 0.111, 2.345, -0.023],
          [s * 0.065, 2.372, -0.017],
          [0, 2.381, -0.015],
        ],
        0.003,
        0.003
      );
      for (let i = 0; i < 4; i++) {
        const x = 0.067 + i * 0.004;
        sweep(
          body,
          dark,
          [
            [s * (x - 0.003), 2.128 + i * 0.016, -0.427 + i * 0.025],
            [s * x, 2.101 + i * 0.012, -0.409 + i * 0.025],
            [s * (x - 0.002), 2.068 + i * 0.011, -0.4 + i * 0.025],
          ],
          0.0055,
          0.004
        );
      }
      sweep(
        body,
        trim,
        [
          [0, 2.048, -0.511],
          [s * 0.054, 2.05, -0.505],
          [s * 0.065, 2.059, -0.435],
          [s * 0.066, 2.066, -0.377],
          [s * 0.073, 2.098, -0.301],
        ],
        0.003,
        0.0045
      );
      rod(body, dark, [s * 0.132, 2.261, -0.094], [s * 0.14, 2.261, -0.094], 0.012);
      rod(body, trim, [s * 0.14, 2.261, -0.094], [s * 0.141, 2.261, -0.094], 0.008);
    }
    if (sniper) {
      rod(body, steel, [0.131, 2.286, -0.044], [0.131, 2.286, -0.208], 0.044);
      rod(body, dark, [0.131, 2.286, -0.202], [0.131, 2.286, -0.218], 0.051);
      rod(body, red, [0.131, 2.286, -0.218], [0.131, 2.286, -0.222], 0.034);
    }
  };
}

export function warbullFace(detailed) {
  return (head, { skin, shade, dark, eye, bone, flesh, carapace, glint }, { joint }) => {
    skin.color.set('#8e412f');
    shade.color.set('#602f29');
    bone.color.set('#e6cca1');
    eye.emissiveIntensity = 0.51;
    const steps = detailed ? 6 : 3,
      sides = detailed ? 56 : 28;
    const skull = loft(
      head,
      skin,
      [
        [-2.45, 0, 0.27, 0.27],
        [-1.7, 1.68, 1.64, -1.29],
        [-0.52, 2.16, 2.09, -1.58],
        [0.35, 2.19, 2.04, -1.48],
        [1, 2.03, 1.8, -1.19],
        [1.47, 1.69, 1.56, -0.83],
        [1.83, 1.43, 1.22, -0.566],
        [2.19, 1.316, 0.866, -0.51],
        [2.58, 1.357, 0.69, -0.59],
        [2.94, 1.206, 0.654, -0.65],
        [3.212, 0.858, 0.52, -0.662],
        [3.373, 0.45, 0.26, -0.516],
        [3.41, 0, -0.1, -0.1],
      ],
      0.84,
      sides,
      steps
    );
    // Shape the eye sockets and cheek folds directly in the skin.
    const { position: p } = skull.geometry.attributes;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = -p.getZ(i),
        z = p.getY(i);
      const hollow = Math.exp(-(((z - 1.59) / 0.48) ** 2 + ((y - 0.53) / 0.35) ** 2));
      const folds = Math.exp(-(((z - 1.1) / 0.78) ** 2 + ((y + 0.29) / 0.55) ** 2));
      p.setX(
        i,
        x * (1 - 0.162 * hollow + (detailed ? 0.036 * folds * Math.sin(20 * y + z * 11) : 0))
      );
      // Broad corrugations across the bridge taper into the brow.
      if (detailed && y > 0.55) {
        const bridge = Math.exp(-(((z - 1.99) / 0.64) ** 2 + (x / 1.02) ** 2));
        p.setZ(i, -y - bridge * (0.068 + 0.077 * Math.sin(17 * z - 3 * x * x)));
      }
    }
    skull.geometry.computeVertexNormals();
    const jaw = joint(head, [0, -0.76, 0.68]);
    const chin = (jaw.lowerJaw = joint(jaw, [0, 0, 0]));
    loft(
      chin,
      shade,
      [
        [-1, 0, 0, 0],
        [-0.18, 1.65, 0.19, -0.92],
        [0.97, 1.49, 0.061, -1.05],
        [1.82, 1.25, -0.09, -0.96],
        [2.36, 0.96, -0.16, -0.79],
        [2.56, 0.61, -0.214, -0.621],
        [2.65, 0, -0.32, -0.32],
      ],
      0.77,
      32,
      3
    );
    ellipsoid(chin, flesh, [1.35, 0.226, 1.421], [0, -0.115, 1.09]);
    ellipsoid(head, dark, [1.49, 0.535, 1.62], [0, -0.812, 1.49]);
    // Restore the fixed nasal horn independently of the two breakable side horns.
    const crown = joint(head, [0, 0, 0]);
    crown.name = 'Nasal horn';
    sweep(
      crown,
      carapace,
      [
        [0, 0.145, 2.59],
        [0, 0.489, 2.738],
        [0, 0.84, 2.935],
      ],
      0.686,
      0.466,
      9,
      24
    );
    sweep(
      crown,
      bone,
      [
        [0, 0.624, 2.826],
        [0, 1.12, 3.123],
        [0, 1.742, 3.387],
        [0, 2.362, 3.443],
        [0, 2.993, 3.295],
      ],
      0.53,
      0.002,
      detailed ? 48 : 20,
      24
    );
    for (const s of [-1, 1]) {
      function oval(mat, x, y, z, w, h, d, tilt, turn) {
        const part = ellipsoid(head, mat, [w, h, d], [s * x, y, z]);
        part.rotation.set(0, s * turn, s * tilt, 'YXZ');
      }
      oval(dark, 1.42, 0.49, 1.67, 0.489, 0.228, 0.196, 0.238, 0.762);
      oval(eye, 1.484, 0.483, 1.768, 0.191, 0.121, 0.111, 0.24, 0.762);
      oval(dark, 1.557, 0.488, 1.845, 0.045, 0.095, 0.031, 0.046, 0.762);
      oval(shade, 0.78, 0.062, 3.106, 0.429, 0.292, 0.17, 0.291, 0.526);
      oval(dark, 0.854, 0.094, 3.2, 0.267, 0.133, 0.1, 0.326, 0.526);
      sweep(
        head,
        shade,
        [
          [s * 0.65, 0.772, 2.146],
          [s * 1.122, 0.649, 1.979],
          [s * 1.596, 0.882, 1.593],
          [s * 2.032, 1.027, 0.775],
        ],
        0.195,
        0.323,
        18,
        12
      );
      sweep(
        head,
        shade,
        [
          [0, -0.554, 3.301],
          [s * 0.81, -0.533, 3.127],
          [s * 1.197, -0.399, 2.691],
          [s * 1.305, -0.403, 2.011],
          [s * 1.77, -0.79, 1.23],
        ],
        0.128,
        0.074,
        20,
        12
      );
      if (!detailed) continue;
      oval(glint, 1.548, 0.546, 1.854, 0.028, 0.024, 0.016, 0, 0.762);
      sweep(
        head,
        carapace,
        [
          [s * 1.034, 0.409, 1.964],
          [s * 1.363, 0.299, 1.843],
          [s * 1.7, 0.433, 1.577],
          [s * 1.806, 0.794, 1.26],
        ],
        0.061,
        0.026
      );
      for (let j = 0; j < 5; j++) {
        const x = 0.12 + j * 0.244 + (j % 2) * 0.025,
          z = 3.162 - 0.31 * x * x;
        sweep(
          head,
          bone,
          [
            [s * x, -0.499, z],
            [s * x, -0.72, z + 0.019],
            [s * (x - 0.028), -0.785 - 0.19 * (j === 3), z - 0.01],
          ],
          0.102,
          0.018
        );
        sweep(
          chin,
          bone,
          [
            [s * x, -0.29, z - 0.697],
            [s * x, -0.087, z - 0.648],
            [s * x, -0.045 + 0.223 * (j === 4), z - 0.61],
          ],
          0.089,
          0.012
        );
      }
    }
  };
}

// Build one continuous barrel around the original belt and leg landmarks.
// The high shoulder slopes back to the haunches and a shorter tail.
export function warbullTrunk(body, { skin, shade, carapace }) {
  loft(
    body,
    skin,
    [
      [-6.69, 0, 3.99, 3.99],
      [-6.1, 1.33, 5.08, 2.81],
      [-5.19, 2.12, 5.77, 2.47],
      [-3.58, 2.781, 6.269, 1.92],
      [-2.93, 2.853, 6.64, 1.53],
      [-1.41, 2.624, 6.423, 1.768],
      [0, 2.834, 6.728, 1.31],
      [1.47, 2.913, 7.307, 1.466],
      [2.43, 2.831, 7.117, 1.352],
      [3.23, 2.624, 6.635, 1.52],
      [4.16, 2.121, 6.249, 2.163],
      [5.32, 0, 4.32, 4.32],
    ],
    0.906,
    40,
    4
  );
  carapace.color.set('#482c29');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = 3.68 + 0.18 * i;
      sweep(
        body,
        shade,
        [
          [s * 1.84, 5.81, z],
          [s * 2.29, 4.71, z - 0.367],
          [s * 2.389, 3.54, z - 0.464],
          [s * 1.585, 2.509, z - 0.33],
        ],
        0.135,
        0.024,
        18,
        10
      );
    }
    for (let j = 0; j < 6; j++) {
      const z = 2.24 - j * 1.269,
        y = [6.49, 6.531, 6.116, 5.802, 5.704, 5.335][j];
      sweep(
        body,
        carapace,
        [
          [s * 1.281, y - 0.122, z],
          [s * 1.803, y + 0.105, z - 0.392],
          [s * 2.362, y + 0.25, z - 1],
        ],
        0.452,
        0.013,
        11,
        12
      );
    }
  }
  for (let j = 0; j < 8; j++) {
    const z = 2.229 - j * 1.027,
      y = [7.126, 7.16, 6.689, 6.453, 6.346, 6.429, 6.113, 5.7][j];
    const scute = ellipsoid(body, carapace, [1.12 - j * 0.065, 0.385, 0.83], [0, y - 0.071, z]);
    scute.rotation.x = 0.203;
    sweep(
      body,
      carapace,
      [
        [0, y, z],
        [0, y + 0.412, z - 0.53],
        [0, y + 0.88 - 0.065 * j, z - 1.42],
      ],
      0.423 - j * 0.018,
      0.008,
      10,
      12
    );
  }
}
