import { THREE, material, mesh, box } from '../world/geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../characters/models/frontlines-models.js';

// Cosmetic remains never enter movement, aiming or camera collision lists.
export function createBattlefieldAftermath(scene, terrain) {
  const root = new THREE.Group();
  scene.add(root);
  root.userData.dynamic = true;
  const records = [],
    objects = [];
  const steel = material('#3d4548', { metalness: 0.55 }),
    ash = material('#242524');
  const scorch = new THREE.MeshBasicMaterial({
    color: '#171b1c',
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const smokeGeometry = new THREE.BufferGeometry();
  const smokePositions = new Float32Array(8 * 5 * 3);
  smokePositions.fill(-1000);
  smokeGeometry.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const context = canvas.getContext('2d'),
    gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(180,171,156,.55)');
  gradient.addColorStop(1, 'rgba(180,171,156,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 32, 32);
  const smoke = new THREE.Points(
    smokeGeometry,
    new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(canvas),
      size: 1.7,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
  );
  smoke.frustumCulled = false;
  smoke.userData.noCombatCollision = true;
  root.add(smoke);
  let impactClock = 0,
    clock = 0;
  function removeFirst() {
    const old = objects.shift();
    root.remove(old);
    old.traverse((o) => o.geometry?.dispose());
    records.shift();
  }
  function add(record) {
    if (objects.length >= 72) removeFirst();
    const p = new THREE.Vector3().fromArray(record.position);
    if (p.toArray().some((v) => !Number.isFinite(v))) return;
    const group = new THREE.Group();
    group.position.copy(p);
    group.userData.noCombatCollision = true;
    root.add(group);
    if (record.type === 'impact') {
      const mark = mesh(new THREE.CircleGeometry(record.size || 0.18, 10), scorch, group, 0, 0, 0);
      const normal = new THREE.Vector3().fromArray(record.normal || [0, 1, 0]).normalize();
      mark.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      group.position.addScaledVector(normal, 0.015);
    } else {
      const floor = terrain.floorAt(p.x, p.z, 0.1);
      if (floor === null) {
        root.remove(group);
        return;
      }
      group.position.y = floor + 0.04;
      group.rotation.y = record.yaw || 0;
      const mark = mesh(
        new THREE.CircleGeometry(record.type === 'wreck' ? 1.05 : 0.7, 18),
        scorch,
        group,
        0,
        0.005,
        0
      );
      mark.rotation.x = -Math.PI / 2;
      if (record.type === 'wreck') {
        ellipsoid(group, steel, [0.26, 0.16, 0.42], [0, 0.2, 0]);
        ellipsoid(group, ash, [0.16, 0.13, 0.18], [0.1, 0.17, -0.64]);
        for (const side of [-1, 1]) {
          rod(group, steel, [side * 0.2, 0.16, 0.05], [side * 0.55, 0.11, 0.45], 0.065);
          rod(group, steel, [side * 0.15, 0.15, 0.3], [side * 0.3, 0.08, 0.95], 0.08);
        }
      } else {
        for (let i = 0; i < 4; i++) {
          const part = box(
            group,
            steel,
            [0.25 + i * 0.06, 0.12, 0.35],
            [Math.sin(i * 8) * 0.5, 0.1, Math.cos(i * 8) * 0.5]
          );
          part.rotation.y = i * 1.7;
        }
      }
    }
    consolidateRig(group);
    group.traverse((o) => {
      o.userData.noCombatCollision = true;
      o.castShadow = false;
    });
    objects.push(group);
    records.push(record);
  }
  return {
    impact(point, normal) {
      if (clock < impactClock) return;
      impactClock = clock + 0.09;
      add({
        type: 'impact',
        position: point.toArray(),
        normal: normal.toArray(),
        size: 0.12 + Math.random() * 0.12,
      });
    },
    wreck(enemy) {
      // Organic casualties leave equipment, rather than synthetic droid bodies.
      const robotic =
        ['droid', 'heavy', 'security', 'droideka', 'commando', 'magnaguard', 'spider'].some((k) =>
          `${enemy.kind} ${enemy.variant || ''}`.includes(k)
        ) && !`${enemy.variant}`.startsWith('clone');
      add({
        type: robotic ? 'wreck' : 'equipment',
        smoke: robotic,
        age: 0,
        position: enemy.root.position.toArray(),
        yaw: enemy.root.rotation.y,
      });
    },
    destroyed(prop) {
      add({
        type: 'equipment',
        position: prop.mesh.position.toArray(),
        yaw: 0,
        smoke: true,
        age: 0,
      });
    },
    update(dt) {
      clock += dt;
      for (const record of records) record.age = (record.age || 0) + dt;
      const emitters = records.filter((r) => r.smoke && r.age < 35).slice(-8);
      smokePositions.fill(-1000);
      emitters.forEach((r, i) => {
        for (let j = 0; j < 5; j++) {
          const index = (i * 5 + j) * 3,
            t = (clock + j * 0.8) % 4;
          smokePositions[index] = r.position[0] + Math.sin(clock + j * 3) * 0.25 + t * 0.18;
          smokePositions[index + 1] = 0.25 + t * 0.75;
          smokePositions[index + 2] = r.position[2] + Math.cos(clock * 0.6 + j) * 0.2;
        }
      });
      smoke.visible = emitters.length > 0;
      smokeGeometry.attributes.position.needsUpdate = true;
    },
    reset() {
      while (objects.length) removeFirst();
      clock = impactClock = 0;
      smoke.visible = false;
    },
    snapshot() {
      return records.map((r) => ({ ...r }));
    },
    restore(saved) {
      if (!Array.isArray(saved)) return;
      for (const r of saved.slice(-72))
        if (
          ['impact', 'wreck', 'equipment'].includes(r.type) &&
          Array.isArray(r.position) &&
          r.position.length === 3 &&
          r.position.every((n) => Number.isFinite(n) && Math.abs(n) < 200) &&
          (!r.normal ||
            (Array.isArray(r.normal) && r.normal.length === 3 && r.normal.every(Number.isFinite)))
        )
          add(r);
    },
    get count() {
      return records.length;
    },
  };
}
