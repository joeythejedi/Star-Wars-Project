import { THREE, material, box, mesh } from '../world/geometry/frontlines-primitives.js';
import { createActor, animateActor } from '../characters/models/shared-character-actors.js';
import { updateCharacterSkin } from '../characters/models/character-skin.js';
import { identifyFriendly } from '../ui/friendly-identification.js';
// The existing relay flags are the only saved state: broken gates never respawn after reload.
export function createBreachingYard(scene, relays, obstacles, chapter, api) {
  const enabled = chapter === 'story-wrecker-1',
    gates = [],
    owned = [],
    meshes = [];
  const steel = material('#6d756d', { metalness: 0.5 }),
    dark = material('#303937'),
    rust = material('#a56d4c'),
    gold = material('#d8ad59');
  let clock = 0;
  function collider(x, z, w, d, h, minY = 0) {
    const c = { x, z, w, d, h, minY, breaching: true };
    obstacles.push(c);
    owned.push(c);
    return c;
  }
  if (enabled)
    relays.forEach((relay, index) => {
      const original = relay.group.position.clone(),
        visibility = relay.group.children.map((o) => [o, o.visible]);
      visibility.forEach(([o]) => (o.visible = false));
      const old = obstacles.find(
          (o) => o.relay && Math.abs(o.x - original.x) < 0.1 && Math.abs(o.z - original.z) < 0.1
        ),
        disabled = old?.disabled;
      if (old) old.disabled = true;
      relay.group.position.z += 3.4;
      const root = new THREE.Group();
      root.position.copy(original);
      scene.add(root);
      for (const side of [-1, 1]) {
        box(root, steel, [0.9, 5.6, 1.6], [side * 3.6, 2.8, 0]);
        collider(original.x + side * 3.6, original.z, 0.45, 0.8, 5.6);
      }
      box(root, dark, [8.1, 0.7, 1.6], [0, 5.6, 0]);
      collider(original.x, original.z, 4.05, 0.8, 5.95, 5.25);
      const panel = new THREE.Group();
      root.add(panel);
      box(panel, dark, [6, 4.8, 0.3], [0, 2.4, -0.08]);
      for (let i = 0; i < 6; i++)
        box(panel, index === 1 ? steel : rust, [0.94, 4.8, 0.7], [-2.5 + i, 2.4, 0]);
      for (const side of [-1, 1]) {
        box(panel, dark, [6, 0.28, 0.88], [0, side < 0 ? 0.45 : 4.3, 0]);
        for (let i = 0; i < 8; i++) {
          const stripe = box(
            panel,
            gold,
            [0.32, 0.62, 0.06],
            [-2.8 + i * 0.8, side < 0 ? 0.55 : 4.2, 0.47]
          );
          stripe.rotation.z = 0.55;
        }
      }
      if (index === 0)
        for (const x of [-2, 2])
          mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.4, 8), steel, panel, x, 2.2, 0.55);
      if (index === 2) box(panel, steel, [2.2, 2.2, 0.25], [0, 2.5, 0.55]);
      const solid = collider(original.x, original.z, 3, 0.5, 4.8);
      const detonator = box(root, dark, [1.5, 1.1, 1.1], [0, 0.55, 3.4]);
      const lamp = material('#df7d51', { emissive: '#bc532e', emissiveIntensity: 1 });
      box(detonator, lamp, [0.65, 0.15, 0.08], [0, 0.2, 0.58]);
      const charge = box(panel, dark, [0.8, 0.65, 0.35], [0, 1.3, 0.7]);
      box(charge, gold, [0.55, 0.15, 0.06], [0, 0, 0.2]);
      const chips = Array.from({ length: 18 }, (_, i) => {
        const m = box(root, i % 3 ? rust : steel, [0.7 + (i % 3) * 0.2, 0.65, 0.3], [0, 0, 0]);
        m.visible = false;
        m.userData.noCombatCollision = true;
        return m;
      });
      const worker = createActor('clone-trooper', scene, { authored: false });
      worker.weapon.visible = false;
      worker.root.position.copy(original).add(new THREE.Vector3(0, 0, -2.4));
      identifyFriendly(worker, 'Trapped clone salvage engineer');
      root.traverse((o) => {
        if (o.isMesh) meshes.push(o);
      });
      gates.push({
        relay,
        original,
        visibility,
        old,
        disabled,
        root,
        panel,
        solid,
        lamp,
        chips,
        worker,
        age: 0,
        opened: false,
      });
    });
  function restore() {
    for (const g of gates) {
      g.opened = !g.relay.active;
      g.age = g.opened ? 4 : 0;
      g.panel.visible = !g.opened;
      g.solid.disabled = g.opened;
      g.worker.root.visible = !g.opened;
      g.chips.forEach((c) => (c.visible = false));
      g.lamp.color.set(g.opened ? '#83d4b2' : '#df7d51');
      g.lamp.emissive.copy(g.lamp.color);
    }
  }
  restore();
  return {
    enabled,
    meshes,
    has: (r) => gates.some((g) => g.relay === r),
    get gates() {
      return gates;
    },
    complete(r) {
      const g = gates.find((g) => g.relay === r);
      if (!g || g.opened) return;
      g.opened = true;
      g.age = 0;
      g.panel.visible = false;
      g.solid.disabled = true;
      g.lamp.color.set('#83d4b2');
      g.lamp.emissive.copy(g.lamp.color);
      api.sound?.(g.original);
    },
    strike(point) {
      const g = gates
        .filter(
          (g) =>
            g.relay.active &&
            !g.opened &&
            g.original
              .clone()
              .add(new THREE.Vector3(0, 2, 0))
              .distanceTo(point) < 5
        )
        .sort((a, b) => a.original.distanceTo(point) - b.original.distanceTo(point))[0];
      if (!g) return false;
      api.complete(g.relay);
      return true;
    },
    restored: restore,
    reset() {
      clock = 0;
      restore();
    },
    update(dt) {
      if (!(dt > 0)) return;
      clock += dt;
      for (const g of gates) {
        if (g.opened) {
          g.age = Math.min(4, g.age + dt);
          g.worker.root.visible = g.age < 3.7;
          const t = Math.min(1, g.age / 3.5);
          g.worker.root.position
            .copy(g.original)
            .add(
              new THREE.Vector3(t > 0.55 ? (t - 0.55) * 12 : 0, 0, -2.4 + Math.min(t, 0.55) * 15)
            );
          animateActor(g.worker, clock, 1.2);
          for (let i = 0; i < g.chips.length; i++) {
            const c = g.chips[i];
            c.visible = g.age < 0.75;
            if (c.visible) {
              const a = i * 2.4;
              c.position.set(
                (i % 6) - 2.5 + Math.cos(a) * g.age * 3,
                Math.max(0.1, 2 + (i % 3) + g.age * 4 - g.age * g.age * 10),
                Math.sin(a) * g.age * 2
              );
              c.rotation.set(g.age * ((i % 3) + 1), a, g.age * 2);
            }
          }
        } else {
          animateActor(g.worker, clock, 0.0);
          g.worker.weapon.visible = false;
        }
        updateCharacterSkin(g.worker);
      }
    },
    dispose() {
      const geos = new Set(),
        mats = new Set();
      for (const g of gates) {
        g.relay.group.position.copy(g.original);
        g.visibility.forEach(([o, v]) => (o.visible = v));
        if (g.old) g.old.disabled = g.disabled;
        api.release?.(g.worker);
        g.root.removeFromParent();
        g.root.traverse((o) => {
          if (o.geometry) geos.add(o.geometry);
          if (o.material) mats.add(o.material);
        });
      }
      geos.forEach((x) => x.dispose());
      mats.forEach((x) => x.dispose());
      for (const c of owned) {
        const i = obstacles.indexOf(c);
        if (i >= 0) obstacles.splice(i, 1);
      }
    },
  };
}
