import { heroAbilitySpecs } from '../definitions/hero-powers.js';

// Presentation consumes actual ability state; it never restores HP or changes protection.
export function syncAbilityFeedback(visual, { position, active, hp, maxHp, moving, working }) {
  if (!visual) return '';
  if (visual.outcome === 'miss') return visual.reason || 'NO CLEAR TARGET';
  const spec = heroAbilitySpecs[visual.hero];
  if (['malgus', 'bastila', 'quigon', 'hk47'].includes(visual.hero)) {
    visual.shots = active?.shots;
    return active?.remaining > 0
      ? `${visual.hero === 'hk47' ? 'PROTOCOL' : visual.hero === 'malgus' ? 'ARMOURED ADVANCE' : visual.hero === 'bastila' ? 'MEDITATION' : 'LIVING FORCE'} · ${active.remaining.toFixed(1)}s`
      : '';
  }
  if (spec.kind === 'probe') {
    visual.origin = { x: position.x, y: position.y, z: position.z };
    return '';
  }
  if (visual.hero === 'tambor') {
    visual.origin = { x: position.x, y: position.y, z: position.z };
    visual.capacity = active?.reserve || 0;
    visual.protection = visual.capacity > 0 && !working;
    return visual.protection ? `SUIT RESERVE · ${Math.ceil(visual.capacity)} protection` : '';
  }
  if (spec.kind === 'regrow') {
    const recovering = !!active && active.remaining > 0;
    visual.healing = recovering && hp < maxHp && !working && (active.regrowth?.quiet || 0) >= 2;
    visual.origin = { x: position.x, y: position.y, z: position.z };
    if (visual.regrowthBroken) return 'REGROWTH BROKEN · FIND COVER';
    return !recovering
      ? ''
      : working
        ? 'REGROWTH PAUSED · INTERACTING'
        : (active.regrowth?.quiet || 0) < 2
          ? 'REGROWTH SUPPRESSED · FIND COVER'
          : hp >= maxHp
            ? 'REGROWTH · HEALTH FULL'
            : 'REGROWTH · HEALING';
  }
  if (spec.kind === 'siphon') return active?.remaining > 0 ? 'FORCE DRAIN' : '';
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
  if (!visual || visual.hero !== 'poggle' || visual.outcome === 'miss') return;
  if (!active?.origin || active.hero !== 'poggle') {
    visual.duration = 0;
    return;
  }
  visual.origin = { x: active.origin.x, y: active.origin.y, z: active.origin.z };
}

export function recordAbilityOutcome(visual, result) {
  if (visual && result?.targets) visual.drainTargets = result.targets;
  if (!visual) return;
  visual.outcome = result.success ? 'success' : 'miss';
  if (result.target) {
    visual.target = { x: result.target.x, y: result.target.y, z: result.target.z };
    visual.targetSource = result.target;
  }
  visual.targetActor = result.targetActor;
  if (!result.success) {
    visual.reason = result.reason || 'NO CLEAR TARGET';
    visual.duration = 1.6;
    visual.projectileOwned = false;
  }
}

export function followMarkedAbility(visual) {
  if (
    !visual ||
    visual.outcome === 'miss' ||
    !['mark', 'premonition', 'triage'].includes(heroAbilitySpecs[visual.hero]?.kind)
  )
    return;
  visual.targetVisible = !visual.targetActor?.dead;
  const position = visual.targetActor?.root?.position || visual.targetSource;
  if (position) visual.target = { x: position.x, y: position.y, z: position.z };
}
