import { createLavaMaterial } from '../environment/lava-material.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { registerScenery } from '../geometry/frontlines-collision.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';

export function buildVaderFortress(scene, planet, obstacles, layout) {
  if (planet.id !== 'vader-fortress') return false;
  const group = new THREE.Group();
  scene.add(group);
  const basalt = material('#222127', { metalness: 0.35, roughness: 0.65 });
  const steel = material('#46434a', { metalness: 0.7 });
  const red = material('#e35435', { emissive: '#f04820', emissiveIntensity: 1.8 });
  // Towers sit beyond the walkable courtyard; the gate between them stays open.
  for (const side of [-1, 1]) {
    const tower = mesh(new THREE.CylinderGeometry(4, 10, 62, 4), basalt, group, side * 17, 25, -59);
    tower.rotation.y = Math.PI / 4;
    tower.rotation.z = side * 0.06;
    box(group, steel, [3, 33, 2], [side * 17, 17, -51]);
    box(group, red, [0.28, 23, 0.1], [side * 17, 23, -49.9]);
    for (let i = 0; i < 6; i++) box(group, basalt, [7, 3, 6], [side * 32, 1.5, -48 + i * 7]);
    for (const z of [-12, -35]) {
      box(group, steel, [2.3, 8, 3], [side * 34, 4, z]);
      box(group, red, [0.18, 5, 0.1], [side * 34, 4.3, z + 1.55]);
    }
    for (let i = 0; i < 8; i++) {
      const p = mesh(
        new THREE.ConeGeometry(5 + (i % 3), 19 + (i % 4) * 4, 6),
        basalt,
        group,
        side * (52 + (i % 3) * 9),
        3,
        -64 + i * 16
      );
      p.rotation.z = side * 0.14;
    }
  }
  box(group, basalt, [17, 3, 4], [0, 11, -53]);
  box(group, red, [9, 0.15, 0.1], [0, 9.6, -50.9]);
  // Inset deck strips are visual only; they never obstruct the causeway.
  for (const side of [-1, 1])
    for (let z = 39; z > -10; z -= 5) {
      const strip = box(group, red, [0.15, 0.035, 2.7], [side * 4.8, 0.04, z]);
      strip.userData.noMovementCollision = true;
      strip.userData.noCombatCollision = true;
    }
  for (const x of [-26, 26]) {
    box(group, steel, [5, 1.8, 3], [x, 0.9, -37]);
    box(group, red, [3, 0.15, 0.1], [x, 1.4, -35.45]);
  }
  const lava = createLavaMaterial();
  const flow = mesh(new THREE.PlaneGeometry(350, 350), lava, scene, 0, -5, -10);
  flow.rotation.x = -Math.PI / 2;
  flow.userData.noCombatCollision = true;
  flow.userData.noMovementCollision = true;
  flow.onBeforeRender = () => {
    lava.uniforms.time.value = performance.now() / 1000;
  };
  for (const z of [22, -12, -42]) {
    const light = new THREE.PointLight('#ff6427', 35, 35, 1.5);
    light.position.set(0, 3, z);
    scene.add(light);
  }
  registerScenery(group, obstacles, layout, { clearObjectives: true });
  consolidateRig(group);
  return true;
}
