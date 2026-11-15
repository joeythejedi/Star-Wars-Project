import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { factoryMaterial } from '../../ui/foundry-presentation.js';
import { registerScenery } from '../../world/geometry/frontlines-collision.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';

// Furnace Nine's mission director is disabled in duels, so retain an inert industrial set.
export function dressDuelArena(scene, planet, obstacles, layout, terrain) {
  if (planet.id !== 'geonosis-foundry') return;
  const root = new THREE.Group();
  scene.add(root);
  const steel = factoryMaterial('#70808b'),
    copper = material('#985e3a'),
    dark = material('#283238');
  for (const side of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const x = side * 46,
        z = 34 - i * 13,
        h = 18 + (i % 3) * 4;
      box(root, copper, [6, h, 8], [x, h / 2, z]);
      for (let j = 0; j < 4; j++) box(root, dark, [6.1, 0.25, 8.1], [x, 3 + j * 3, z]);
    }
  for (const z of [-4, -14, -23]) {
    for (const x of [-32, -8]) box(root, steel, [1, 12, 1], [x, 6, z]);
    box(root, dark, [25, 1, 2], [-20, 12, z]);
    box(root, steel, [6, 3, 4], [-20, 9.5, z]);
  }
  const floor = factoryMaterial('#6e6760', { floor: true });
  for (const surface of terrain.surfaces)
    for (const part of surface.parts || [])
      if (part.geometry?.type === 'BoxGeometry' && part.geometry.parameters.height === 1)
        part.material = floor;
  registerScenery(root, obstacles, layout, { clearObjectives: true });
  consolidateRig(root);
}
export function duelThrow(scene, origin, target, kind, color) {
  const part = mesh(
    kind === 'hat'
      ? new THREE.CylinderGeometry(0.65, 0.65, 0.1, 20)
      : new THREE.CylinderGeometry(0.07, 0.07, 3.5, 8),
    material(kind === 'hat' ? '#c8b58b' : color, {
      emissive: kind === 'hat' ? '#584628' : color,
      emissiveIntensity: 1.3,
    }),
    scene
  );
  origin.y += 1.4;
  target.y += 1.4;
  part.position.copy(origin);
  return {
    mesh: part,
    life: 0.65,
    max: 0.65,
    size: 1,
    fixed: true,
    duelThrow: true,
    origin,
    target,
  };
}

export function duelWindup(scene, caster, point, radius, life, color, kind) {
  if (['strike', 'spin', 'slam', 'dash', 'roar', 'feint', 'evade'].includes(kind)) return null;
  const projectile = ['grenade', 'stungrenade', 'field'].includes(kind);
  const part = mesh(
    projectile ? new THREE.IcosahedronGeometry(0.22, 1) : new THREE.SphereGeometry(0.18, 12, 8),
    material(projectile ? '#5f6967' : color, {
      emissive: color,
      emissiveIntensity: projectile ? 0.4 : 1.8,
      transparent: true,
      opacity: 0.8,
    }),
    scene
  );
  if (kind === 'demolition') part.visible = false; // The shared physical charge owns this presentation.
  return {
    mesh: part,
    life,
    max: life,
    size: 1,
    fixed: true,
    duelWindup: true,
    windupCaster: caster,
    cycle: caster.duelCycle,
    target: point.clone(),
    kind,
    projectile,
    radius,
  };
}
export function stepDuelWindup(effect) {
  const actor = effect.windupCaster;
  if (actor.dead || actor.duelCycle !== effect.cycle || actor.castTime <= 0) {
    effect.life = 0;
    return;
  }
  effect.life = actor.castTime;
  const progress = Math.max(0, Math.min(1, 1 - actor.castTime / effect.max));
  const hand = actor.arms?.[effect.projectile ? 1 : 0];
  actor.root.updateMatrixWorld(true);
  const start = hand
    ? hand.localToWorld(new THREE.Vector3(0, -0.7, 0))
    : actor.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
  if (effect.projectile) {
    const flight = Math.max(0, Math.min(1, (progress - 0.65) / 0.35));
    effect.mesh.position.lerpVectors(
      start,
      effect.target.clone().add(new THREE.Vector3(0, 0.2, 0)),
      flight
    );
    effect.mesh.position.y += Math.sin(flight * Math.PI) * 3;
    effect.mesh.rotation.set(progress * 9, progress * 13, 0);
  } else {
    effect.mesh.position.copy(start);
    effect.mesh.scale.setScalar(0.7 + progress * 1.5);
    effect.mesh.material.opacity = 0.35 + progress * 0.55;
  }
}
