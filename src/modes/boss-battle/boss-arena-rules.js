export function bossArenaProfile(planet) {
  const volcanic = planet.biome === 'volcanic' || /mustafar|sullust|metalorn/.test(planet.id),
    storm =
      planet.biome === 'ocean' ||
      planet.biome === 'ice' ||
      /iktotch|kamino|mygeeto/.test(planet.id),
    organic = ['forest', 'jungle', 'alien', 'darkwood', 'marsh'].includes(planet.biome);
  return {
    kind: volcanic ? 'volcanic' : storm ? 'storm' : organic ? 'organic' : 'orbital',
    name: volcanic
      ? 'REACTOR VENTS'
      : storm
        ? 'STORM DISCHARGES'
        : organic
          ? 'VOLATILE SPORE PODS'
          : 'ORBITAL CROSSFIRE',
    color: volcanic ? '#ff7437' : storm ? '#9cdcff' : organic ? '#b2da63' : '#f08eab',
    radius: volcanic ? 3.2 : organic ? 3.8 : 2.7,
    active: organic ? 3 : 1,
    playerDamage: organic ? 5 : 12,
    enemyDamage: organic ? 8 : 20,
  };
}
export function createBossArenaSimulation(planet, intensity) {
  const profile = bossArenaProfile(planet);
  let clock = 5,
    sequence = 0,
    zones = [];
  return {
    profile,
    get sequence() {
      return sequence;
    },
    get zones() {
      return zones;
    },
    reset() {
      clock = 5;
      sequence = 0;
      zones = [];
    },
    update(dt, focus, floorAt = () => 0, onTick = () => {}) {
      if (intensity === 'calm') return '';
      clock -= dt;
      if (clock <= 0) {
        clock = intensity === 'chaos' ? 6 : 10;
        sequence++;
        for (let i = 0; i < (intensity === 'chaos' ? 3 : 1); i++) {
          const angle = sequence * 2.4 + i * 2.1,
            r = i === 0 ? 0 : 5,
            point = { x: focus.x + Math.sin(angle) * r, y: 0, z: focus.z + Math.cos(angle) * r };
          if (floorAt(point.x, point.z, 0.6) === null) continue;
          zones.push({
            id: sequence * 3 + i,
            point,
            radius: profile.radius,
            warning: 1.6,
            active: profile.active,
            clock: 0,
          });
        }
      }
      for (const z of zones) {
        if (z.warning > 0) {
          z.warning = Math.max(0, z.warning - dt);
          continue;
        }
        z.active -= dt;
        z.clock += dt;
        while (z.clock >= 0.5) {
          z.clock -= 0.5;
          onTick(z, profile);
        }
      }
      zones = zones.filter((z) => z.active > 0);
      return zones.length ? profile.name : '';
    },
  };
}
