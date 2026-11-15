import { layout } from '../../ui/frontlines-layout.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { rod, ellipsoid } from '../../characters/models/frontlines-models.js';

const types = {
  heat: {
    label: 'THERMAL EXHAUST',
    period: 10,
    warning: 2,
    active: 2.5,
    radius: 3.2,
    damage: 24,
    color: '#ff7929',
  },
  ion: {
    label: 'ION DISCHARGE',
    period: 9,
    warning: 1.8,
    active: 1.8,
    radius: 3,
    damage: 20,
    color: '#83c6ff',
  },
  gas: {
    label: 'TOXIC VENT',
    period: 11,
    warning: 2,
    active: 3.5,
    radius: 3.4,
    damage: 15,
    color: '#a7bb5b',
  },
  spores: {
    label: 'SPORE CLOUD',
    period: 12,
    warning: 2,
    active: 3,
    radius: 3,
    damage: 11,
    color: '#d5ba72',
  },
  storm: {
    label: 'LIGHTNING STRIKE',
    period: 10,
    warning: 2,
    active: 0.25,
    radius: 2.8,
    damage: 45,
    color: '#c1ddff',
  },
};
export function createHazards(scene, planet, terrain) {
  const type = planet.hazard,
    config = types[type],
    group = new THREE.Group();
  scene.add(group);
  if (!config)
    return {
      reset() {},
      suppress() {},
      markers() {
        return [];
      },
      update() {
        return '';
      },
    };
  let suppressed = 0;
  let clock = 0,
    stormCycle = -1;
  const locations =
    type === 'storm'
      ? [[0, 0]]
      : layout.nodes.slice(0, terrain.elevated ? 1 : 3).map(([x, z]) => [x + 3, z + 3]);
  const zones = locations.map(([x, z], index) => {
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    group.add(root);
    const ring = mesh(
      new THREE.TorusGeometry(config.radius, 0.045, 6, 48),
      new THREE.MeshBasicMaterial({ color: '#f2bd69', transparent: true, opacity: 0.6 }),
      root,
      0,
      0.06,
      0
    );
    ring.rotation.x = -Math.PI / 2;
    const field = ellipsoid(
      root,
      new THREE.MeshBasicMaterial({
        color: config.color,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        wireframe: false,
      }),
      [config.radius, 2, config.radius],
      [0, 1, 0]
    );
    const beam = rod(
      root,
      new THREE.MeshBasicMaterial({ color: config.color, transparent: true, opacity: 0.7 }),
      [0, 0, 0],
      [0, type === 'storm' ? 30 : 2.4, 0],
      0.035
    );
    beam.visible = false;
    if (type !== 'storm') {
      const hardware = material('#535d60', { metalness: 0.6 });
      if (type === 'spores') {
        for (let i = 0; i < 3; i++)
          ellipsoid(root, material('#9c8752'), [0.3, 0.65, 0.3], [(i - 1) * 0.3, 0.5, 0]);
      } else {
        box(root, hardware, [0.8, 0.12, 0.8], [0, 0.06, 0]);
        for (let i = 0; i < 4; i++)
          box(root, material('#242a2f'), [0.55, 0.025, 0.05], [0, 0.13, (i - 1.5) * 0.15]);
      }
    }
    return { root, ring, field, beam, index, tick: 0, struck: false };
  });
  group.traverse((object) => {
    object.userData.noCombatCollision = true;
    object.castShadow = false;
  });
  function reset() {
    clock = 0;
    suppressed = 0;
    stormCycle = -1;
    for (const zone of zones) {
      zone.tick = 0;
      zone.struck = false;
      zone.ring.visible = zone.field.visible = zone.beam.visible = false;
    }
  }
  reset();
  return {
    reset,
    suppress(duration) {
      if (!Number.isFinite(duration) || duration <= 0) return;
      suppressed = Math.max(suppressed, duration);
      // Resume from a full warning cycle, never halfway through an unseen discharge.
      clock = 0;
      stormCycle = -1;
      for (const zone of zones) {
        zone.tick = 0;
        zone.struck = false;
        zone.ring.visible = zone.field.visible = zone.beam.visible = false;
      }
    },
    markers() {
      return zones
        .filter((zone) => zone.ring.visible)
        .map((zone) => ({
          x: zone.root.position.x,
          z: zone.root.position.z,
          radius: config.radius,
          phase: zone.field.visible ? 'active' : 'warning',
        }));
    },
    update(dt, player, onHit, enemies, onEnemyHit) {
      if (suppressed > 0) {
        suppressed = Math.max(0, suppressed - dt);
        for (const zone of zones)
          zone.ring.visible = zone.field.visible = zone.beam.visible = false;
        return `ENVIRONMENT VENTS SUPPRESSED · ${Math.ceil(suppressed)}s`;
      }
      clock += dt;
      if (clock < 4) return '';
      const cycle = Math.floor((clock - 4) / config.period);
      if (type === 'storm' && cycle !== stormCycle) {
        stormCycle = cycle;
        const p = player.position;
        if (terrain.floorAt(p.x, p.z) !== null) zones[0].root.position.set(p.x, 0, p.z);
        zones[0].struck = false;
      }
      let message = '';
      for (const zone of zones) {
        // Each staggered vent must show its own warning before its first discharge.
        const elapsed = clock - 4 - zone.index * 2.3;
        if (elapsed < 0) {
          zone.ring.visible = zone.field.visible = zone.beam.visible = false;
          continue;
        }
        const phase = elapsed % config.period;
        const warning = phase < config.warning,
          active = phase >= config.warning && phase < config.warning + config.active;
        zone.ring.visible = warning || active;
        zone.field.visible = active;
        zone.beam.visible = active && (type === 'storm' || type === 'ion');
        zone.ring.material.color.set(active ? '#ff7055' : '#efbc60');
        zone.ring.material.opacity = warning ? 0.45 + Math.sin(phase * 13) * 0.2 : 0.85;
        zone.field.scale.y = (type === 'ion' ? 0.5 : 1.6) + Math.sin(clock * 3 + zone.index) * 0.12;
        zone.tick -= dt;
        const distance = Math.hypot(
          player.position.x - zone.root.position.x,
          player.position.z - zone.root.position.z
        );
        if ((warning || active) && distance < config.radius + 5)
          message = warning
            ? `${config.label} IN ${(config.warning - phase).toFixed(1)}s · LEAVE THE RING`
            : `${config.label} ACTIVE · KEEP CLEAR`;
        const low = type === 'storm' || player.position.y < (type === 'ion' ? 1.4 : 2.7);
        if (active && zone.tick <= 0) {
          zone.tick = 0.35;
          if (distance < config.radius && low && (type !== 'storm' || !zone.struck)) {
            const filtered = player.profile.filter ?? 1;
            const amount =
              type === 'storm'
                ? config.damage
                : config.damage * 0.35 * (['gas', 'spores'].includes(type) ? filtered : 1);
            onHit(amount, zone.root.position, true);
          }
          if (type === 'ion' || type === 'storm')
            for (const enemy of enemies)
              if (
                !enemy.dead &&
                enemy.root.position.distanceTo(zone.root.position) < config.radius
              ) {
                enemy.shield = 0;
                onEnemyHit(enemy, type === 'storm' ? 90 : 14);
              }
          if (type === 'storm') zone.struck = true;
        }
        if (!active && type === 'storm' && warning) zone.struck = false;
      }
      return message;
    },
  };
}
