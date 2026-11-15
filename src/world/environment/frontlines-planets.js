import { registerScenery } from '../geometry/frontlines-collision.js';
import { layout } from '../../ui/frontlines-layout.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import {
  ellipsoid,
  rod,
  consolidateRig,
  wornMaterial,
} from '../../characters/models/frontlines-models.js';

const sculpt = (radius, height, segments = 10) => {
  const geometry = new THREE.CylinderGeometry(radius * 0.28, radius, height, segments, 12);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      strata = 1 + Math.sin(y * 0.8) * 0.08 + Math.sin(y * 0.23) * 0.13;
    p.setXYZ(i, x * strata + Math.sin(y * 0.09) * height * 0.035, y, z * strata);
  }
  geometry.computeVertexNormals();
  return geometry;
};
export function createPlanetIdentity(scene, planet, obstacles, arrangement = layout) {
  const supported = [
    'felucia',
    'geonosis',
    'christophsis',
    'kashyyyk',
    'umbara',
    'dathomir',
    'ilum',
    'serenno',
    'muunilinst',
    'mygeeto',
    'saleucami',
    'ryloth',
    'anaxes',
    'cato-neimoidia',
  ];
  if (!supported.includes(planet.id)) return false;
  const solid = new THREE.Group(),
    soft = new THREE.Group();
  scene.add(solid, soft);
  let seed = 551;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const rock = wornMaterial(planet.ground),
    dark = material('#263b37'),
    leaf = material('#547b46', { side: THREE.DoubleSide, roughness: 0.9 });
  const avoid = (x, z) =>
    [arrangement.spawn, arrangement.exit, arrangement.uplink, ...arrangement.nodes].some(
      ([a, b]) => Math.hypot(x - a, z - b) < 7
    ) || arrangement.decks.length > 0;
  function trunk(x, z, height, radius, surface) {
    mesh(
      new THREE.CylinderGeometry(radius * 0.6, radius, height, 12),
      surface,
      solid,
      x,
      height / 2,
      z
    );
    if (Math.abs(x) < 29 && !avoid(x, z))
      obstacles.push({ x, z, w: radius * 0.8, d: radius * 0.8, h: height });
  }
  function frond(parent, x, y, z, length, angle, surface) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(-length * 0.23, length * 0.3, -length * 0.18, length * 0.7, 0, length);
    shape.bezierCurveTo(length * 0.18, length * 0.7, length * 0.23, length * 0.3, 0, 0);
    const geometry = new THREE.ShapeGeometry(shape, 8);
    const part = mesh(geometry, surface, parent, x, y, z);
    part.rotation.set(-0.7, angle, Math.sin(angle) * 0.8);
    return part;
  }
  if (planet.id === 'felucia') {
    const leafCanvas = document.createElement('canvas');
    leafCanvas.width = leafCanvas.height = 256;
    const context = leafCanvas.getContext('2d'),
      gradient = context.createLinearGradient(0, 0, 256, 0);
    gradient.addColorStop(0, '#858585');
    gradient.addColorStop(0.5, '#dddddd');
    gradient.addColorStop(1, '#888888');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
    context.strokeStyle = '#51515155';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(128, 0);
    context.lineTo(128, 256);
    context.stroke();
    for (let i = 0; i < 18; i++)
      for (const side of [-1, 1]) {
        context.beginPath();
        context.moveTo(128, i * 15);
        context.quadraticCurveTo(128 + side * 45, i * 15 + 12, 128 + side * 115, i * 15 + 34);
        context.stroke();
      }
    const leafTexture = new THREE.CanvasTexture(leafCanvas);
    leaf.map = leafTexture;
    leaf.bumpMap = leafTexture;
    leaf.bumpScale = 0.05;
    leaf.needsUpdate = true;

    const flesh = wornMaterial('#8b765a'),
      ivory = material('#c5bf8d', { side: THREE.DoubleSide }),
      blue = material('#64a6bd', { side: THREE.DoubleSide, roughness: 0.5 }),
      orange = material('#db9d63', { side: THREE.DoubleSide, roughness: 0.8 }),
      vein = material('#64b9ad', { emissive: '#285b52', emissiveIntensity: 0.4 });
    blue.map = leafTexture;
    blue.bumpMap = leafTexture;
    blue.bumpScale = 0.045;
    orange.map = leafTexture;
    orange.bumpMap = leafTexture;
    orange.bumpScale = 0.04;
    // Giant pitcher/umbrella plants, layered translucent-looking trumpets and low fan growth.
    for (let i = 0; i < 48; i++) {
      const side = i % 2 ? -1 : 1,
        x = side * (17 + random() * 30),
        z = -62 + random() * 105;
      if (avoid(x, z)) continue;
      const h = 6 + random() * 17,
        r = 1 + random() * 1.3;
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 0, z),
        new THREE.Vector3(x + 0.4 * side, h * 0.5, z + 0.2),
        new THREE.Vector3(x, h, z),
      ]);
      mesh(new THREE.TubeGeometry(stemCurve, 16, r * 0.45, 10, false), flesh, solid);
      ellipsoid(soft, flesh, [r * 0.7, 1.3, r * 0.7], [x, 0.7, z]);
      if (Math.abs(x) < 29 && !avoid(x, z)) obstacles.push({ x, z, w: r * 0.55, d: r * 0.55, h });
      const bulb = ellipsoid(
        soft,
        i % 3 ? blue : orange,
        [3 + random() * 2, 1.1, 3 + random() * 2],
        [x, h, z]
      );
      bulb.rotation.z = (random() - 0.5) * 0.3;
      const rim = mesh(new THREE.TorusGeometry(2.7, 0.15, 8, 28), ivory, soft, x, h + 0.15, z);
      rim.rotation.x = Math.PI / 2;
      rim.scale.set(1, 1, 0.45);
      for (let j = 0; j < 7; j++) {
        const a = (j / 7) * Math.PI * 2;
        const petal = frond(soft, x, h - 0.6, z, 3.5 + random() * 2, a, i % 2 ? blue : orange);
        petal.rotation.set(-1.35, 0, a);
        rod(
          soft,
          vein,
          [x, h - 2, z],
          [x + Math.sin(a) * 2.3, h - 0.8, z + Math.cos(a) * 2.3],
          0.035
        );
      }
      // Thick buttress tendrils make the plants feel rooted in the jungle floor.
      for (let j = 0; j < 3; j++) {
        const a = j * 2.1;
        rod(soft, flesh, [x, 0.8, z], [x + Math.sin(a) * 3, 0.1, z + Math.cos(a) * 3], 0.22, 0.1);
      }
    }
    for (let i = 0; i < 95; i++) {
      const x = (random() - 0.5) * 83,
        z = -58 + random() * 103;
      if (avoid(x, z) || Math.abs(x) < 5) continue;
      const h = 0.5 + random() * 2;
      for (let j = 0; j < 5; j++) frond(soft, x, 0.05, z, h, j * 1.25, leaf);
      if (i % 4 === 0) {
        const profile = [
          [0.12, 0],
          [0.16, 0.45],
          [0.28, 0.9],
          [0.62, 1.4],
          [0.95, 1.65],
          [1.05, 1.55],
        ].map(([r, y]) => new THREE.Vector2(r, y));
        const trumpet = mesh(
          new THREE.LatheGeometry(profile, 20),
          i % 8 ? orange : blue,
          soft,
          x,
          0,
          z
        );
        trumpet.rotation.z = 0.2;
      }
    }

    for (const side of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const x = side * (7.5 + (i % 3) * 1.6),
          z = -44 + i * 9;
        if (avoid(x, z)) continue;
        for (let j = 0; j < 7; j++) frond(soft, x, 0.05, z, 1.2 + random() * 1.8, j * 0.9, leaf);
        if (i % 3 === 0) {
          trunk(x, z, 7, 0.45, flesh);
          for (let j = 0; j < 6; j++) frond(soft, x, 6.6, z, 3.4, j, orange);
        }
      }
    // Overhead leaves frame the playable clearing without hiding objective markers.
    for (const x of [-32, 32])
      for (let z = -45; z < 35; z += 20)
        for (let j = 0; j < 4; j++) frond(soft, x, 17, z, 13, j * 0.7 + (x < 0 ? 1 : 4), leaf);
  }
  if (planet.id === 'geonosis') {
    const clay = wornMaterial('#995b3a'),
      shade = material('#543a2f');
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2,
        radius = 63 + random() * 28,
        h = 20 + random() * 43;
      mesh(
        sculpt(4 + random() * 7, h),
        clay,
        solid,
        Math.sin(a) * radius,
        h / 2 - 2,
        Math.cos(a) * radius
      );
    }
    for (const x of [-39, 39]) {
      const arch = mesh(new THREE.TorusGeometry(10, 2.8, 10, 32, Math.PI), clay, solid, x, 1, -24);
      arch.rotation.z = x < 0 ? 0.12 : -0.12;
      for (let i = 0; i < 4; i++) {
        const niche = ellipsoid(
          soft,
          shade,
          [1.4, 2.6, 0.08],
          [x + (i - 1.5) * 3, 5 + (i % 2) * 3, -30]
        );
        niche.rotation.y = 0.1;
      }
    }
  }
  if (planet.id === 'christophsis') {
    const crystal = material('#60b4ad', { metalness: 0.42, roughness: 0.24 }),
      trim = material('#3e7478', { metalness: 0.6 });
    for (let i = 0; i < 28; i++) {
      const x = (i % 2 ? -1 : 1) * (30 + random() * 35),
        z = -60 + random() * 115,
        h = 20 + random() * 35;
      const tower = mesh(
        new THREE.CylinderGeometry(1.2, 4 + random() * 3, h, 6),
        crystal,
        solid,
        x,
        h / 2,
        z
      );
      tower.rotation.y = i * 0.7;
      for (let j = 0; j < 4; j++) box(soft, trim, [7, 0.3, 7], [x, 5 + j * 8, z]);
      const crown = mesh(new THREE.ConeGeometry(5, 9, 6), crystal, solid, x, h + 4, z);
      crown.rotation.y = tower.rotation.y;
    }
    for (const side of [-1, 1]) box(solid, trim, [18, 2, 7], [side * 40, 15, -30]);
  }
  if (planet.id === 'kashyyyk') {
    const bark = wornMaterial('#5b4b36'),
      canopy = material('#395b31');
    for (let i = 0; i < 18; i++) {
      const x = (i % 2 ? -1 : 1) * (30 + random() * 35),
        z = -60 + random() * 110,
        h = 45 + random() * 30;
      mesh(new THREE.CylinderGeometry(4, 6, h + 50, 12), bark, solid, x, -25, z);
      for (let j = 0; j < 5; j++) {
        const a = j * 1.3;
        rod(soft, bark, [x, 5, z], [x + Math.sin(a) * 10, 0.1, z + Math.cos(a) * 10], 1, 0.25);
        rod(
          soft,
          bark,
          [x, h * 0.6, z],
          [x + Math.sin(a) * 12, h * 0.8, z + Math.cos(a) * 12],
          1.2,
          0.35
        );
        ellipsoid(soft, canopy, [13, 5, 13], [x + Math.sin(a) * 9, h * 0.8, z + Math.cos(a) * 9]);
      }
    }
    for (let i = 0; i < 55; i++) {
      const x = (i % 2 ? -1 : 1) * (15 + random() * 28),
        z = -55 + random() * 95;
      if (avoid(x, z)) continue;
      for (let j = 0; j < 6; j++) frond(soft, x, 0.05, z, 2.5, j, leaf);
    }
  }
  if (planet.id === 'umbara' || planet.id === 'dathomir') {
    const umbara = planet.id === 'umbara',
      bark = wornMaterial(umbara ? '#252b43' : '#352d2c'),
      glow = material(umbara ? '#718ad0' : '#8d584a', {
        emissive: umbara ? '#3d6bb3' : '#3d1a19',
        emissiveIntensity: umbara ? 1.1 : 0.3,
        side: THREE.DoubleSide,
      });
    for (let i = 0; i < 38; i++) {
      const x = (i % 2 ? -1 : 1) * (23 + random() * 33),
        z = -60 + random() * 110,
        h = 8 + random() * 15;
      trunk(x, z, h, 0.7 + random(), bark);
      for (let j = 0; j < 4; j++) {
        const a = j * 1.6;
        rod(
          soft,
          bark,
          [x, h * 0.6, z],
          [x + Math.sin(a) * 5, h + random() * 3, z + Math.cos(a) * 5],
          0.28,
          0.04
        );
        if (umbara) frond(soft, x, h * 0.7, z, 4, a, glow);
      }
      if (umbara)
        for (let j = 0; j < 3; j++)
          ellipsoid(soft, glow, [0.15, 0.3, 0.15], [x + j * 0.6, h * 0.4, z - 0.6]);
    }
    if (!umbara) {
      for (const x of [-32, 32]) {
        const arch = mesh(new THREE.TorusGeometry(7, 0.8, 10, 24, Math.PI), rock, solid, x, 0, -33);
        arch.rotation.z = x < 0 ? 0.2 : -0.2;
      }
    }
  }
  if (planet.id === 'ilum') {
    const ice = material('#93bdce', { metalness: 0.28, roughness: 0.25 }),
      glow = material('#5dcbf2', { emissive: '#277baf', emissiveIntensity: 0.7 });
    for (let i = 0; i < 28; i++) {
      const x = (i % 2 ? -1 : 1) * (64 + random() * 20),
        z = -60 + random() * 110;
      // Tall scenery stays outside the playable cave and objective approaches.
      mesh(sculpt(5 + random() * 6, 22 + random() * 15, 7), ice, solid, x, 8, z);
      for (let j = 0; j < 3; j++) {
        const crystal = mesh(
          new THREE.ConeGeometry(0.5 + j * 0.4, 4 + j * 2, 5),
          glow,
          soft,
          x + j,
          2 + j,
          z + 3
        );
        crystal.rotation.z = (j - 1) * 0.3;
      }
    }
    // Interior crystals share their visible bounds with movement collision.
    for (let i = 0; i < 24; i++) {
      const x = (i % 2 ? -1 : 1) * (12 + random() * 32),
        z = -49 + random() * 82,
        radius = 0.7 + random() * 0.6,
        height = 2.5 + random() * 2;
      if (
        avoid(x, z) ||
        obstacles.some(
          (o) => Math.abs(x - o.x) < o.w + radius + 2 && Math.abs(z - o.z) < o.d + radius + 2
        )
      )
        continue;
      const crystal = mesh(
        new THREE.ConeGeometry(radius, height, 6),
        glow,
        solid,
        x,
        height / 2,
        z
      );
      crystal.geometry.computeBoundingBox();
      const bounds = crystal.geometry.boundingBox;
      obstacles.push({
        x,
        z,
        w: Math.max(Math.abs(bounds.min.x), bounds.max.x),
        d: Math.max(Math.abs(bounds.min.z), bounds.max.z),
        h: height,
        ice: true,
      });
    }
    for (let i = 0; i < 8; i++) {
      const a = mesh(
        new THREE.TorusGeometry(58, 4, 10, 32, Math.PI),
        ice,
        solid,
        0,
        0,
        -50 + i * 13
      );
      a.rotation.z = 0.02 * i;
    }
  }
  if (planet.id === 'serenno' || planet.id === 'muunilinst') {
    const bank = planet.id === 'muunilinst',
      stone = material(bank ? '#acc1ae' : '#c4b292'),
      roof = material(bank ? '#537d73' : '#705043'),
      glass = material('#334c54', { metalness: 0.6 });
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const x = side * (35 + (i % 2) * 9),
          z = -58 + i * 26;
        box(solid, stone, [13, 18, 15], [x, 9, z]);
        box(soft, glass, [10, 11, 0.1], [x, 8, z + 7.6]);
        for (let j = 0; j < 5; j++)
          mesh(
            new THREE.CylinderGeometry(0.45, 0.6, 15, 12),
            stone,
            solid,
            x + (j - 2) * 2.5,
            7.5,
            z + 8
          );
        const pediment = mesh(new THREE.ConeGeometry(10, 5, 4), roof, solid, x, 20.5, z);
        pediment.rotation.y = Math.PI / 4;
      }
  }

  if (['mygeeto', 'cato-neimoidia'].includes(planet.id)) {
    const frozen = planet.id === 'mygeeto',
      stone = material(frozen ? '#9eafb7' : '#8b9380'),
      build = material(frozen ? '#acbfc6' : '#b4bfae'),
      window = material('#37525c', { metalness: 0.6 });
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const x = side * (48 + (i % 2) * 22),
          z = -65 + i * 24,
          h = 45 + (i % 3) * 12;
        mesh(sculpt(9, h, 8), stone, solid, x, -h * 0.36, z);
        box(solid, build, [13, 12, 15], [x, 8, z]);
        for (let j = 0; j < 4; j++) box(soft, window, [13.05, 0.8, 15.05], [x, 4 + j * 2.5, z]);
        const roof = mesh(new THREE.ConeGeometry(10, 6, 5), build, solid, x, 17, z);
        roof.rotation.y = i * 0.4;
        if (i < 4) {
          box(solid, build, [5, 1, 25], [x, 2, z + 12]);
          const arch = mesh(
            new THREE.TorusGeometry(14, 0.7, 8, 24, Math.PI),
            stone,
            solid,
            x,
            -11,
            z + 12
          );
          arch.rotation.y = Math.PI / 2;
        }
      }
  }
  if (planet.id === 'saleucami') {
    const bark = wornMaterial('#8d7d58'),
      crown = material('#73854a');
    for (let i = 0; i < 30; i++) {
      const x = (i % 2 ? -1 : 1) * (28 + random() * 30),
        z = -65 + random() * 110,
        h = 6 + random() * 9;
      ellipsoid(solid, bark, [2.1, h * 0.48, 2.1], [x, h * 0.45, z]);
      for (let j = 0; j < 4; j++) {
        const a = j * 1.6;
        rod(
          solid,
          bark,
          [x, h * 0.65, z],
          [x + Math.sin(a) * 3, h + 1, z + Math.cos(a) * 3],
          0.25,
          0.1
        );
        ellipsoid(soft, crown, [2.4, 0.5, 2.4], [x + Math.sin(a) * 3, h + 1, z + Math.cos(a) * 3]);
      }
    }
  }
  if (planet.id === 'ryloth') {
    const sandstone = wornMaterial('#b4977a'),
      shade = material('#544e4a');
    for (const side of [-1, 1])
      for (let i = 0; i < 8; i++) {
        const x = side * (35 + (i % 3) * 8),
          z = -65 + i * 14;
        mesh(sculpt(10, 20 + (i % 3) * 6, 7), sandstone, solid, x, 8, z);
        if (i % 2 === 0) {
          mesh(
            new THREE.CylinderGeometry(3.2, 3.6, 5, 12),
            sandstone,
            solid,
            x - side * 6,
            2.5,
            z + 5
          );
          ellipsoid(soft, sandstone, [3.2, 1, 3.2], [x - side * 6, 5, z + 5]);
          box(soft, shade, [1.3, 2.6, 0.03], [x - side * 6, 1.3, z + 8.55]);
        }
      }
  }
  if (planet.id === 'anaxes') {
    const factory = material('#8d9295', { metalness: 0.45 }),
      doors = material('#414f5b'),
      red = material('#a46571');
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        // Decorative factories stay beyond the playable boundary, including their overhangs.
        const x = side * (68 + (i % 2) * 16),
          z = -65 + i * 25;
        box(solid, factory, [17, 12, 19], [x, 6, z]);
        box(soft, doors, [10, 8, 0.1], [x, 4, z + 9.6]);
        for (const dx of [-5, 5]) rod(solid, factory, [x + dx, 12, z], [x + dx, 20, z], 0.65);
        for (let j = 0; j < 3; j++) {
          const a = j * 2;
          rod(
            solid,
            dark,
            [x - side * 8, 0, z],
            [x - side * 8 + Math.sin(a) * 2, 5, z + Math.cos(a) * 2],
            0.17,
            0.05
          );
          ellipsoid(
            soft,
            red,
            [2.2, 0.7, 2.2],
            [x - side * 8 + Math.sin(a) * 2, 5, z + Math.cos(a) * 2]
          );
        }
      }
  }
  const removed = registerScenery(solid, obstacles, arrangement, { clearObjectives: true });
  // Clear the matching roof, trim and foliage when a decorative base obstructs an objective.
  if (removed.length) {
    const parts = [];
    for (const group of [solid, soft])
      group.traverse((o) => {
        if (o.isMesh) parts.push(o);
      });
    for (const part of parts) {
      const bounds = new THREE.Box3().setFromObject(part),
        center = bounds.getCenter(new THREE.Vector3());
      if (
        removed.some(
          (b) =>
            center.x > b.min.x - 1 &&
            center.x < b.max.x + 1 &&
            center.z > b.min.z - 1 &&
            center.z < b.max.z + 1
        )
      ) {
        part.removeFromParent();
        part.geometry.dispose();
        for (let i = obstacles.length - 1; i >= 0; i--)
          if (obstacles[i].sceneryId === part.id) obstacles.splice(i, 1);
      }
    }
  }
  consolidateRig(solid);
  consolidateRig(soft);
  soft.traverse((object) => {
    object.userData.noCombatCollision = true;
  });
  return true;
}
