import { createLavaMaterial } from '../../world/environment/lava-material.js';
import { buildReinforcementTheatre } from './reinforcement-theatre-world.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { rod } from '../../characters/models/frontlines-models.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
import { createHazardArenaLayout } from './hazard-arena-content.js';
export function buildHazardArenaWorld(scene, planet) {
  if (buildReinforcementTheatre(scene, planet)) return true;
  const layout = createHazardArenaLayout(planet.id);
  if (!layout) return false;
  const root = new THREE.Group();
  root.name = 'arena-stadium-' + planet.id;
  scene.add(root);
  const ice = planet.id === 'arena-ilum-caves',
    lava = planet.id === 'arena-mustafar-river',
    stone = material(ice ? '#a7ccd9' : lava ? '#484347' : '#875032', {
      roughness: ice ? 0.35 : 0.8,
      metalness: ice ? 0.15 : 0.1,
    }),
    dark = material(ice ? '#16364e' : lava ? '#20252b' : '#3e251c'),
    trim = material(ice ? '#5593b7' : lava ? '#7a858a' : '#b98d50', { metalness: 0.4 }),
    glow = material('#70d5ff', { emissive: '#319cde', emissiveIntensity: 1.2 });
  for (const d of layout.decks) {
    box(root, stone, [d.w, 0.8, d.d], [d.x, -0.4, d.z]);
    if (ice) {
      box(root, trim, [d.w, 0.15, 0.2], [d.x, 0.02, d.z - d.d / 2 + 0.2]);
      box(root, trim, [d.w, 0.15, 0.2], [d.x, 0.02, d.z + d.d / 2 - 0.2]);
      for (let z = d.z - d.d / 2 + 2; z < d.z + d.d / 2; z += 5)
        box(root, trim, [d.w, 0.012, 0.035], [d.x, 0.008, z]);
    } else if (lava) {
      for (let z = d.z - d.d / 2 + 2; z < d.z + d.d / 2; z += 4)
        box(root, trim, [d.w, 0.02, 0.08], [d.x, 0.012, z]);
      for (const side of [-1, 1])
        box(root, trim, [0.2, 0.12, d.d], [d.x + side * (d.w / 2 - 0.15), 0.04, d.z]);
    } else
      for (let x = d.x - d.w / 2 + 0.5; x < d.x + d.w / 2; x += 1.2)
        box(root, dark, [0.025, 0.015, d.d], [x, 0.012, d.z]);
  }
  if (lava) {
    const molten = material('#ff6327', {
      emissive: '#ff350b',
      emissiveIntensity: 1,
      toneMapped: false,
      roughness: 0.4,
    });
    const lavaFlow = createLavaMaterial();
    root.userData.lavaFlow = lavaFlow;
    const river = mesh(new THREE.PlaneGeometry(280, 300), lavaFlow, root, 0, -7, -5);
    river.rotation.x = -Math.PI / 2;
    river.castShadow = false;
    for (const x of [-42, 42])
      for (const z of [-38, -5, 28]) {
        const post = box(root, dark, [3, 15, 3], [x, 7.5, z]);
        post.userData.hazardSolid = post.userData.dynamic = true;
        rod(root, trim, [x, 14, z], [x > 0 ? 22 : -22, 14, z], 0.5);
        box(root, trim, [5, 1, 6], [x, -0.7, z]);
      }
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        rock = mesh(
          new THREE.ConeGeometry(10 + (i % 6), 16 + (i % 7), 5),
          dark,
          root,
          Math.sin(a) * 85,
          0,
          -5 + Math.cos(a) * 85
        );
      rock.rotation.y = a;
    }
    for (const x of [-14.8, 14.8])
      for (let z = -45; z <= 35; z += 10) box(root, molten, [0.18, 0.12, 2], [x, 0.04, z]);
    for (const z of [-30, 22])
      for (const side of [-1, 1])
        box(root, material('#e2bb5d'), [28, 0.04, 0.2], [0, 0.04, z + side * 3.2]);
    const glowLight = new THREE.PointLight('#ff6328', 55, 120, 1.5);
    glowLight.position.set(0, -2, -5);
    root.add(glowLight);
    root.userData.lavaMaterial = molten;
  } else if (ice) {
    // Vertical walls reveal the exact lethal central opening: twenty metres across.
    for (const [x, z, w, d] of [
      [-10, -5, 0.7, 20],
      [10, -5, 0.7, 20],
      [0, -15, 20, 0.7],
      [0, 5, 20, 0.7],
    ])
      box(root, dark, [w, 32, d], [x, -16, z]);
    const abyss = mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.MeshBasicMaterial({ color: '#020a1a' }),
      root,
      0,
      -32,
      -5
    );
    abyss.rotation.x = -Math.PI / 2;
    const shelf = mesh(new THREE.TorusGeometry(41, 10, 8, 56), stone, root, 0, 30, -5);
    shelf.rotation.x = Math.PI / 2;
    shelf.scale.z = 0.75;
    for (let i = 0; i < 44; i++) {
      const a = (i * Math.PI) / 22,
        x = Math.sin(a) * 55,
        z = -5 + Math.cos(a) * 55;
      const cliff = mesh(
        new THREE.ConeGeometry(8 + (i % 3), 26 + 11 * Math.sin(7 * i), 7),
        stone,
        root,
        x,
        12,
        z
      );
      cliff.rotation.y = i * 0.71;
      cliff.rotation.z = Math.sin(i * 2.5) * 0.34;
      cliff.position.y = cliff.geometry.parameters.height * 0.42;
      const crystal = mesh(
        new THREE.ConeGeometry(1 + (i % 3) * 0.35, 5 + (i % 4), 5),
        i % 4 ? trim : glow,
        root,
        x * 0.78,
        2.5 + (i % 4) * 0.5,
        -5 + (z + 5) * 0.78
      );
      crystal.rotation.z = Math.sin(i) * 0.35;
      const icicle = mesh(
        new THREE.ConeGeometry(0.93 + Math.sin(i) * 0.51, 9 + 6 * Math.sin(5 * i), 5),
        stone,
        root,
        x * 0.69,
        24,
        -5 + (z + 5) * 0.69
      );
      icicle.rotation.z = Math.PI;
    }
    for (const x of [-9.6, 9.6])
      for (const z of [-14.6, 4.6]) {
        const lamp = mesh(new THREE.IcosahedronGeometry(0.35, 1), glow, root, x, 0.4, z);
        lamp.name = 'chasm-edge-light';
      }
    const ceiling = mesh(
      new THREE.CylinderGeometry(58, 58, 1, 48, 1, false),
      dark,
      root,
      0,
      29,
      -5
    );
    ceiling.scale.z = 1.05;
    const light = new THREE.PointLight('#67c9ff', 35, 95, 1.5);
    light.position.set(0, 12, -5);
    root.add(light);
  } else {
    // Khetanna hull and its satellite skiffs. All sand remains well below the kill plane.
    for (const [x, z, w, d] of [
      [0, -5, 44, 72],
      [-32, -14, 14, 24],
      [32, 19, 14, 24],
    ]) {
      const hull = mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.31, 7, 8), stone, root, x, -4, z);
      hull.scale.z = d / w;
      hull.rotation.y = Math.PI / 8;
      for (const sign of [-1, 1]) {
        for (const end of [-1, 1])
          box(root, trim, [0.3, 1, 3], [x + sign * (w / 2 - 0.4), 0.6, z + end * (d / 2 - 2)]);
        // Leave broad, readable jump windows between the ships.
        for (const dz of [-d / 2 + 2, d / 2 - 2])
          rod(
            root,
            trim,
            [x + sign * (w / 2 - 0.4), 0, z + dz],
            [x + sign * (w / 2 - 0.4), 2, z + dz],
            0.13
          );
      }
    }
    for (const x of [-21.6, 21.6]) {
      // Clear the side rails opposite both skiffs; the narrow end gangways stay optional.
      box(root, stone, [0.7, 1.5, 10], [x, 0.7, -33]);
      box(root, stone, [0.7, 1.5, 7], [x, 0.7, 25]);
    }
    const sailMat = material('#a85a36', { side: THREE.DoubleSide, roughness: 0.85 });
    for (const z of [-17, 7]) {
      const mast = rod(root, trim, [0, 0, z], [0, 24, z], 0.25);
      mast.userData.hazardSolid = mast.userData.dynamic = true;
      rod(root, trim, [-18, 21, z], [18, 21, z], 0.2);
      const vertices = new Float32Array([-18, 21, z, 18, 21, z, 13, 10, z + 3, -13, 10, z + 3]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.computeVertexNormals();
      root.add(new THREE.Mesh(g, sailMat));
      for (const x of [-18, 18]) rod(root, dark, [x, 21, z], [0, 2, z + 8], 0.045);
    }
    box(root, dark, [12, 6, 8], [0, 3, -36]);
    box(root, trim, [13, 0.4, 9], [0, 6, -36]);
    for (let i = 0; i < 6; i++) box(root, trim, [1.2, 0.6, 0.2], [-4 + i * 1.6, 3, -31.9]);
    const sand = mesh(
      new THREE.PlaneGeometry(600, 600, 1, 1),
      material('#d4ae73', { roughness: 1 }),
      root,
      0,
      -24,
      0
    );
    sand.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 20; i++) {
      const dune = mesh(
        new THREE.SphereGeometry(16, 12, 6),
        material(i % 2 ? '#c79c60' : '#dfbb7f'),
        root,
        Math.sin(i * 2.4) * 140,
        -25,
        Math.cos(i * 2.4) * 140
      );
      dune.scale.set(2, 0.35, 1);
    }
    const pit = mesh(new THREE.CircleGeometry(13, 40), dark, root, -68, -23.8, 0);
    pit.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      rod(
        root,
        stone,
        [-68 + Math.sin(a) * 11, -23, Math.cos(a) * 11],
        [-68 + Math.sin(a) * 7, -21, Math.cos(a) * 7],
        0.35
      );
    }
  }
  consolidateRig(root);
  root.traverse((o) => {
    o.userData.noMoveCollision = true;
    o.userData.noCombatCollision = !o.userData.hazardSolid;
  });
  root.userData.noCombatCollision = false;
  scene.userData.arenaScenery = root;
  return true;
}
