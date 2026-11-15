import { THREE, mesh, material, box } from '../../world/geometry/frontlines-primitives.js';
// One pooled field probe and one beam, shared by the ground and Kaiju presentations.
export function createEngineeringProbeVisuals(scene) {
  const root = new THREE.Group();
  root.name = 'engineering-probe';
  scene.add(root);
  root.visible = false;
  const steel = material('#899e9b', { metalness: 0.6, roughness: 0.35 }),
    dark = material('#243c40'),
    blue = new THREE.MeshBasicMaterial({ color: '#8df3e0', toneMapped: false });
  const hull = mesh(new THREE.SphereGeometry(0.25, 12, 8), steel, root);
  hull.scale.set(1.4, 0.65, 1);
  box(root, dark, [0.27, 0.16, 0.25], [0, 0, -0.2]);
  mesh(new THREE.SphereGeometry(0.07, 8, 6), blue, root, 0, 0, -0.34);
  const rotors = [];
  for (const side of [-1, 1]) {
    box(root, steel, [0.4, 0.07, 0.08], [side * 0.35, 0, 0]);
    const rotor = new THREE.Group();
    rotor.position.x = side * 0.55;
    root.add(rotor);
    rotors.push(rotor);
    mesh(new THREE.TorusGeometry(0.19, 0.025, 6, 16), steel, rotor).rotation.x = Math.PI / 2;
    for (const angle of [0, Math.PI / 2])
      box(rotor, dark, [0.34, 0.025, 0.045], [0, 0.02, 0]).rotation.y = angle;
  }
  const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    beam = new THREE.Line(
      g,
      new THREE.LineBasicMaterial({
        color: '#9af6e8',
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
  beam.name = 'probe-disruptor-beam';
  scene.add(beam);
  beam.visible = false;
  root.traverse((o) => {
    o.castShadow = false;
    o.receiveShadow = false;
    o.userData.noCombatCollision = true;
    o.userData.noMovementCollision = true;
  });
  beam.userData.noCombatCollision = true;
  return {
    update(v) {
      root.visible = !!v && v.hero === 'tech' && v.elapsed < v.duration && v.outcome !== 'miss';
      beam.visible = false;
      if (!root.visible) return;
      const t = v.elapsed,
        origin = v.origin;
      root.position.set(
        origin.x + 0.85 * Math.cos(v.yaw || 0),
        (origin.y || 0) + 2.3 + Math.sin(t * 4) * 0.1,
        origin.z + 0.85 * Math.sin(v.yaw || 0)
      );
      if (v.target) {
        const target = new THREE.Vector3(v.target.x, v.target.y ?? 1.2, v.target.z);
        root.lookAt(target);
        root.rotateY(Math.PI);
      }
      rotors.forEach((r, i) => (r.rotation.y = t * (i ? 35 : -35)));
      const pulse = t - (v.probePulseAt ?? -10);
      beam.visible = !!v.target && pulse >= 0 && pulse < 0.22;
      if (beam.visible) {
        const a = beam.geometry.attributes.position;
        a.setXYZ(0, root.position.x, root.position.y, root.position.z);
        a.setXYZ(1, v.target.x, v.target.y ?? 1.2, v.target.z);
        a.needsUpdate = true;
        g.computeBoundingSphere();
        beam.material.opacity = 0.9 * (1 - pulse / 0.22);
      }
    },
    dispose() {
      const gs = new Set(),
        ms = new Set();
      for (const o of [root, beam]) {
        o.traverse((m) => {
          if (m.geometry) gs.add(m.geometry);
          if (m.material) ms.add(m.material);
        });
        o.removeFromParent();
      }
      gs.forEach((g) => g.dispose());
      ms.forEach((m) => m.dispose());
    },
  };
}
