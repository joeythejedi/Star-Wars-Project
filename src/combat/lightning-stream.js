import { THREE } from '../world/geometry/frontlines-primitives.js';
// One fixed buffer per caster: flickering branches never disconnect between damage ticks.
export function createLightningStream(scene) {
  const segments = 24,
    arcs = 4,
    vertices = new Float32Array(segments * arcs * 6),
    geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(vertices, 3).setUsage(THREE.DynamicDrawUsage)
  );
  const material = new THREE.LineBasicMaterial({
    color: '#bcacff',
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    toneMapped: false,
  });
  const root = new THREE.LineSegments(geometry, material);
  root.name = 'ContinuousForceLightning';
  root.frustumCulled = false;
  root.visible = false;
  scene.add(root);
  return {
    root,
    update(active, origin, target, time = 0, color = '#bcacff') {
      root.visible = !!active;
      if (!active) return;
      if (!target || (Array.isArray(target) && !target.length)) {
        root.visible = false;
        return;
      }
      material.color.set(color);
      const endpoints = Array.isArray(target) ? target : [target],
        first = endpoints[0];
      const dx = first.x - origin.x,
        dz = first.z - origin.z,
        length = Math.hypot(dx, dz) || 1,
        rightX = -dz / length,
        rightZ = dx / length;
      let offset = 0;
      for (let arc = 0; arc < arcs; arc++) {
        const target = endpoints[arc % endpoints.length];
        for (let i = 0; i < segments; i++)
          for (const step of [i, i + 1]) {
            const t = step / segments,
              envelope = Math.sin(t * Math.PI),
              jitter = arc === 0 ? 0.04 : 0.22;
            vertices[offset++] =
              origin.x +
              (target.x - origin.x) * t +
              Math.sin(step * 2.7 + arc * 9 + time * 39) * jitter * envelope +
              rightX * (arc % 2 ? 0.42 : -0.42) * (1 - t);
            vertices[offset++] =
              origin.y +
              (target.y - origin.y) * t +
              Math.cos(step * 3.1 + arc * 7 + time * 43) * jitter * envelope;
            vertices[offset++] =
              origin.z +
              (target.z - origin.z) * t +
              Math.sin(step * 1.9 + arc * 5 + time * 35) * jitter * envelope +
              rightZ * (arc % 2 ? 0.42 : -0.42) * (1 - t);
          }
      }
      geometry.attributes.position.needsUpdate = true;
    },
    dispose() {
      scene.remove(root);
      geometry.dispose();
      material.dispose();
    },
  };
}

export function poseLightningChannel(actor, active) {
  if (!active || actor.dead || actor.down || actor.spinning) return;
  actor.arms?.forEach((arm, i) => arm.rotation.set(1.35, i ? 0.12 : -0.12, i ? -0.14 : 0.14));
  actor.elbows?.forEach((elbow) => (elbow.rotation.x = -0.12));
}
