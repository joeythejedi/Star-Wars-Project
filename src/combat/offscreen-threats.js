import { THREE } from '../world/geometry/frontlines-primitives.js';

export function threatBearing(position, listener, forward) {
  const x = position.x - listener.x,
    z = position.z - listener.z;
  const distance = Math.hypot(x, z);
  if (distance < 0.1 || distance > 35) return null;
  const front = x * forward.x + z * forward.z;
  const right = -x * forward.z + z * forward.x;
  const angle = Math.atan2(right, front);
  return {
    angle,
    distance,
    label: front < -Math.abs(right) ? 'BEHIND' : right < 0 ? 'LEFT' : 'RIGHT',
  };
}

// Show only imminent attacks outside the camera, never every distant enemy.
export function createOffscreenThreats(parent = document.body) {
  const root = document.createElement('aside');
  root.className = 'offscreen-threats';
  root.setAttribute('aria-label', 'Offscreen attacks');
  root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6';
  parent.append(root);
  const slots = [];
  const projected = new THREE.Vector3(),
    forward = new THREE.Vector3();
  return {
    update(active, listener, camera, threats) {
      for (const slot of slots) slot.hidden = true;
      root.hidden = !active;
      if (!active) return;
      camera.getWorldDirection(forward);
      const candidates = [];
      for (const threat of threats) {
        const bearing = threatBearing(threat.position, listener, forward);
        if (!bearing) continue;
        projected
          .set(threat.position.x, (threat.position.y || 0) + 1.5, threat.position.z)
          .project(camera);
        if (
          projected.z < 1 &&
          projected.z > -1 &&
          Math.abs(projected.x) < 0.9 &&
          Math.abs(projected.y) < 0.9
        )
          continue;
        candidates.push({ ...bearing, ...threat });
      }
      candidates.sort((a, b) => a.distance - b.distance);
      for (const [index, threat] of candidates.slice(0, 2).entries()) {
        const label = slots[index] || document.createElement('span');
        if (!slots[index]) {
          slots[index] = label;
          root.append(label);
        }
        label.hidden = false;
        const x = 50 + Math.sin(threat.angle) * 34;
        const y = 50 - Math.cos(threat.angle) * 28;
        label.style.cssText = `position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%);padding:6px 9px;border:1px solid #ffbe69;background:#201b22e8;color:#ffe4bd;font:bold 11px/1.4 system-ui;text-align:center;max-width:160px`;
        label.textContent =
          `⚠ ${threat.label || 'ATTACK'} · ${threat.label ? threat.name : ''} ${threat.distance < 8 ? 'CLOSE' : ''}`.trim();
      }
    },
    dispose() {
      root.remove();
    },
  };
}
