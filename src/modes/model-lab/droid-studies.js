import { THREE, box, mesh, material } from '../../world/geometry/frontlines-primitives.js';
import { rod, wornMaterial } from '../../characters/models/frontlines-models.js';
import { plate, shell, sweep } from '../../characters/models/sculpted-forms.js';

// All fittings live on the original joints so that a running comparison can
// change skins without changing reach, weapon timing or the simulation.
export function dressDroid(rig) {
  const { body, kind, legs, knees, arms, weapon } = rig;
  const heavy = kind === 'heavy',
    sniper = kind === 'sniper';
  const plateMetal = wornMaterial(heavy ? '#82909d' : '#d4b18a', 0.53);
  const trim = wornMaterial(heavy ? '#4a5b67' : sniper ? '#6a6759' : '#9a7652', 0.57);
  const dark = material('#202932', { metalness: 0.63, roughness: 0.37 });
  const chrome = material('#bcc9ce', { metalness: 0.75, roughness: 0.26 });
  const optic = material('#ff9670', { emissive: '#ff3216', emissiveIntensity: 2.5 });
  const kit = { dark, chrome, trim, plateMetal, optic };
  if (heavy) {
    weapon.visible = false;
    reinforce(body, kit);
  } else recon(body, weapon, kit, sniper);
  for (const [i, s] of [-1, 1].entries()) {
    const leg = legs[i],
      knee = knees[i],
      arm = arms[i],
      k = heavy ? 1.53 : 1;
    // Open two-piece shin guards and knee pivots with a polished inner piston.
    rod(knee, trim, [-0.102 * k, 0, 0], [0.102 * k, 0, 0], 0.083 * k);
    rod(knee, dark, [-0.114 * k, 0, 0], [0.114 * k, 0, 0], 0.061 * k);
    rod(knee, chrome, [-0.122 * k, 0, 0], [0.122 * k, 0, 0], 0.026 * k);
    rod(leg, trim, [0, -0.086, 0], [0, -0.33, 0], 0.087 * k, 0.067 * k);
    rod(leg, chrome, [0.067 * k * s, -0.09, 0.03], [0.067 * k * s, -0.366, 0.03], 0.022 * k);
    rod(knee, dark, [0, -0.09, 0.042 * k], [0, -0.401, 0.05 * k], 0.046 * k);
    const guard = plate(
      knee,
      plateMetal,
      [0, -0.215, -0.063 * k],
      [
        [-0.075, 0.151],
        [0, 0.194],
        [0.075, 0.151],
        [0.047, -0.139],
        [0, -0.185],
        [-0.047, -0.139],
      ],
      0.056
    );
    guard.scale.x = k;
    box(knee, trim, [0.163 * k, 0.045, 0.375], [0, -0.505, -0.07]);
    box(knee, plateMetal, [0.156 * k, 0.059, 0.14], [0, -0.416, -0.153]).rotation.x = -0.235;
    rod(arm, dark, [0, -0.281, 0], [0, -0.335, 0], 0.079 * k);
    rod(arm, trim, [0, -0.381, 0], [0, -0.596, 0], 0.093 * k, 0.076 * k);
    rod(arm, chrome, [0.064 * k * s, -0.331, 0], [0.064 * k * s, -0.584, 0], 0.022 * k);
    if (heavy) {
      shell(
        arm,
        plateMetal,
        [0, 0, 0],
        [
          [-0.63, 0.128, 0.153],
          [-0.59, 0.181, 0.176],
          [-0.373, 0.203, 0.192],
          [-0.322, 0.143, 0.153],
        ],
        0.66
      );
      for (const z of [-0.071, 0.071]) {
        rod(arm, dark, [0, -0.47, z], [0, -0.848, z], 0.064);
        rod(arm, trim, [0, -0.777, z], [0, -0.836, z], 0.08);
        rod(arm, optic, [0, -0.85, z], [0, -0.852, z], 0.034);
      }
    } else {
      rod(arm, plateMetal, [-0.084, 0, 0], [0.084, 0, 0], 0.117);
      rod(arm, dark, [-0.088, 0, 0], [0.088, 0, 0], 0.083);
      rod(arm, trim, [-0.098, 0, 0], [0.098, 0, 0], 0.057);
      rod(arm, plateMetal, [0, -0.09, 0], [0, -0.246, 0], 0.076, 0.056);
      box(arm, dark, [0.089, 0.128, 0.115], [0, -0.676, 0]);
      for (let j = 0; j < 3; j++)
        box(arm, plateMetal, [0.07, 0.026, 0.092], [s * 0.021, -0.64 - j * 0.04, -0.053]);
    }
  }
}

function reinforce(body, { dark, chrome, trim, plateMetal, optic }) {
  shell(
    body,
    trim,
    [0, 1.538, 0],
    [
      [-0.397, 0.24, 0.216],
      [-0.315, 0.336, 0.269],
      [0.2, 0.519, 0.362],
      [0.38, 0.421, 0.258],
      [0.495, 0.201, 0.134],
    ],
    0.74,
    24
  );
  shell(
    body,
    dark,
    [0, 1.98, -0.148],
    [
      [-0.042, 0.212, 0.144],
      [0.067, 0.184, 0.135],
      [0.163, 0.093, 0.106],
      [0.17, 0, 0],
    ],
    0.765
  );
  rod(body, optic, [-0.058, 2.044, -0.279], [0.058, 2.044, -0.279], 0.011);
  for (const s of [-1, 1]) {
    const breast = plate(
      body,
      plateMetal,
      [s * 0.229, 1.623, -0.312],
      [
        [-0.203, 0.202],
        [0.042, 0.293],
        [0.193, 0.234],
        [0.232, 0.121],
        [0.142, -0.157],
        [-0.002, -0.255],
        [-0.182, -0.192],
      ].map(([x, y]) => [x * s, y]),
      0.057,
      0.018
    );
    breast.rotation.y = -s * 0.318;
    const inset = plate(
      body,
      trim,
      [s * 0.209, 1.477, -0.371],
      [
        [-0.144, 0.044],
        [0.153, 0.084],
        [0.064, -0.039],
        [-0.146, -0.037],
      ].map(([x, y]) => [x * s, y]),
      0.009
    );
    inset.rotation.y = -s * 0.318;
    shell(
      body,
      plateMetal,
      [s * 0.539, 1.83, 0],
      [
        [-0.127, 0.223, 0.28],
        [0.058, 0.257, 0.303],
        [0.186, 0.205, 0.24],
        [0.263, 0.115, 0.161],
        [0.277, 0, 0],
      ],
      0.84,
      24
    );
    shell(
      body,
      trim,
      [s * 0.539, 1.83, 0],
      [
        [-0.079, 0.243, 0.296],
        [-0.031, 0.259, 0.305],
      ],
      0.84,
      24
    );
    for (let i = 0; i < 3; i++)
      box(body, dark, [0.092, 0.014, 0.036], [s * 0.541, 1.838 + i * 0.029, -0.289]);
    sweep(
      body,
      dark,
      [
        [s * 0.137, 1.148, -0.105],
        [s * 0.32, 1.251, -0.175],
        [s * 0.402, 1.476, -0.134],
      ],
      0.04,
      0.053
    );
    for (let i = 0; i < 5; i++)
      box(body, chrome, [0.198, 0.022, 0.073], [s * 0.214, 1.482 + i * 0.06, 0.322]);
  }
  box(body, dark, [0.139, 0.072, 0.068], [-0.213, 1.771, -0.386]).rotation.y = 0.318;
  rod(body, optic, [-0.211, 1.77, -0.394], [-0.219, 1.77, -0.429], 0.026);
  for (let i = 0; i < 3; i++)
    box(body, trim, [0.313 + i * 0.035, 0.045, 0.122], [0, 1.116 + i * 0.069, -0.123]);
}

function recon(body, weapon, { dark, chrome, trim, plateMetal, optic }, sniper) {
  for (const s of [-1, 1]) {
    const cheek = plate(
      body,
      plateMetal,
      [s * 0.117, 2.198, -0.168],
      [
        [-0.19, 0.017],
        [-0.055, 0.1],
        [0.146, 0.073],
        [0.24, -0.026],
        [0.17, -0.084],
        [-0.125, -0.051],
      ],
      0.026
    );
    cheek.rotation.y = Math.PI / 2;
    for (let i = 0; i < 3; i++)
      box(body, dark, [0.028, 0.04, 0.014], [s * 0.133, 2.192, -0.032 - i * 0.047]).rotation.x =
        0.32;
    rod(body, dark, [s * 0.108, 2.191, 0.027], [s * 0.156, 2.191, 0.027], 0.061);
    rod(body, trim, [s * 0.152, 2.191, 0.027], [s * 0.167, 2.191, 0.027], 0.043);
    box(body, dark, [0.056, 0.048, 0.02], [s * 0.074, 2.203, -0.498]);
    box(body, chrome, [0.032, 0.012, 0.009], [s * 0.074, 2.21, -0.511]);
    rod(body, chrome, [s * 0.054, 1.789, -0.046], [s * 0.093, 2.086, -0.092], 0.019);
    const chest = plate(
      body,
      plateMetal,
      [s * 0.091, 1.547, -0.108],
      [
        [-0.075, 0.17],
        [0.105, 0.182],
        [0.09, 0.035],
        [0.042, -0.123],
        [-0.066, -0.174],
      ].map(([x, y]) => [s * x, y]),
      0.038
    );
    chest.rotation.y = -s * 0.3;
    rod(body, trim, [s * 0.121, 1.098, 0], [s * 0.175, 1.475, 0.027], 0.033);
    rod(body, dark, [s * 0.174, 1.367, 0.192], [s * 0.174, 1.806, 0.192], 0.051);
    sweep(
      body,
      dark,
      [
        [s * 0.148, 1.705, 0.306],
        [s * 0.309, 1.703, 0.209],
        [s * 0.331, 1.812, 0.004],
      ],
      0.016,
      0.019
    );
  }
  for (let j = 0; j < 3; j++)
    rod(body, trim, [0, 1.144 + j * 0.068, 0], [0, 1.19 + j * 0.068, 0], 0.124 + j * 0.013);
  box(body, dark, [0.274, 0.101, 0.033], [0, 1.615, 0.364]);
  for (let j = 0; j < 5; j++)
    box(body, chrome, [0.017, 0.066, 0.019], [-0.092 + 0.046 * j, 1.615, 0.382]);
  if (sniper) {
    const visor = mesh(
      new THREE.TorusGeometry(0.079, 0.015, 8, 24),
      trim,
      body,
      0.096,
      2.242,
      -0.534
    );
    visor.scale.y = 0.956;
    rod(body, dark, [0.096, 2.242, -0.329], [0.096, 2.242, -0.536], 0.072);
    rod(body, optic, [0.096, 2.242, -0.534], [0.096, 2.242, -0.55], 0.049);
    rod(body, trim, [0.19, 1.805, 0.274], [0.19, 2.648, 0.274], 0.031, 0.012);
    box(body, trim, [0.338, 0.094, 0.092], [0, 1.683, -0.137]);
    for (let j = 0; j < 4; j++)
      rod(weapon, trim, [0, 0.03, -0.867 - j * 0.051], [0, 0.03, -0.889 - j * 0.051], 0.058);
    rod(weapon, optic, [0, 0.15, -0.5], [0, 0.15, -0.504], 0.026);
  } else {
    box(body, trim, [0.148, 0.064, 0.033], [0, 1.61, -0.154]);
    box(body, optic, [0.052, 0.014, 0.012], [0.035, 1.61, -0.174]);
    rod(weapon, chrome, [0, 0.03, -0.403], [0, 0.03, -0.649], 0.041);
  }
}
