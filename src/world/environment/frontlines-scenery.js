import { registerScenery } from '../geometry/frontlines-collision.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import {
  rod,
  ellipsoid,
  wornMaterial,
  consolidateRig,
} from '../../characters/models/frontlines-models.js';

// Large silhouettes sit beyond the arena. Enterable structures below use real wall colliders.
export function createDistinctLandmarks(scene, planet, obstacles, layout) {
  if (planet.id === 'geonosis-foundry') return true;
  if (['coruscant', 'venator', 'ord-mantell-train'].includes(planet.id)) return true;
  const group = new THREE.Group();
  scene.add(group);
  const stone = wornMaterial('#b7a07f'),
    metal = material('#65737b', { metalness: 0.65 }),
    dark = material('#293a3d'),
    brass = material('#a58654', { metalness: 0.5 }),
    green = material('#4f7043'),
    glass = material('#7ec9b1', { transparent: true, opacity: 0.18, depthWrite: false });
  const glow = (colour) => material(colour, { emissive: colour, emissiveIntensity: 1.2 });
  function tower(x, z, w, h, surface = stone) {
    box(group, surface, [w, h, w], [x, h / 2, z]);
  }
  function dome(x, y, z, r, surface = stone) {
    return mesh(
      new THREE.SphereGeometry(r, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      surface,
      group,
      x,
      y,
      z
    );
  }
  function water(colour, y = -4) {
    const p = mesh(
      new THREE.PlaneGeometry(500, 500),
      material(colour, { metalness: 0.5, roughness: 0.24 }),
      group,
      0,
      y,
      0
    );
    p.rotation.x = -Math.PI / 2;
    p.userData.noCombatCollision = true;
  }
  function solidBox(surface, size, position) {
    const part = box(group, surface, size, position);
    part.userData.noMovementCollision = true;
    obstacles.push({
      x: position[0],
      z: position[2],
      w: size[0] / 2,
      d: size[2] / 2,
      h: position[1] + size[1] / 2,
    });
    return part;
  }
  function hut(x, z) {
    const wood = wornMaterial('#6b4c30'),
      roof = wornMaterial('#4e3828');
    // Open doorway faces south. The side and back walls are solid.
    solidBox(wood, [0.35, 3.6, 5], [x - 2.5, 1.8, z]);
    solidBox(wood, [0.35, 3.6, 5], [x + 2.5, 1.8, z]);
    solidBox(wood, [5.3, 3.6, 0.35], [x, 1.8, z - 2.5]);
    for (const side of [-1, 1]) solidBox(wood, [1.5, 3.6, 0.35], [x + side * 1.8, 1.8, z + 2.5]);
    box(group, wood, [5.3, 0.7, 0.35], [x, 3.3, z + 2.5]);
    const top = mesh(new THREE.ConeGeometry(4.1, 2.7, 6), roof, group, x, 4.7, z);
    top.rotation.y = Math.PI / 4;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      rod(group, wood, [x, 6.1, z], [x + Math.cos(a) * 4, 3.4, z + Math.sin(a) * 4], 0.09);
    }
    box(group, glow('#dfad54'), [0.15, 0.3, 0.15], [x - 1.3, 2, z + 2.8]);
    box(group, wood, [2, 0.6, 0.8], [x, 0.3, z - 1.6]);
  }
  if (planet.id === 'invisible-hand') {
    const hull = material('#46515e', { metalness: 0.7 }),
      window = material('#111c30', { emissive: '#15243d', emissiveIntensity: 0.6 });
    box(group, hull, [110, 2, 125], [0, 17, -5]);
    for (const side of [-1, 1]) {
      box(group, hull, [3, 25, 125], [side * 54, 10, -5]);
      for (let z = -55; z < 45; z += 14) {
        rod(group, metal, [side * 51, 0, z], [side * 51, 17, z], 0.5);
        box(group, glow('#9abade'), [0.2, 12, 1], [side * 50, 8, z]);
      }
    }
    box(group, hull, [110, 6, 4], [0, 14, -65]);
    box(group, window, [100, 20, 1], [0, 5, -64]);
    for (const x of [-40, -20, 0, 20, 40]) rod(group, metal, [x, 0, -62], [x, 15, -62], 0.4);
    for (let i = 0; i < 90; i++)
      ellipsoid(
        group,
        glow('#bdccf7'),
        [0.04, 0.04, 0.04],
        [Math.sin(i * 2.4) * 48, 2 + (i % 11), -63]
      );
  } else if (planet.id === 'kashyyyk') {
    for (const [x, z] of [
      [-31, 9],
      [31, -6],
      [-6, -44],
    ])
      hut(layout.mirrored ? -x : x, z);
    const bark = wornMaterial('#51422c');
    mesh(new THREE.CylinderGeometry(10, 19, 150, 20), bark, group, 70, -20, -65);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      rod(
        group,
        bark,
        [70, 15, -65],
        [70 + Math.cos(a) * 35, 28 + i * 2, -65 + Math.sin(a) * 32],
        2,
        0.7
      );
      ellipsoid(group, green, [22, 8, 19], [70 + Math.cos(a) * 28, 36 + i, -65 + Math.sin(a) * 25]);
    }
    for (const deck of layout.decks.filter((d) => d.w <= 8 || d.d <= 8)) {
      for (const side of [-1, 1]) {
        const alongX = deck.w > deck.d;
        rod(
          group,
          bark,
          [deck.x - deck.w / 2, -0.7, deck.z + (side * deck.d) / 2],
          [deck.x + deck.w / 2, -0.7, deck.z + (side * deck.d) / 2],
          0.11
        );
        if (!alongX)
          rod(
            group,
            bark,
            [deck.x + (side * deck.w) / 2, -0.7, deck.z - deck.d / 2],
            [deck.x + (side * deck.w) / 2, -0.7, deck.z + deck.d / 2],
            0.11
          );
      }
    }
  } else if (planet.id === 'rodia') {
    water('#315b37');
    for (const [x, z, r] of [
      [-64, -10, 27],
      [60, -40, 34],
      [0, -90, 40],
    ]) {
      dome(x, -4, z, r, glass);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        rod(
          group,
          brass,
          [x, -4, z],
          [x + Math.cos(a) * r * 0.75, r * 0.6, z + Math.sin(a) * r * 0.75],
          0.13
        );
      }
      tower(x, z, 9, 17, brass);
    }
    for (let i = 0; i < 25; i++) {
      const a = i * 2.4,
        x = Math.sin(a) * (64 + (i % 4) * 7),
        z = Math.cos(a) * (65 + (i % 5) * 6);
      rod(group, green, [x, -8, z], [x + Math.sin(a) * 3, 10 + (i % 8), z], 0.7, 0.2);
      for (const side of [-1, 1])
        rod(group, green, [x, -2, z], [x + side * 4, -5, z + 3], 0.25, 0.06);
      ellipsoid(group, green, [5, 2, 5], [x, 11 + (i % 8), z]);
    }
  } else if (planet.id === 'utapau') {
    const limestone = wornMaterial('#8d765e');
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18,
        x = Math.cos(a) * 85,
        z = Math.sin(a) * 85;
      const cliff = mesh(new THREE.CylinderGeometry(10, 12, 170, 7), limestone, group, x, -45, z);
      cliff.rotation.y = a;
      for (let level = 0; level < 5; level++)
        box(group, dark, [8, 1.3, 1], [x * 0.92, -50 + level * 15, z * 0.92]);
    }
    for (let i = 0; i < 5; i++) {
      const road = mesh(
        new THREE.TorusGeometry(72 + i * 1.6, 0.8, 6, 72),
        metal,
        group,
        0,
        -55 + i * 18,
        0
      );
      road.rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 8; i++)
      rod(group, metal, [-65, -20 + i * 5, -66], [65, -20 + i * 5, -66], 0.17);
  } else if (planet.id === 'naboo') {
    water('#487f84');
    for (const side of [-1, 1]) {
      const x = side * 62;
      tower(x, -60, 19, 22, stone);
      dome(x, 22, -60, 13, brass);
      for (let i = 0; i < 5; i++) {
        const z = -60 + i * 22;
        tower(x, z, 3, 12, stone);
        box(group, stone, [4, 1, 22], [x, 12, z + 10]);
        ellipsoid(group, green, [5, 3, 5], [side * 46, 1.5, z]);
      }
    }
    box(group, stone, [62, 17, 16], [0, 8.5, -81]);
    dome(0, 17, -81, 17, brass);
    for (const x of [-22, -11, 0, 11, 22]) {
      rod(group, stone, [x, 0, -68], [x, 16, -68], 1.1);
    }
    for (const d of layout.decks.filter((d) => d.w > 20 && d.d > 20)) {
      for (const side of [-1, 1]) {
        const x = d.x + side * (d.w / 2 - 2);
        for (const z of [d.z - d.d / 2 + 6, d.z + d.d / 2 - 6]) {
          if (
            layout.nodes.some(([a, b]) => Math.hypot(a - x, b - z) < 6) ||
            Math.hypot(layout.spawn[0] - x, layout.spawn[1] - z) < 6
          )
            continue;
          solidBox(stone, [1, 5, 1], [x, 2.5, z]);
          ellipsoid(group, green, [1.6, 0.7, 1.6], [x, 5.4, z]);
        }
      }
    }
  } else if (planet.id === 'malastare') {
    const fuel = material('#95a13b', { metalness: 0.3, roughness: 0.25 });
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const x = side * (58 + (i % 2) * 12),
          z = -60 + i * 24;
        mesh(new THREE.CylinderGeometry(5, 6, 18, 20), brass, group, x, 9, z);
        dome(x, 18, z, 5, brass);
        rod(group, metal, [x, 14, z], [x + side * 9, 14, z + 20], 0.8);
        const derrick = mesh(
          new THREE.ConeGeometry(5, 32, 4, 1, true),
          metal,
          group,
          x + side * 10,
          16,
          z
        );
        derrick.rotation.y = Math.PI / 4;
        const pool = mesh(new THREE.CircleGeometry(8, 28), fuel, group, x, -0.04, z + 8);
        pool.rotation.x = -Math.PI / 2;
      }
  } else if (planet.id === 'geonosis') {
    ellipsoid(group, material('#9c6340'), [22, 26, 20], [0, 10, -91]);
    for (let i = 0; i < 5; i++)
      mesh(
        new THREE.TorusGeometry(15 + i * 1.4, 0.8, 8, 32),
        brass,
        group,
        0,
        3 + i * 7,
        -80
      ).rotation.x = Math.PI / 2;
    box(group, dark, [13, 15, 4], [0, 7, -69]);
  } else if (planet.id === 'felucia') {
    const flesh = material('#b3926a'),
      petal = material('#9e647d', { side: THREE.DoubleSide });
    rod(group, flesh, [71, -6, -52], [74, 24, -52], 3, 1);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const p = ellipsoid(
        group,
        petal,
        [3, 12, 1],
        [74 + Math.cos(a) * 8, 22, -52 + Math.sin(a) * 8]
      );
      p.rotation.set(Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7);
    }
    ellipsoid(group, glow('#d6bd62'), [5, 3, 5], [74, 23, -52]);
  } else if (planet.id === 'christophsis') {
    for (let i = 0; i < 9; i++) {
      const t = mesh(
        new THREE.CylinderGeometry(1, 7, 35 + (i % 3) * 15, 5),
        material('#69acb1', { metalness: 0.3 }),
        group,
        (i - 4) * 13,
        15,
        -85
      );
      t.rotation.y = i * 0.8;
    }
  } else if (planet.id === 'ryloth') {
    const rock = wornMaterial('#a37750');
    for (const side of [-1, 1]) {
      tower(side * 60, -58, 25, 38, rock);
      ellipsoid(group, rock, [9, 13, 6], [side * 60, 34, -52]);
      for (const eye of [-1, 1])
        ellipsoid(group, dark, [1.6, 1, 0.5], [side * 60 + eye * 3, 36, -46]);
      rod(group, rock, [side * 60 - 7, 38, -52], [side * 60 - 10, 21, -51], 3, 1.2);
    }
    box(group, rock, [110, 10, 12], [0, 44, -80]);
  } else if (planet.id === 'umbara') {
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 16;
      rod(group, dark, [x, 0, -78], [x + 7, 25, -78], 1.5, 0.6);
      const cap = mesh(
        new THREE.TorusGeometry(9, 1.7, 8, 28),
        glow('#586cb1'),
        group,
        x + 7,
        25,
        -78
      );
      cap.rotation.x = Math.PI / 2;
      for (let j = 0; j < 4; j++)
        rod(group, glow('#344d86'), [x + 7 + j, 24, -78], [x + 6 + j, 9, -78], 0.04);
    }
  } else if (planet.id === 'dathomir') {
    const red = wornMaterial('#765450');
    for (const side of [-1, 1]) tower(side * 14, -80, 7, 30, red);
    box(group, red, [38, 7, 8], [0, 30, -80]);
    const ring = mesh(new THREE.TorusGeometry(9, 1, 8, 36), glow('#5bcb79'), group, 0, 17, -77);
    ring.rotation.y = 0.15;
    for (let i = 0; i < 5; i++)
      ellipsoid(group, glow('#5bcb79'), [0.6, 3, 0.6], [(i - 2) * 4, 2, -70]);
  } else if (planet.id === 'ilum') {
    const ice = material('#bad9e2', { metalness: 0.35, roughness: 0.3 });
    for (const side of [-1, 1]) {
      tower(side * 20, -85, 12, 28, ice);
      tower(side * 12, -83, 3, 20, stone);
    }
    box(group, ice, [52, 9, 15], [0, 31, -85]);
    for (let i = 0; i < 6; i++)
      mesh(new THREE.ConeGeometry(1.7, 12, 5), ice, group, (i - 2.5) * 7, 21, -77).rotation.z =
        Math.PI;
  } else if (planet.id === 'serenno') {
    for (const side of [-1, 1]) {
      tower(side * 25, -90, 12, 30, stone);
      mesh(new THREE.ConeGeometry(9, 16, 8), dark, group, side * 25, 37, -90);
    }
    box(group, stone, [40, 20, 17], [0, 10, -90]);
    dome(0, 20, -90, 14, dark);
    for (let i = 0; i < 7; i++) tower((i - 3) * 6, -77, 1.2, 18, stone);
  } else if (planet.id === 'muunilinst') {
    for (let i = 0; i < 11; i++)
      rod(group, stone, [(i - 5) * 7, 0, -79], [(i - 5) * 7, 28, -79], 1.3);
    box(group, stone, [84, 4, 14], [0, 29, -82]);
    const roof = mesh(new THREE.CylinderGeometry(1, 47, 11, 3), stone, group, 0, 36, -82);
    roof.scale.z = 0.35;
    box(group, dark, [68, 20, 10], [0, 10, -88]);
  } else if (planet.id === 'saleucami') {
    const bark = wornMaterial('#6c6552');
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 15;
      ellipsoid(group, bark, [5, 13, 5], [x, 9, -85]);
      rod(group, bark, [x, 14, -85], [x, 31, -85], 0.7, 0.2);
      ellipsoid(group, green, [8, 2, 7], [x, 31, -85]);
    }
    dome(58, 0, 15, 8, stone);
    box(group, dark, [4, 4, 2], [58, 2, 22]);
  } else if (planet.id === 'anaxes') {
    box(group, metal, [90, 22, 20], [0, 11, -87]);
    for (const x of [-30, 0, 30]) {
      box(group, dark, [20, 15, 2], [x, 7.5, -76]);
      box(group, glow('#aa626e'), [20, 0.6, 1], [x, 16, -74]);
    }
    for (const x of [-45, 45]) {
      tower(x, -85, 5, 45, metal);
      rod(group, metal, [x, 42, -85], [x * 0.4, 42, -75], 1);
    }
  } else if (planet.id === 'skako-minor') {
    for (const side of [-1, 1]) {
      ellipsoid(group, metal, [14, 20, 14], [side * 42, 12, -84]);
      for (let i = 0; i < 4; i++)
        rod(group, metal, [side * 42, 4 + i * 6, -72], [0, 4 + i * 6, -72], 1);
    }
    dome(0, 8, -87, 19, glow('#557d67'));
  } else if (planet.id === 'mandalore') {
    const palace = material('#b8b7a1');
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 18;
      tower(x, -90, 13, 25 + (i % 2) * 10, palace);
      const roof = mesh(new THREE.ConeGeometry(10, 14, 4), metal, group, x, 35, -90);
      roof.rotation.y = Math.PI / 4;
    }
    const crest = mesh(new THREE.OctahedronGeometry(8), glow('#bda871'), group, 0, 20, -76);
    crest.scale.set(0.55, 1.4, 0.3);
  } else if (planet.id === 'kamino') {
    for (const side of [-1, 1]) {
      rod(group, metal, [side * 60, -40, -75], [side * 60, 12, -75], 2);
      dome(side * 60, 8, -75, 23, material('#b8c8cd'));
      rod(group, metal, [side * 60, 18, -75], [side * 60, 39, -75], 0.2);
    }
    const bridge = mesh(new THREE.TorusGeometry(35, 1, 8, 40, Math.PI), metal, group, 0, 14, -83);
    bridge.scale.y = 0.4;
  } else if (planet.id === 'cato-neimoidia') {
    for (const side of [-1, 1]) {
      tower(side * 65, -88, 30, 70, stone);
      for (let i = 0; i < 5; i++) box(group, brass, [26, 1, 18], [side * 65, 12 + i * 10, -75]);
    }
    for (let i = 0; i < 3; i++)
      rod(group, metal, [-65, 32 + i * 9, -84], [65, 32 + i * 9, -84], 0.3);
    box(group, stone, [114, 8, 20], [0, 27, -84]);
  } else if (planet.id === 'mygeeto') {
    const ice = material('#bbc5ce');
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 18;
      const bank = mesh(new THREE.CylinderGeometry(4, 8, 35, 6), metal, group, x, 17, -88);
      bank.rotation.y = Math.PI / 6;
      box(group, ice, [12, 1, 12], [x, 35, -88]);
    }
    for (let i = 0; i < 3; i++) box(group, metal, [120, 2, 5], [0, 10 + i * 6, -75 - i * 3]);
  } else if (planet.id === 'teth') {
    const orange = wornMaterial('#a16d45');
    for (let level = 0; level < 4; level++) {
      box(group, orange, [45 - level * 8, 8, 26 - level * 3], [0, 4 + level * 8, -88]);
      box(group, dark, [52 - level * 8, 1.2, 32 - level * 3], [0, 8 + level * 8, -88]);
    }
    rod(group, brass, [0, 32, -88], [0, 48, -88], 0.3);
  }
  registerScenery(group, obstacles, layout);
  consolidateRig(group);
  return ['rodia', 'utapau', 'naboo', 'malastare', 'invisible-hand'].includes(planet.id);
}
