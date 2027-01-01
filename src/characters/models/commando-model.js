import { THREE, box, material } from '../../world/geometry/frontlines-primitives.js';
import { shell, plate, sweep } from './sculpted-forms.js';

function pivot(parent, x, y, z = 0) {
  const node = new THREE.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

function helmet(head, { ivory, blue, graphite, steel, signal, amber }, rod) {
  const glass = material('#071925', { metalness: 0.74, roughness: 0.13 });
  shell(
    head,
    graphite,
    [0, 0, 0],
    [
      [-0.19, 0.09, 0.11],
      [-0.17, 0.147, 0.17],
      [-0.03, 0.187, 0.196],
      [0.1, 0.19, 0.19],
      [0.14, 0.14, 0.16],
    ]
  );
  shell(
    head,
    glass,
    [0, 0, -0.019],
    [
      [-0.074, 0.16, 0.192],
      [-0.026, 0.197, 0.213, 0, 0.035],
      [0.084, 0.202, 0.219, 0, 0.032],
      [0.095, 0.18, 0.2],
    ],
    0.71,
    24
  );
  shell(
    head,
    blue,
    [0, 0, 0],
    [
      [0.047, 0.192, 0.216, -0.02, 0.036],
      [0.078, 0.215, 0.233, -0.02, 0.04],
      [0.083, 0.188, 0.191],
    ],
    0.72,
    24
  );
  shell(
    head,
    ivory,
    [0, 0, 0],
    [
      [0.08, 0.216, 0.237, -0.02, 0.039],
      [0.105, 0.212, 0.232, -0.018, 0.04],
      [0.153, 0.196, 0.199, 0, 0.014],
      [0.207, 0.149, 0.158],
      [0.227, 0.094, 0.109],
      [0.236, 0, 0],
    ],
    0.82,
    24
  );
  // A narrow illuminated arc inset beneath the brow.
  for (const s of [-1, 1]) {
    sweep(
      head,
      signal,
      [
        [s * 0.009, -0.008, -0.235],
        [s * 0.095, 0.002, -0.221],
        [s * 0.153, 0.024, -0.178],
        [s * 0.177, 0.027, -0.143],
      ],
      0.009,
      0.003,
      8,
      6
    );
    const cheek = plate(
      head,
      ivory,
      [s * 0.133, -0.104, -0.157],
      [
        [-0.065, 0.035],
        [0.032, 0.085],
        [0.074, 0.073],
        [0.069, -0.019],
        [-0.014, -0.087],
        [-0.066, -0.064],
      ].map(([x, y]) => [s * x, y]),
      0.038
    );
    cheek.rotation.y = -s * 0.78;
    for (const [x, r, m] of [
      [0.184, 0.09, graphite],
      [0.206, 0.075, ivory],
      [0.22, 0.052, blue],
      [0.226, 0.028, steel],
    ])
      rod(head, m, [s * x, -0.01, 0.001], [s * (x + 0.016), -0.01, 0.001], r);
    box(head, amber, [0.024, 0.048, 0.038], [s * 0.203, 0.076, 0.004]);
    rod(head, steel, [s * 0.063, -0.165, -0.22], [s * 0.124, -0.113, -0.199], 0.021);
  }
  plate(
    head,
    steel,
    [0, -0.127, -0.208],
    [
      [-0.075, -0.04],
      [-0.062, 0.048],
      [0, 0.078],
      [0.062, 0.048],
      [0.075, -0.04],
      [0.044, -0.071],
      [-0.044, -0.071],
    ],
    0.043
  );
  for (let i = 0; i < 4; i++)
    box(head, graphite, [0.08 + 0.008 * i, 0.012, 0.018], [0, -0.098 - i * 0.022, -0.239]);
  plate(
    head,
    blue,
    [0, 0.139, -0.232],
    [
      [-0.042, -0.016],
      [0, -0.046],
      [0.042, -0.016],
      [0.028, 0.007],
      [-0.028, 0.007],
    ],
    0.006,
    0.003
  ).rotation.x = -0.52;
  rod(head, graphite, [-0.209, 0.035, 0.043], [-0.216, 0.262, 0.083], 0.011, 0.006);
  box(head, amber, [0.02, 0.034, 0.019], [-0.216, 0.242, 0.08]);
  for (let i = 0; i < 3; i++)
    box(head, steel, [0.175, 0.015, 0.033], [0, -0.046 - i * 0.036, 0.188 - i * 0.009]);
}

function cuirass(body, { cloth, graphite, steel, ivory, blue, amber, signal }, rod) {
  shell(
    body,
    cloth,
    [0, 0, 0],
    [
      [0.9, 0.15, 0.125],
      [1, 0.271, 0.186],
      [1.31, 0.224, 0.169],
      [1.74, 0.33, 0.214],
      [1.88, 0.29, 0.153],
      [1.94, 0.114, 0.105],
    ]
  );
  rod(body, graphite, [0, 1.86, 0], [0, 2.12, 0], 0.147, 0.122);
  for (const h of [1.92, 1.96, 2]) rod(body, steel, [0, h, 0], [0, h + 0.016, 0], 0.15);
  for (let i = 0; i < 3; i++)
    shell(
      body,
      i === 2 ? steel : graphite,
      [0, 1.26 + i * 0.098, 0],
      [
        [0, 0.231, 0.194, 0, 0.042],
        [0.024, 0.244, 0.208, 0, 0.04],
        [0.103, 0.247, 0.201, 0, 0.033],
        [0.117, 0.238, 0.191, 0, 0.027],
      ],
      0.63
    );
  shell(
    body,
    ivory,
    [0, 1.53, 0],
    [
      [-0.044, 0.238, 0.2, 0, 0.044],
      [0.005, 0.279, 0.233, 0, 0.046],
      [0.211, 0.34, 0.244],
      [0.313, 0.32, 0.201],
      [0.36, 0.176, 0.15],
    ],
    0.69
  );
  for (const s of [-1, 1]) {
    const chest = plate(
      body,
      blue,
      [s * 0.139, 1.719, -0.232],
      [
        [-0.118, 0.097],
        [0.051, 0.108],
        [0.14, 0.061],
        [0.119, -0.055],
        [-0.11, -0.113],
      ].map(([x, y]) => [s * x, y]),
      0.042
    );
    chest.rotation.y = -s * 0.288;
    box(body, steel, [0.077, 0.048, 0.33], [s * 0.216, 1.878, 0.003]).rotation.z = -s * 0.26;
    box(body, amber, [0.052, 0.09, 0.03], [s * 0.218, 1.827, -0.181]).rotation.y = -s * 0.33;
  }
  // Three slanted service bars on the breast and a recessed abdominal guard.
  for (let i = 0; i < 3; i++) {
    const bar = box(
      body,
      i === 0 ? amber : ivory,
      [0.022, 0.079 - i * 0.009, 0.013],
      [0.105 + i * 0.042, 1.735, -0.278 + i * 0.012]
    );
    bar.rotation.order = 'YXZ';
    bar.rotation.set(0, -0.288, -0.425);
  }
  for (let i = 0; i < 3; i++) {
    const width = 0.116 + i * 0.016;
    plate(
      body,
      steel,
      [0, 1.256 + i * 0.082, -0.202],
      [
        [-width, 0.039],
        [width, 0.039],
        [width - 0.021, -0.006],
        [0, -0.033],
        [-width + 0.021, -0.006],
      ],
      0.012,
      0.004
    );
  }
  box(body, graphite, [0.115, 0.06, 0.022], [-0.133, 1.725, -0.274]).rotation.y = 0.288;
  for (let i = 0; i < 3; i++)
    box(
      body,
      signal,
      [0.019, 0.013, 0.012],
      [-0.095 - 0.03 * i, 1.73, -0.3 + i * 0.009]
    ).rotation.y = 0.288;
  shell(
    body,
    graphite,
    [0, 1.088, 0],
    [
      [0, 0.25, 0.189],
      [0.014, 0.287, 0.212],
      [0.127, 0.28, 0.212],
      [0.147, 0.23, 0.18],
    ],
    0.55
  );
  box(body, steel, [0.135, 0.097, 0.049], [0, 1.15, -0.215]);
  box(body, amber, [0.052, 0.024, 0.01], [0, 1.15, -0.244]);
  for (const s of [-1, 1]) {
    for (const [x, z, angle] of [
      [0.151, -0.192, 0.36],
      [0.264, -0.085, 1.23],
      [0.159, 0.179, 2.78],
    ]) {
      box(body, cloth, [0.121, 0.177, 0.085], [s * x, 1.094, z]).rotation.y = -s * angle;
      box(body, steel, [0.127, 0.055, 0.102], [s * x, 1.143, z]).rotation.y = -s * angle;
    }
  }
  // Raised radiator housing stays readable from the chase camera.
  plate(
    body,
    graphite,
    [0, 1.593, 0.278],
    [
      [-0.225, -0.191],
      [-0.225, 0.226],
      [-0.154, 0.294],
      [0.154, 0.294],
      [0.225, 0.226],
      [0.225, -0.191],
      [0.128, -0.282],
      [-0.128, -0.282],
    ],
    0.199,
    0.024
  );
  for (const s of [-1, 1]) {
    box(body, ivory, [0.085, 0.43, 0.178], [s * 0.201, 1.608, 0.359]);
    box(body, blue, [0.093, 0.101, 0.186], [s * 0.201, 1.687, 0.363]);
    rod(body, steel, [s * 0.202, 1.385, 0.359], [s * 0.202, 1.319, 0.359], 0.05, 0.038);
  }
  box(body, blue, [0.289, 0.12, 0.045], [0, 1.788, 0.4]);
  box(body, signal, [0.193, 0.015, 0.014], [0, 1.79, 0.426]);
  for (let i = 0; i < 6; i++)
    box(body, steel, [0.267, 0.021, 0.064], [0, 1.675 - 0.042 * i, 0.396]).rotation.x = 0.31;
  box(body, amber, [0.096, 0.034, 0.032], [0, 1.373, 0.403]);
}

export function buildCommando(body, { rod, wornMaterial }) {
  const paint = {
    ivory: wornMaterial('#eee9d8', 0.24),
    blue: wornMaterial('#3c6e9e', 0.25),
    cloth: wornMaterial('#232d36', 0, true),
    graphite: material('#18242d', { metalness: 0.45, roughness: 0.38 }),
    steel: wornMaterial('#63717b', 0.72),
    amber: wornMaterial('#ff922e', 0.23),
    signal: material('#bffaff', { emissive: '#1de8ff', emissiveIntensity: 2 }),
  };
  const { ivory, blue, cloth, graphite, steel, amber, signal } = paint;
  const head = pivot(body, 0, 2.138, -0.018),
    legs = [],
    knees = [],
    arms = [],
    elbows = [];
  helmet(head, paint, rod);
  cuirass(body, paint, rod);
  for (const s of [-1, 1]) {
    const arm = pivot(body, 0.394 * s, 1.843),
      elbow = pivot(arm, 0, -0.39);
    arms.push(arm);
    elbows.push(elbow);
    rod(arm, cloth, [0, 0.015, 0], [0, -0.419, 0], 0.12, 0.089);
    shell(
      arm,
      blue,
      [0, 0, 0],
      [
        [-0.127, 0.148, 0.178],
        [-0.105, 0.163, 0.183],
        [0.049, 0.155, 0.16],
        [0.129, 0.109, 0.117],
        [0.145, 0, 0],
      ],
      0.8
    );
    shell(
      arm,
      s < 0 ? amber : ivory,
      [0, 0, 0],
      [
        [-0.093, 0.165, 0.184],
        [-0.057, 0.164, 0.184],
      ],
      0.8
    );
    for (let i = 0; i < 2; i++)
      box(arm, ivory, [0.047, 0.011, 0.017], [0, 0.007 + i * 0.027, -0.171 + i * 0.006]);
    rod(arm, ivory, [0, -0.148, 0], [0, -0.301, 0], 0.112, 0.098);
    rod(arm, graphite, [0, -0.302, 0], [0, -0.325, 0], 0.101);
    rod(elbow, cloth, [0, 0.05, 0], [0, -0.375, 0], 0.091, 0.072);
    shell(
      elbow,
      ivory,
      [0, 0, 0],
      [
        [-0.294, 0.077, 0.08],
        [-0.269, 0.093, 0.096],
        [-0.089, 0.118, 0.124],
        [-0.036, 0.099, 0.113],
        [-0.03, 0.079, 0.085],
      ]
    );
    box(elbow, blue, [0.039, 0.168, 0.108], [s * 0.093, -0.164, 0]).rotation.z = -s * 0.135;
    rod(elbow, steel, [0, -0.281, 0], [0, -0.315, 0], 0.088);
    box(elbow, graphite, [0.137, 0.14, 0.152], [0, -0.379, -0.018]);
    for (let i = 0; i < 4; i++)
      box(elbow, cloth, [0.105, 0.032, 0.097], [-s * 0.022, -0.33 - i * 0.035, -0.082]);
    const leg = pivot(body, s * 0.161, 1.02),
      knee = pivot(leg, 0, -0.43);
    legs.push(leg);
    knees.push(knee);
    rod(leg, cloth, [0, 0.043, 0], [0, -0.469, 0], 0.144, 0.102);
    shell(
      leg,
      ivory,
      [0, 0, 0],
      [
        [-0.361, 0.108, 0.117],
        [-0.319, 0.129, 0.138],
        [-0.134, 0.15, 0.162],
        [-0.084, 0.128, 0.14],
      ]
    );
    shell(
      leg,
      graphite,
      [0, 0, 0],
      [
        [-0.223, 0.153, 0.166],
        [-0.169, 0.157, 0.17],
      ]
    );
    box(leg, s === 1 ? steel : blue, [0.059, 0.203, 0.135], [s * 0.151, -0.22, 0]);
    rod(knee, cloth, [0, 0.08, 0], [0, -0.532, 0], 0.107, 0.087);
    shell(
      knee,
      ivory,
      [0, 0, 0],
      [
        [-0.409, 0.094, 0.103],
        [-0.363, 0.109, 0.124],
        [-0.154, 0.124, 0.153, 0.015],
        [-0.077, 0.113, 0.133],
        [-0.06, 0.101, 0.107],
      ]
    );
    plate(
      knee,
      blue,
      [0, -0.022, -0.117],
      [
        [-0.095, 0.041],
        [-0.06, 0.094],
        [0.06, 0.094],
        [0.095, 0.041],
        [0.081, -0.064],
        [0, -0.112],
        [-0.081, -0.064],
      ],
      0.06
    );
    box(knee, steel, [0.034, 0.217, 0.022], [0, -0.239, -0.128]).rotation.x = -0.08;
    shell(
      knee,
      graphite,
      [0, -0.59, -0.07],
      [
        [0, 0, 0],
        [0, 0.109, 0.199],
        [0.051, 0.116, 0.202],
        [0.116, 0.11, 0.179],
        [0.174, 0.089, 0.113, 0.062],
        [0.205, 0.082, 0.094, 0.07],
      ],
      0.54
    );
    box(knee, steel, [0.207, 0.078, 0.142], [0, -0.508, -0.197]).rotation.x = -0.16;
  }
  const weapon = pivot(elbows[1], 0, -0.35, -0.06);
  box(weapon, graphite, [0.136, 0.148, 0.425], [0, 0.025, -0.143]);
  box(weapon, steel, [0.143, 0.071, 0.259], [0, 0.05, -0.13]);
  box(weapon, graphite, [0.102, 0.099, 0.21], [0, 0.035, 0.145]);
  box(weapon, graphite, [0.091, 0.057, 0.217], [0, 0.112, -0.12]);
  rod(weapon, steel, [0, 0.156, -0.034], [0, 0.156, -0.248], 0.046);
  rod(weapon, signal, [0, 0.156, -0.248], [0, 0.156, -0.251], 0.029);
  rod(weapon, steel, [0, 0.04, -0.326], [0, 0.04, -0.56], 0.043);
  rod(weapon, graphite, [0, 0.04, -0.508], [0, 0.04, -0.61], 0.057);
  for (let i = 0; i < 4; i++)
    rod(weapon, graphite, [0, 0.04, -0.36 - i * 0.036], [0, 0.04, -0.381 - i * 0.036], 0.059);
  return { head, legs, knees, arms, elbows, weapon, steel };
}
