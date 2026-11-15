import { registerScenery } from '../geometry/frontlines-collision.js';
import { layout } from '../../ui/frontlines-layout.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import {
  ellipsoid,
  rod,
  wornMaterial,
  consolidateRig,
} from '../../characters/models/frontlines-models.js';

export function addBattlefieldDetail(scene, planet, obstacles = []) {
  const group = new THREE.Group();
  scene.add(group);
  const stone = wornMaterial(planet.ground),
    steel = wornMaterial('#68717a', 0.5),
    dark = material('#303a3b'),
    leaf = material('#536f46'),
    amber = material('#d09b50', { emissive: '#72441c', emissiveIntensity: 0.35 });
  const green = ['forest', 'fungal', 'alien', 'scrub'].includes(planet.biome);
  if (green) {
    for (let i = 0; i < 30; i++) {
      const side = i % 2 ? -1 : 1,
        x = side * (25 + (i % 8) * 3),
        z = -52 + i * 3.1;
      if (planet.biome === 'forest') {
        for (let j = 0; j < 3; j++)
          rod(group, stone, [x, 1.5, z], [x + side * (3 + j), 0.1, z + (j - 1) * 3], 0.28, 0.5);
        rod(group, stone, [x, 11, z], [x + side * 4, 15, z + 4], 0.4, 0.17);
      }
      for (let j = 0; j < 5; j++) {
        const angle = j * 1.25 + i;
        const frond = ellipsoid(
          group,
          leaf,
          [0.16, 1.1, 0.035],
          [x + Math.sin(angle), 0.5, z + Math.cos(angle)]
        );
        frond.rotation.z = Math.sin(angle) * 0.8;
        frond.rotation.y = angle;
      }
      if (planet.biome === 'fungal' || planet.biome === 'alien') {
        const spore = material(planet.biome === 'alien' ? '#626ab4' : '#d7a267', {
          emissive: planet.biome === 'alien' ? '#3545a5' : '#402f15',
          emissiveIntensity: 0.5,
        });
        for (let j = 0; j < 3; j++) {
          const stalk = rod(
            group,
            stone,
            [x + j * 0.5, 0.1, z],
            [x + j * 0.6, 1 + j * 0.4, z],
            0.07
          );
          const cap = ellipsoid(group, spore, [0.5, 0.18, 0.5], [stalk.position.x, 1 + j * 0.4, z]);
          cap.rotation.z = 0.1 * j;
        }
      }
    }
  } else if (planet.biome === 'crystal') {
    for (let i = 0; i < 18; i++)
      for (let j = 0; j < 3; j++) {
        const crystal = mesh(
          new THREE.CylinderGeometry(0.05, 0.65, 2 + j * 1.7, 5),
          material(j % 2 ? '#69b5b7' : '#7db1a9', { metalness: 0.3, roughness: 0.25 }),
          group,
          (i % 2 ? 1 : -1) * (29 + (i % 5) * 3) + j,
          1 + j * 0.7,
          -50 + i * 5
        );
        crystal.rotation.z = (j - 1) * 0.2;
      }
  } else if (['desert', 'mesa'].includes(planet.biome)) {
    for (let i = 0; i < 14; i++) {
      const x = (i % 2 ? 1 : -1) * (31 + (i % 4) * 4),
        z = -55 + i * 7;
      for (let layer = 0; layer < 4; layer++) {
        const rock = mesh(
          new THREE.DodecahedronGeometry(4.5 - layer * 0.6, 1),
          stone,
          group,
          x,
          layer * 1.35,
          z
        );
        rock.scale.set(1, 0.35, 1.2);
        rock.rotation.y = layer * 0.23;
      }
    }
    if (planet.biome === 'desert')
      for (const x of [-33, 33]) {
        box(group, dark, [2, 15, 2], [x, 7.5, -39]);
        box(group, steel, [16, 1, 2], [x + Math.sign(x) * 5, 15, -39]);
        rod(group, dark, [x + Math.sign(x) * 10, 15, -39], [x + Math.sign(x) * 10, 8, -39], 0.1);
        for (let i = 0; i < 3; i++)
          rod(group, steel, [x - 3 + i * 2, 0.1, -44], [x - 3 + i * 2, 5, -44], 0.35);
      }
  }
  if (['city', 'industrial', 'ice'].includes(planet.biome)) {
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const x = side * (32 + (i % 2) * 5),
          z = -50 + i * 17;
        box(group, steel, [9, 13 + (i % 3) * 4, 8], [x, 6.5 + (i % 3) * 2, z]);
        for (let floor = 0; floor < 4; floor++)
          for (let w = 0; w < 4; w++)
            box(group, amber, [0.35, 0.7, 0.03], [x + (w - 1.5) * 1.7, 2 + floor * 3, z + 4.02]);
        for (const edge of [-1, 1]) box(group, dark, [0.35, 14, 8.3], [x + edge * 4.3, 7, z]);
        for (let j = 0; j < 3; j++)
          box(group, dark, [1, 0.12, 2], [x + (j - 1) * 2, 14 + (i % 3) * 4, z]);
      }
    if (planet.biome !== 'city')
      for (const side of [-1, 1]) {
        rod(group, steel, [side * 26, 0.4, 30], [side * 26, 0.4, -47], 0.25);
        for (let z = -40; z < 30; z += 10) box(group, dark, [1.1, 0.6, 0.8], [side * 26, 0.25, z]);
      }
  }
  // Ground scars and discarded equipment provide scale without obstructing navigation.
  if (!['ocean', 'city'].includes(planet.biome)) {
    for (let i = 0; i < 18; i++) {
      const x = (i % 2 ? -1 : 1) * (8 + ((i * 7) % 17)),
        z = -47 + ((i * 11) % 78);
      const scar = mesh(
        new THREE.CircleGeometry(0.5 + (i % 3) * 0.35, 12),
        material('#3b342d', { transparent: true, opacity: 0.27, depthWrite: false }),
        group,
        x,
        0.023,
        z
      );
      scar.rotation.x = -Math.PI / 2;
      scar.scale.y = 0.5;
      if (i % 3 === 0) {
        const wreck = box(group, steel, [0.45, 0.16, 0.7], [x + 0.7, 0.1, z]);
        wreck.rotation.y = i;
        rod(group, dark, [x, 0.1, z], [x + 1, 0.2, z + 0.5], 0.03);
      }
    }
  }
  registerScenery(group, obstacles, layout, { clearObjectives: true });
  consolidateRig(group);
}
