import { resolveKaijuScenery } from './kaiju-obstacles.js';
export function beginKaijuFinale(s) {
  if (s.arena || !['zillo', 'exogorth'].includes(s.beast.id)) return false;
  const escape = s.beast.id === 'exogorth';
  const preferred = escape ? { x: 0, z: s.beast.radius - 6 } : s.targets[0];
  let point = resolveKaijuScenery(preferred, preferred, s.scenery, 2, 0.6, s.beast.radius - 2);
  if (Math.hypot(point.x - preferred.x, point.z - preferred.z) > 2) point = s.targets.at(-1);
  s.finalObjective = {
    id: 'finale',
    x: point.x,
    z: point.z,
    y: 0,
    radius: 3,
    progress: 0,
    kind: escape ? 'escape' : 'containment',
    name: escape ? 'Shuttle extraction' : 'Ion containment zone',
    instruction: escape
      ? 'The throat is frozen. Reach the blue extraction beacon to get both heroes out.'
      : 'The scales are grounded. Stay inside the blue ion zone until the capture field stabilizes.',
  };
  s.attack = null;
  s.hazards = [];
  s.minions = [];
  s.interaction = null;
  s.recovery = 0;
  s.message = s.finalObjective.instruction;
  s.messageTime = 5;
  return true;
}
export function stepKaijuFinale(s, dt) {
  const f = s.finalObjective;
  if (!f) return false;
  const inside = Math.hypot(s.player.x - f.x, s.player.z - f.z) < f.radius && s.player.y < 1;
  if (f.kind === 'containment')
    f.progress = inside ? Math.min(5, f.progress + dt) : Math.max(0, f.progress - dt * 2);
  if ((f.kind === 'escape' && inside) || f.progress >= 5) {
    s.status = 'won';
    s.message =
      f.kind === 'escape'
        ? 'BOTH HEROES EXTRACTED · TEAM VICTORY'
        : 'ZILLO CAPTURED ALIVE · TEAM VICTORY';
    s.messageTime = 5;
  }
  return true;
}
