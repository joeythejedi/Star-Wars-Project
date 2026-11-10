import { heroAbilitySpecs } from './kaiju-abilities.js';

// Presentation consumes actual ability state; it never restores HP or changes protection.
export function syncAbilityFeedback(visual, { position, active, hp, maxHp, moving, working }) {
  if (!visual) return '';
  const spec = heroAbilitySpecs[visual.hero];
  if (visual.hero === 'tambor') {
    visual.origin = { x: position.x, y: position.y, z: position.z };
    visual.capacity = active?.reserve || 0;
    visual.protection = visual.capacity > 0 && !working;
    return visual.protection ? `SUIT RESERVE · ${Math.ceil(visual.capacity)} protection` : '';
  }
  if (spec.kind !== 'heal') return '';
  if (visual.hero === 'yoda') return '';
  visual.healing = !!active && active.remaining > 0 && hp < maxHp && !moving && !working;
  if (!active || active.remaining <= 0) return '';
  return hp >= maxHp
    ? 'RENEWAL · HEALTH FULL'
    : working
      ? 'RENEWAL PAUSED · INTERACTING'
      : moving
        ? 'RENEWAL PAUSED · STAND STILL'
        : 'RENEWAL · HEALING';
}

export function placeAbilityVisual(visual, active) {
  if (!visual || visual.hero !== 'poggle') return;
  if (!active?.origin || active.hero !== 'poggle') {
    visual.duration = 0;
    return;
  }
  visual.origin = { x: active.origin.x, y: active.origin.y, z: active.origin.z };
}
