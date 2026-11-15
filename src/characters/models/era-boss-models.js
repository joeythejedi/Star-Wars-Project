import { THREE, material, mesh } from '../../world/geometry/frontlines-primitives.js';
import { installCharacterFace } from './character-face.js';
export function dressEraBoss(enemy, id) {
  if (
    [
      'boss-cloister-inquisitor',
      'boss-rotunda-infiltrator',
      'boss-relic-thief',
      'boss-outpost-usurper',
      'boss-citadel-mutineer',
      'boss-tide-usurper',
      'boss-brotherhood-champion',
      'boss-academy-exile',
    ].includes(id)
  ) {
    enemy.root.userData.eraVoice = id === 'boss-tide-usurper' ? 'enemy-jedi' : 'enemy-sith';
    const mask = mesh(
      new THREE.SphereGeometry(0.3, 12, 10),
      material(id === 'boss-tide-usurper' ? '#72766d' : '#493f51'),
      enemy.head,
      0,
      0,
      -0.04
    );
    mask.scale.set(1, 1.15, 1);
  }
  if (id === 'boss-ven-zallow') {
    for (const child of [...enemy.head.children]) {
      child.removeFromParent();
      child.traverse((o) => o.geometry?.dispose());
    }
    const skin = material('#d3ac89'),
      hair = material('#352b27');
    const part = (m, s, p) => {
      const o = mesh(new THREE.SphereGeometry(1, 16, 12), m, enemy.head, ...p);
      o.scale.set(...s);
    };
    part(skin, [0.27, 0.31, 0.25], [0, 0, 0]);
    part(hair, [0.27, 0.13, 0.23], [0, 0.23, 0.02]);
    part(hair, [0.1, 0.22, 0.1], [0, -0.16, 0.22]);
    const nose = mesh(new THREE.ConeGeometry(0.045, 0.12, 8), skin, enemy.head, 0, -0.015, -0.25);
    nose.rotation.x = -Math.PI / 2;
    enemy.face = installCharacterFace('quigon', enemy.head);
    enemy.root.userData.eraVoice = 'enemy-jedi';
  }
  if (['boss-sith-inquisitor', 'boss-forge-warrior', 'boss-generator-duelist'].includes(id)) {
    enemy.root.userData.eraVoice = 'enemy-sith';
    if (enemy.blade)
      enemy.blade.material = material('#ff5d62', { emissive: '#ff343c', emissiveIntensity: 3 });
  }
  if (id === 'boss-contract-assassin') enemy.root.userData.eraVoice = 'enemy-commando';
}
