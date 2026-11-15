import { registerScenery } from '../geometry/frontlines-collision.js';
import { layout as defaultLayout } from '../../ui/frontlines-layout.js';
import { addBattlefieldDetail } from './frontlines-detail.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';

export function dressPlanet(scene, planet, obstacles, floorAt = () => 0, layout = defaultLayout) {
  addBattlefieldDetail(scene, planet, obstacles);
  const group = new THREE.Group();
  if (
    ['ocean', 'monastery', 'urban', 'marsh', 'sanctuary', 'farmstead', 'fortress'].includes(
      planet.biome
    )
  ) {
    scene.add(group);
    return group;
  }
  scene.add(group);
  const stone = material(planet.ground),
    steel = material('#58616b', { metalness: 0.45 }),
    foliage = material('#45664c');
  const glow = material(planet.biome === 'alien' ? '#80b5e8' : '#6ebdb0', {
    emissive: planet.biome === 'alien' ? '#536cc1' : '#317d72',
    emissiveIntensity: 0.7,
  });
  const type = planet.biome;
  for (let i = 0; i < 30; i++) {
    const side = i % 2 === 0 ? -1 : 1,
      x = side * (29 + ((i * 13) % 25)),
      z = -65 + ((i * 17) % 110);
    if (['forest', 'fungal', 'alien', 'scrub', 'marsh'].includes(type)) {
      const h = type === 'forest' ? 18 + (i % 5) * 3 : 4 + (i % 5);
      const trunk = mesh(new THREE.CylinderGeometry(0.5, 1.2, h, 7), stone, group, x, h / 2, z);
      if (type === 'forest') {
        mesh(new THREE.SphereGeometry(5 + (i % 3), 8, 6), foliage, group, x, h, z);
        trunk.scale.x = trunk.scale.z = 1.7;
      } else {
        const cap = mesh(
          new THREE.SphereGeometry(2 + (i % 3), 10, 7),
          type === 'scrub' ? foliage : glow,
          group,
          x,
          h,
          z
        );
        cap.scale.y = 0.3;
      }
    } else if (type === 'crystal') {
      const crystal = mesh(
        new THREE.CylinderGeometry(0, 2 + (i % 3), 12 + (i % 11), 5),
        glow,
        group,
        x,
        6 + (i % 6),
        z
      );
      crystal.rotation.z = side * 0.18;
    } else if (['city', 'industrial', 'ice'].includes(type)) {
      const h = 12 + (i % 17);
      box(group, steel, [5, h, 6], [x, h / 2, z]);
      for (let j = 0; j < 4; j++) box(group, glow, [5.05, 0.15, 6.05], [x, 3 + j * 4, z]);
    } else {
      const rock = mesh(new THREE.DodecahedronGeometry(3 + (i % 4), 0), stone, group, x, 2, z);
      rock.scale.y = type === 'mesa' ? 2 : 1;
    }
  }
  // Each theatre has a different traversable cover layout, rather than just a colour swap.
  const layouts = {
    crystal: [
      [-12, 7],
      [13, -17],
      [-16, -29],
    ],
    fungal: [
      [13, 4],
      [-14, -14],
      [12, -33],
    ],
    alien: [
      [-17, 10],
      [15, -8],
      [-12, -32],
    ],
    coast: [
      [13, 9],
      [-15, -5],
      [14, -30],
    ],
    mesa: [
      [-13, 6],
      [14, -12],
      [-17, -35],
    ],
    forest: [
      [15, 3],
      [-16, -15],
      [15, -35],
    ],
    ice: [
      [-16, 8],
      [15, -15],
      [-13, -29],
    ],
    city: [
      [14, 7],
      [-16, -7],
      [12, -30],
    ],
    scrub: [
      [-13, 9],
      [14, -14],
      [-14, -30],
    ],
    industrial: [
      [14, 4],
      [-14, -14],
      [13, -31],
    ],
  };
  for (const [x, z] of layouts[type] || []) {
    if (floorAt(x, z, 2) === null) continue;
    if (['forest', 'fungal', 'alien'].includes(type))
      mesh(new THREE.CylinderGeometry(1.2, 1.6, 5, 8), stone, group, x, 2.5, z);
    else box(group, type === 'crystal' ? glow : steel, [3, 2.4, 3], [x, 1.2, z]);
    obstacles.push({ x, z, w: 1.6, d: 1.6, h: 3 });
  }
  if (type === 'coast') {
    const water = mesh(
      new THREE.PlaneGeometry(50, 200),
      material('#497f99', { metalness: 0.7, roughness: 0.2 }),
      group,
      -78,
      -0.15,
      0
    );
    water.rotation.x = -Math.PI / 2;
  }
  if (type === 'city')
    for (const side of [-1, 1]) {
      const arch = mesh(
        new THREE.TorusGeometry(20, 2, 8, 24, Math.PI),
        steel,
        group,
        side * 48,
        5,
        -35
      );
      arch.rotation.z = side * 0.1;
    }
  if (type === 'industrial')
    for (const x of [-27, 27])
      for (let i = 0; i < 4; i++)
        mesh(new THREE.CylinderGeometry(1, 1, 18, 10), steel, group, x, 9, -15 - i * 10);
  registerScenery(group, obstacles, layout, { clearObjectives: true });
  consolidateRig(group);
  return group;
}
