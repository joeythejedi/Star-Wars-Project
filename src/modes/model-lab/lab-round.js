// Run the arena simulation in this page. No lobby, network client or progression.
import { createOnlineMatch, onlineInput, stepOnlineMatch } from '../online/online-simulation.js';
export const duration = 15;
export const arenaId = 'arena-dawnwatch';

export function startRound(kind, untimed = false) {
  let seed = 437;
  const match = createOnlineMatch(
    { mode: 'coop', map: arenaId, difficulty: 'normal' },
    [{ hero: 'commandos', name: 'Commando', id: 'pilot' }],
    () => (seed = (seed * 16807) % 2147483647) / 2147483647
  );
  // Isolate the two subjects. Give ordinary targets a longer test wave so
  // even the light chassis has time to approach, attack and react to hits.
  match.companions = [];
  match.stage = 'combat';
  match.wave = 1;
  match.plan = { health: 1 };
  const giant = kind === 'reek';
  const hero = match.players[0];
  Object.assign(hero, { x: 0, y: 0, z: giant ? 12 : 6 });
  match.arrivals = [
    {
      member: { type: giant ? 'kaiju' : 'troop', id: kind },
      point: { x: 0, z: giant ? -14 : -9 },
      left: 0,
    },
  ];
  stepOnlineMatch(match, 1 / 60);
  const enemy = match.enemies[0];
  if (!giant) enemy.hp = enemy.maxHp = 252;
  let seq = 0;
  return {
    match,
    hero,
    enemy,
    get finished() {
      return (
        (!untimed && match.time >= duration) ||
        hero.down ||
        hero.dead ||
        enemy.dead ||
        match.stage !== 'combat'
      );
    },
    step(dt, manual) {
      if (this.finished) return;
      const t = match.time,
        dx = enemy.x - hero.x,
        dz = enemy.z - hero.z;
      const yaw = Math.atan2(-dx, -dz),
        range = Math.hypot(dx, dz);
      const side = manual?.side ?? Math.cos(t * 1.47) * 0.6;
      const forward =
        manual?.forward ??
        (giant ? Math.max(-0.83, Math.min(0.47, (range - 18) * 0.22)) : Math.sin(t * 1.96) * 0.235);
      // Automatic bursts alternate with short strafing runs. Manual mode
      // uses the same target lock but leaves movement and shooting to the player.
      onlineInput(match, hero.id, {
        seq: ++seq,
        yaw,
        pitch: Math.atan2(giant ? 1.5 : -0.2, range),
        x: Math.cos(yaw) * side - Math.sin(yaw) * forward,
        z: -Math.sin(yaw) * side - Math.cos(yaw) * forward,
        fire: manual?.fire ?? (t > 1.15 && (t - 1.15) % 1.68 < 0.275),
      });
      stepOnlineMatch(match, dt);
    },
  };
}
