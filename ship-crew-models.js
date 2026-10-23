import { THREE, material, mesh, box } from './frontlines-primitives.js';
import { createActor } from './geonosis-actors.js';
import { buildHero } from './frontlines-models.js';
import { installCharacterSkin } from './character-skin.js';

// Original adult crew share the humanoid skeleton, never a named hero's downloaded skin.
export function createCrewActor(person, scene) {
  if (person.species === 'clone') return createActor(person.kind, scene, { authored: false });
  const actor = buildHero(person.kind, scene);
  actor.weapon && (actor.weapon.visible = false);
  actor.offhand && (actor.offhand.visible = false);

  const skin =
    person.species === 'twilek' ? '#5fba79' : person.species === 'togruta' ? '#df87aa' : '#bb957f';
  const uniforms = new Set(['c3987c', 'c77c4d']);
  actor.root.traverse((object) => {
    if (!object.isMesh || !object.material?.color) return;
    const hex = object.material.color.getHexString();
    object.material = object.material.clone();
    if (uniforms.has(hex)) object.material.color.set(skin);
    if (person.species === 'human' && hex === '38312d') object.material.color.set('#34495b');
    if (person.species === 'twilek' && hex === '433029') {
      object.visible = false;
      object.userData.dynamic = true;
    }
    if (person.species === 'human' && ['493428'].includes(hex)) {
      object.visible = false;
      object.userData.dynamic = true;
    }
  });
  if (person.species === 'twilek') {
    const green = material(skin);
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.17, 0.16, 0.08),
        new THREE.Vector3(side * 0.29, -0.1, 0.16),
        new THREE.Vector3(side * 0.32, -0.48, 0.23),
        new THREE.Vector3(side * 0.26, -0.87, 0.14),
      ]);
      mesh(new THREE.TubeGeometry(curve, 20, 0.105, 10, false), green, actor.head);
    }
    const band = mesh(
      new THREE.CylinderGeometry(0.247, 0.247, 0.09, 24),
      material('#344455'),
      actor.head,
      0,
      0.13,
      0
    );
    band.rotation.x = 0.12;
  }
  if (person.species === 'human') {
    const uniform = material('#34495b', { roughness: 0.7 });
    box(actor.body, uniform, [0.66, 0.76, 0.46], [0, 1.55, 0]);
    mesh(new THREE.CylinderGeometry(0.25, 0.23, 0.18, 20), uniform, actor.head, 0, 0.24, 0.02);
    box(actor.head, uniform, [0.46, 0.035, 0.22], [0, 0.16, -0.21]);
    box(actor.body, material('#bdc5cb'), [0.15, 0.08, 0.025], [-0.16, 1.77, -0.245]);
    for (let i = 0; i < 3; i++)
      box(
        actor.body,
        material(i % 2 ? '#d9b253' : '#508bc2'),
        [0.035, 0.035, 0.015],
        [-0.21 + i * 0.05, 1.77, -0.265]
      );
  }
  actor.root.userData.crew = person.id;
  installCharacterSkin(actor);
  return actor;
}
