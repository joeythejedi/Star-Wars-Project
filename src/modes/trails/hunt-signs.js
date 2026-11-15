import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
// Survey signs replace terminals visually; blue objective signals retain their usual ownership.
export function createHuntSigns(relays, contract, obstacles = []) {
  const originals = [],
    roots = [],
    surfaces = [];
  if (!contract) return { dispose() {} };
  const earth = material(contract.biome === 'ice' ? '#668699' : '#73634c'),
    pale = material(contract.biome === 'ice' ? '#eee7d8' : '#b9ab7f'),
    wood = material('#66503c');
  surfaces.push(earth, pale, wood);
  relays.forEach((relay, i) => {
    const visibility = relay.group.children.map((child) => [child, child.visible]);
    for (const [child] of visibility) child.visible = false;
    const collider =
      relay.collider ||
      obstacles.find(
        (o) =>
          o.relay &&
          Math.abs(o.x - relay.group.position.x) < 0.1 &&
          Math.abs(o.z - relay.group.position.z) < 0.1
      );
    originals.push({ collider, visibility, disabled: collider?.disabled });
    if (collider) collider.disabled = true;
    const root = new THREE.Group();
    root.name = 'hunt-sign-' + i;
    relay.group.add(root);
    roots.push(root);
    if (i === 0) {
      const legs = contract.trail.legs;
      for (let n = 0; n < legs; n++) {
        const side = n % 2 ? 1 : -1,
          z = n < 2 ? -0.9 : 0.9;
        const pad = mesh(
          new THREE.CylinderGeometry(0.58, 0.7, 0.08, 7),
          earth,
          root,
          side * 0.85,
          0.05,
          z
        );
        pad.scale.z = 1.5;
        for (let toe = 0; toe < 3; toe++)
          mesh(
            new THREE.ConeGeometry(0.13, 0.5, 5),
            earth,
            root,
            side * 0.85 + (toe - 1) * 0.3,
            0.09,
            z - 0.75
          ).rotation.x = -Math.PI / 2;
      }
    } else if (i === 1 && contract.biome === 'forest') {
      const branch = mesh(new THREE.CylinderGeometry(0.3, 0.5, 5, 9), wood, root, 0, 0.5, 0);
      branch.rotation.z = Math.PI / 2;
      for (const side of [-1, 1]) {
        const twig = box(root, wood, [0.2, 1.8, 0.2], [side * 1.4, 0.9, 0]);
        twig.rotation.z = side * 0.6;
      }
    } else if (i === 1 && contract.biome === 'ice') {
      box(root, wood, [3, 0.2, 2], [0, 0.25, 0]);
      for (const side of [-1, 1]) box(root, earth, [0.15, 0.3, 3], [side * 1.2, 0.12, 0]);
      for (let j = 0; j < 9; j++) {
        const fur = mesh(
          new THREE.ConeGeometry(0.12, 0.7, 5),
          pale,
          root,
          ((j % 3) - 1) * 0.3,
          0.7,
          Math.floor(j / 3) * 0.18
        );
        fur.rotation.z = Math.sin(j) * 0.4;
      }
    } else if (i === 1) {
      const scale = mesh(new THREE.DodecahedronGeometry(1, 0), pale, root, 0, 0.6, 0);
      scale.scale.set(1.7, 0.5, 1.1);
      scale.rotation.z = 0.2;
      box(root, earth, [2.7, 0.06, 0.25], [0, 0.08, 1.3]);
    } else {
      const rock = mesh(new THREE.DodecahedronGeometry(1, 0), earth, root, 0, 0.04, 0);
      rock.scale.set(2, 0.06, 1.6);
      for (let n = 0; n < 3; n++) {
        const scar = box(root, pale, [0.1, 0.03, 2.5], [(n - 1) * 0.42, 0.13, 0]);
        scar.rotation.y = -0.25;
      }
    }
    root.traverse((o) => {
      o.castShadow = false;
      o.userData.noCombatCollision = true;
      o.userData.noMovementCollision = true;
    });
    consolidateRig(root);
  });
  return {
    dispose() {
      for (const root of roots) {
        root.removeFromParent();
        root.traverse((o) => o.geometry?.dispose());
      }
      for (const m of surfaces) m.dispose();
      for (const { collider, visibility, disabled } of originals) {
        for (const [child, visible] of visibility) child.visible = visible;
        if (collider) collider.disabled = disabled;
      }
    },
  };
}
