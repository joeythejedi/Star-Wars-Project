import { terrainScan } from '../environment/terrain-scans.js';
import { waterSurface } from '../environment/water-surface.js';
import { evergreen, grassTuft, swayGrass } from '../geometry/vegetation.js';
import { noiseSeed } from '../environment/seeded-noise.js';
import { dressRefinery } from './refinery.js';
import { surfaceFinish } from '../environment/surface-finish.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { rod, ellipsoid, consolidateRig } from '../../characters/models/frontlines-models.js';
export function buildFrontierTheatre(root, p, animations) {
  if (!p.frontierPack) return;
  const stone = material('#c5bea6'),
    dark = material('#364536'),
    metal = material('#59656a', { metalness: 0.6 }),
    green = material('#4d754a'),
    wood = material('#665043');
  const column = (x, z, h, r = 0.7) =>
    mesh(new THREE.CylinderGeometry(r, r * 1.2, h, 10), stone, root, x, h / 2, z);
  if (p.theme === 'lake-terrace') {
    const water = mesh(
      new THREE.RingGeometry(1, 4, 96, 18),
      waterSurface({ lake: true }),
      root,
      0,
      0.02,
      -5
    );
    water.rotation.x = -Math.PI / 2;
    water.scale.set(p.rx + 3, p.rz + 3, 1);
    for (const side of [-1, 1]) {
      const x = side * (p.rx + 12);
      box(root, stone, [12, 1, 60], [x, -0.5, -5]);
      for (let i = 0; i < 5; i++) {
        const z = -29 + i * 13;
        column(x - 4, z, 9);
        column(x + 4, z, 9);
        box(root, wood, [11, 0.25, 0.5], [x, 9, z]);
        ellipsoid(root, green, [4.5, 0.45, 2], [x, 9.3, z]);
      }
      for (let i = 0; i < 3; i++) box(root, wood, [0.25, 0.2, 55], [x - 3 + i * 3, 9.1, -5]);
    }
    for (const side of [-1, 1]) {
      const x = side * 78,
        z = -72;
      box(root, stone, [20, 12, 14], [x, 6, z]);
      mesh(
        new THREE.SphereGeometry(9, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        stone,
        root,
        x,
        12,
        z
      );
    }
  } else if (p.theme === 'spice-depot') {
    // Batch repeating rail hardware and warning lights into one draw per finish.
    const steel = [],
      lamps = [],
      paint = [];
    for (const side of [-1, 1]) {
      const line = 37 * side;
      for (let z = -43; z < 35; z += 2) steel.push([line, 0.045, z, 5.6, 0.06, 0.38]);
      for (let z = -41; z < 35; z += 5) {
        paint.push([side * 33, 0.035, z, 0.32, 0.04, 2.9]);
        lamps.push([side * 41, 0.09, z, 0.38, 0.1, 0.85]);
      }
      for (const z of [-30, -5, 20]) {
        // Tall loading gantries stand outside the playable sides.
        steel.push([side * 50, 7, z, 1.8, 14, 2], [side * 43, 14, z, 17, 1.5, 2]);
        paint.push([side * 43, 13.2, z, 17, 0.28, 2.05]);
        lamps.push([side * 36, 12.8, z, 2, 0.5, 1.4]);
      }
      for (const x of [6, 14, 22, 30]) {
        steel.push([x * side, 5, -51, 6, 10, 5]);
        lamps.push([x * side, 8, -48.4, 4, 0.45, 0.2]);
      }
    }
    dressRefinery(root, steel, lamps, paint, animations);
    surfaceFinish(metal, 'deck', 2, 2);
    for (const [parts, finish] of [
      [steel, metal],
      [paint, material('#e8b64c')],
      [lamps, material('#ffd797', { emissive: '#ff780a', emissiveIntensity: 2.1 })],
    ]) {
      const batch = new THREE.InstancedMesh(new THREE.BoxGeometry(), finish, parts.length);
      parts.forEach(([x, y, z, w, h, d], i) =>
        batch.setMatrixAt(i, new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z))
      );
      batch.receiveShadow = true;
      root.add(batch);
    }
    const mouth = material('#130f0c'),
      amber = material('#ffb658', { emissive: '#fa5d0a', emissiveIntensity: 1.4 });
    box(root, mouth, [17, 12, 1], [0, 6, -p.rz - 13]);
    for (const x of [-9, 9]) box(root, amber, [0.32, 12, 1], [x, 6, -p.rz - 13]);
    box(root, amber, [18.3, 0.4, 1], [0, 12, -p.rz - 13]);

    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = side * (p.rx + 12),
          z = -35 + i * 23;
        mesh(new THREE.CylinderGeometry(4, 4, 20, 12), metal, root, x, 10, z);
        box(root, material('#b59c68'), [5, 0.5, 0.2], [x, 8, z - 4.1]);
        rod(root, metal, [x, 5, z], [x - side * 9, 5, z], 0.6);
      }
      rod(root, metal, [side * 35, 0.05, -45], [side * 35, 0.05, 36], 0.09);
      rod(root, metal, [side * 39, 0.05, -45], [side * 39, 0.05, 36], 0.09);
    }
    box(root, dark, [28, 27, 9], [0, 13.5, -p.rz - 18]);
    for (const x of [-11, 11])
      for (let i = 0; i < 6; i++) box(root, metal, [1, 3, 1], [x, 2 + i * 4, -p.rz - 23]);
    const signal = box(root, amber, [1.3, 1.3, 0.2], [0, 20, -p.rz - 13]);
    animations.push({ frontierSignal: signal });
  } else {
    terrainScan(wood, 'bark', 3, 8);
    const rand = noiseSeed(135);
    const leaves = material('#416b38', { vertexColors: true, side: THREE.DoubleSide });
    const crowns = new THREE.InstancedMesh(evergreen(9), leaves, 46);
    const pose = new THREE.Object3D();
    for (let i = 0; i < crowns.count; i++) {
      const a = ((i + rand() * 0.72) * Math.PI * 2) / crowns.count;
      const x = Math.sin(a) * (p.rx + 11 + rand() * 14),
        z = -5 + Math.cos(a) * (p.rz + 11 + rand() * 14);
      const height = 16 + rand() * 31,
        size = 3 + rand() * 6;
      mesh(
        new THREE.CylinderGeometry(0.5, size * 0.28, height, 9),
        wood,
        root,
        x,
        height / 2 - 1,
        z
      );
      pose.position.set(x, height * 0.74, z);
      pose.scale.set(size, height * 0.95, size);
      pose.rotation.y = a;
      pose.updateMatrix();
      crowns.setMatrixAt(i, pose.matrix);
    }
    crowns.castShadow = crowns.receiveShadow = true;
    const tufts = new THREE.InstancedMesh(
      grassTuft(),
      material('#93af55', { vertexColors: true, side: THREE.DoubleSide }),
      3200
    );
    tufts.receiveShadow = true;
    swayGrass(tufts);
    for (let i = 0; i < tufts.count; i++) {
      const a = rand() * Math.PI * 2,
        r = Math.sqrt(rand()) * 43;
      const x = r * Math.sin(a),
        z = r * Math.cos(a);
      const patch = Math.max(0.05, 0.47 + 0.23 * Math.cos(z * 0.49) + 0.22 * Math.sin(x * 0.56));
      pose.position.set(x, 0.016, z - 5);
      pose.scale.set(0.84, patch * (0.44 + rand() * 0.63), 0.84);
      pose.rotation.y = a;
      pose.updateMatrix();
      tufts.setMatrixAt(i, pose.matrix);
    }
    for (const layer of [tufts, crowns]) {
      layer.userData.noCameraCollision = layer.userData.noCombatCollision = true;
      layer.raycast = () => {};
      root.add(layer);
    }
    const lamp = material('#ffe1ac', { emissive: '#ff9c49', emissiveIntensity: 2.5 });
    for (const side of [-1, 1]) {
      box(root, lamp, [0.24, 6.2, 0.18], [side * 5.25, 3.4, -p.rz - 4.81]);
      for (let j = 0; j < 4; j++)
        box(root, dark, [2.6, 0.28, 1.4], [side * 10, 3 + j * 1.5, -p.rz - 4.6]);
    }
    box(root, metal, [18, 0.9, 4], [0, 8.1, -p.rz - 4]);
    box(root, lamp, [8, 0.17, 0.19], [0, 7.53, -p.rz - 3.62]);
    box(root, metal, [27, 12, 14], [0, 6, -p.rz - 12]);
    box(root, dark, [10, 7, 0.2], [0, 3.5, -p.rz - 4.9]);
    for (const x of [-7, 7]) box(root, stone, [2, 9, 3], [x, 4.5, -p.rz - 4]);
    box(root, material('#c89064', { emissive: '#9d5c35' }), [1, 0.5, 0.15], [9, 3, -p.rz - 3.8]);
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1;
      ellipsoid(
        root,
        green,
        [1.6, 0.65, 1.8],
        [side * (p.rx + 2 + (i % 3) * 2), 0.45, -32 + i * 5]
      );
    }
  }
}

export function dressFrontierCover(root, p, x, z, w, d, h) {
  if (!p.frontierPack) return false;
  const dark = material('#394643');
  if (p.theme === 'forest-bunker') {
    const bark = terrainScan(material('#81654b'), 'bark', 2, 3),
      cut = material('#b3976a'),
      radius = Math.min(h / 2, Math.min(w, d) / 2);
    const log = mesh(
      new THREE.CylinderGeometry(radius, radius, Math.max(w, d), 12),
      [bark, cut, cut],
      root,
      x,
      radius,
      z
    );
    if (w >= d) log.rotation.z = Math.PI / 2;
    else log.rotation.x = Math.PI / 2;
    for (let i = -1; i <= 1; i++)
      box(root, material('#526e42'), [0.35, 0.12, 0.5], [x + i * w * 0.22, radius * 2 - 0.03, z]);
  } else if (p.theme === 'spice-depot') {
    const metal = surfaceFinish(material('#69757a', { metalness: 0.6 }), 'deck', 2, 1),
      stripe = material('#cdaf65');
    for (const end of [-1, 1]) {
      box(root, dark, [w + 0.08, 0.12, d + 0.08], [x, end === 1 ? h : 0.45, z]);
      for (const u of [-0.45, -0.28, 0.28, 0.45])
        box(root, dark, [0.14, h - 0.4, 0.13], [x + u * w, (h + 0.4) / 2, z + end * d * 0.5]);
    }
    box(root, metal, [w, h - 0.4, d], [x, (h + 0.4) / 2, z]);
    for (const side of [-1, 1]) {
      box(root, stripe, [w * 0.8, 0.12, 0.05], [x, h * 0.7, z + side * (d / 2 + 0.02)]);
      for (const a of [-1, 1]) {
        const wheel = mesh(
          new THREE.CylinderGeometry(0.35, 0.35, 0.2, 10),
          dark,
          root,
          x + a * w * 0.35,
          0.35,
          z + side * d * 0.45
        );
        wheel.rotation.x = Math.PI / 2;
      }
    }
  } else {
    const stone = material('#c5bba3'),
      leaves = material('#547748');
    box(root, stone, [w, h, d], [x, h / 2, z]);
    box(root, dark, [w * 0.9, 0.12, d * 0.85], [x, h - 0.06, z]);
    for (let i = -1; i <= 1; i++)
      ellipsoid(root, leaves, [w * 0.2, 0.3, d * 0.35], [x + i * w * 0.25, h + 0.12, z]);
  }
  consolidateRig(root);
  return true;
}
