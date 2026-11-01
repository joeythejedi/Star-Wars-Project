import { poseCharacterDance } from './character-dances.js';
// Failed returns use the preparation/recompose routine, never a victory celebration.
export function poseHomecoming(actor, hero, time, won) {
  return poseCharacterDance(actor, hero, won ? 'victory' : 'arrival', time);
}
