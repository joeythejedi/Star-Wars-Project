import { THREE, material, mesh, box } from './frontlines-primitives.js';

export function ellipsoid(parent, surface, size, position, segments = 16) {
  const part = mesh(new THREE.SphereGeometry(1, segments, 12), surface, parent, ...position);
  part.scale.set(...size);
  return part;
}
export function rod(parent, surface, start, end, radius = 0.04, endRadius = radius) {
  const a = new THREE.Vector3(...start),
    b = new THREE.Vector3(...end),
    delta = b.clone().sub(a);
  const part = mesh(
    new THREE.CylinderGeometry(endRadius, radius, delta.length(), 10),
    surface,
    parent
  );
  part.position.copy(a.add(b).multiplyScalar(0.5));
  part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  return part;
}
export function panel(parent, surface, outline, depth, position) {
  const shape = new THREE.Shape();
  outline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.018,
    bevelSegments: 2,
    steps: 1,
  });
  return mesh(geometry, surface, parent, ...position);
}
export function wornMaterial(color, metalness = 0, cloth = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = '#d2d2d2';
  context.fillRect(0, 0, 128, 128);
  let seed = 973;
  for (let i = 0; i < 1600; i++) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % 128;
    seed = (seed * 16807) % 2147483647;
    const y = seed % 128;
    context.fillStyle = i % 3 ? '#ffffff12' : '#00000018';
    context.fillRect(x, y, cloth ? 1 : 1 + (i % 5), 1);
  }
  if (cloth) {
    context.strokeStyle = '#00000012';
    for (let x = 0; x < 128; x += 3) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, 128);
      context.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return material(color, {
    map: texture,
    bumpMap: texture,
    bumpScale: cloth ? 0.018 : 0.009,
    metalness,
    roughness: cloth ? 0.95 : 0.46,
  });
}
export function buildHero(kind, scene) {
  const root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  scene.add(root);
  const rex = kind === 'rex';
  const white = wornMaterial('#e3e6df', 0.23),
    blue = wornMaterial('#3c6e9e', 0.18),
    black = wornMaterial('#1c2127', 0.1),
    cloth = wornMaterial('#38312d', 0, true),
    leather = wornMaterial('#352a25', 0.05, true),
    skin = material('#c3987c', { roughness: 0.8 });
  const surface = rex ? white : cloth;
  // Rounded torso with separate armour/robe layers, instead of a rectangular body.
  const chest = mesh(
    new THREE.CylinderGeometry(0.37, 0.27, 0.68, 12),
    rex ? black : cloth,
    body,
    0,
    1.58,
    0
  );
  chest.scale.z = 0.65;
  ellipsoid(body, black, [0.29, 0.17, 0.19], [0, 1.13, 0]);
  const neck = mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.18, 12),
    rex ? black : skin,
    body,
    0,
    2.0,
    0
  );
  const head = new THREE.Group();
  head.position.set(0, 2.23, 0);
  body.add(head);
  if (rex) {
    ellipsoid(head, white, [0.285, 0.315, 0.265], [0, 0.025, 0], 24);
    panel(
      head,
      white,
      [
        [-0.27, 0.12],
        [-0.23, -0.25],
        [0, -0.31],
        [0.23, -0.25],
        [0.27, 0.12],
      ],
      0.08,
      [0, 0, -0.24]
    );
    // Phase-II brow, T visor, cheek vents and blue Captain Rex markings.
    panel(
      head,
      black,
      [
        [-0.25, 0.08],
        [-0.23, -0.005],
        [-0.065, -0.035],
        [-0.045, -0.22],
        [0.045, -0.22],
        [0.065, -0.035],
        [0.23, -0.005],
        [0.25, 0.08],
      ],
      0.012,
      [0, 0, -0.335]
    );
    for (const side of [-1, 1]) {
      const cheek = panel(
        head,
        white,
        [
          [0, 0.03],
          [0.14, -0.01],
          [0.13, -0.17],
          [0, -0.23],
        ],
        0.025,
        [side * 0.095, -0.06, -0.32]
      );
      cheek.rotation.y = side * -0.2;
      for (let i = 0; i < 3; i++)
        box(head, black, [0.035, 0.014, 0.015], [side * (0.16 + i * 0.025), -0.16, -0.35]);
      ellipsoid(head, white, [0.075, 0.13, 0.1], [side * 0.26, -0.08, -0.02]);
      panel(
        head,
        blue,
        [
          [-0.045, 0],
          [0, 0.1],
          [0.04, 0.02],
          [0.02, -0.04],
        ],
        0.01,
        [side * 0.13, 0.15, -0.25]
      );
    }
    box(head, blue, [0.075, 0.51, 0.02], [0, 0.04, -0.276]);
    ellipsoid(head, blue, [0.05, 0.3, 0.26], [0, 0.07, 0.03]);
    rod(head, black, [0.31, -0.01, 0.02], [0.31, 0.48, 0.02], 0.025);
    box(head, black, [0.12, 0.06, 0.1], [0.27, 0.49, -0.02]);
    panel(
      body,
      white,
      [
        [-0.35, 0.28],
        [-0.3, -0.15],
        [-0.09, -0.26],
        [0.09, -0.26],
        [0.3, -0.15],
        [0.35, 0.28],
      ],
      0.1,
      [0, 1.64, -0.23]
    );
    box(body, blue, [0.61, 0.1, 0.025], [0, 1.7, -0.35]);
    for (const side of [-1, 1])
      ellipsoid(body, white, [0.15, 0.2, 0.08], [side * 0.16, 1.25, -0.2]);
    box(body, white, [0.48, 0.49, 0.13], [0, 1.6, 0.22]);
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++)
        box(body, black, [0.13, 0.028, 0.02], [side * 0.14, 1.48 + i * 0.08, 0.3]);
    for (const side of [-1, 1]) {
      const kama = panel(
        body,
        black,
        [
          [-0.15, 0.1],
          [-0.22, -0.48],
          [0.15, -0.46],
          [0.15, 0.1],
        ],
        0.025,
        [side * 0.26, 1.02, 0.08]
      );
      kama.rotation.y = side * 0.35;
    }
  } else {
    ellipsoid(head, skin, [0.23, 0.3, 0.23], [0, 0, 0], 24);
    ellipsoid(head, skin, [0.185, 0.15, 0.19], [0, -0.16, -0.035]);
    ellipsoid(head, skin, [0.045, 0.085, 0.07], [0, -0.02, -0.224]);
    for (const side of [-1, 1]) {
      ellipsoid(head, skin, [0.045, 0.075, 0.045], [side * 0.23, -0.025, 0]);
      ellipsoid(head, material('#ece5d7'), [0.06, 0.022, 0.018], [side * 0.086, 0.035, -0.22]);
      ellipsoid(head, material('#5e7e8b'), [0.018, 0.02, 0.012], [side * 0.086, 0.035, -0.236]);
      rod(head, leather, [side * 0.035, 0.085, -0.22], [side * 0.14, 0.09, -0.19], 0.018);
    }
    rod(head, material('#8c6154'), [-0.06, -0.14, -0.205], [0.06, -0.14, -0.205], 0.009);
    rod(head, material('#c0a28d'), [0.11, 0.13, -0.211], [0.09, -0.01, -0.235], 0.006);
    const hair = wornMaterial('#493428', 0, true);
    ellipsoid(head, hair, [0.25, 0.19, 0.245], [0, 0.19, 0.035]);
    for (let i = 0; i < 13; i++) {
      const angle = (i / 13) * Math.PI * 2;
      const lock = ellipsoid(
        head,
        hair,
        [0.07, 0.15, 0.075],
        [Math.sin(angle) * 0.19, 0.08 + Math.cos(angle) * 0.04, Math.cos(angle) * 0.18 + 0.04]
      );
      lock.rotation.z = Math.sin(angle) * 0.35;
    }
    for (const side of [-1, 1]) {
      const tabard = panel(
        body,
        leather,
        [
          [-0.1, 0.4],
          [-0.13, -0.73],
          [0.13, -0.73],
          [0.11, 0.4],
        ],
        0.025,
        [side * 0.18, 1.52, -0.235]
      );
      tabard.rotation.z = side * -0.11;
    }
    const skirt = mesh(
      new THREE.CylinderGeometry(0.27, 0.39, 0.68, 14, 1, true),
      cloth,
      body,
      0,
      0.9,
      0
    );
    skirt.scale.z = 0.72;
    for (let i = 0; i < 8; i++)
      rod(body, leather, [(i - 3.5) * 0.08, 1.1, 0.19], [(i - 3.5) * 0.1, 0.56, 0.25], 0.008);
  }
  const belt = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 16), leather, body, 0, 1.13, 0);
  belt.scale.z = 0.75;
  box(body, material('#9d9b94', { metalness: 0.7 }), [0.13, 0.09, 0.035], [0, 1.14, -0.25]);
  for (const side of [-1, 1])
    for (let i = 0; i < 2; i++)
      box(body, rex ? white : leather, [0.1, 0.13, 0.08], [side * (0.14 + i * 0.11), 1.12, -0.21]);
  const legs = [],
    arms = [],
    knees = [],
    elbows = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.18, 1.02, 0);
    body.add(leg);
    legs.push(leg);
    const thigh = mesh(
      new THREE.CapsuleGeometry(rex ? 0.115 : 0.13, 0.25, 5, 12),
      rex ? white : leather,
      leg,
      0,
      -0.2,
      0
    );
    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    leg.add(knee);
    knees.push(knee);
    ellipsoid(knee, rex ? white : leather, [0.12, 0.12, 0.09], [0, 0, -0.07]);
    mesh(new THREE.CapsuleGeometry(0.1, 0.24, 5, 12), rex ? white : black, knee, 0, -0.2, 0);
    ellipsoid(knee, black, [0.12, 0.09, 0.23], [0, -0.47, -0.09]);
    if (rex) box(knee, blue, [0.07, 0.22, 0.02], [0, -0.19, -0.105]);
    const arm = new THREE.Group();
    arm.position.set(side * 0.39, 1.84, 0);
    body.add(arm);
    arms.push(arm);
    ellipsoid(arm, surface, [0.145, 0.16, 0.15], [side * 0.04, -0.04, 0]);
    mesh(new THREE.CapsuleGeometry(0.095, 0.2, 4, 12), surface, arm, 0, -0.22, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.39, 0);
    arm.add(elbow);
    elbows.push(elbow);
    ellipsoid(elbow, black, [0.09, 0.08, 0.1], [0, 0, 0]);
    mesh(new THREE.CapsuleGeometry(0.095, 0.19, 4, 12), rex ? white : leather, elbow, 0, -0.15, 0);
    ellipsoid(elbow, rex || side === 1 ? black : skin, [0.085, 0.1, 0.09], [0, -0.36, -0.01]);
    if (rex) {
      ellipsoid(arm, blue, [0.17, 0.1, 0.185], [side * 0.04, -0.01, 0]);
      box(elbow, blue, [0.11, 0.12, 0.02], [0, -0.16, -0.105]);
    }
  }
  const weapon = new THREE.Group();
  arms[1].add(weapon);
  weapon.position.set(0, -0.74, -0.06);
  let blade;
  const silver = material('#959c9f', { metalness: 0.85, roughness: 0.25 });
  if (!rex) {
    rod(weapon, silver, [0, 0, 0.13], [0, 0, -0.2], 0.045);
    for (let i = 0; i < 5; i++)
      rod(weapon, black, [-0.028, 0, 0.08 - i * 0.04], [-0.028, 0, 0.06 - i * 0.04], 0.022);
    rod(weapon, silver, [0, 0, -0.2], [0, 0, -0.28], 0.065);
    blade = rod(
      weapon,
      material('#d4f5ff', { emissive: '#63c6ff', emissiveIntensity: 4 }),
      [0, 0, -0.28],
      [0, 0, -2.05],
      0.025
    );
    const halo = rod(
      weapon,
      new THREE.MeshBasicMaterial({
        color: '#43baff',
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
      [0, 0, -0.28],
      [0, 0, -2.05],
      0.065
    );
    halo.castShadow = false;
    weapon.add(new THREE.PointLight('#56bdff', 1.5, 3));
  } else {
    box(weapon, black, [0.12, 0.15, 0.38], [0, 0.02, -0.12]);
    rod(weapon, silver, [0, 0.04, -0.26], [0, 0.04, -0.57], 0.035);
    box(weapon, black, [0.1, 0.16, 0.12], [0, -0.1, 0.01]);
    box(weapon, black, [0.06, 0.05, 0.18], [0, 0.12, -0.12]);
    // Rex's second DC-17 stays holstered until a dedicated dual-wield stance exists.
    box(body, black, [0.12, 0.3, 0.13], [-0.31, 0.9, 0.01]);
  }
  consolidateRig(body);
  addContactShadow(root);
  return {
    root,
    body,
    arms,
    legs,
    knees,
    elbows,
    weapon,
    kind,
    blade,
    phase: 0,
    hp: 100,
    cooldown: 0,
    stun: 0,
    dead: false,
  };
}

// Merge rigid details by material within each joint, retaining the articulated hierarchy.
export function consolidateRig(parent) {
  for (const child of [...parent.children]) if (child.isGroup) consolidateRig(child);
  const buckets = new Map();
  for (const child of parent.children)
    if (
      child.isMesh &&
      !child.userData.dynamic &&
      !child.material.isShaderMaterial &&
      !child.material.transparent
    ) {
      const list = buckets.get(child.material) || [];
      list.push(child);
      buckets.set(child.material, list);
    }
  for (const [surface, parts] of buckets) {
    if (parts.length < 2) continue;
    const positions = [],
      normals = [],
      uvs = [];
    for (const part of parts) {
      part.updateMatrix();
      const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
      g.applyMatrix4(part.matrix);
      positions.push(...g.attributes.position.array);
      normals.push(...g.attributes.normal.array);
      uvs.push(...g.attributes.uv.array);
      g.dispose();
      parent.remove(part);
      part.geometry.dispose();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.computeBoundingSphere();
    mesh(geometry, surface, parent);
  }
}

export function addContactShadow(root, radius = 0.55) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d'),
    gradient = context.createRadialGradient(32, 32, 4, 32, 32, 31);
  gradient.addColorStop(0, 'rgba(0,0,0,.5)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const shadow = mesh(
    new THREE.PlaneGeometry(radius * 3, radius * 3),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    }),
    root,
    0,
    0.025,
    0
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.castShadow = shadow.receiveShadow = false;
  shadow.userData.noCombatCollision = true;
  root.userData.contactShadow = shadow;
}
