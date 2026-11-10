import { isSaberHero } from './boss-battle-rules.js';

export const hasGuardSaber = (id) => id === 'sidious' || id === 'plagueis';
export const canSaberGuard = (id, blasterMode = false) =>
  (isSaberHero(id) || hasGuardSaber(id)) && !(id === 'vizsla' && blasterMode);
