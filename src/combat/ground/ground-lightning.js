import * as THREE from '../../../vendor/three/three.module.js';
import { hasContinuousPrimary } from '../../characters/runtime/hero-runtime.js';

/** Ground targeting adapter. State getters stay live across hero switches and hit callbacks. */
export function createGroundLightning({
  state,
  enemies,
  raycaster,
  staticMeshes,
  damageEnemy,
  pulse,
  scene,
  effects,
}) {
  return function lightningStrike(damage, range, breakShields, tint = '#a9bfff', interrupt = 0.8) {
    const origin = state.actor.root.position.clone().add(new THREE.Vector3(0, 1.6, 0)),
      forward = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
    const vertices = [],
      contacts = [];
    const clearDistance = (point) => {
      const delta = point.clone().sub(origin),
        distance = delta.length();
      raycaster.set(origin, delta.normalize());
      raycaster.far = distance;
      const hit = raycaster.intersectObjects(staticMeshes(), false).find((h) => h.distance > 0.2);
      raycaster.far = Infinity;
      return hit ? hit.distance : distance;
    };
    const end = origin.clone().addScaledVector(forward, range);
    const target = origin.clone().addScaledVector(forward, Math.min(range, clearDistance(end)));
    function arc(endpoint) {
      let last = origin;
      for (let i = 1; i <= 14; i++) {
        const next = origin.clone().lerp(endpoint, i / 14);
        if (i < 14)
          next.add(
            new THREE.Vector3(
              (Math.random() - 0.5) * 0.65,
              (Math.random() - 0.5) * 0.5,
              (Math.random() - 0.5) * 0.4
            )
          );
        vertices.push(...last.toArray(), ...next.toArray());
        last = next;
      }
    }
    for (let i = 0; i < 3; i++) arc(target);
    for (const enemy of enemies) {
      const point = enemy.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
      const delta = point.clone().sub(origin),
        distance = delta.length();
      if (
        enemy.dead ||
        distance > range ||
        forward.dot(delta.normalize()) <= 0.55 ||
        clearDistance(point) < distance - 0.5
      )
        continue;
      if (breakShields) {
        enemy.shield = 0;
        enemy.shieldDelay = 5;
      }
      contacts.push(enemy);
      damageEnemy(enemy, damage, { primary: !breakShields });
      if (state.bladeDuel) return;
      enemy.stun = Math.max(enemy.stun || 0, interrupt);
      arc(point);
      pulse(point, tint, 0.4);
    }
    if (hasContinuousPrimary(state.hero) && !breakShields) {
      state.actor.lightningTargets = contacts.slice(0, 4);
      return;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const beam = new THREE.LineSegments(
      geometry,
      new THREE.LineBasicMaterial({ color: tint, transparent: true, opacity: 1 })
    );
    scene.add(beam);
    effects.push({ mesh: beam, life: 0.2, max: 0.2, size: 1, fixed: true });
  };
}
