import { isSaberHero } from './boss-battle-rules.js';

export const hasGuardSaber = (id) => id === 'sidious' || id === 'plagueis';
export const canSaberGuard = (id) => isSaberHero(id) || hasGuardSaber(id);
