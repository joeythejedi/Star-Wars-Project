import { THREE, material, box } from '../world/geometry/frontlines-primitives.js';
import { createActor, animateActor } from '../characters/models/shared-character-actors.js';
import { updateCharacterSkin } from '../characters/models/character-skin.js';
import { identifyFriendly } from '../ui/friendly-identification.js';
// Patient state derives from checkpointed relay flags. Actors never enter save data.
export function createFieldHospital(scene, relays, obstacles, chapter, release) {
  const enabled = chapter === 'story-barriss-1',
    patients = [],
    roots = [],
    originals = [],
    addedColliders = [],
    meshes = [];
  let clock = 0;
  if (enabled)
    relays.forEach((relay, i) => {
      const visibility = relay.group.children.map((o) => [o, o.visible]);
      visibility.forEach(([o]) => (o.visible = false));
      const collider = obstacles.find(
        (o) =>
          o.relay &&
          Math.abs(o.x - relay.group.position.x) < 0.1 &&
          Math.abs(o.z - relay.group.position.z) < 0.1
      );
      originals.push({ visibility, collider, disabled: collider?.disabled });
      if (collider) collider.disabled = true;
      const root = new THREE.Group();
      root.name = 'field-treatment-shelter';
      root.position.copy(relay.group.position);
      scene.add(root);
      roots.push(root);
      const white = material('#bacbc3'),
        navy = material('#2d4a52'),
        green = material('#74dfaf', { emissive: '#326749', emissiveIntensity: 0.4 });
      box(root, navy, [2.1, 0.22, 3.5], [0, 0.65, -0.4]);
      box(root, white, [1.9, 0.13, 3.3], [0, 0.83, -0.4]);
      for (const x of [-0.8, 0.8])
        for (const z of [-1.6, 0.8]) box(root, navy, [0.12, 0.65, 0.12], [x, 0.32, z]);
      // Open-front treatment canopy; no invisible terminal collision remains under the bed.
      box(root, navy, [6.2, 0.16, 4], [0, 3.7, -5.8]);
      for (const x of [-3, 3]) box(root, white, [0.15, 3.7, 4], [x, 1.85, -5.8]);
      box(root, white, [6.2, 3.7, 0.15], [0, 1.85, -7.8]);
      box(root, green, [0.7, 0.2, 0.08], [0, 2.7, -3.72]);
      box(root, green, [0.2, 0.7, 0.08], [0, 2.7, -3.73]);
      for (const x of [-2, 2]) box(root, navy, [0.8, 0.8, 1], [x, 0.4, -6.4]);
      root.traverse((o) => {
        o.userData.noCombatCollision = true;
        o.userData.noMovementCollision = true;
      });
      root.updateMatrixWorld(true);
      root.traverse((o) => {
        if (o.isMesh) meshes.push(o);
      });
      for (const [x, z, w, d, h, minY = 0] of [
        [-3, -5.8, 0.075, 2, 3.7],
        [3, -5.8, 0.075, 2, 3.7],
        [0, -7.8, 3.1, 0.075, 3.7],
        [0, -0.4, 1.05, 1.75, 0.85],
        [0, -5.8, 3.1, 2, 3.78, 3.62],
      ]) {
        const collider = { x: root.position.x + x, z: root.position.z + z, w, d, h, minY };
        obstacles.push(collider);
        addedColliders.push(collider);
      }
      const unit = createActor('clone-trooper', scene, { authored: false });
      if (unit.weapon) unit.weapon.visible = false;
      Object.assign(unit, {
        name: ['Scouting medic', 'Wounded signaler', 'Wounded pathfinder'][i],
        hp: 8,
        maxHp: 100,
        down: true,
        bleedout: 3600,
        dead: false,
        ally: true,
        relay,
        careTime: 0,
      });
      identifyFriendly(unit);
      patients.push(unit);
    });
  function place(unit, complete) {
    unit.hp = complete ? 35 : 8;
    unit.down = !complete;
    unit.dead = false;
    unit.bleedout = complete ? 0 : 3600;
    unit.careTime = complete ? 4 : 0;
    unit.root.position
      .copy(unit.relay.group.position)
      .add(new THREE.Vector3(0, complete ? 0 : 0.92, complete ? -5.8 : 1));
    unit.body.rotation.x = complete ? 0 : -Math.PI / 2;
    unit.friendlyTag?.update();
    updateCharacterSkin(unit);
  }
  function restored() {
    patients.forEach((u) => place(u, !u.relay.active));
  }
  restored();
  return {
    enabled,
    meshes,
    get patients() {
      return patients.filter((u) => u.relay.active);
    },
    has: (r) => enabled && patients.some((u) => u.relay === r),
    relayFor: (u) => (patients.includes(u) ? u.relay : null),
    complete(r) {
      const u = patients.find((p) => p.relay === r);
      if (!u || !r.active) return;
      u.hp = Math.max(35, u.hp);
      u.down = false;
      u.bleedout = 0;
      u.careTime = 0.001;
      u.friendlyTag?.update();
    },
    reset() {
      clock = 0;
      patients.forEach((u) => place(u, false));
    },
    restored,
    update(dt) {
      if (dt <= 0) return;
      clock += dt;
      for (const u of patients) {
        if (!u.relay.active) {
          u.careTime = Math.min(4, u.careTime + dt);
          const rise = Math.min(1, u.careTime / 1.2),
            walk = Math.max(0, Math.min(1, (u.careTime - 1.2) / 2.8));
          u.root.position
            .copy(u.relay.group.position)
            .add(
              new THREE.Vector3(
                2 * rise * Math.min(1, (1 - walk) / 0.15),
                0.92 * (1 - rise),
                1 - 6.8 * walk
              )
            );
          animateActor(u, clock, walk > 0 && walk < 1 ? 1 : 0);
          u.body.rotation.x = (-Math.PI / 2) * (1 - rise);
        }
        u.friendlyTag?.update();
        updateCharacterSkin(u);
      }
    },
    dispose() {
      patients.forEach(release);
      for (const o of addedColliders) {
        const index = obstacles.indexOf(o);
        if (index >= 0) obstacles.splice(index, 1);
      }
      const geometries = new Set(),
        materials = new Set();
      roots.forEach((root) => {
        root.traverse((o) => {
          if (o.isMesh) {
            geometries.add(o.geometry);
            materials.add(o.material);
          }
        });
        root.removeFromParent();
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      originals.forEach(({ visibility, collider, disabled }) => {
        visibility.forEach(([o, v]) => (o.visible = v));
        if (collider) collider.disabled = disabled;
      });
    },
  };
}
