import { heroes } from '../definitions/hero-catalog.js';
import { canSaberGuard } from './hero-guard.js';
import { hasFloatJump, jumpLimit } from './hero-traversal.js';
export function heroControlHints(id, { blasterMode = false, kaiju = false } = {}) {
  const p = heroes[id];
  if (!p) return '';
  const guard =
    id === 'talzin'
      ? 'RMB weak green lightning'
      : canSaberGuard(id, blasterMode)
        ? 'RMB saber guard / parry'
        : kaiju
          ? ''
          : 'RMB aim';
  const jump =
    jumpLimit(id, p.force) > 1
      ? hasFloatJump(id)
        ? 'Space twice: high jump / slow fall'
        : 'Space: jump / double jump'
      : 'Space: jump';
  return ['WASD move', 'LMB attack', guard, jump, kaiju ? 'Shift dodge' : 'Shift sprint']
    .filter(Boolean)
    .join(' · ');
}
