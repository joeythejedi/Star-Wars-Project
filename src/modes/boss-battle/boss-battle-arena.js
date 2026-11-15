import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { createBossArenaSimulation } from './boss-arena-rules.js';
import { createBossArenaVisual } from './boss-arena-art.js';
export function createBossArena(scene, planet, terrain, intensity, api) {
  const sim = createBossArenaSimulation(planet, intensity),
    visuals = new Map();
  function reset() {
    sim.reset();
    for (const v of visuals.values()) v.dispose();
    visuals.clear();
  }
  return {
    reset,
    dangers: () => sim.zones.map((z) => ({ point: z.point, radius: z.radius })),
    markers: () =>
      sim.zones.map((z) => ({
        x: z.point.x,
        z: z.point.z,
        radius: z.radius,
        phase: z.warning > 0 ? 'warning' : 'active',
      })),
    update(dt, player, enemies) {
      const label = sim.update(dt, player, terrain.floorAt, (z, profile) => {
        if (Math.hypot(player.x - z.point.x, player.y - z.point.y, player.z - z.point.z) < z.radius)
          api.harm(profile.playerDamage, new THREE.Vector3(z.point.x, z.point.y, z.point.z), true);
        for (const e of enemies)
          if (!e.dead && e.root.position.distanceTo(z.point) < z.radius)
            api.damage(e, profile.enemyDamage, { noStagger: true });
      });
      const ids = new Set(sim.zones.map((z) => z.id));
      for (const [id, v] of visuals)
        if (!ids.has(id)) {
          v.dispose();
          visuals.delete(id);
        }
      for (const z of sim.zones) {
        if (!visuals.has(z.id)) visuals.set(z.id, createBossArenaVisual(scene, sim.profile, z));
        visuals.get(z.id).update(z);
      }
      return label;
    },
  };
}
