import { consolidateRig } from '../characters/models/frontlines-models.js';
import { THREE, material, box } from '../world/geometry/frontlines-primitives.js';
import { buildBystander } from '../world/life/frontlines-life.js';
export function createPrecisionEncounter(scene, relays, obstacles, frontier, chapter) {
  const collisionMeshes = [],
    cages = [],
    owned = new Set(),
    perches = [];
  if (chapter === 'story-crosshair-1') {
    for (const [x, z] of [
      [-25, 14],
      [25, 16],
    ]) {
      const perch = frontier.addFiringPerch(x, z, 4);
      if (perch) perches.push(perch);
    }
    for (const [index, relay] of relays.entries()) {
      const originalName = relay.name;
      relay.name = ['West captive scout', 'East captive scout', 'Northern captive scout'][index];
      const original = relay.group.children.map((o) => [o, o.visible]);
      for (const [o] of original) o.visible = o === relay.ring;
      const cage = new THREE.Group();
      cage.name = 'salvage-captive-cage';
      relay.group.add(cage);
      const steel = material('#526978', { metalness: 0.65 }),
        gold = material('#a28659'),
        doors = [];
      box(cage, steel, [3, 0.12, 3], [0, -0.06, 0]);
      for (const x of [-1.4, 1.4])
        for (const z of [-1.4, 1.4]) box(cage, steel, [0.14, 3, 0.14], [x, 1.5, z]);
      for (const y of [0.15, 1.5, 2.9]) {
        for (const x of [-1.4, 1.4]) box(cage, steel, [0.1, 0.09, 2.8], [x, y, 0]);
        box(cage, steel, [2.8, 0.09, 0.1], [0, y, -1.4]);
      }
      box(cage, gold, [3, 0.18, 3], [0, 3.08, 0]);
      for (let i = -2; i <= 2; i++) {
        box(cage, steel, [0.07, 2.8, 0.07], [i * 0.45, 1.5, -1.4]);
        doors.push(box(cage, steel, [0.07, 2.8, 0.07], [i * 0.45, 1.5, 1.4]));
      }
      for (const door of doors) door.userData.dynamic = true;
      // An armoured refuge gives freed scouts a visible destination rather than vanishing in the open.
      box(cage, steel, [3.2, 0.12, 3.4], [2.8, -0.06, 4.6]);
      for (const side of [-1, 1]) {
        box(cage, steel, [0.16, 2.6, 3.4], [2.8 + side * 1.5, 1.3, 4.6]);
        box(cage, gold, [0.6, 2.6, 0.16], [2.8 + side * 1.2, 1.3, 3]);
      }
      box(cage, steel, [3.2, 2.6, 0.16], [2.8, 1.3, 6.2]);
      box(cage, gold, [3.2, 0.2, 3.4], [2.8, 2.7, 4.6]);
      consolidateRig(cage);
      cage.traverse((o) => {
        if (o.isMesh) collisionMeshes.push(o);
      });
      const scout = buildBystander(scene, 'human', index);
      cage.add(scout.root);
      scout.root.position.set(0, 0, 0);
      scout.root.rotation.y = Math.PI;
      cage.updateWorldMatrix(true, true);
      const originalCollider = obstacles.find(
          (o) =>
            o.relay &&
            Math.abs(o.x - relay.group.position.x) < 0.1 &&
            Math.abs(o.z - relay.group.position.z) < 0.1
        ),
        disabled = originalCollider?.disabled;
      if (originalCollider) originalCollider.disabled = true;
      const add = (dx, dz, w, d, h = 3.2) => {
        const o = {
          x: relay.group.position.x + dx,
          z: relay.group.position.z + dz,
          w,
          d,
          minY: 0,
          h,
          precisionCage: true,
        };
        obstacles.push(o);
        owned.add(o);
        return o;
      };
      add(-1.4, 0, 0.08, 1.5);
      add(1.4, 0, 0.08, 1.5);
      add(0, -1.4, 1.5, 0.08);
      const door = add(0, 1.4, 1.3, 0.08);
      const cap = add(0, 0, 1.5, 1.5, 3.17);
      cap.minY = 3;
      add(1.3, 4.6, 0.08, 1.7, 2.8);
      add(4.3, 4.6, 0.08, 1.7, 2.8);
      add(2.8, 6.2, 1.6, 0.08, 2.8);
      add(1.6, 3, 0.3, 0.08, 2.8);
      add(4, 3, 0.3, 0.08, 2.8);
      const refugeRoof = add(2.8, 4.6, 1.6, 1.7, 2.8);
      refugeRoof.minY = 2.6;

      cages.push({
        relay,
        cage,
        scout,
        doors,
        door,
        originalName,
        original,
        originalCollider,
        disabled,
        elapsed: 0,
      });
    }
  }
  let clock = 0;
  const update = (dt) => {
    clock += dt;
    for (const c of cages) {
      const free = !c.relay.active;
      c.elapsed = free ? Math.min(4, c.elapsed + dt) : 0;
      const opening = Math.min(1, c.elapsed / 0.75),
        ease = opening * opening * (3 - 2 * opening);
      c.doors.forEach((o) => {
        o.scale.y = 1 - 0.98 * ease;
        o.position.y = 3 - 1.4 * o.scale.y;
      });
      c.door.disabled = free && ease > 0.9;
      c.scout.root.visible = true;
      if (c.elapsed < 1.5) c.scout.root.position.set(0, 0, (c.elapsed / 1.5) * 2.2);
      else if (c.elapsed < 3) {
        const t = (c.elapsed - 1.5) / 1.5;
        c.scout.root.position.set(t * 2.8, 0, 2.2 + t);
      } else c.scout.root.position.set(2.8, 0, 3.2 + (c.elapsed - 3) * 1.4);
      const heading =
        !free || c.elapsed < 1.5
          ? Math.PI
          : c.elapsed < 3
            ? Math.atan2(-2.8, -1)
            : c.elapsed < 4
              ? Math.PI
              : 0;
      if (!free) c.scout.root.rotation.y = heading;
      else {
        const turn = Math.atan2(
          Math.sin(heading - c.scout.root.rotation.y),
          Math.cos(heading - c.scout.root.rotation.y)
        );
        c.scout.root.rotation.y += turn * (1 - Math.exp(-dt * 10));
      }
      c.scout.legs.forEach(
        (leg, i) =>
          (leg.rotation.x = free && c.elapsed < 4 ? Math.sin(clock * 5 + i * Math.PI) * 0.3 : 0)
      );
      c.scout.arms.forEach(
        (arm, i) => (arm.rotation.x = free ? 0.2 : 1 + Math.sin(clock * 2 + i) * 0.1)
      );
      c.cage.updateWorldMatrix(true, true);
    }
  };
  return {
    cages,
    perches,
    update,
    reset() {
      clock = 0;
      for (const c of cages) {
        c.elapsed = 0;
        c.scout.root.rotation.y = Math.PI;
      }
      update(0);
    },
    restored() {
      for (const c of cages) {
        c.elapsed = c.relay.active ? 0 : 4;
        c.scout.root.rotation.y = c.relay.active ? Math.PI : 0;
      }
      update(0);
    },
    spawnBlocked(x, z) {
      return cages.some((c) => {
        const dx = x - c.relay.group.position.x,
          dz = z - c.relay.group.position.z;
        return (
          ((c.relay.active || !c.door.disabled) && Math.abs(dx) < 1.8 && Math.abs(dz) < 1.8) ||
          (Math.abs(dx - 2.8) < 1.8 && Math.abs(dz - 4.6) < 1.9)
        );
      });
    },
    captive(relay) {
      return cages.some((c) => c.relay === relay);
    },
    get meshes() {
      return collisionMeshes;
    },
    dispose() {
      const geometries = new Set(),
        materials = new Set();
      for (const c of cages) {
        c.cage.traverse((o) => {
          if (o.geometry) geometries.add(o.geometry);
          if (o.material)
            for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
        });
        c.cage.removeFromParent();
        c.relay.name = c.originalName;
        for (const [o, visible] of c.original) o.visible = visible;
        if (c.originalCollider) c.originalCollider.disabled = c.disabled;
      }
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      for (let i = obstacles.length - 1; i >= 0; i--)
        if (owned.has(obstacles[i])) obstacles.splice(i, 1);
      cages.length = 0;
      collisionMeshes.length = 0;
    },
  };
}
