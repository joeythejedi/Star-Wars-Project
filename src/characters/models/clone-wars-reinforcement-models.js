import { clothMaterial } from './character-surfaces.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { cloneWarsById } from '../definitions/clone-wars-roster.js';
const ids = new Set([
  'quinlan',
  'gallia',
  'saesee',
  'wolffe',
  'echo',
  'krell',
  'hondo',
  'bossk',
  'tambor',
  'poggle',
]);
const oval = (parent, mat, size, pos) => {
  const part = mesh(new THREE.SphereGeometry(1, 16, 12), mat, parent, ...pos);
  part.scale.set(...size);
  return part;
};
const tube = (parent, mat, points, r) =>
  mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
      14,
      r,
      8,
      false
    ),
    mat,
    parent
  );
export function dressReinforcementHero(kind, head, body, arms, weapon, offhand) {
  if (!ids.has(kind)) return false;
  const c = cloneWarsById[kind],
    skin = material(c.skin),
    cloth = clothMaterial(c.cloth),
    dark = material('#20262a'),
    metal = material('#a0a9aa', { metalness: 0.65, roughness: 0.4 }),
    white = material('#d9dfdc');
  body.traverse((o) => {
    if (o.isMesh && o.material?.color) {
      const h = o.material.color.getHexString();
      if (h === '38312d') o.material = cloth;
      if (h === 'c3987c') o.material = skin;
      if (h === '3c6e9e') o.material = material(kind === 'wolffe' ? '#6e7880' : '#657f93');
    }
  });
  for (const part of [...head.children]) {
    part.traverse((o) => o.geometry?.dispose());
    head.remove(part);
  }
  const beast = kind === 'bossk' || kind === 'poggle' || kind === 'krell';
  oval(
    head,
    skin,
    [kind === 'krell' ? 0.33 : 0.235, kind === 'poggle' ? 0.38 : 0.31, beast ? 0.27 : 0.225],
    [0, 0, 0]
  );
  for (const side of [-1, 1])
    oval(
      head,
      material(kind === 'bossk' ? '#b44c29' : kind === 'poggle' ? '#bca052' : '#242521'),
      [kind === 'poggle' ? 0.075 : 0.045, 0.033, 0.025],
      [side * (kind === 'krell' ? 0.17 : 0.105), 0.055, -(beast ? 0.255 : 0.218)]
    );
  if (kind === 'quinlan') {
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.047;
      tube(
        head,
        dark,
        [
          [x, 0.23, 0.07],
          [x * 1.6, 0, 0.24],
          [x * 1.6, -0.4, 0.28],
          [x * 1.2, -0.66, 0.19],
        ],
        0.047
      );
    }
    box(head, material('#d6bd54'), [0.44, 0.065, 0.035], [0, 0.008, -0.237]);
    oval(head, skin, [0.05, 0.08, 0.04], [0, -0.035, -0.24]);
    for (const side of [-1, 1])
      box(arms[side === -1 ? 0 : 1], metal, [0.25, 0.25, 0.26], [0, -0.24, 0]);
  }
  if (kind === 'gallia') {
    oval(head, dark, [0.27, 0.22, 0.23], [0, 0.2, 0.05]);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI) / 3;
      const x = Math.cos(a) * 0.22,
        z = 0.08 + Math.sin(a) * 0.15;
      tube(
        head,
        material('#c6b5a0'),
        [
          [x, 0.22, z],
          [x * 1.4, -0.05, z + 0.06],
          [x * 1.3, -0.47, z + 0.03],
        ],
        0.056
      );
    }
    box(head, metal, [0.32, 0.035, 0.04], [0, 0.22, -0.2]);
  }
  if (kind === 'saesee') {
    for (const s of [-1, 1])
      tube(
        head,
        material('#ac987e'),
        [
          [s * 0.19, 0.14, 0.02],
          [s * 0.34, -0.04, 0.02],
          [s * 0.36, -0.38, -0.06],
          [s * 0.23, -0.54, -0.12],
        ],
        0.075
      );
    oval(head, skin, [0.15, 0.1, 0.08], [0, -0.22, -0.16]);
    for (const s of [-1, 1]) box(head, skin, [0.16, 0.03, 0.045], [s * 0.1, 0.11, -0.23]);
  }
  if (kind === 'wolffe' || kind === 'echo') {
    oval(head, dark, [0.22, 0.085, 0.21], [0, 0.235, 0.005]);
    box(
      head,
      material('#86634f'),
      [0.025, 0.14, 0.018],
      [kind === 'wolffe' ? 0.105 : -0.105, 0.07, -0.242]
    ).rotation.z = 0.28;
    if (kind === 'wolffe') {
      oval(head, white, [0.045, 0.035, 0.025], [0.105, 0.055, -0.246]);
      for (const s of [-1, 1])
        box(body, material('#677582'), [0.17, 0.25, 0.04], [s * 0.16, 1.69, -0.29]);
    } else {
      for (const s of [-1, 1]) {
        oval(head, metal, [0.07, 0.14, 0.08], [s * 0.23, -0.01, 0.03]);
        tube(
          head,
          metal,
          [
            [s * 0.23, 0.13, 0.04],
            [s * 0.28, 0.12, 0.2],
            [s * 0.16, 0.02, 0.27],
          ],
          0.032
        );
      }
      box(arms[0], metal, [0.16, 0.45, 0.16], [0, -0.38, 0]);
      mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.25, 10), dark, arms[0], 0, -0.69, 0);
      box(body, metal, [0.28, 0.24, 0.1], [0.02, 1.7, -0.3]);
    }
  }
  if (kind === 'krell') {
    oval(head, skin, [0.38, 0.22, 0.24], [0, -0.21, -0.08]);
    oval(head, material('#c49a6a'), [0.24, 0.12, 0.18], [0, -0.34, -0.14]);
    for (let i = 0; i < 4; i++)
      mesh(new THREE.ConeGeometry(0.055, 0.19, 7), skin, head, (i - 1.5) * 0.09, 0.35, 0.01);
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      body.add(arm);
      arm.position.set(s * 0.36, 1.42, 0.06);
      arm.userData.performanceLimb = s < 0 ? 0 : 1;
      tube(
        arm,
        cloth,
        [
          [0, 0, 0],
          [s * 0.27, -0.17, -0.02],
          [s * 0.32, -0.44, -0.19],
        ],
        0.12
      );
      oval(arm, skin, [0.13, 0.14, 0.12], [s * 0.32, -0.45, -0.2]);
    }
    for (const w of [weapon, offhand].filter(Boolean)) {
      const color = w === weapon ? '#68bfff' : '#8de690';
      w.traverse((o) => {
        if (o.isMesh && o.material?.emissiveIntensity > 1) {
          o.material = o.material.clone();
          o.material.emissive.set(color);
        }
      });
      mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 10), metal, w, 0, 0, 0.25).rotation.x =
        Math.PI / 2;
      const blade = mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 1.5, 10),
        material('#c4ffff', { emissive: color, emissiveIntensity: 3 }),
        w,
        0,
        0,
        1.05
      );
      blade.rotation.x = Math.PI / 2;
    }
    body.scale.set(1.13, 1.1, 1.13);
  }
  if (kind === 'hondo') {
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        oval(head, material('#aa8968'), [0.1, 0.035, 0.035], [s * 0.16, -0.02 - i * 0.055, -0.19]);
    oval(head, dark, [0.31, 0.1, 0.29], [0, 0.33, 0.02]);
    box(head, cloth, [0.51, 0.2, 0.17], [0, 0.35, 0.02]);
    for (const s of [-1, 1]) {
      oval(head, metal, [0.09, 0.07, 0.04], [s * 0.115, 0.21, -0.23]);
      oval(head, material('#56504b'), [0.065, 0.045, 0.045], [s * 0.115, 0.21, -0.26]);
    }
    box(body, material('#b79a67'), [0.04, 0.56, 0.04], [0, 1.53, -0.3]);
  }
  if (kind === 'bossk') {
    oval(head, skin, [0.22, 0.13, 0.22], [0, -0.11, -0.18]);
    oval(head, material('#455334'), [0.21, 0.045, 0.2], [0, -0.21, -0.18]);
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        oval(
          head,
          material('#a2a570'),
          [0.026, 0.035, 0.02],
          [s * (0.17 - i * 0.015), 0.15 - i * 0.07, -0.17]
        );
    mesh(new THREE.TorusGeometry(0.27, 0.07, 8, 20), white, body, 0, 2.03, 0).rotation.x =
      Math.PI / 2;
    for (const s of [-1, 1]) box(body, dark, [0.065, 0.54, 0.05], [s * 0.2, 1.61, -0.27]);
  }
  if (kind === 'tambor') {
    for (const part of [...head.children]) {
      part.traverse((o) => o.geometry?.dispose());
      head.remove(part);
    }
    mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.65, 16), metal, head, 0, 0.05, 0);
    for (const s of [-1, 1]) {
      oval(head, dark, [0.09, 0.085, 0.04], [s * 0.12, 0.13, -0.235]);
      oval(head, material('#67908c'), [0.06, 0.055, 0.025], [s * 0.12, 0.13, -0.27]);
    }
    for (let i = 0; i < 5; i++) box(head, dark, [0.2, 0.025, 0.05], [0, -0.04 - i * 0.04, -0.27]);
    mesh(
      new THREE.TorusGeometry(0.28, 0.065, 8, 20),
      material('#957f56'),
      head,
      0,
      -0.26,
      0
    ).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) oval(arms[s === -1 ? 0 : 1], metal, [0.25, 0.2, 0.25], [0, -0.02, 0]);
  }
  if (kind === 'poggle') {
    oval(head, skin, [0.12, 0.15, 0.18], [0, -0.16, -0.18]);
    for (const s of [-1, 1]) {
      tube(
        head,
        skin,
        [
          [s * 0.08, -0.18, -0.24],
          [s * 0.16, -0.3, -0.35],
          [s * 0.05, -0.39, -0.39],
        ],
        0.028
      );
      tube(
        head,
        skin,
        [
          [s * 0.15, 0.25, 0.02],
          [s * 0.24, 0.4, 0.08],
          [s * 0.3, 0.45, 0.13],
        ],
        0.035
      );
    }
    const wing = material('#c6b788', {
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      body.add(pivot);
      pivot.position.set(s * 0.4, 1.61, 0.33);
      pivot.rotation.z = s * 0.25;
      pivot.userData.performanceWing = s;
      const w = oval(pivot, wing, [0.38, 0.83, 0.025], [0, 0, 0]);
      w.userData.noCombatCollision = true;
      for (let i = 0; i < 3; i++)
        tube(
          pivot,
          material('#7e7055'),
          [
            [-s * 0.3, -0.56, -0.03],
            [s * (-0.05 + i * 0.08), 0.19, 0.02],
            [s * 0.08, 0.74 - i * 0.17, 0.01],
          ],
          0.012
        );
    }
    box(body, material('#a08446'), [0.39, 0.17, 0.06], [0, 1.93, -0.26]);
    oval(
      weapon,
      material('#c4d999', { emissive: '#9ab468', emissiveIntensity: 0.6 }),
      [0.11, 0.11, 0.2],
      [0, 0.04, -0.5]
    );
  }
  if (kind === 'wolffe' || kind === 'bossk') {
    box(weapon, dark, [0.12, 0.17, 0.96], [0, 0.04, -0.45]);
    mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 8), metal, weapon, 0, 0.04, -1).rotation.x =
      Math.PI / 2;
    if (kind === 'bossk') box(weapon, metal, [0.08, 0.08, 0.36], [0, 0.18, -0.5]);
    const flash = weapon.getObjectByName('muzzle-flash');
    if (flash) flash.position.z = -1.33;
  }
  body.userData.cloneWarsCharacter = kind;
  return true;
}
