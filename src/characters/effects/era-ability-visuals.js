import { THREE, mesh } from '../../world/geometry/frontlines-primitives.js';
import { eraById } from '../definitions/old-republic-content.js';
// Cosmetic, pooled signatures driven by actual cast time; no damage or resources live here.
export function createEraAbilityVisuals(scene) {
  const root = new THREE.Group();
  root.name = 'era-signatures';
  scene.add(root);
  root.visible = false;
  const surface = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const arcs = Array.from({ length: 6 }, (_, i) => {
    const m = mesh(new THREE.TorusGeometry(1, 0.025, 6, 32, Math.PI * 0.72), surface, root);
    m.name = 'era-arc-' + i;
    return m;
  });
  const motes = Array.from({ length: 12 }, (_, i) => {
    const m = mesh(new THREE.OctahedronGeometry(0.08), surface, root);
    m.name = 'era-mote-' + i;
    return m;
  });
  const plates = Array.from({ length: 6 }, (_, i) => {
    const m = mesh(new THREE.BoxGeometry(0.18, 0.4, 0.07), surface, root);
    m.name = 'armour-surge-' + i;
    return m;
  });
  const drainPoints = new Float32Array(6 * 8 * 6),
    drainGeometry = new THREE.BufferGeometry();
  drainGeometry.setAttribute('position', new THREE.BufferAttribute(drainPoints, 3));
  const drainBolts = new THREE.LineSegments(
    drainGeometry,
    new THREE.LineBasicMaterial({
      color: '#ff3448',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  drainBolts.name = 'force-drain-red-lightning';
  root.add(drainBolts);
  root.traverse((o) => {
    o.castShadow = o.receiveShadow = false;
    o.userData.noCombatCollision = true;
    o.userData.noMovementCollision = true;
  });
  return {
    root,
    update(v) {
      root.visible = !!v && !!eraById[v.hero] && v.elapsed < v.duration && v.outcome !== 'miss';
      drainBolts.visible = root.visible && v.hero === 'nihilus';
      if (!root.visible) return false;
      const t = v.elapsed,
        p = Math.max(0, Math.min(1, t / v.duration)),
        fade = Math.min(1, (1 - p) * 5),
        id = v.hero;
      root.position.set(v.origin.x, v.origin.y || 0, v.origin.z);
      root.rotation.y = v.yaw || 0;
      surface.color.set(eraById[id].color);
      surface.opacity = 0.65 * fade;
      for (const m of [...arcs, ...motes, ...plates]) {
        m.visible = false;
        m.scale.setScalar(1);
      }
      if (id === 'sabine') {
        root.rotation.y = 0;
        const target = v.target || v.origin,
          flight = Math.min(1, t / 1.1),
          burst = Math.max(0, (t - 1.1) / 0.5);
        motes.forEach((m, i) => {
          m.visible = true;
          m.position.set(
            (target.x - v.origin.x) * flight + (burst ? Math.sin(i * 2.4) * burst * 5 : 0),
            1.2 +
              ((target.y || 0) - 1.2) * flight +
              Math.sin(flight * Math.PI) * 3 +
              (burst ? Math.sin(i) * burst : 0),
            (target.z - v.origin.z) * flight + (burst ? Math.cos(i * 2.4) * burst * 5 : 0)
          );
          m.scale.setScalar(burst ? 1.5 : i === 0 ? 2 : 0.4);
        });
        arcs.forEach((m, i) => {
          m.visible = burst > 0;
          m.rotation.set(Math.PI / 2, 0, i);
          m.position.set(target.x - v.origin.x, 0.15 + i * 0.04, target.z - v.origin.z);
          m.scale.setScalar(Math.max(0.1, burst * 5));
        });
      }
      if (id === 'nihilus') {
        surface.color.set('#ff3448');
        const targets = v.drainTargets?.length ? v.drainTargets : [v.target || v.origin];
        let index = 0;
        for (let i = 0; i < 6; i++) {
          const target = targets[i % targets.length],
            tx = target.x - v.origin.x,
            tz = target.z - v.origin.z,
            ty = (target.y || 1.2) - (v.origin.y || 0);
          for (let j = 0; j < 8; j++)
            for (const u of [j / 8, (j + 1) / 8]) {
              const jitter =
                Math.sin(u * 55 + i * 5 + Math.floor(t * 24)) * 0.22 * Math.sin(u * Math.PI);
              drainPoints[index++] = tx * u + jitter;
              drainPoints[index++] = 1.2 + (ty - 1.2) * u + jitter;
              drainPoints[index++] = tz * u - jitter;
            }
        }
        drainGeometry.attributes.position.needsUpdate = true;
        drainGeometry.computeBoundingSphere();
        drainBolts.material.opacity = 0.9 * fade;
        root.rotation.y = 0;
        const target = v.target || v.origin,
          tx = target.x - v.origin.x,
          tz = target.z - v.origin.z;
        motes.forEach((m, i) => {
          m.visible = true;
          const u = 1 - ((t * 1.4 + i / 12) % 1);
          m.position.set(
            tx * u + Math.sin(t * 8 + i) * 0.25,
            1.2 + Math.sin(u * Math.PI) * 0.4,
            tz * u + Math.cos(t * 8 + i) * 0.25
          );
          m.scale.setScalar(1.2);
        });
        arcs.forEach((m, i) => {
          m.visible = true;
          m.rotation.set(Math.PI / 2, i * 0.3, t * 2 + i);
          m.position.set(0, 0.3 + i * 0.25, 0);
          m.scale.setScalar(0.4 + i * 0.12);
        });
      }
      if (id === 'malgus')
        plates.forEach((m, i) => {
          m.visible = true;
          const a = (i * Math.PI) / 3;
          m.position.set(Math.sin(a) * 0.52, 1.25 + Math.cos(t * 4 + i) * 0.1, Math.cos(a) * 0.36);
          m.rotation.set(0, a, 0);
          m.scale.setScalar(1 + Math.sin(t * 6) * 0.08);
        });
      if (id === 'revan')
        arcs.forEach((m, i) => {
          m.visible = true;
          m.position.set(0, 1.1, -1 - i * 1.9 - p * 2);
          m.rotation.set(0, 0, i % 2 ? Math.PI : 0);
          m.scale.setScalar(0.8 + i * 0.3);
        });
      if (id === 'bastila')
        motes.forEach((m, i) => {
          m.visible = true;
          const a = t * 0.9 + (i * Math.PI) / 6;
          m.position.set(Math.sin(a) * 1.35, 1.3 + Math.sin(a * 2) * 0.45, Math.cos(a) * 1.35);
          m.rotation.set(t, t * 0.5, i);
        });
      if (id === 'satele')
        arcs.forEach((m, i) => {
          m.visible = i < 3;
          m.rotation.set(Math.PI / 2, 0, i * 2.094);
          m.position.set(0, 0.13 + i * 0.13, 0);
          m.scale.setScalar(0.5 + Math.min(1, t / 1.1) * 8.5);
        });
      if (id === 'hk47')
        motes.slice(0, 3).forEach((m, i) => {
          m.visible = i < (v.shots ?? Math.max(0, 3 - Math.floor(t / 0.32)));
          m.position.set((i - 1) * 0.25, 2.65, -0.15);
          m.scale.setScalar(1.3);
        });
      if (id === 'quigon')
        arcs.slice(0, 2).forEach((m, i) => {
          m.visible = true;
          m.rotation.set(Math.PI / 2, 0, i * Math.PI);
          m.position.set(0, 0.17 + i * 0.06, 0);
          m.scale.setScalar(0.7 + (0.5 + 0.5 * Math.sin(t * 2.2)) * 0.45);
        });
      if (['depa', 'traya'].includes(id))
        arcs.forEach((m, i) => {
          m.visible = true;
          m.position.set(0, 1.1, -1 - i * (id === 'traya' ? 2.8 : 1.9) - p * 2);
          m.rotation.set(id === 'traya' ? 0 : Math.PI / 4, 0, (i * Math.PI) / 3);
          m.scale.setScalar(0.6 + i * 0.24);
        });
      if (id === 'yaddle')
        motes.forEach((m, i) => {
          m.visible = true;
          const a = t * 1.2 + (i * Math.PI) / 6;
          m.position.set(Math.sin(a) * 0.8, 0.4 + (i % 3) * 0.6, Math.cos(a) * 0.8);
          m.rotation.set(t, i, t);
        });
      if (id === 'bane')
        plates.forEach((m, i) => {
          m.visible = true;
          const a = (i * Math.PI) / 3;
          m.position.set(Math.sin(a) * 0.58, 1.3 + Math.sin(t * 3 + i) * 0.05, Math.cos(a) * 0.4);
          m.rotation.set(0.2, a, 0.1);
          m.scale.set(1.3, 1.7, 1);
        });
      if (['jocasta', 'zannah'].includes(id))
        arcs.forEach((m, i) => {
          m.visible = true;
          m.position.set(0, 1, -1 - i * 2.1 - p * 2);
          m.rotation.set(id === 'zannah' ? 0.4 : 0, 0, i * 1.047);
          m.scale.setScalar(0.6 + i * 0.24);
        });
      if (['sifodyas', 'marr'].includes(id))
        plates.forEach((m, i) => {
          m.visible = true;
          const a = (i * Math.PI) / 3 + t * 0.25;
          m.position.set(Math.sin(a) * 0.65, 1.2 + Math.sin(t * 2 + i) * 0.08, Math.cos(a) * 0.45);
          m.rotation.set(0.1, a, 0.1);
          m.scale.setScalar(id === 'marr' ? 1.4 : 1);
        });
      return id !== 'hk47';
    },
    dispose() {
      root.removeFromParent();
      const geometries = new Set();
      root.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
      });
      geometries.forEach((g) => g.dispose());
      surface.dispose();
      drainBolts.material.dispose();
    },
  };
}
