import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { registerScenery } from '../geometry/frontlines-collision.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';

export function buildHuntersWitchesWorld(scene, planet, obstacles, layout) {
  if (!['dathomir-sanctuary', 'felucia-farmstead'].includes(planet.id)) return false;
  const group = new THREE.Group();
  scene.add(group);
  const sanctuary = planet.id === 'dathomir-sanctuary';
  const stone = material(sanctuary ? '#65454d' : '#a9a27a'),
    dark = material('#3b3940'),
    wood = material('#6b6041');
  const glow = material(sanctuary ? '#85ef96' : '#d0b772', {
    emissive: sanctuary ? '#4baf60' : '#6a5627',
    emissiveIntensity: 0.8,
  });
  function pillar(x, z, h, r = 1.2) {
    return mesh(new THREE.CylinderGeometry(r * 0.7, r, h, 9), stone, group, x, h / 2, z);
  }
  if (sanctuary) {
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const p = pillar(side * (38 + (i % 2) * 4), -48 + i * 13, 15 + (i % 3) * 5, 3.5);
        p.rotation.z = side * 0.1;
        const root = mesh(
          new THREE.ConeGeometry(2, 11, 7),
          dark,
          group,
          side * 43,
          5,
          -42 + i * 13
        );
        root.rotation.z = side * 0.35;
      }
    // Separated arch legs leave traversable openings; lintels are above player height.
    for (const [x, z] of [
      [-28, -1],
      [27, -15],
      [0, -35],
    ]) {
      for (const side of [-1, 1]) pillar(x + side * 5, z, 7, 0.8);
      box(group, stone, [11, 1.2, 1.6], [x, 7, z]);
      for (let i = 0; i < 3; i++)
        box(group, glow, [0.12, 0.65, 0.06], [x - 0.7 + i * 0.7, 6.85, z + 0.84]);
    }
    const well = mesh(new THREE.CylinderGeometry(6, 7, 0.5, 40), dark, group, 0, 0.25, -14);
    const ichor = mesh(
      new THREE.CircleGeometry(5.8, 40),
      new THREE.MeshBasicMaterial({
        color: '#6fe785',
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
      }),
      group,
      0,
      0.52,
      -14
    );
    ichor.rotation.x = -Math.PI / 2;
    ichor.userData.noMovementCollision = true;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      pillar(Math.cos(a) * 8, -14 + Math.sin(a) * 8, 1.1, 0.3);
    }
    // Burial chambers are small solid alcoves, separated from both side routes.
    for (let i = 0; i < 5; i++) {
      const x = -39 + i * 7;
      box(group, stone, [4, 2.4, 2.8], [x, 1.2, -52]);
      box(group, glow, [1, 0.12, 0.06], [x, 1.7, -50.55]);
    }
    well.userData.feature = 'ichor-well';
    for (const [x, z] of [
      [0, -14],
      [-28, -9],
      [27, -23],
    ]) {
      const lantern = new THREE.PointLight('#79ed91', 22, 19, 1.5);
      lantern.position.set(x, 2, z);
      scene.add(lantern);
    }
  } else {
    for (const [x, z] of [
      [-37, 9],
      [36, 16],
      [-36, -34],
      [35, -37],
      [0, -52],
    ]) {
      mesh(new THREE.CylinderGeometry(3.3, 4, 4.4, 18), stone, group, x, 2.2, z);
      mesh(new THREE.ConeGeometry(5.2, 2.7, 22), wood, group, x, 5.75, z);
      box(group, dark, [1.1, 2.3, 0.08], [x, 1.15, z + 3.6]);
      for (const side of [-1, 1])
        box(group, glow, [0.7, 0.6, 0.08], [x + side * 1.8, 2.7, z + 3.35]);
    }
    // Crop beds create low, jumpable cover, with broad east/west lanes between them.
    for (const x of [-22, 22])
      for (const z of [8, -25]) {
        box(group, wood, [10, 0.55, 8], [x, 0.275, z]);
        for (let row = 0; row < 3; row++)
          for (let i = 0; i < 8; i++) {
            const crop = mesh(
              new THREE.ConeGeometry(0.2, 0.9, 5),
              material(row % 2 ? '#8baf58' : '#c0bc6e'),
              group,
              x - 4 + i * 1.1,
              1,
              z - 2.5 + row * 2.5
            );
            crop.rotation.z = 0.12 * Math.sin(i);
          }
      }
    for (const x of [-7, 7]) {
      box(group, stone, [0.45, 0.45, 65], [x, 0.225, -6]);
      for (let z = -34; z <= 20; z += 9) box(group, wood, [1.2, 0.8, 1.2], [x, 0.4, z]);
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 8; i++) {
        const x = side * (44 + (i % 2) * 3),
          z = -50 + i * 13,
          h = 5 + (i % 4);
        pillar(x, z, h, 0.5);
        const cap = mesh(
          new THREE.SphereGeometry(3.8, 14, 8),
          material(i % 2 ? '#d98d75' : '#729fa9'),
          group,
          x,
          h,
          z
        );
        cap.scale.y = 0.28;
      }
    for (const side of [-1, 1])
      for (const z of [-8, 22]) {
        const x = side * 34;
        mesh(new THREE.CylinderGeometry(0.14, 0.22, 2, 8), material('#417254'), group, x, 1, z);
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const petal = mesh(
            new THREE.SphereGeometry(0.75, 10, 7),
            material(i % 2 ? '#68c1cc' : '#a094d1'),
            group,
            x + Math.cos(a) * 0.6,
            2,
            z + Math.sin(a) * 0.6
          );
          petal.scale.y = 0.28;
        }
        mesh(new THREE.SphereGeometry(0.35, 10, 8), glow, group, x, 2.2, z);
      }
    for (let i = 0; i < 4; i++) box(group, wood, [2.4, 1.4, 2], [17 + i * 3, 0.7, -51]);
  }
  registerScenery(group, obstacles, layout, { clearObjectives: true });
  consolidateRig(group);
  return true;
}
