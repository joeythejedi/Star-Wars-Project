import { THREE } from '../geometry/frontlines-primitives.js';
// A single instanced draw keeps feet grounded without rendering a second scene pass.
export function createContactShadows(scene, limit = 96) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d'),
    g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,.32)');
  g.addColorStop(0.5, 'rgba(0,0,0,.18)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas),
    geometry = new THREE.PlaneGeometry(2, 2),
    material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  const root = new THREE.InstancedMesh(geometry, material, limit),
    pose = new THREE.Object3D();
  root.frustumCulled = false;
  root.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(root);
  return {
    root,
    update(units, enabled) {
      root.visible = enabled;
      if (!enabled) return;
      let count = 0;
      for (const u of units) {
        if (u.dead || count >= limit) continue;
        pose.position.set(u.x, 0.025, u.z);
        pose.rotation.set(-Math.PI / 2, 0, 0);
        const r = (u.radius || 0.85) / Math.sqrt(1 + Math.max(0, u.y || 0) * 0.2);
        pose.scale.set(r, r, 1);
        pose.updateMatrix();
        root.setMatrixAt(count++, pose.matrix);
      }
      root.count = count;
      root.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      scene.remove(root);
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
