import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { discoveries, readDiscoveries, recordDiscovery } from '../../story/discovery-content.js';
export function createWorldDiscoveries(scene, api) {
  let storage;
  try {
    storage = localStorage;
  } catch {}
  let prop = null,
    entry = null,
    known = readDiscoveries(storage);
  const journal = document.createElement('details');
  journal.className = 'field-journal';
  api.pause.append(journal);
  function drawJournal() {
    journal.replaceChildren();
    const heading = document.createElement('summary');
    heading.textContent = `Field discoveries · ${known.length} / ${discoveries.length}`;
    journal.append(heading);
    if (!known.length) {
      const p = document.createElement('p');
      p.textContent =
        'Look for personal belongings away from the fighting. Approach to collect their stories.';
      journal.append(p);
    }
    for (const id of known) {
      const d = discoveries.find((d) => d.id === id),
        h = document.createElement('h4'),
        p = document.createElement('p');
      h.textContent = d.title;
      p.textContent = d.text;
      journal.append(h, p);
    }
  }
  function clear() {
    if (!prop) return;
    const geometries = new Set(),
      materials = new Set();
    prop.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material) materials.add(o.material);
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    prop.removeFromParent();
    prop = null;
  }
  drawJournal();
  return {
    reset(planet, layout, enabled) {
      clear();
      entry = enabled ? discoveries.find((d) => d.planet === planet) : null;
      if (!entry) return;
      const [sx, sz] = layout.spawn;
      const candidates = [
        [7, 4],
        [-7, 4],
        [9, -3],
        [-9, -3],
        [4, 8],
        [-4, 8],
      ].map(([x, z]) => ({ x: sx + x, z: sz + z }));
      const p = candidates.find((p) => {
        const y = api.floor(p.x, p.z);
        return (
          y !== null &&
          Math.abs(y - api.floor(sx, sz)) < 0.6 &&
          !api.blocked(p.x, p.z, y) &&
          layout.nodes.every(([x, z]) => Math.hypot(x - p.x, z - p.z) > 5)
        );
      });
      if (!p) return;
      prop = new THREE.Group();
      prop.name = `discovery-${entry.id}`;
      prop.position.set(p.x, api.floor(p.x, p.z), p.z);
      scene.add(prop);
      const dark = material('#3a4148'),
        accent = material(entry.color),
        glow = material('#8fddd5', { emissive: '#5da995', emissiveIntensity: 0.6 });
      box(prop, dark, [1.15, 0.18, 0.8], [0, 0.12, 0]);
      if (entry.prop === 'beacon') {
        mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.1, 10), accent, prop, 0, 0.75, 0);
        const ring = mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 16), glow, prop, 0, 1.35, 0);
        ring.rotation.x = Math.PI / 2;
        box(prop, dark, [0.12, 0.7, 0.12], [0.32, 0.85, 0]);
      } else if (entry.prop === 'lamp') {
        mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.45, 10), glow, prop, 0, 0.55, 0);
        for (const y of [0.3, 0.8])
          mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 10), accent, prop, 0, y, 0);
        mesh(new THREE.TorusGeometry(0.19, 0.025, 6, 12), dark, prop, 0, 1, 0);
      } else if (entry.prop === 'seeds') {
        box(prop, accent, [0.9, 0.2, 0.6], [0, 0.3, 0]);
        for (const x of [-0.28, 0, 0.28])
          for (const z of [-0.14, 0.14]) {
            mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.23, 8), glow, prop, x, 0.51, z);
            mesh(new THREE.SphereGeometry(0.035, 6, 4), dark, prop, x, 0.5, z);
          }
      } else if (entry.prop === 'token' || entry.prop === 'compass' || entry.prop === 'charm') {
        const disc = mesh(
          new THREE.CylinderGeometry(0.24, 0.24, 0.045, 16),
          accent,
          prop,
          0,
          0.26,
          0
        );
        mesh(new THREE.TorusGeometry(0.32, 0.018, 5, 24), dark, prop, 0, 0.29, 0).rotation.x =
          Math.PI / 2;
        if (entry.prop === 'compass') {
          const needle = box(prop, glow, [0.04, 0.03, 0.33], [0, 0.3, 0]);
          needle.rotation.y = 0.6;
        }
        if (entry.prop === 'charm')
          mesh(new THREE.SphereGeometry(0.13, 8, 6), glow, prop, 0.22, 0.33, 0.05);
      } else if (entry.prop === 'satchel') {
        box(prop, accent, [0.7, 0.45, 0.4], [0, 0.43, 0]);
        box(prop, dark, [0.55, 0.04, 0.46], [0, 0.62, 0]);
        mesh(new THREE.TorusGeometry(0.26, 0.035, 6, 16), accent, prop, 0, 0.81, 0);
      } else if (entry.prop === 'fragment') {
        const shard = mesh(new THREE.OctahedronGeometry(0.36, 0), accent, prop, 0, 0.52, 0);
        shard.scale.set(1, 0.55, 0.7);
        box(prop, glow, [0.3, 0.02, 0.03], [0, 0.72, 0]);
      } else if (entry.prop === 'manifest' || entry.prop === 'chart') {
        const pad = box(prop, dark, [0.8, 0.06, 0.55], [0, 0.27, 0]);
        pad.rotation.z = 0.08;
        for (let i = 0; i < 5; i++)
          box(
            prop,
            i === 0 ? glow : accent,
            [entry.prop === 'chart' ? 0.03 : 0.48, 0.025, entry.prop === 'chart' ? 0.35 : 0.025],
            [
              (i - 2) * (entry.prop === 'chart' ? 0.13 : 0),
              0.33,
              -0.16 + (entry.prop === 'chart' ? 0 : i * 0.08),
            ]
          );
      } else if (entry.prop === 'helmet') {
        mesh(new THREE.SphereGeometry(0.25, 12, 8), accent, prop, -0.25, 0.43, 0);
        box(prop, dark, [0.42, 0.1, 0.08], [-0.25, 0.46, 0.22]);
        box(prop, accent, [0.35, 0.2, 0.45], [0.32, 0.29, 0]);
      } else if (entry.prop === 'canisters')
        for (const [x, z] of [
          [-0.28, 0],
          [0.27, 0.1],
        ]) {
          mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.65, 10), accent, prop, x, 0.54, z);
          box(prop, dark, [0.18, 0.08, 0.1], [x, 0.9, z]);
        }
      else if (entry.prop === 'garden') {
        box(prop, accent, [0.8, 0.22, 0.5], [0, 0.3, 0]);
        for (const x of [-0.25, 0, 0.25]) {
          mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 5), glow, prop, x, 0.55, 0);
          mesh(new THREE.SphereGeometry(0.1, 6, 4), glow, prop, x, 0.73, 0);
        }
        box(prop, dark, [0.05, 0.9, 0.05], [0.48, 0.65, 0]);
        box(prop, glow, [0.55, 0.05, 0.25], [0.24, 1.1, 0]);
      } else if (entry.prop === 'ribbons') {
        mesh(new THREE.CylinderGeometry(0.08, 0.13, 1.6, 8), accent, prop, 0, 0.9, 0);
        for (let i = 0; i < 3; i++)
          box(prop, i % 2 ? glow : accent, [0.6, 0.09, 0.03], [0.2, 0.75 + i * 0.25, 0.1]);
      } else if (entry.prop === 'tools') {
        box(prop, accent, [0.75, 0.25, 0.5], [0, 0.34, 0]);
        mesh(new THREE.TorusGeometry(0.18, 0.055, 6, 12), dark, prop, 0.1, 0.65, 0);
        box(prop, glow, [0.08, 0.4, 0.06], [-0.3, 0.55, 0]);
      } else {
        const tablet = box(prop, accent, [0.75, 0.08, 0.6], [0, 0.3, 0]);
        tablet.rotation.z = 0.15;
        for (let i = 0; i < 4; i++)
          box(prop, dark, [0.4, 0.025, 0.025], [0, 0.37, -0.16 + i * 0.1]);
      }
      prop.traverse((o) => (o.userData.noCombatCollision = true));
    },
    update(dt, position, active) {
      if (!active || !prop || !entry) return;
      if (position.distanceTo(prop.position) > 2.4 || known.includes(entry.id)) return;
      try {
        api.assertSession();
        known = recordDiscovery(storage, entry.id);
      } catch {
        if (!known.includes(entry.id)) known.push(entry.id);
      }
      drawJournal();
      api.notice(`FIELD DISCOVERY · ${entry.title} · Read it in Esc → Field discoveries`);
      api.sound();
    },
    dispose() {
      clear();
      journal.remove();
    },
  };
}
