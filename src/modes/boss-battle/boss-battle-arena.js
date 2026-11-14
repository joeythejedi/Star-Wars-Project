import { THREE, mesh, material } from '../../world/frontlines-primitives.js';
export function createBossArena(scene, planet, terrain, intensity, api) {
  const zones = [];
  let clock = 5,
    sequence = 0;
  const volcanic = planet.biome === 'volcanic' || /mustafar|sullust|metalorn/.test(planet.id);
  const storm =
    planet.biome === 'ocean' || planet.biome === 'ice' || /iktotch|kamino|mygeeto/.test(planet.id);
  const organic = ['forest', 'jungle', 'alien', 'darkwood', 'marsh'].includes(planet.biome);
  const name = volcanic
    ? 'REACTOR VENTS'
    : storm
      ? 'STORM DISCHARGES'
      : organic
        ? 'VOLATILE SPORE PODS'
        : 'ORBITAL CROSSFIRE';
  const color = volcanic ? '#ff7437' : storm ? '#9cdcff' : organic ? '#b2da63' : '#f08eab';
  function reset() {
    for (const z of zones) {
      scene.remove(z.root);
      z.root.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
    }
    zones.length = 0;
    clock = 5;
    sequence = 0;
  }
  return {
    reset,
    dangers: () => zones.map((z) => ({ point: z.point, radius: z.radius })),
    markers: () =>
      zones.map((z) => ({
        x: z.point.x,
        z: z.point.z,
        radius: z.radius,
        phase: z.warning > 0 ? 'warning' : 'active',
      })),
    update(dt, player, enemies) {
      if (intensity === 'calm') return '';
      clock -= dt;
      if (clock <= 0) {
        clock = intensity === 'chaos' ? 6 : 10;
        sequence++;
        for (let i = 0; i < (intensity === 'chaos' ? 3 : 1); i++) {
          const angle = sequence * 2.4 + i * 2.1,
            r = i === 0 ? 0 : 5;
          const point = player
            .clone()
            .add(new THREE.Vector3(Math.sin(angle) * r, 0, Math.cos(angle) * r));
          point.y = 0;
          if (terrain.floorAt(point.x, point.z, 0.6) === null) continue;
          const root = new THREE.Group();
          scene.add(root);
          root.position.copy(point);
          const radius = volcanic ? 3.2 : organic ? 3.8 : 2.7;
          const ring = mesh(
            new THREE.TorusGeometry(radius, 0.08, 6, 40),
            new THREE.MeshBasicMaterial({ color: '#ffcf7b', transparent: true, opacity: 0.9 }),
            root,
            0,
            0.12,
            0
          );
          ring.rotation.x = -Math.PI / 2;
          const plume = mesh(
            volcanic
              ? new THREE.ConeGeometry(radius * 0.65, 5, 12)
              : storm
                ? new THREE.CylinderGeometry(0.18, 0.8, 12, 12)
                : organic
                  ? new THREE.SphereGeometry(radius * 0.65, 14, 10)
                  : new THREE.CylinderGeometry(radius * 0.45, radius * 0.45, 12, 12),
            material(color, {
              emissive: color,
              emissiveIntensity: 1,
              transparent: true,
              opacity: 0.55,
            }),
            root,
            0,
            volcanic ? 2 : storm ? 6 : 1.5,
            0
          );
          plume.visible = false;
          root.traverse((o) => {
            o.userData.noMovementCollision = true;
            o.userData.noCombatCollision = true;
          });
          zones.push({
            root,
            point,
            radius,
            warning: 1.6,
            active: organic ? 3 : 1,
            clock: 0,
            plume,
            ring,
          });
        }
      }
      for (let i = zones.length - 1; i >= 0; i--) {
        const z = zones[i];
        if (z.warning > 0) {
          z.warning = Math.max(0, z.warning - dt);
          z.ring.material.opacity = 0.55 + Math.sin(z.warning * 12) * 0.25;
          continue;
        }
        z.plume.visible = true;
        z.ring.material.color.set(color);
        z.active -= dt;
        z.clock += dt;
        while (z.clock >= 0.5) {
          z.clock -= 0.5;
          if (player.distanceTo(z.point) < z.radius) api.harm(organic ? 5 : 12, z.point, true);
          for (const e of enemies)
            if (!e.dead && e.root.position.distanceTo(z.point) < z.radius)
              api.damage(e, organic ? 8 : 20, { noStagger: true });
        }
        if (z.active <= 0) {
          scene.remove(z.root);
          z.root.traverse((o) => {
            o.geometry?.dispose();
            o.material?.dispose();
          });
          zones.splice(i, 1);
        }
      }
      return `${intensity.toUpperCase()} ARENA · ${name}${zones.some((z) => z.warning > 0) ? ' · MOVE OUT OF AMBER RINGS' : ''}`;
    },
  };
}
