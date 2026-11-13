import { THREE, material, mesh, box } from './frontlines-primitives.js';
import { createActor, animateActor } from './geonosis-actors.js';
import { identifyFriendly } from './friendly-identification.js';
export function createStoryFieldWorld(scene, definition, layout) {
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
  const props = sites.map(([x, z], i) => {
    const g = new THREE.Group();
    root.add(g);
    g.position.set(x, 0, z);
    if (definition.kind === 'capture') {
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
  let escort = null;
  if (definition.kind === 'escort') {
    escort = createActor('clone-medic', scene);
    Object.assign(escort, {
      ally: true,
      fieldEscort: true,
      name: definition.person,
      hp: 300,
      maxHp: 300,
      down: false,
    });
    identifyFriendly(escort);
    escort.root.position.set(...[layout.nodes[2][0], 0, layout.nodes[2][1]]);
  }
  root.traverse((o) => {
    o.userData.noMovementCollision = true;
    o.userData.noCombatCollision = true;
  });
  const lastEscortPosition = escort?.root.position.clone();
  return {
    escort,
    present(state, player, time) {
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
        escort.friendlyTag?.update();
      }
    },
    dispose() {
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
