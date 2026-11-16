import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { rod, consolidateRig } from '../../characters/models/frontlines-models.js';
export function buildShieldAssault(root, sites, obstacles) {
  const steel = material('#596a75'),
    dark = material('#25333e'),
    gold = material('#c79d56');
  const lamps = [],
    links = [],
    colliders = [],
    solids = [];
  for (let i = 0; i < 2; i++) {
    const relay = new THREE.Group();
    relay.name = 'shield-relay-' + i;
    relay.position.set(sites[i][0], 0, sites[i][1]);
    root.add(relay);
    const lamp = material('#eeae61', { emissive: '#eeae61', emissiveIntensity: 0.6 });
    lamps.push(lamp);
    const solid = box(relay, steel, [1.8, 2.8, 1.2], [0, 1.4, 0]);
    solid.userData.dynamic = true;
    solids.push(solid);
    box(relay, dark, [2, 0.25, 1.4], [0, 0.15, 0]);
    box(relay, lamp, [1.2, 0.65, 0.08], [0, 1.9, 0.65]);
    for (const x of [-0.6, 0.6]) {
      rod(relay, gold, [x, 2.8, 0], [x, 5.2, 0], 0.06);
      mesh(new THREE.TorusGeometry(0.35, 0.06, 7, 18), lamp, relay, x, 4.5, 0);
    }
    consolidateRig(relay);
    const linkMaterial = material('#eaa563', {
      transparent: true,
      opacity: 0.3,
      emissive: '#b57930',
      emissiveIntensity: 0.5,
    });
    const line = rod(
      root,
      linkMaterial,
      [sites[i][0], 4.5, sites[i][1]],
      [sites[2][0], 4.5, sites[2][1]],
      0.045
    );
    links.push({ line, material: linkMaterial });
    colliders.push({ x: sites[i][0], z: sites[i][1], w: 0.9, d: 0.6, h: 2.8 });
  }
  const generator = new THREE.Group();
  generator.name = 'shield-generator';
  generator.position.set(sites[2][0], 0, sites[2][1]);
  root.add(generator);
  const base = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.55, 16), dark, generator, 0, 0.275, 0);
  solids.push(base);
  const coreMaterial = material('#83c9ff', { emissive: '#4399dd', emissiveIntensity: 1 });
  const core = mesh(
    new THREE.CylinderGeometry(0.7, 0.7, 3.5, 12),
    coreMaterial,
    generator,
    0,
    2.3,
    0
  );
  core.name = 'shield-generator-core';
  const ribs = [];
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2,
      g = new THREE.Group();
    g.rotation.y = angle;
    generator.add(g);
    const panel = box(g, steel, [1.3, 4.2, 0.35], [0, 2.3, 1.4]);
    solids.push(panel);
    box(g, gold, [0.85, 0.15, 0.08], [0, 3.2, 1.61]);
    ribs.push(g);
  }
  const shieldMaterial = new THREE.MeshBasicMaterial({
    color: '#79baff',
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shield = mesh(
    new THREE.SphereGeometry(4.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    shieldMaterial,
    generator
  );
  shield.name = 'generator-shield';
  const ring = mesh(
    new THREE.TorusGeometry(4.4, 0.055, 6, 48),
    coreMaterial,
    generator,
    0,
    0.12,
    0
  );
  ring.rotation.x = Math.PI / 2;
  colliders.push({ x: sites[2][0], z: sites[2][1], w: 1.9, d: 1.9, h: 4.4 });
  obstacles.push(...colliders);
  let opening = 0,
    shutdown = 0,
    spin = 0,
    initialized = false;
  return {
    solids,
    colliders,
    update(state, dt, time) {
      const unlocked = state.captured[0] && state.captured[1];
      opening = THREE.MathUtils.damp(opening, unlocked ? 1 : 0, 5, dt);
      shield.visible = !unlocked;
      ring.visible = !unlocked;
      for (let i = 0; i < 2; i++) {
        const color = state.captured[i] ? '#71d3ad' : '#eeae61';
        lamps[i].color.set(color);
        lamps[i].emissive.set(color);
        links[i].line.visible = !state.captured[i];
        links[i].material.opacity = 0.24 + Math.sin(time * 3 + i) * 0.07;
      }
      ribs.forEach((g) => {
        g.position.x = Math.sin(g.rotation.y) * opening * 0.4;
        g.position.z = Math.cos(g.rotation.y) * opening * 0.4;
      });
      if (!initialized) {
        shutdown = state.complete ? 1 : 0;
        initialized = true;
      }
      shutdown = THREE.MathUtils.damp(shutdown, state.complete ? 1 : 0, 4, dt);
      spin += dt * (0.65 * (1 - shutdown) + 0.08 * shutdown);
      core.rotation.y = spin;
      core.scale.y = 1 - 0.88 * shutdown;
      core.position.y = 0.55 + 1.75 * core.scale.y;
      coreMaterial.emissiveIntensity = (0.7 + Math.sin(time * 4) * 0.18) * (1 - 0.93 * shutdown);
    },
  };
}
