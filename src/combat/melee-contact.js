import { THREE } from '../world/geometry/frontlines-primitives.js';
export function meleeContactPoint(player, target, radius = 0.55) {
  const dx = target.x - player.x,
    dz = target.z - player.z,
    d = Math.hypot(dx, dz) || 1;
  const edge = Math.min(radius, d * 0.7);
  return new THREE.Vector3(
    target.x - (dx / d) * edge,
    Math.max(target.y + 0.35, Math.min(target.y + 1.45, player.y + 1.45)),
    target.z - (dz / d) * edge
  );
}
// Fixed-size presentation pool: misses create no contact and long fights allocate no new bursts.
export function createMeleeContact(scene) {
  const root = new THREE.Group();
  root.name = 'melee-contact-fx';
  scene.add(root);
  const bursts = Array.from({ length: 10 }, () => {
    const positions = new Float32Array(48),
      geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.LineBasicMaterial({
      color: '#ffbe73',
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
    });
    const lines = new THREE.LineSegments(geometry, material);
    lines.frustumCulled = false;
    lines.visible = false;
    root.add(lines);
    return {
      lines,
      positions,
      age: 1,
      duration: 0,
      velocity: Array.from({ length: 8 }, () => new THREE.Vector3()),
    };
  });
  return {
    hit(point, normal, blocked = false, heavy = false) {
      const burst =
        bursts.find((b) => b.age >= b.duration) ||
        bursts.reduce((a, b) => (a.age / a.duration > b.age / b.duration ? a : b));
      burst.age = 0;
      burst.duration = blocked ? 0.22 : 0.17;
      burst.lines.position.copy(point);
      burst.lines.visible = true;
      burst.lines.material.color.set(blocked ? '#fff2c6' : '#ffa45e');
      burst.velocity.forEach((v, i) => {
        const angle = i * Math.PI * 0.25 + (Math.random() - 0.5) * 0.25;
        const speed = (heavy ? 4 : 2.7) * (0.7 + Math.random() * 0.5);
        v.set(
          Math.cos(angle) * speed - normal.x * 1.2,
          1 + Math.random() * 2.6,
          Math.sin(angle) * speed - normal.z * 1.2
        );
      });
      this.update(0, true);
    },
    update(dt, active) {
      root.visible = active;
      if (!active) return;
      for (const burst of bursts) {
        burst.age += dt;
        burst.lines.visible = burst.age < burst.duration;
        if (!burst.lines.visible) continue;
        burst.lines.material.opacity = 1 - burst.age / burst.duration;
        for (let i = 0; i < 8; i++)
          for (let end = 0; end < 2; end++) {
            const t = Math.max(0, burst.age - (end ? 0.025 : 0)),
              v = burst.velocity[i],
              offset = i * 6 + end * 3;
            burst.positions[offset] = v.x * t;
            burst.positions[offset + 1] = v.y * t - 5 * t * t;
            burst.positions[offset + 2] = v.z * t;
          }
        burst.lines.geometry.attributes.position.needsUpdate = true;
      }
    },
    reset() {
      for (const b of bursts) {
        b.age = b.duration;
        b.lines.visible = false;
      }
    },
    dispose() {
      bursts.forEach((b) => {
        b.lines.geometry.dispose();
        b.lines.material.dispose();
      });
      root.removeFromParent();
    },
  };
}
