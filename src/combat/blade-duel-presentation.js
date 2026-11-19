import { applyBladeFinisher, heroFinisherSets } from './blade-finisher-content.js';
import { THREE } from '../world/geometry/frontlines-primitives.js';
import { updateCharacterSkin } from '../characters/models/character-skin.js';
import { setVizslaWeapon } from '../characters/runtime/vizsla-weapons.js';
import { hasGuardSaber } from '../characters/runtime/hero-guard.js';
const smooth = (t) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
export function createBladeDuelPresentation(scene, camera, { beat = () => {} } = {}) {
  let current = 0,
    actors = [],
    saved = [],
    lastBeat = -1,
    cameraOffset = null,
    savedCamera = null;
  const geometry = new THREE.BufferGeometry(),
    positions = new Float32Array(48 * 3);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const sparks = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: '#ffe4a4',
      size: 0.065,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  sparks.frustumCulled = false;
  sparks.visible = false;
  scene.add(sparks);
  function restore() {
    for (const s of saved) {
      for (const [joint, p, q, scale] of s.joints) {
        joint.position.copy(p);
        joint.quaternion.copy(q);
        joint.scale.copy(scale);
      }
      s.actor.root.quaternion.copy(s.root);
      s.actor.performanceActive = false;
      if (s.actor.kind === 'vizsla') setVizslaWeapon(s.actor, s.blaster);
      if (s.actor.weapon) s.actor.weapon.visible = s.weaponVisible;
      updateCharacterSkin(s.actor);
    }
    saved = [];
    actors = [];
    current = 0;
    cameraOffset = null;
    if (savedCamera) {
      camera.position.copy(savedCamera.position);
      camera.quaternion.copy(savedCamera.quaternion);
      camera.fov = savedCamera.fov;
      camera.zoom = savedCamera.zoom;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      savedCamera = null;
    }
    sparks.visible = false;
  }
  function capture(a) {
    const joints = [
      ...new Set(
        [
          a.body,
          a.flipPivot,
          a.head,
          a.weapon,
          a.darksaber,
          a.offhand,
          a.weapon?.getObjectByName('durge-primary-tendrils'),
          ...(a.arms || []),
          ...(a.elbows || []),
          ...(a.legs || []),
          ...(a.knees || []),
        ].filter(Boolean)
      ),
    ];
    return {
      actor: a,
      joints: joints.map((j) => [j, j.position.clone(), j.quaternion.clone(), j.scale.clone()]),
      root: a.root.quaternion.clone(),
      blaster: a.blasterMode,
      weaponVisible: a.weapon?.visible,
    };
  }
  function guard(a, t) {
    a.body.rotation.x += 0.08;
    for (const [i, arm] of (a.arms || []).entries()) {
      arm.rotation.x = 1.3;
      arm.rotation.z = i % 2 ? -0.3 : 0.3;
    }
    for (const elbow of a.elbows || []) elbow.rotation.x = -0.55;
    if (a.weapon) a.weapon.rotation.set(-1.0, 0, 0.65);
  }
  function strike(a, t, power = false) {
    const p = smooth(t),
      arc = Math.sin(p * Math.PI);
    a.body.rotation.y += Math.sin(p * Math.PI * 2) * 0.3;
    a.body.rotation.x += arc * (power ? 0.27 : 0.1);
    for (const [i, arm] of (a.arms || []).entries()) {
      const windup = smooth(t / 0.25),
        cut = smooth((t - 0.25) / 0.4),
        recovery = power ? 0 : smooth((t - 0.65) / 0.35);
      arm.rotation.x = 1.3 + windup * 1.2 - cut * 2.2 + recovery;
      arm.rotation.z = (i % 2 ? -1 : 1) * (0.2 + arc * 0.65);
    }
    for (const leg of a.legs || []) leg.rotation.x += arc * 0.15;
  }
  return {
    update(d, getActor, dt = 0, paused = false) {
      if (!d || d.done) {
        if (current) restore();
        return false;
      }
      if (d.id !== current) {
        restore();
        savedCamera = {
          position: camera.position.clone(),
          quaternion: camera.quaternion.clone(),
          fov: camera.fov,
          zoom: camera.zoom,
        };
        actors = d.fighters.map((f) => getActor(f.id));
        if (actors.some((a) => !a)) return false;
        saved = actors.map(capture);
        current = d.id;
        lastBeat = -1;
      }
      for (const s of saved)
        for (const [j, p, q, scale] of s.joints) {
          j.position.copy(p);
          j.quaternion.copy(q);
          j.scale.copy(scale);
        }
      const time = d.phase === 'finish' ? d.phaseTime : d.time;
      for (let i = 0; i < 2; i++) {
        const a = actors[i],
          other = actors[1 - i],
          delta = other.root.position.clone().sub(a.root.position);
        a.root.rotation.set(0, Math.atan2(-delta.x, -delta.z), 0);
        a.performanceActive = true;
        if (a.kind === 'vizsla') setVizslaWeapon(a, false);
        if (hasGuardSaber(a.kind) && a.weapon) a.weapon.visible = true;
        guard(a, time);
        if (d.phase === 'clash' || d.phase === 'intro') {
          a.body.position.z -= 0.2;
          a.body.rotation.z += Math.sin(time * 15 + i) * 0.025;
          a.body.position.y += Math.sin(time * 12 + i) * 0.018;
        } else if (d.phase === 'exchange') {
          if (i === d.defender) {
            if (
              ['footwork', 'sidestep'].includes(d.kind) &&
              (d.riposteReady || (d.responded && d.success))
            ) {
              a.body.position.x += (d.safeLane - 1) * 0.48;
              a.body.rotation.z -= (d.safeLane - 1) * 0.35;
            } else if (d.kind === 'riposte' && d.riposteReady)
              strike(a, Math.min(1, Math.max(0, (d.phaseTime - 0.65) / 0.65)));
            else if (d.kind === 'sequence') {
              guard(a, time);
              a.body.rotation.y += d.beats === 0 ? -0.3 : 0.3;
              a.arms[0].rotation.x -= d.beats * 0.25;
            } else if (d.kind === 'tempo') guard(a, time + d.beats * 0.4);
            else guard(a, time);
          } else if (d.kind === 'feint' && d.phaseTime < 0.8) {
            a.body.rotation.y += Math.sin((d.phaseTime / 0.8) * Math.PI) * 0.45;
            strike(a, d.phaseTime / 2);
          } else if (d.kind === 'tempo') strike(a, (d.phaseTime % 0.45) / 0.45);
          else if (d.kind === 'sequence') {
            strike(a, (d.phaseTime % 0.65) / 0.65);
            a.body.rotation.y += d.beats === 0 ? -0.25 : 0.25;
          } else strike(a, Math.min(1, d.phaseTime / 1.25));
        } else if (d.phase === 'place' || d.phase === 'defend') {
          if (i === d.attacker) strike(a, (time * 1.7) % 1);
          else guard(a, time);
        } else if (d.phase === 'finish' && d.winner !== null) {
          const win = i === d.winner,
            t = d.phaseTime,
            pivot = a.flipPivot || a.body;
          if (win && heroFinisherSets[a.kind]) {
            applyBladeFinisher(a, t, d.finisherVariant ?? 0);
          } else if (win && t < 0.8) {
            pivot.rotation.x += Math.PI * 2 * smooth(t / 0.8);
            pivot.position.y += Math.sin((t / 0.8) * Math.PI) * 0.9;
          } else if (win && t < 1.5) a.body.rotation.y += Math.PI * 2 * smooth((t - 0.8) / 0.7);
          else if (t < 2.25) {
            if (win) strike(a, ((t - 1.5) / 0.375) % 1);
            else guard(a, t);
          } else if (t < 3.2) {
            if (win) guard(a, t);
            else strike(a, ((t - 2.25) / 0.475) % 1);
          } else if (win) strike(a, Math.min(1, (t - 3.2) / 0.65), true);
          else if (t >= 3.85) {
            a.body.rotation.x -= 0.6 * smooth((t - 3.85) / 0.35);
            a.body.position.z += 0.35 * smooth((t - 3.85) / 0.3);
          }
        }
        // Blades extend along local -Z; aim them at the actual contact, independent of hand rig.
        if (d.phase !== 'finish' || d.phaseTime >= 1.5) {
          a.root.updateMatrixWorld(true);
          const target = a.root.position.clone().add(other.root.position).multiplyScalar(0.5);
          target.y += d.phase === 'clash' || d.phase === 'intro' ? 2.1 : 1.8;
          if (d.phase === 'finish' && i === d.winner && d.phaseTime >= 3.2) {
            other.root.updateMatrixWorld(true);
            const victim = other.head
              ? other.head.getWorldPosition(new THREE.Vector3())
              : other.root.position.clone().add(new THREE.Vector3(0, 1.8, 0));
            victim.y -= 0.35;
            target.lerp(victim, smooth((d.phaseTime - 3.2) / 0.65));
          }
          for (const weapon of [a.weapon, a.offhand].filter(Boolean)) {
            const direction = target
              .clone()
              .sub(weapon.getWorldPosition(new THREE.Vector3()))
              .normalize();
            const parent = weapon.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
            const resting = weapon.quaternion.clone();
            weapon.quaternion.copy(
              parent.multiply(
                new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), direction)
              )
            );
            if (d.phase === 'finish' && d.phaseTime >= 3.85)
              weapon.quaternion.slerp(resting, smooth((d.phaseTime - 3.85) / 0.65));
          }
        }
        updateCharacterSkin(a);
      }
      const center = actors[0].root.position
        .clone()
        .add(actors[1].root.position)
        .multiplyScalar(0.5);
      center.y += 1.35;
      const across = actors[1].root.position
          .clone()
          .sub(actors[0].root.position)
          .setY(0)
          .normalize(),
        side = new THREE.Vector3(-across.z, 0, across.x);
      if (!cameraOffset) {
        const meshes = [];
        scene.updateMatrixWorld(true);
        scene.traverse((o) => {
          if (!o.isMesh) return;
          for (let p = o; p; p = p.parent)
            if (!p.visible || actors.some((a) => a.root === p)) return;
          meshes.push(o);
        });
        const ray = new THREE.Raycaster();
        let best = -Infinity;
        for (const direction of [
          side,
          side.clone().negate(),
          side.clone().add(across).normalize(),
          side.clone().sub(across).normalize(),
          side.clone().negate().add(across).normalize(),
          side.clone().negate().sub(across).normalize(),
          across,
          across.clone().negate(),
        ]) {
          const offset = direction
            .clone()
            .multiplyScalar(5.8)
            .add(new THREE.Vector3(0, 1.8, 0));
          ray.set(center, offset.clone().normalize());
          ray.far = offset.length() + 0.3;
          const hit = ray.intersectObjects(meshes, false)[0];
          const length = Math.max(
            0.8,
            Math.min(offset.length(), (hit?.distance ?? Infinity) - 0.35)
          );
          const candidate = offset.normalize().multiplyScalar(length);
          const score =
            Math.min(length, 4.7) * 8 +
            (1 - Math.abs(direction.dot(across))) * 8 -
            camera.position.distanceTo(center.clone().add(candidate)) * 0.05;
          if (score > best) {
            best = score;
            cameraOffset = candidate;
          }
        }
      }
      const desired = center.clone().add(cameraOffset);
      if (d.time < 0.1 && !paused) camera.position.copy(desired);
      if (!paused) {
        camera.position.lerp(desired, 1 - Math.exp(-Math.max(0.016, dt) * 6));
        camera.lookAt(center);
      }
      let pulse = d.phase === 'clash' || d.phase === 'intro';
      const index =
        d.phase === 'finish'
          ? d.phaseTime >= 3.85
            ? 999
            : Math.floor(d.phaseTime * 4)
          : Math.floor(d.time * 2.5);
      if (!paused && index !== lastBeat) {
        lastBeat = index;
        if (pulse || d.phase === 'finish')
          beat(
            d.phase === 'finish'
              ? d.phaseTime < 1.5
                ? 'saber'
                : d.phaseTime >= 3.85
                  ? 'enemy-hit'
                  : 'parry'
              : d.phase === 'exchange' && index % 2 === 0
                ? 'saber'
                : 'parry',
            center
          );
      }
      sparks.visible = pulse || (d.phase === 'finish' && d.phaseTime >= 1.5 && d.phaseTime < 4.1);
      if (sparks.visible) {
        const contact = center
          .clone()
          .add(new THREE.Vector3(0, d.phase === 'clash' || d.phase === 'intro' ? 0.75 : 0.45, 0));
        for (let i = 0; i < 48; i++) {
          const age = (time * 3 + i * 0.131) % 1,
            a = i * 2.399;
          positions[i * 3] = contact.x + Math.sin(a) * age * 0.5;
          positions[i * 3 + 1] = contact.y + Math.cos(i * 1.7) * age * 0.35;
          positions[i * 3 + 2] = contact.z + Math.cos(a) * age * 0.5;
        }
        geometry.attributes.position.needsUpdate = true;
      }
      camera.updateMatrixWorld();
      return true;
    },
    reset: restore,
    dispose() {
      restore();
      sparks.removeFromParent();
      geometry.dispose();
      sparks.material.dispose();
    },
  };
}
