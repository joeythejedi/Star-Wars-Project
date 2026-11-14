import { THREE } from '../../world/frontlines-primitives.js';
import { consolidateRig } from '../../characters/frontlines-models.js';
import { spaceCraft, capitalBlueprint } from './space-content.js';
function kit(side) {
  const root = new THREE.Group(),
    hull = new THREE.MeshStandardMaterial({
      color: side === 'light' ? '#c7c9bf' : '#8a9596',
      metalness: 0.5,
      roughness: 0.6,
    }),
    trim = new THREE.MeshStandardMaterial({
      color: side === 'light' ? '#923f37' : '#424f79',
      metalness: 0.4,
      roughness: 0.65,
    }),
    dark = new THREE.MeshStandardMaterial({ color: '#263a48', roughness: 0.4, metalness: 0.6 }),
    light = new THREE.MeshBasicMaterial({ color: '#91e3ff', toneMapped: false });
  const part = (g, m, x = 0, y = 0, z = 0, parent = root) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const box = (size, pos, m = hull, parent = root) =>
    part(new THREE.BoxGeometry(...size), m, ...pos, parent);
  const pod = (x, y, z, r = 0.5, length = 3, m = hull, parent = root) => {
    const p = part(new THREE.CylinderGeometry(r, r * 0.9, length, 12), m, x, y, z, parent);
    p.rotation.x = Math.PI / 2;
    return p;
  };
  const ball = (pos, scale, m = dark, parent = root) => {
    const p = part(new THREE.SphereGeometry(1, 16, 10), m, ...pos, parent);
    p.scale.set(...scale);
    return p;
  };
  const wing = (outline, height = 0.2, m = hull, pos = [0, 0, 0]) => {
    const shape = new THREE.Shape();
    outline.forEach(([x, z], i) => (i ? shape.lineTo(x, z) : shape.moveTo(x, z)));
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    return part(g, m, ...pos);
  };
  const engine = (x, y, z, r = 0.4) => {
    const p = part(new THREE.ConeGeometry(r, 2, 10), light, x, y, z);
    p.rotation.x = Math.PI / 2;
    p.name = 'EngineGlow';
    p.userData.dynamic = true;
    return p;
  };
  return { root, hull, trim, dark, light, part, box, pod, ball, wing, engine };
}
export function buildExpandedFighter(side, kind) {
  const k = kit(side),
    { root, hull, trim, dark, light, part, box, pod, ball, wing, engine } = k;
  if (kind === 'delta7') {
    wing(
      [
        [-4, 2.3],
        [0, -4],
        [4, 2.3],
        [0, 1.4],
      ],
      0.25
    );
    wing(
      [
        [-0.5, 1.9],
        [0, -3.7],
        [0.5, 1.9],
      ],
      0.08,
      trim,
      [0, 0.06, 0]
    );
    ball([0, 0.4, -0.1], [0.55, 0.45, 1.3]);
    pod(0, 0, 1.3, 0.6, 2);
    engine(0, 0, 2.8, 0.5);
    pod(1.1, 0.4, 0.2, 0.22, 0.6, light);
    box([0.12, 1, 1.3], [0, 0.6, 1.3], trim);
  } else if (kind === 'eta2') {
    ball([0, 0.3, 0], [0.85, 0.65, 0.95]);
    pod(-1.1, 0, -0.6, 0.4, 3.4);
    pod(1.1, 0, -0.6, 0.4, 3.4);
    for (const sign of [-1, 1]) {
      wing(
        [
          [sign * 1, -2],
          [sign * 3.6, -1.4],
          [sign * 3.6, 1.2],
          [sign * 1, 1],
        ],
        0.2
      );
      for (const up of [-1, 1]) {
        const flap = box([1.4, 0.12, 1.7], [sign * 2.7, up * 0.55, 0.2], trim);
        flap.rotation.z = sign * up * 0.55;
      }
      engine(sign * 1.1, 0, 2.1, 0.35);
    }
    part(new THREE.TorusGeometry(0.76, 0.06, 5, 16), trim, 0, 0.35, -0.65).rotation.x = Math.PI / 2;
  } else if (kind === 'ywing') {
    pod(0, 0, -1.5, 0.65, 3.5);
    ball([0, 0.45, -2.4], [0.58, 0.42, 0.85]);
    box([5.6, 0.25, 1.2], [0, 0, 0.5]);
    for (const sign of [-1, 1]) {
      pod(sign * 2.5, 0, 0.5, 0.65, 6.2);
      part(new THREE.TorusGeometry(0.56, 0.12, 6, 12), trim, sign * 2.5, 0, -2.6);
      for (const x of [-0.35, 0.35]) box([0.12, 0.15, 3.2], [sign * 2.5 + x, 0.4, 1.9], dark);
      engine(sign * 2.5, 0, 4.6, 0.5);
    }
    pod(0, 0.65, -0.5, 0.25, 0.65, light);
  } else if (kind === 'vulture' || kind === 'hyena') {
    const heavy = kind === 'hyena';
    ball([0, 0.15, -0.4], [heavy ? 1.2 : 0.65, 0.55, 1.3], trim);
    if (heavy) {
      ball([0.65, 0.6, -0.8], [0.48, 0.45, 0.65]);
      ball([-0.65, 0.6, -0.8], [0.48, 0.45, 0.65]);
    }
    for (const sign of [-1, 1]) {
      const x = sign * 2.5;
      box([2.7, 0.25, 1.1], [sign * 1.5, 0, 0.3]);
      wing(
        [
          [x - sign * 0.5, -3],
          [x + sign * 0.55, -2],
          [x + sign * 0.8, 1.8],
          [x - sign * 0.4, 2.8],
        ],
        0.26,
        trim
      );
      const blade = box([0.2, 1.8, 3.3], [x, 0.65, -0.25], hull);
      blade.rotation.z = sign * 0.22;
      pod(x, 0, 1, 0.35, 2);
      engine(x, 0, 2.8, 0.35);
      if (heavy)
        for (let i = 0; i < 3; i++) pod(sign * (0.8 + i * 0.55), -0.6, 0.6, 0.2, 1.6, dark);
    }
    ball([0, 0.3, -1.6], [0.55, 0.18, 0.15], light);
  } else if (kind === 'belbullab') {
    pod(0, 0, -0.3, 0.75, 4.3);
    ball([0, 0.6, -0.9], [0.6, 0.4, 1.3]);
    wing(
      [
        [-3.7, 2],
        [-3.2, -1.8],
        [-1, -0.5],
        [0, 1.5],
        [1, -0.5],
        [3.2, -1.8],
        [3.7, 2],
      ],
      0.28
    );
    for (const sign of [-1, 1]) {
      pod(sign * 2.7, 0, -0.1, 0.65, 5.8);
      part(new THREE.TorusGeometry(0.55, 0.13, 6, 12), trim, sign * 2.7, 0, -3);
      engine(sign * 2.7, 0, 3.8, 0.48);
      box([0.14, 1, 1.6], [sign * 1.4, 0.8, 1], trim);
    }
  }
  const muzzle = spaceCraft[kind].muzzle;
  for (const sign of [-1, 1]) {
    pod(sign * muzzle, 0, -2.2, 0.1, 2, dark);
    part(new THREE.CircleGeometry(0.11, 8), light, sign * muzzle, 0, -3.21).rotation.y = Math.PI;
  }
  root.name = 'SpaceCraft_' + kind;
  consolidateRig(root);
  return root;
}
export function buildExpandedCapital(side, kind) {
  const { root, hull, trim, dark, light, part, box, pod, ball, wing } = kit(side),
    bp = capitalBlueprint(kind);
  if (kind === 'lucrehulk') {
    const ring = part(new THREE.TorusGeometry(42, 8.5, 12, 64), hull);
    ring.rotation.x = Math.PI / 2;
    const inset = part(new THREE.TorusGeometry(42, 8.7, 6, 64), trim, 0, -2, 0);
    inset.rotation.x = Math.PI / 2;
    inset.scale.y = 0.45;
    ball([0, 0, 0], [13, 13, 13], hull);
    part(new THREE.CylinderGeometry(6, 7, 15, 16), hull, 0, 18, 0);
    box([18, 5, 14], [0, 25, 0], trim);
    for (const sign of [-1, 1]) box([29, 4, 8], [sign * 20, 0, 0], dark);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      box([2, 0.7, 2], [Math.cos(a) * 42, 8, Math.sin(a) * 42], light);
    }
  } else if (kind === 'venator') {
    wing(
      [
        [-30, 48],
        [-27, 18],
        [-5, -70],
        [5, -70],
        [27, 18],
        [30, 48],
      ],
      12,
      hull,
      [0, 6, 0]
    );
    wing(
      [
        [-3, 45],
        [-2, -62],
        [2, -62],
        [3, 45],
      ],
      0.3,
      trim,
      [0, 6.3, 0]
    );
    box([14, 10, 20], [0, 17, 24], hull);
    for (const sign of [-1, 1]) {
      box([8, 8, 12], [sign * 8, 21, 24], trim);
      for (let i = 0; i < 3; i++) {
        pod(sign * (6 + i * 4), 0, 51, 2.4, 8, dark);
        part(new THREE.CircleGeometry(2, 12), light, sign * (6 + i * 4), 0, 55.2);
      }
    }
  } else {
    pod(0, 0, 0, 14, 106);
    ball([0, 0, -47], [14, 10, 17], hull);
    box([14, 14, 24], [0, 15, -20]);
    box([21, 3, 12], [0, 23, -20], trim);
    for (const sign of [-1, 1]) {
      box([8, 5, 30], [sign * 19, 0, 38], trim);
      pod(sign * 8, 0, 55, 3, 9, dark);
      part(new THREE.CircleGeometry(2.5, 14), light, sign * 8, 0, 59.6);
      for (let i = 0; i < 12; i++) box([1, 0.5, 3], [sign * 14.2, 4, i * 7 - 38], light);
    }
  }
  const guns = [];
  bp.turrets.forEach(([x, y, z], i) => {
    const mount = new THREE.Group();
    mount.position.set(x, y, z + 180);
    root.add(mount);
    part(new THREE.CylinderGeometry(1.6, 2.2, 1.4, 10), hull, 0, 0, 0, mount);
    const pivot = new THREE.Group();
    pivot.position.y = 0.8;
    mount.add(pivot);
    for (const sign of [-1, 1]) {
      const barrel = pod(sign * 0.6, 0, -2, 0.3, 5, dark, pivot);
    }
    const charge = part(
      new THREE.SphereGeometry(0.6, 8, 6),
      new THREE.MeshBasicMaterial({ color: bp.heavy ? '#cfa0ff' : '#ffd783' }),
      0,
      0,
      -4.5,
      pivot
    );
    charge.userData.dynamic = true;
    guns.push({ mount, pivot, charge });
  });
  root.userData.guns = guns;
  root.name = 'Capital_' + kind;
  consolidateRig(root);
  root.position.z = -180;
  return root;
}
