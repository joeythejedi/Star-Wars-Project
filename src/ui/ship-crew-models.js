import { THREE, material, mesh, box } from '../world/geometry/frontlines-primitives.js';
import { createActor } from '../characters/models/shared-character-actors.js';
import { buildHero } from '../characters/models/frontlines-models.js';
import { installCharacterSkin } from '../characters/models/character-skin.js';

// Original adult crew share the humanoid skeleton, never a named hero's downloaded skin.
export function createCrewActor(person, scene) {
  if (person.missionLead) {
    const actor = createActor(person.kind, scene, { authored: false });
    actor.weapon && (actor.weapon.visible = false);
    actor.offhand && (actor.offhand.visible = false);
    projectArchive(actor);
    actor.root.userData.crew = person.id;
    return actor;
  }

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
  if (person.species === 'human' && person.style !== 'duchess') {
    const uniform = material('#34495b', { roughness: 0.7 });
    box(actor.body, uniform, [0.66, 0.76, 0.46], [0, 1.55, 0]);
    if (person.style === 'admiral') {
      const silver = material('#bfc7d0');
      mesh(new THREE.SphereGeometry(0.265, 12, 8), silver, actor.head, 0, 0.1, 0.08).scale.set(
        1,
        0.7,
        0.8
      );
      box(actor.head, silver, [0.26, 0.045, 0.05], [0, -0.12, -0.24]);
      for (const side of [-1, 1])
        box(actor.head, silver, [0.12, 0.025, 0.035], [side * 0.12, 0.045, -0.245]);
    } else {
      mesh(new THREE.CylinderGeometry(0.25, 0.23, 0.18, 20), uniform, actor.head, 0, 0.24, 0.02);
      box(actor.head, uniform, [0.46, 0.035, 0.22], [0, 0.16, -0.21]);
    }
    box(actor.body, material('#bdc5cb'), [0.15, 0.08, 0.025], [-0.16, 1.77, -0.245]);
    for (let i = 0; i < 3; i++)
      box(
        actor.body,
        material(i % 2 ? '#d9b253' : '#508bc2'),
        [0.035, 0.035, 0.015],
        [-0.21 + i * 0.05, 1.77, -0.265]
      );
  }
  if (person.style === 'duchess') {
    const gown = material('#344e8a'),
      silver = material('#b9c7df'),
      hair = material('#dfc389');
    actor.root.traverse((o) => {
      if (o.isMesh && ['433029', '493428'].includes(o.material?.color?.getHexString()))
        o.visible = false;
    });
    mesh(new THREE.ConeGeometry(0.53, 1.25, 18, 1, true), gown, actor.body, 0, 0.65, 0);
    box(actor.body, gown, [0.64, 0.65, 0.43], [0, 1.45, 0]);
    box(actor.body, silver, [0.08, 0.5, 0.04], [0, 1.4, -0.23]);
    for (const side of [-1, 1]) {
      mesh(
        new THREE.SphereGeometry(0.21, 12, 8),
        hair,
        actor.head,
        side * 0.18,
        0.15,
        0.06
      ).scale.set(1, 1.25, 0.8);
      box(actor.head, silver, [0.055, 0.24, 0.05], [side * 0.19, 0.32, -0.08]);
    }
    mesh(new THREE.SphereGeometry(0.05, 8, 6), silver, actor.head, 0, 0.31, -0.18);
  }
  if (person.archive) projectArchive(actor);
  actor.root.userData.crew = person.id;
  installCharacterSkin(actor);
  return actor;
}

function projectArchive(actor) {
  const originals = new Map();
  actor.root.traverse((o) => {
    if (!o.material) return;
    const copy = (source) => {
      if (!originals.has(source)) {
        const m = source.clone();
        m.transparent = true;
        m.opacity = 0.72;
        m.depthWrite = false;
        if (m.emissive) {
          m.emissive.set('#2675aa');
          m.emissiveIntensity = 0.3;
        }
        originals.set(source, m);
      }
      return originals.get(source);
    };
    o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material);
  });
  mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.12, 24), material('#26384b'), actor.root, 0, 0.02, 0);
  actor.root.userData.archiveProjection = true;
}
