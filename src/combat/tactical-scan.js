import { THREE, mesh } from '../world/geometry/frontlines-primitives.js';
export function createTacticalScan(scene) {
  const markers = Array.from({ length: 12 }, () => {
    const o = mesh(
      new THREE.OctahedronGeometry(0.2),
      new THREE.MeshBasicMaterial({
        color: '#7edbff',
        depthTest: false,
        transparent: true,
        opacity: 0.8,
      }),
      scene
    );
    o.castShadow = o.receiveShadow = false;
    o.visible = false;
    o.renderOrder = 29;
    o.userData.noCombatCollision = true;
    return o;
  });
  let remaining = 0,
    targets = [];
  return {
    start(list) {
      remaining = 6;
      targets = list.slice(0, 12);
    },
    update(dt) {
      remaining = Math.max(0, remaining - dt);
      markers.forEach((o, i) => {
        const t = targets[i];
        o.visible = remaining > 0 && !!t && !t.dead && t.active !== false;
        if (o.visible) {
          const p = t.root?.position || t.group?.position || t.position;
          o.material.color.set(t.root ? '#ffbd69' : '#7edbff');
          o.position.copy(p);
          o.position.y += 3.2;
          o.rotation.y += dt;
          o.material.opacity = Math.min(0.8, remaining);
        }
      });
    },
    reset() {
      remaining = 0;
      targets = [];
      markers.forEach((o) => (o.visible = false));
    },
    dispose() {
      markers.forEach((o) => {
        o.geometry.dispose();
        o.material.dispose();
        o.removeFromParent();
      });
    },
  };
}
