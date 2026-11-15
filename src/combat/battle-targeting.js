import { THREE } from '../world/geometry/frontlines-primitives.js';

export function createBattleTargeting(camera, api) {
  let target = null,
    hiddenFor = 0,
    warningClock = 0;
  const panel = document.createElement('div');
  panel.className = 'duel-target';
  panel.hidden = true;
  panel.innerHTML = '<strong>DUEL FOCUS</strong><small>T release · Wheel switch</small>';
  const warnings = document.createElement('div');
  warnings.className = 'rear-threats';
  warnings.setAttribute('aria-label', 'Nearby threats outside your view');
  document.getElementById('hud').append(panel, warnings);
  function eligible(enemy, yaw) {
    const delta = enemy.root.position.clone().sub(api.player());
    const distance = delta.length();
    const facing = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).dot(delta.normalize());
    return (
      !enemy.dead &&
      distance < 25 &&
      Math.abs(enemy.root.position.y - api.player().y) < 6 &&
      facing > -0.25 &&
      api.clear(api.player(), enemy.root.position)
    );
  }
  function candidates(yaw) {
    return api
      .enemies()
      .filter((e) => eligible(e, yaw))
      .sort((a, b) => {
        const score = (e) => {
          const d = e.root.position.clone().sub(api.player());
          const angle = Math.atan2(-d.x, -d.z) - yaw;
          return Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) * 12 + d.length() * 0.2;
        };
        return score(a) - score(b);
      });
  }
  function reset() {
    target = null;
    hiddenFor = 0;
    panel.hidden = true;
    warnings.replaceChildren();
  }
  return {
    reset,
    toggle(yaw, enabled) {
      if (target) {
        reset();
        return;
      }
      if (!enabled) {
        api.notice('Duel focus is available to lightsaber characters');
        return;
      }
      target = candidates(yaw)[0] || null;
      api.notice(
        target ? 'DUEL FOCUS · T release · Wheel switch' : 'No visible target within 25 m'
      );
    },
    cycle(yaw, direction) {
      if (!target) return;
      const options = candidates(yaw);
      const index = options.indexOf(target);
      target =
        options[(index + (direction > 0 ? 1 : -1) + options.length) % options.length] || null;
      hiddenFor = 0;
    },
    update(dt, yaw, enabled) {
      if (!enabled) target = null;
      if (target) {
        const distance = target.root.position.distanceTo(api.player());
        hiddenFor = api.clear(api.player(), target.root.position) ? 0 : hiddenFor + dt;
        if (target.dead || distance > 30 || hiddenFor > 0.75) target = null;
      }
      panel.hidden = !target;
      if (target) {
        const point = target.root.position
          .clone()
          .add(new THREE.Vector3(0, 2.65, 0))
          .project(camera);
        panel.style.left = `${THREE.MathUtils.clamp((point.x + 1) * 50, 8, 92)}%`;
        panel.style.top = `${THREE.MathUtils.clamp((1 - point.y) * 50, 20, 68)}%`;
        const delta = target.root.position.clone().sub(api.player());
        const desired = Math.atan2(-delta.x, -delta.z);
        yaw +=
          Math.atan2(Math.sin(desired - yaw), Math.cos(desired - yaw)) * (1 - Math.exp(-dt * 9));
      }
      warningClock -= dt;
      if (warningClock <= 0) {
        warningClock = 0.2;
        warnings.replaceChildren();
        const threats = api
          .enemies()
          .filter(
            (e) =>
              !e.dead &&
              e.root.position.distanceTo(api.player()) < (e.kind === 'sniper' ? 32 : 17) &&
              api.clear(e.root.position, api.player()) &&
              (e.castTime > 0 || e.meleeWindup > 0 || e.firing > 0 || e.cooldown < 0.7)
          );
        threats.sort(
          (a, b) =>
            a.root.position.distanceToSquared(api.player()) -
            b.root.position.distanceToSquared(api.player())
        );
        const sides = new Set();
        for (const e of threats) {
          const d = e.root.position.clone().sub(api.player()).normalize();
          const facing = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).dot(d);
          if (facing > -0.15) continue;
          const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).dot(d);
          const side = Math.abs(right) < 0.35 ? 'rear' : right > 0 ? 'right' : 'left';
          if (sides.has(side)) continue;
          sides.add(side);
          const warning = document.createElement('span');
          warning.dataset.side = side;
          warning.textContent = `${side === 'left' ? '↙' : side === 'right' ? '↘' : '↓'} REAR THREAT`;
          warnings.append(warning);
          break;
        }
      }
      return yaw;
    },
    get target() {
      return target;
    },
  };
}

// Sample the full camera footprint, including lower corners near low cover.
export function cameraCollisionRadius(camera) {
  const halfHeight = Math.tan(((camera.fov || 65) * Math.PI) / 360) * (camera.near || 0.1);
  return Math.max(0.24, Math.hypot(halfHeight, halfHeight * (camera.aspect || 1)) * 1.1);
}
// Reject distant scenery once for the whole swept camera footprint, before nine rays.
export function cameraCollisionCandidates(target, desired, meshes, radius = 0.24) {
  const corridor = new THREE.Box3().setFromPoints([target, desired]).expandByScalar(radius);
  const worldBounds = new THREE.Box3();
  return meshes.filter((mesh) => {
    if (!mesh.geometry || mesh.isSkinnedMesh) return true;
    if (mesh.isInstancedMesh) {
      if (!mesh.boundingBox) mesh.computeBoundingBox();
      return worldBounds
        .copy(mesh.boundingBox)
        .applyMatrix4(mesh.matrixWorld)
        .intersectsBox(corridor);
    }
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    return worldBounds
      .copy(mesh.geometry.boundingBox)
      .applyMatrix4(mesh.matrixWorld)
      .intersectsBox(corridor);
  });
}
export function constrainCamera(target, desired, meshes, ray, radius = 0.24) {
  const delta = desired.clone().sub(target),
    length = delta.length();
  if (length < 0.001) return desired;
  const direction = delta.normalize(),
    side = new THREE.Vector3(direction.z, 0, -direction.x).normalize().multiplyScalar(radius),
    up = new THREE.Vector3(0, radius, 0);
  const offsets = [new THREE.Vector3(), side, side.clone().negate(), up, up.clone().negate()];
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      offsets.push(
        side.clone().multiplyScalar(x).addScaledVector(up, y).multiplyScalar(Math.SQRT1_2)
      );
  const candidates = cameraCollisionCandidates(target, desired, meshes, radius);
  let allowed = length;
  const far = ray.far,
    near = ray.near;
  try {
    ray.near = 0.03;
    ray.far = length;
    for (const offset of offsets) {
      ray.set(target.clone().add(offset), direction);
      const hit = ray.intersectObjects(candidates, false).find((h) => h.distance > 0.03);
      if (hit) allowed = Math.min(allowed, Math.max(0.18, hit.distance - radius));
    }
  } finally {
    ray.far = far;
    ray.near = near;
  }
  return desired.copy(target).addScaledVector(direction, allowed);
}
