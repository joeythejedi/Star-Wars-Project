import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
export const kaijuLandmarks = {
  atst: 'endor-generator-service-yard',
  gorog: 'suspended-prison-crane',
  rancor: 'keeper-palace-gallery',
  sarlacc: 'distant-sail-barge',
  wampa: 'glacial-cave-mouth',
  zillo: 'quarantine-refinery',
  krayt: 'buried-caravan-bones',
  acklay: 'fungal-overstory',
  reek: 'execution-gallery',
  nexu: 'wrecked-survey-camp',
  exogorth: 'asteroid-wreck',
  roggwart: 'dismantling-gantry',
  rathtar: 'containment-bulkhead',
  summa: 'storm-salvage-ring',
  gundark: 'broken-canyon-span',
  mythosaur: 'sunken-sanctuary-gate',
  oggdo: 'aqueduct-wheel',
  terentatek: 'buried-sith-vault',
  drexl: 'rookery-perches',
  colo: 'gungan-observatory-domes',
  fambaa: 'shield-caravan-carts',
  krykna: 'webbed-cathedral',
  mudhorn: 'geothermal-chimneys',
  gorax: 'canopy-walkways',
  klorslug: 'brood-fungal-vault',
  mynock: 'exposed-reactor-spindle',
  'geonosian-queen': 'royal-hive-gallery',
};
export function buildKaijuLandmark(beast, parent) {
  const root = new THREE.Group();
  root.name = kaijuLandmarks[beast.id];
  root.position.z = -(beast.radius + 25);
  root.position.y = 18;
  parent.add(root);
  const stone = material(new THREE.Color(beast.ground).lerp(new THREE.Color('#c7b494'), 0.2)),
    dark = material('#282c32'),
    steel = material('#52626b', { metalness: 0.65, roughness: 0.5 }),
    bone = material('#d7c9aa'),
    wood = material('#5f432c'),
    cloth = material('#b26e3c', { side: THREE.DoubleSide });
  const lamp = new THREE.MeshBasicMaterial({ color: '#edca87' }),
    glass = material('#7ec4c1', {
      transparent: true,
      opacity: 0.28,
      roughness: 0.2,
      metalness: 0.3,
    });
  // Raise background architecture above existing perimeter walls on a continuous foundation.
  box(root, stone, [48, 36, 18], [0, -18, -2]);
  const moving = [];
  const group = (name, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    root.add(g);
    return g;
  };
  const cube = (g, m, size, at) => box(g, m, size, at);
  const ball = (g, m, size, at) => {
    const b = mesh(new THREE.SphereGeometry(1, 14, 10), m, g, ...at);
    b.scale.set(...size);
    return b;
  };
  const beam = (g, m, a, b, r = 0.2) => {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b),
      delta = end.clone().sub(start);
    const object = mesh(new THREE.CylinderGeometry(r, r, delta.length(), 8), m, g);
    object.position.copy(start.add(end).multiplyScalar(0.5));
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    return object;
  };
  const rail = (g, y, width, z) => {
    for (let i = -width / 2; i <= width / 2; i += 2)
      beam(g, steel, [i, y, z], [i, y + 1.3, z], 0.06);
    beam(g, steel, [-width / 2, y + 1.3, z], [width / 2, y + 1.3, z], 0.07);
  };
  const arch = (g, m, r, y, z, tube = 0.7) =>
    mesh(new THREE.TorusGeometry(r, tube, 7, 32, Math.PI), m, g, 0, y, z);
  const glyph = (g, x, y, z) => {
    cube(g, lamp, [0.12, 2.2, 0.08], [x, y, z]);
    cube(g, lamp, [1, 0.12, 0.08], [x + 0.4, y + 0.6, z]);
    cube(g, lamp, [0.7, 0.12, 0.08], [x + 0.25, y - 0.5, z]);
  };
  const tower = (x, height, m = stone) => {
    const g = group('distant-tower', x);
    mesh(new THREE.CylinderGeometry(2.5, 3.7, height, 8), m, g, 0, height / 2, 0);
    mesh(new THREE.ConeGeometry(3.3, 3, 8), m, g, 0, height + 1.5, 0);
    for (let i = 0; i < 3; i++) cube(g, lamp, [0.5, 0.8, 0.08], [0, height * 0.4 + i * 2, 2.6]);
    return g;
  };
  const platform = (g, w = 30, d = 12) => cube(g, stone, [w, 8, d], [0, -4, 0]);
  const tree = (x, height = 25) => {
    const g = group('old-growth-trunk', x);
    beam(g, wood, [0, -5, 0], [1, height * 0.55, 0], 2.2);
    beam(g, wood, [1, height * 0.55, 0], [-3, height, 1], 1.4);
    for (const side of [-1, 1]) {
      beam(g, wood, [0, height * 0.55, 0], [side * 9, height * 0.78, 0], 0.8);
      ball(g, material('#52643a'), [8, 3.5, 6], [side * 6, height * 0.82, 0]);
      beam(g, wood, [0, 1, 0], [side * 8, -2, 4], 1);
    }
    return g;
  };
  const vault = (web = false) => {
    platform(root, 34, 14);
    for (const side of [-1, 1]) {
      cube(root, stone, [6, 18, 6], [side * 11, 9, 0]);
      glyph(root, side * 11, 10, 3.1);
    }
    arch(root, stone, 8, 7, 0, 1.2);
    cube(root, dark, [13, 13, 0.5], [0, 6.5, -0.3]);
    if (web)
      for (let i = 0; i < 11; i++) {
        const a = (i * Math.PI) / 5;
        beam(root, bone, [Math.sin(a) * 10, 8 + Math.cos(a) * 8, 3.3], [0, 8, 3.3], 0.035);
        if (i < 7) beam(root, bone, [-10, 4 + i * 1.7, 3.4], [10, 4 + i * 1.7, 3.4], 0.025);
      }
    else for (let i = 0; i < 4; i++) glyph(root, -3 + i * 2, 7, 0);
  };
  switch (beast.id) {
    case 'rancor':
      platform(root, 38, 14);
      for (const side of [-1, 1]) {
        cube(root, stone, [8, 18, 7], [side * 12, 9, 0]);
        tower(side * 18, 21);
        const banner = cube(root, cloth, [3, 8, 0.12], [side * 12, 10, 3.65]);
        moving.push({ object: banner, kind: 'banner', seed: side });
        glyph(root, side * 12, 10, 3.8);
      }
      arch(root, stone, 8, 6, 0, 1.3);
      cube(root, dark, [13, 13, 0.5], [0, 6.5, -1]);
      cube(root, steel, [29, 0.6, 4], [0, 11, 4]);
      rail(root, 11, 29, 6);
      for (let i = -2; i <= 2; i++) beam(root, steel, [i * 2.2, 0, 0], [i * 2.2, 11, 0], 0.12);
      break;
    case 'gorog':
    case 'roggwart': {
      platform(root, 38, 16);
      for (const side of [-1, 1]) {
        cube(root, steel, [2, 29, 3], [side * 13, 14.5, 0]);
        beam(root, steel, [side * 20, -8, -3], [side * 13, 12, 0], 0.65);
        tower(side * 21, 20, steel);
      }
      cube(root, steel, [32, 2, 4], [0, 29, 0]);
      rail(root, 29, 31, 2);
      const drum = group('crane-drum', 0, 25, 1);
      mesh(new THREE.CylinderGeometry(2.3, 2.3, 6, 12), steel, drum).rotation.z = Math.PI / 2;
      moving.push({ object: drum, kind: 'drum' });
      for (const side of [-1, 1]) {
        beam(root, steel, [side * 5, 28, 1], [side * 5, 10, 1], 0.09);
        cube(root, steel, [7, 4, 4], [side * 5, 8, 1]);
      }
      if (beast.id === 'roggwart')
        for (let i = 0; i < 5; i++) {
          const scrap = cube(root, i % 2 ? steel : dark, [4, 2, 5], [-12 + i * 6, 1, -5]);
          scrap.rotation.z = i % 2 ? 0.2 : -0.25;
        }
      break;
    }
    case 'sarlacc': {
      const barge = group('sail-barge', 0, 12, 0);
      ball(barge, wood, [15, 3.5, 5], [0, 0, 0]);
      cube(barge, wood, [24, 0.6, 8], [0, 2.7, 0]);
      rail(barge, 3, 24, 4);
      for (const side of [-1, 1]) {
        beam(barge, wood, [side * 6, 3, 0], [side * 6, 18, 0], 0.22);
        const sail = mesh(new THREE.PlaneGeometry(7, 11), cloth, barge, side * 6, 11.5, 0.2);
        sail.rotation.y = side * 0.2;
        moving.push({ object: sail, kind: 'banner', seed: side });
      }
      for (let i = -4; i <= 4; i++) cube(barge, lamp, [1, 0.5, 0.08], [i * 2, 0, 4.9]);
      moving.push({ object: barge, kind: 'float', base: 12 });
      break;
    }
    case 'wampa':
      platform(root, 34, 14);
      for (const side of [-1, 1]) {
        const ice = mesh(
          new THREE.ConeGeometry(5, 26, 5),
          material('#a4d8e3'),
          root,
          side * 11,
          9,
          0
        );
        ice.rotation.z = side * 0.16;
      }
      arch(root, material('#9ac9d6'), 8, 5, -1, 1.8);
      ball(root, dark, [6.5, 7, 1], [0, 6, -1]);
      const mast = group('weather-mast', 19);
      cube(mast, steel, [2, 1.5, 1.2], [0, 0.75, 1]);
      cube(mast, dark, [1.4, 0.7, 0.08], [0, 0.9, 1.65]);
      cube(mast, lamp, [0.2, 0.2, 0.1], [0.6, 0.9, 1.72]);
      beam(mast, steel, [0, 0, 0], [0, 13, 0], 0.18);
      for (let i = 0; i < 3; i++) beam(mast, steel, [-2, 10 + i, 0], [2, 10 + i, 0], 0.08);
      for (let i = 0; i < 5; i++)
        arch(root, bone, 1.8, 1, -2 + i * 1.8, 0.15).rotation.y = Math.PI / 2;
      break;
    case 'zillo':
    case 'mudhorn': {
      platform(root, 38, 16);
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 11,
          h = beast.id === 'zillo' ? 23 - i * 3 : 16 + i * 3;
        mesh(
          new THREE.CylinderGeometry(3, 3.6, h, 12),
          beast.id === 'zillo' ? steel : dark,
          root,
          x,
          h / 2,
          0
        );
        for (let j = 0; j < 3; j++)
          mesh(new THREE.TorusGeometry(3.2, 0.16, 6, 24), steel, root, x, 3 + j * 5, 0).rotation.x =
            Math.PI / 2;
        beam(root, steel, [x, h, 0], [x + 3, h, -3], 0.5);
        for (let j = 0; j < 3; j++) cube(root, lamp, [0.4, 0.8, 0.08], [x - 1 + j, 5, 3.55]);
      }
      cube(root, steel, [31, 0.6, 4], [0, 10, 3]);
      rail(root, 10, 31, 5);
      if (beast.id === 'mudhorn')
        for (let i = 0; i < 12; i++) {
          const steam = ball(
            root,
            material('#b6aaa0', { transparent: true, opacity: 0.15 }),
            [1.5, 2.5, 1.5],
            [((i % 3) - 1) * 11, 18 + i * 0.6, 0]
          );
          moving.push({ object: steam, kind: 'steam', seed: i, base: 16 });
        }
      break;
    }
    case 'krayt':
    case 'mythosaur':
      platform(root, 38, 16);
      for (let i = 0; i < 7; i++) {
        const rib = arch(root, bone, 8, 2, -8 + i * 2.5, 0.45);
        rib.rotation.y = Math.PI / 2;
      }
      beam(root, bone, [-9, 10, 0], [9, 10, 0], 0.65);
      ball(root, bone, [4, 2.7, 3.5], [14, 1.4, 1]);
      for (const side of [-1, 1]) ball(root, dark, [0.9, 0.7, 0.25], [14 + side * 1.3, 2, 4.2]);
      if (beast.id === 'mythosaur') {
        tower(-20, 22);
        tower(20, 22);
        arch(root, stone, 13, 7, -4, 0.9);
      } else
        for (let i = 0; i < 3; i++) {
          const cargo = cube(root, wood, [5, 3, 4], [-13 + i * 6, -0.3, 5]);
          cargo.rotation.z = i * 0.16;
        }
      break;
    case 'acklay':
    case 'klorslug':
      platform(root, 38, 16);
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 7,
          h = 14 + (i % 3) * 5;
        beam(root, material('#73527c'), [x, 0, 0], [x + 1, h, 0], 1.2);
        ball(
          root,
          material(beast.id === 'acklay' ? '#7295bd' : '#8c965d'),
          [5, 1.8, 4],
          [x + 1, h, 0]
        );
        for (let j = 0; j < 3; j++)
          beam(root, bone, [x + 1, h - 0.5, j - 1], [x + 1, h - 5 - j, j - 1], 0.07);
      }
      if (beast.id === 'klorslug') {
        vault();
        for (let i = 0; i < 8; i++)
          ball(root, material('#9caa66'), [0.9, 1.5, 0.9], [-12 + i * 3.5, 2, 4]);
      }
      break;
    case 'reek':
      platform(root, 42, 16);
      for (let i = -3; i <= 3; i++) {
        cube(root, stone, [4, 15, 5], [i * 6, 7.5, 0]);
        const balcony = cube(root, stone, [5, 0.6, 4], [i * 6, 9, 4]);
        rail(root, 9, 5, 6);
        arch(root, dark, 1.3, 10, 2.6, 0.45).position.x = i * 6;
        cube(root, cloth, [2, 5, 0.1], [i * 6, 5, 2.6]);
      }
      cube(root, stone, [44, 2, 8], [0, 16, 1]);
      break;
    case 'nexu':
    case 'gorax':
      tree(-13, 27);
      tree(13, 31);
      cube(root, wood, [28, 0.5, 4], [0, 14, 0]);
      rail(root, 14, 28, 2);
      for (let i = -6; i <= 6; i++) beam(root, wood, [i * 2, 14, -2], [i * 2, 14, 2], 0.09);
      for (const side of [-1, 1]) {
        const hut = group(beast.id === 'gorax' ? 'canopy-hut' : 'survey-module', side * 13, 15);
        if (beast.id === 'gorax') {
          ball(hut, wood, [3, 2.8, 3], [0, 2, 0]);
          mesh(new THREE.ConeGeometry(4, 4, 10), cloth, hut, 0, 5, 0);
        } else {
          cube(hut, steel, [6, 4, 5], [0, 2, 0]);
          cube(hut, dark, [4, 1.5, 0.1], [0, 2, 2.6]);
        }
        cube(hut, lamp, [1, 0.4, 0.1], [0, 1.5, 3]);
      }
      break;
    case 'exogorth':
    case 'rathtar': {
      const wreck = group('derelict-hull', 0, 8);
      wreck.rotation.z = beast.id === 'exogorth' ? 0.14 : 0;
      cube(wreck, steel, [30, 9, 10], [0, 0, 0]);
      for (const side of [-1, 1]) cube(wreck, dark, [3, 11, 12], [side * 14, 0, 0]);
      for (let i = -4; i <= 4; i++) {
        cube(wreck, i % 2 ? dark : steel, [2, 6, 0.5], [i * 3, 0, 5.3]);
        cube(wreck, lamp, [0.5, 0.5, 0.1], [i * 3, 2, 5.7]);
      }
      if (beast.id === 'exogorth') {
        mesh(new THREE.ConeGeometry(5, 13, 4), steel, wreck, 0, 7, -2).rotation.z = 0.25;
        for (let i = 0; i < 4; i++) ball(root, stone, [4, 3, 4], [-20 + i * 13, -4, -5]);
      } else {
        cube(wreck, dark, [12, 7, 0.4], [0, -0.5, 5.8]);
        for (let i = -2; i <= 2; i++) beam(wreck, steel, [i * 2, -4, 6], [i * 2, 3, 6], 0.13);
        glyph(wreck, 9, 0, 6);
      }
      break;
    }
    case 'summa':
      mesh(new THREE.TorusGeometry(12, 1.1, 8, 6), steel, root, 0, 16, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const shard = cube(root, steel, [4, 8, 3], [Math.sin(a) * 18, 16 + Math.cos(a) * 13, 0]);
        shard.rotation.z = -a;
        glyph(root, Math.sin(a) * 18, 16 + Math.cos(a) * 13, 1.6);
      }
      for (let i = 0; i < 3; i++) {
        const ring = mesh(
          new THREE.TorusGeometry(8 + i * 2, 0.07, 6, 64, Math.PI * 1.5),
          material('#9d85a6', { emissive: '#644a73', emissiveIntensity: 0.4 }),
          root,
          0,
          16,
          -2 - i
        );
        moving.push({ object: ring, kind: 'ring', seed: i });
      }
      break;
    case 'gundark':
    case 'drexl':
      platform(root, 40, 14);
      for (const side of [-1, 1]) {
        mesh(new THREE.ConeGeometry(6, 31, 7), stone, root, side * 15, 8, 0);
        cube(root, stone, [8, 1.5, 9], [side * 15, 20, 0]);
        if (beast.id === 'drexl') {
          beam(root, wood, [side * 15, 21, 0], [side * 12, 24, 1], 0.5);
          ball(root, wood, [3, 0.5, 3], [side * 12, 24, 1]);
          for (let i = 0; i < 4; i++)
            ball(
              root,
              bone,
              [0.4, 0.7, 0.4],
              [side * 12 + (i % 2) * 0.8, 24.5, 1 + Math.floor(i / 2) * 0.8]
            );
        }
      }
      if (beast.id === 'gundark') {
        cube(root, wood, [12, 0.6, 4], [-9, 17, 1]).rotation.z = 0.12;
        cube(root, wood, [8, 0.6, 4], [11, 16.5, 1]).rotation.z = -0.25;
        beam(root, wood, [-15, 19, 1], [-3, 18, 1], 0.1);
        beam(root, wood, [7, 18, 1], [15, 19, 1], 0.1);
        for (let i = 0; i < 6; i++) {
          cube(root, wood, [1.2, 0.18, 4.6], [-14 + i * 1.8, 17.5 + i * 0.12, 1]);
          cube(root, wood, [1.1, 0.18, 4.6], [8 + i * 1.15, 17.3 - i * 0.12, 1]);
        }
      }
      break;
    case 'oggdo':
      platform(root, 40, 16);
      for (let i = -2; i <= 2; i++) {
        cube(root, stone, [2, 16, 6], [i * 8, 8, 0]);
        arch(root, stone, 3, 8, 0, 0.65).position.x = i * 8;
      }
      cube(root, stone, [40, 1.3, 8], [0, 17, 0]);
      const wheel = group('aqueduct-wheel', 13, 7, 4);
      mesh(new THREE.TorusGeometry(5, 0.4, 7, 32), wood, wheel);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        beam(wheel, wood, [0, 0, 0], [Math.cos(a) * 5, Math.sin(a) * 5, 0], 0.13);
      }
      moving.push({ object: wheel, kind: 'wheel' });
      break;
    case 'terentatek':
    case 'krykna':
      vault(beast.id === 'krykna');
      if (beast.id === 'terentatek') {
        for (const side of [-1, 1]) {
          const blade = mesh(new THREE.ConeGeometry(2, 12, 4), stone, root, side * 15, 18, 0);
          blade.rotation.z = side * 0.2;
          glyph(root, side * 15, 16, 2);
        }
      } else
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          beam(
            root,
            bone,
            [Math.sin(a) * 14, 10 + Math.cos(a) * 10, 2],
            [Math.sin(a + 0.5) * 9, 10 + Math.cos(a + 0.5) * 8, 3],
            0.08
          );
        }
      break;
    case 'colo':
      platform(root, 44, 18);
      for (let i = -1; i <= 1; i++) {
        const x = i * 15;
        mesh(
          new THREE.SphereGeometry(7, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
          glass,
          root,
          x,
          6,
          0
        );
        mesh(new THREE.TorusGeometry(7, 0.25, 6, 40), steel, root, x, 6, 0).rotation.x =
          Math.PI / 2;
        beam(root, steel, [x, 0, 0], [x, 6, 0], 1.7);
        cube(root, lamp, [3, 0.6, 3], [x, 7, 0]);
      }
      for (const side of [-1, 1]) beam(root, glass, [side * 15, 7, 0], [0, 7, 0], 1.1);
      for (let i = 0; i < 12; i++) {
        const bubble = ball(root, glass, [0.25, 0.25, 0.25], [-20 + (i % 4) * 13, 2 + i, 3]);
        moving.push({ object: bubble, kind: 'bubble', seed: i });
      }
      break;
    case 'fambaa':
      platform(root, 40, 16);
      for (let i = -1; i <= 1; i++) {
        const cart = group('abandoned-shield-cart', i * 12, 1, 0);
        cube(cart, wood, [8, 1.5, 6], [0, 1, 0]);
        for (const side of [-1, 1])
          for (const z of [-2, 2])
            mesh(
              new THREE.CylinderGeometry(1, 1, 0.5, 10),
              steel,
              cart,
              side * 4,
              0,
              z
            ).rotation.z = Math.PI / 2;
        mesh(new THREE.CylinderGeometry(1.5, 2, 7, 10), steel, cart, 0, 5, 0);
        mesh(new THREE.TorusGeometry(3, 0.3, 7, 24), steel, cart, 0, 9, 0).rotation.x = Math.PI / 2;
        for (let j = 0; j < 3; j++) cube(cart, lamp, [0.4, 1, 0.1], [-1 + j, 5, 1.6]);
      }
      break;
    case 'mynock': {
      platform(root, 38, 16);
      cube(root, steel, [34, 3, 10], [0, 3, 0]);
      for (const side of [-1, 1]) cube(root, steel, [4, 22, 7], [side * 14, 13, 0]);
      const core = group('reactor-spindle', 0, 14);
      mesh(new THREE.CylinderGeometry(4, 4, 16, 12), steel, core).rotation.z = Math.PI / 2;
      for (let i = -3; i <= 3; i++)
        mesh(new THREE.TorusGeometry(4.2, 0.16, 6, 32), lamp, core, i * 2, 0, 0).rotation.y =
          Math.PI / 2;
      moving.push({ object: core, kind: 'drum' });
      for (const side of [-1, 1]) {
        cube(root, steel, [3, 4, 8], [side * 10, 7, 0]);
        cube(root, dark, [2, 0.8, 0.1], [side * 10, 8, 4.1]);
      }
      for (const side of [-1, 1]) beam(root, steel, [side * 14, 22, 0], [side * 5, 17, 0], 0.4);
      break;
    }
    case 'atst':
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const x = side * (24 + i * 8);
          mesh(new THREE.CylinderGeometry(3, 5, 70, 10), dark, root, x, 5, -i * 12);
          for (let n = 0; n < 3; n++)
            mesh(new THREE.SphereGeometry(12, 12, 8), stone, root, x, 30 + n * 7, -i * 12);
        }
      }
      box(root, steel, [35, 20, 15], [0, -8, 0]);
      box(root, dark, [13, 12, 0.5], [0, -10, 8]);
      for (const x of [-12, 12]) box(root, steel, [4, 1, 1], [x, -3, 8]);
      break;
    case 'geonosian-queen':
      platform(root, 44, 18);
      for (let i = 0; i < 5; i++) {
        const rib = arch(root, stone, 12 + i * 0.8, 3, -i * 1.6, 0.65);
        rib.scale.y = 1.5;
      }
      for (const side of [-1, 1]) {
        tower(side * 19, 29);
        for (let i = 0; i < 6; i++) ball(root, bone, [1.4, 2, 1.3], [side * 17, 3 + i * 3, 3]);
      }
      for (let i = 0; i < 5; i++)
        beam(root, stone, [-15 + i * 7.5, 5, -6], [-13 + i * 6.5, 28, -5], 0.6);
      break;
  }
  for (const item of moving) {
    const object = item.object;
    if (!object.isMesh) continue;
    const pivot = new THREE.Group();
    pivot.name = 'landmark-' + item.kind;
    pivot.position.copy(object.position);
    pivot.quaternion.copy(object.quaternion);
    pivot.scale.copy(object.scale);
    object.parent.add(pivot);
    pivot.add(object);
    object.position.set(0, 0, 0);
    object.quaternion.identity();
    object.scale.set(1, 1, 1);
    item.object = pivot;
  }
  root.userData.landmarkMotion = moving;
  root.traverse((object) => {
    object.userData.noMoveCollision = true;
    object.userData.noCollision = true;
  });
  return root;
}
export function animateKaijuLandmark(root, time) {
  for (const item of root.userData.landmarkMotion || []) {
    const o = item.object;
    switch (item.kind) {
      case 'banner':
        o.rotation.z = Math.sin(time * 0.8 + (item.seed || 0)) * 0.035;
        break;
      case 'float':
        o.position.y = item.base + Math.sin(time * 0.35) * 0.45;
        break;
      case 'wheel':
        o.rotation.z = time * 0.12;
        break;
      case 'drum':
        o.rotation.x = time * 0.08;
        break;
      case 'ring':
        o.rotation.z = time * (0.025 + item.seed * 0.012);
        break;
      case 'bubble':
        o.position.y = 2 + ((time * 0.5 + item.seed * 1.3) % 14);
        break;
      case 'steam':
        o.position.y = item.base + ((time * 0.7 + item.seed * 0.8) % 10);
        o.scale.setScalar(0.8 + ((time * 0.2 + item.seed * 0.15) % 1));
        break;
    }
  }
}
