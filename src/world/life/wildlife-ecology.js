import { THREE, material, mesh } from '../geometry/frontlines-primitives.js';
import { rod } from '../../characters/models/frontlines-models.js';
const predators = new Set([
  'kath-hound',
  'wyyyschokk',
  'loth-wolf',
  'ferrazid-hound',
  'krykna-hatchling',
]);
const nesters = new Set([
  'peko',
  'sporewing',
  'frost-burrower',
  'mesa-glider',
  'glider',
  'shyrack',
]);
export function wildlifeRole(c) {
  const species = c.species || c.ecologySpecies;
  return predators.has(species) ? 'predator' : nesters.has(species) ? 'nester' : 'forager';
}
export function wildlifeIntent(c, clock, others, safe) {
  if (!c.animal || c.evacuating || c.evacuated || c.mood !== 'idle' || clock < c.alarmUntil)
    return null;
  const role = wildlifeRole(c),
    phase = (clock + (c.ecologyOffset ??= c.phase * 2)) % 26;
  if (role === 'predator') {
    const prey = others.find(
      (p) =>
        p !== c &&
        p.animal &&
        p.root.visible &&
        !p.evacuating &&
        wildlifeRole(p) !== 'predator' &&
        p.root.position.distanceTo(c.root.position) < 8 &&
        p.root.position.distanceTo(c.home) < 5 &&
        safe(c, p.root.position.x, p.root.position.z)
    );
    if (prey) return { mode: 'stalking', x: prey.root.position.x, z: prey.root.position.z };
  }
  const mode = role === 'nester' && phase < 8 ? 'nesting' : phase < 17 ? 'feeding' : 'foraging';
  const angle = c.phase + Math.floor(clock / 26) * 1.7;
  const radius = mode === 'nesting' ? 0 : mode === 'feeding' ? 1.8 : 3.5;
  for (let i = 0; i < 8; i++) {
    const heading = angle + (i * Math.PI) / 4;
    const x = c.home.x + Math.sin(heading) * radius,
      z = c.home.z + Math.cos(heading) * radius;
    if (safe(c, x, z)) return { mode, x, z };
  }
  return { mode: 'resting', x: c.home.x, z: c.home.z };
}
export function wildlifePredatorThreat(c, others) {
  if (!c.animal || wildlifeRole(c) === 'predator') return null;
  return (
    others.find(
      (p) =>
        p.animal &&
        p.root.visible &&
        !p.evacuating &&
        p.behaviour === 'stalking' &&
        wildlifeRole(p) === 'predator' &&
        p.root.position.distanceTo(c.root.position) < 4.5
    )?.root.position || null
  );
}
export function createWildlifeNest(scene, c) {
  if (wildlifeRole(c) !== 'nester') return null;
  const root = new THREE.Group();
  root.name = 'wildlife-nest';
  root.position.copy(c.home);
  root.userData.noCombatCollision = true;
  root.userData.noMovementCollision = true;
  const twig = material('#78634a'),
    shell = material('#d4c8a0');
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      b = a + 0.65;
    rod(
      root,
      twig,
      [Math.cos(a) * 0.65, 0.08, Math.sin(a) * 0.65],
      [Math.cos(b) * 0.65, 0.08, Math.sin(b) * 0.65],
      0.035
    );
  }
  for (const x of [-0.16, 0.16]) {
    const egg = mesh(new THREE.SphereGeometry(0.14, 8, 6), shell, root, x, 0.15, 0);
    egg.scale.y = 1.35;
  }
  scene.add(root);
  return root;
}
