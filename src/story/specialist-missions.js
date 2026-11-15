import { THREE, material, mesh, box } from '../world/geometry/frontlines-primitives.js';
import {
  specialistMission,
  squadLinkWorkers,
  squadLinkRate,
  scopedRelayContact,
} from './specialist-mission-rules.js';
export function createSpecialistMissions(scene, api) {
  let type = '',
    fuses = [],
    linked = null,
    time = 0;
  const root = new THREE.Group();
  root.name = 'squad-relay-links';
  scene.add(root);
  const beams = Array.from({ length: 3 }, () => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const line = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({
        color: '#83dbd0',
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      })
    );
    root.add(line);
    line.visible = false;
    return line;
  });
  function clear() {
    const geometries = new Set(),
      materials = new Set();
    for (const f of fuses) {
      f.root.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
        if (o.material) materials.add(o.material);
      });
      f.root.removeFromParent();
    }
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    fuses = [];
    linked = null;
  }
  return {
    reset(hero, chapter, mode) {
      clear();
      type = specialistMission(hero, chapter, mode);
      time = 0;
      if (['scoped-fuses', 'scoped-rescue'].includes(type))
        for (const relay of api.relays) {
          const group = new THREE.Group();
          group.name = 'scoped-relay-fuse';
          group.position.set(1.25, 2.85, type === 'scoped-rescue' ? 1.58 : 0);
          relay.group.add(group);
          const glow = material('#7cdbf0', { emissive: '#2b94a8', emissiveIntensity: 1 }),
            metal = material('#4b5962');
          const body = mesh(new THREE.SphereGeometry(0.28, 12, 8), glow, group);
          mesh(new THREE.TorusGeometry(0.42, 0.045, 6, 20), metal, group);
          box(group, metal, [0.65, 0.08, 0.08], [-0.32, 0, 0]);
          const cross = new THREE.Group();
          group.add(cross);
          for (const side of [-1, 1]) {
            const bar = box(cross, metal, [0.8, 0.07, 0.07], [0, 0, 0.32]);
            bar.rotation.z = (side * Math.PI) / 4;
          }
          group.traverse((o) => (o.userData.noCombatCollision = true));
          fuses.push({ relay, root: group, body, cross });
        }
    },
    assist(relay) {
      if (type !== 'squad-link') return { rate: 1, workers: [] };
      const workers = squadLinkWorkers(api.members(), relay.group.position);
      linked = workers.length >= 2 ? relay : null;
      return { rate: squadLinkRate(workers.length), workers };
    },
    intercept(bolt, ray, limit) {
      if (!['scoped-fuses', 'scoped-rescue'].includes(type)) return null;
      return scopedRelayContact(
        bolt,
        ray,
        limit,
        fuses
          .filter((f) => f.relay.group.visible)
          .map((f) => ({
            relay: f.relay,
            point: f.root.getWorldPosition(new THREE.Vector3()),
            ready: api.available(f.relay),
          }))
      );
    },
    update(dt, working) {
      time += dt;
      for (const [index, f] of fuses.entries()) {
        if (type === 'scoped-rescue')
          f.root.position.x = 1.25 + Math.sin(time * 1.1 + index) * 0.28;
        f.root.visible = f.relay.active;
        const ready = api.available(f.relay);
        f.cross.visible = !ready;
        f.body.material.color.set(ready ? '#7cdbf0' : '#d98d76');
        f.body.material.emissive.set(ready ? '#2b94a8' : '#9b3e28');
      }
      const workers =
        working && linked?.active && api.position().distanceTo(linked.group.position) < 3.5
          ? squadLinkWorkers(api.members(), linked.group.position)
          : [];
      for (let i = 0; i < 3; i++) {
        const line = beams[i],
          worker = workers[i];
        line.visible = !!worker && workers.length >= 2;
        if (!line.visible) continue;
        const p = worker.root.position,
          t = linked.group.position,
          a = line.geometry.attributes.position;
        a.setXYZ(0, p.x, p.y + 1.5, p.z);
        a.setXYZ(1, t.x, t.y + 1.9, t.z);
        a.needsUpdate = true;
        line.material.opacity = 0.45 + Math.sin(time * 6) * 0.12;
      }
    },
    dispose() {
      clear();
      beams.forEach((b) => {
        b.geometry.dispose();
        b.material.dispose();
      });
      root.removeFromParent();
    },
  };
}
