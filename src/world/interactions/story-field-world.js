import { buildShieldAssault } from './shield-assault-world.js';
import { buildSupplyDefense } from './supply-defense-world.js';
import { buildPilotRescueSite, dressRescuePilot } from './pilot-rescue-world.js';
import { buildFactoryLine } from './factory-line-world.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { createActor, animateActor } from '../../characters/models/shared-character-actors.js';
import { identifyFriendly } from '../../ui/friendly-identification.js';
export function createStoryFieldWorld(
  scene,
  definition,
  layout,
  obstacles = [],
  routesChanged = () => {}
) {
  const root = new THREE.Group();
  root.name = 'story-field-objectives';
  scene.add(root);
  const blue = material('#68d9ed', { emissive: '#3598c5', emissiveIntensity: 0.7 }),
    gold = material('#ddb964'),
    steel = material('#596a75');
  const sites =
    definition.kind === 'flag' && definition.flags === 1
      ? [layout.nodes[2], layout.nodes[0], layout.nodes[1]]
      : layout.nodes;
  const supplySite =
    definition.kind === 'supplies' ? buildSupplyDefense(root, sites, obstacles) : null;
  const shieldSite = definition.shieldAssault ? buildShieldAssault(root, sites, obstacles) : null;
  const factories = [];
  const props = sites.map(([x, z], i) => {
    const g = new THREE.Group();
    root.add(g);
    g.position.set(x, 0, z);
    if (definition.kind === 'factory') {
      const factory = buildFactoryLine(g, i);
      factories.push(factory);
      obstacles.push(...factory.colliders);
    } else if (definition.kind === 'capture' && !definition.shieldAssault) {
      mesh(new THREE.CylinderGeometry(0.055, 0.07, 5, 8), steel, g, 0, 2.5, 0);
      const flag = box(g, blue.clone(), [2, 1, 0.05], [1, 1, 0]);
      g.userData.flag = flag;
    } else if (definition.kind === 'flag' && i < (definition.flags || 1)) {
      box(g, steel, [1.4, 0.65, 1], [0, 0.33, 0]);
      mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.7, 10), blue, g, 0, 1, 0);
      mesh(new THREE.TorusGeometry(0.33, 0.035, 6, 24), gold, g, 0, 1, 0).rotation.x = Math.PI / 2;
    } else g.visible = false;
    return g;
  });
  const deposit = new THREE.Group();
  root.add(deposit);
  deposit.position.set(layout.spawn[0], 0, layout.spawn[1]);
  if (definition.kind === 'flag') {
    box(deposit, steel, [1.8, 1.2, 0.6], [0, 0.6, -1.2]);
    box(deposit, blue, [1.4, 0.55, 0.05], [0, 1, -0.88]);
  }
  const cargo = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.7, 10), blue, root);
  cargo.visible = false;
  const rescueSite = definition.pilotRescue ? buildPilotRescueSite(root, layout, obstacles) : null;
  if (rescueSite) obstacles.push(...rescueSite.colliders);
  let escort = null;
  if (definition.kind === 'escort') {
    escort = createActor(definition.pilotRescue ? 'clone-trooper' : 'clone-medic', scene, {
      authored: !definition.pilotRescue,
    });
    if (definition.pilotRescue) dressRescuePilot(escort);
    Object.assign(escort, {
      ally: true,
      fieldEscort: true,
      name: definition.person,
      hp: definition.pilotHealth || 300,
      maxHp: definition.pilotHealth || 300,
      down: false,
    });
    identifyFriendly(escort, escort.name, { health: !!definition.pilotRescue });
    escort.root.position.set(...[layout.nodes[2][0], 0, layout.nodes[2][1]]);
  }
  root.traverse((o) => {
    o.userData.noMovementCollision = true;
    o.userData.noCombatCollision = true;
  });
  for (const factory of factories)
    for (const solid of factory.solids) {
      solid.userData.noCombatCollision = false;
      solid.userData.noMovementCollision = false;
    }
  for (const solid of rescueSite?.solids || []) {
    solid.userData.noCombatCollision = false;
    solid.userData.noMovementCollision = false;
  }
  for (const solid of shieldSite?.solids || []) {
    solid.userData.noCombatCollision = false;
    solid.userData.noMovementCollision = false;
  }
  if (factories.length || rescueSite || supplySite || shieldSite) routesChanged();
  const gates =
    definition.kind === 'assault'
      ? [0, -25].map((z) => {
          const gate = new THREE.Group();
          root.add(gate);
          gate.position.set(0, 6.5, z);
          gate.name = 'temple-seal-' + z;
          const stone = material('#8e887b'),
            inset = material('#645f57');
          for (const side of [-1, 1]) {
            box(gate, inset, [10.9, 13, 0.8], [side * 5.5, 0, 0]);
            for (const x of [side * 1.2, side * 9.7])
              box(gate, gold, [0.18, 10, 0.12], [x, 0, 0.48]);
            box(gate, gold, [8, 0.18, 0.12], [side * 5.5, 4.7, 0.48]);
            box(gate, gold, [8, 0.18, 0.12], [side * 5.5, -4.7, 0.48]);
            box(root, stone, [38, 26, 1.2], [side * 30, 13, z]);
            box(root, gold, [0.6, 15, 1.4], [side * 11.4, 7.5, z]);
          }
          const emblem = mesh(new THREE.TorusGeometry(1.3, 0.1, 7, 32), gold, gate, 0, 1.5, 0.55);
          box(gate, gold, [0.14, 4, 0.12], [0, 1.5, 0.55]);
          box(root, stone, [24, 2, 2], [0, 14, z]);
          const collider = { x: 0, z, w: 11, d: 0.5, h: 13, disabled: false };
          const wings = [-1, 1].map((side) => ({
            x: side * 30,
            z,
            w: 19,
            d: 0.6,
            h: 26,
            disabled: false,
          }));
          obstacles.push(collider, ...wings);
          return { gate, collider, wings, open: 0 };
        })
      : [];
  let lastTime = null;
  const lastEscortPosition = escort?.root.position.clone();
  const meshes = [];
  if (
    definition.kind === 'assault' ||
    definition.kind === 'factory' ||
    definition.pilotRescue ||
    definition.shieldAssault
  )
    root.traverse((o) => {
      if (o.isMesh && !o.userData.noCombatCollision) meshes.push(o);
    });
  return {
    get meshes() {
      return supplySite ? supplySite.coverMeshes : meshes;
    },
    escort: escort || supplySite?.target,
    present(state, player, time) {
      const delta = lastTime === null ? 0 : Math.max(0, Math.min(0.1, time - lastTime));
      lastTime = time;
      rescueSite?.update(state, time);
      supplySite?.update(state);
      shieldSite?.update(state, delta, time);
      factories.forEach((factory, i) => factory.update(delta, state.captured[i]));
      gates.forEach((g, i) => {
        const unlocked = !!state.captured[i];
        if (g.collider.disabled !== unlocked) {
          g.collider.disabled = unlocked;
          routesChanged();
        }
        g.open = unlocked ? Math.min(1, g.open + delta * 1.4) : 0;
        g.gate.position.y = 6.5 + g.open * 14;
        g.gate.visible = g.open < 1;
      });
      props.forEach((g, i) => {
        if (definition.kind === 'flag')
          g.visible = i < (definition.flags || 1) && !state.captured[i] && state.carrying !== i;
        if (g.userData.flag) {
          g.userData.flag.position.y = state.captured[i] ? 4.1 : 1;
          g.userData.flag.rotation.y = Math.sin(time * 2 + i) * 0.04;
        }
      });
      cargo.visible = state.carrying >= 0;
      if (cargo.visible) cargo.position.set(player.x, player.y + 2.5, player.z);
      if (escort) {
        const moving = escort.root.position.distanceTo(lastEscortPosition) > 0.001;
        lastEscortPosition.copy(escort.root.position);
        animateActor(escort, time, moving ? 1 : 0);
        if (definition.pilotRescue) {
          escort.body.position.y = state.started ? 0 : -0.14;
          escort.body.rotation.z = state.started ? 0 : -0.12;
          if (!state.started) {
            escort.head.rotation.x = 0.12;
            escort.arms[0].rotation.x = -1.1;
          }
        }
        escort.friendlyTag?.update();
      }
    },
    dispose() {
      for (const collider of shieldSite?.colliders || []) {
        const index = obstacles.indexOf(collider);
        if (index >= 0) obstacles.splice(index, 1);
      }
      for (const collider of supplySite?.colliders || []) {
        const index = obstacles.indexOf(collider);
        if (index >= 0) obstacles.splice(index, 1);
      }
      for (const collider of rescueSite?.colliders || []) {
        const index = obstacles.indexOf(collider);
        if (index >= 0) obstacles.splice(index, 1);
      }
      for (const factory of factories)
        for (const collider of factory.colliders) {
          const index = obstacles.indexOf(collider);
          if (index >= 0) obstacles.splice(index, 1);
        }
      for (const g of gates)
        for (const collider of [g.collider, ...g.wings]) {
          const index = obstacles.indexOf(collider);
          if (index >= 0) obstacles.splice(index, 1);
        }
      escort?.friendlyTag?.dispose();
      escort?.root.removeFromParent();
      root.removeFromParent();
      const geometries = new Set(),
        materials = new Set();
      for (const group of [root, escort?.root].filter(Boolean))
        group.traverse((o) => {
          if (o.geometry) geometries.add(o.geometry);
          for (const m of [].concat(o.material || [])) materials.add(m);
        });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
