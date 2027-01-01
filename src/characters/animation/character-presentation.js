import { poseWeaponSupport } from './character-weapon-motion.js';
import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { characterMotionProfile, characterAbilityMotion } from './character-motion-profiles.js';
import { solveCharacterFeet } from './character-footwork.js';
import { updateSecondaryMotion } from './character-secondary-motion.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, rate, dt) => THREE.MathUtils.damp(a, b, rate, dt);
export function captureCharacterMotion(actor, time, moving, attack, guard, reload) {
  const p = actor.root.position,
    yaw = actor.root.rotation.y;
  const m = (actor.presentationMotion ||= {
    profile: characterMotionProfile(actor.kind),
    time,
    clock: time,
    x: p.x,
    y: p.y,
    z: p.z,
    yaw,
    phase: actor.phase || 0,
    weight: 0,
    forward: 0,
    side: 0,
    turn: 0,
    speed: 0,
    revision: 0,
    applied: -1,
    feet: [],
    travel: 0,
  });
  const dt = clamp(time - m.time, 0, 0.05),
    dx = p.x - m.x,
    dz = p.z - m.z,
    dy = p.y - m.y,
    distance = Math.hypot(dx, dz);
  m.teleport = distance > 3 || Math.abs(dy) > 2 || time < m.time;
  const vx = dt && !m.teleport ? dx / dt : 0,
    vz = dt && !m.teleport ? dz / dt : 0;
  const angle = Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw));
  m.turn = damp(m.turn, dt && !m.teleport ? clamp(angle / dt, -4, 4) : 0, 10, dt);
  const priorForward = m.forward,
    priorSide = m.side;
  m.speed = damp(m.speed, Math.min(18, Math.hypot(vx, vz)), 12, dt);
  m.forward = damp(m.forward, -(vx * Math.sin(yaw) + vz * Math.cos(yaw)), 12, dt);
  m.side = damp(m.side, vx * Math.cos(yaw) - vz * Math.sin(yaw), 12, dt);
  // Weight shifts at push-off, braking and a direction change. Never infer
  // acceleration across a teleport, a restart or a scrub through a film.
  if (m.teleport || !dt) {
    m.drive = m.bank = m.land = 0;
  } else {
    m.drive = damp(m.drive || 0, clamp((m.forward - priorForward) / dt / 54, -1, 1), 16, dt);
    m.bank = damp(m.bank || 0, clamp((m.side - priorSide) / dt / 54, -1, 1), 16, dt);
    const drop = m.vertical < -2.5 && Math.abs(dy / dt) < 0.65 ? Math.min(1, -m.vertical / 9) : 0;
    m.land = Math.max(drop, (m.land || 0) * Math.exp(-13 * dt));
  }
  const goal =
    moving && distance > 0.0001 && !m.teleport ? Math.min(1.4, Math.max(0.2, moving)) : 0;
  m.weight = damp(m.weight, goal, m.profile.response, dt);
  if (goal > 0) m.phase += (distance * Math.PI * 2) / m.profile.cycle;
  if (!m.teleport) m.travel -= dx * Math.sin(yaw) + dz * Math.cos(yaw);
  m.clock += dt;
  m.vertical = dt && !m.teleport ? dy / dt : 0;
  m.dt = dt;
  m.time = time;
  m.x = p.x;
  m.y = p.y;
  m.z = p.z;
  m.yaw = yaw;
  m.attack = attack;
  m.guard = guard;
  m.reload = reload;
  m.moving = moving;
  m.revision++;
  return m;
}
export function characterAbilityGesture(actor, time, duration) {
  actor.presentationAction = {
    style: characterAbilityMotion(actor.kind),
    start: time,
    elapsed: 0,
    duration: Math.min(duration || 1.1, actor.kind === 'vader' ? 3.5 : 1.4),
  };
}
export function applyCharacterAbilityGesture(actor, time) {
  const action = actor.presentationAction;
  if (!action || !actor.arms?.length) return;
  const m = actor.presentationMotion;
  action.elapsed += m?.dt || 0;
  const t = action.elapsed / Math.max(0.2, action.duration);
  if (t >= 1) {
    actor.presentationAction = null;
    return;
  }
  if (m && (m.attack > 0 || m.guard || m.reload >= 0)) return;
  const settle = 1 - THREE.MathUtils.smoothstep(t, 0.5, 1),
    reach = settle;
  const right = actor.arms[1],
    left = actor.arms[0],
    style = action.style;
  if (['cast', 'choke', 'command'].includes(style)) {
    left.rotation.x = THREE.MathUtils.lerp(left.rotation.x, 1.45, reach);
    left.rotation.z -= reach * 0.25;
    if (actor.elbows?.[0]) actor.elbows[0].rotation.x = -0.5 + reach * 0.2;
    actor.body.rotation.y -= reach * 0.13;
  } else if (['ward', 'focus', 'swap'].includes(style)) {
    left.rotation.x = THREE.MathUtils.lerp(left.rotation.x, 0.9, reach);
    left.rotation.z -= reach * 0.45;
    actor.body.rotation.x += reach * 0.07;
  } else if (style === 'launcher' && right) {
    right.rotation.x = 1.25;
    left.rotation.x = 1.1;
    left.rotation.z = -0.35;
    actor.body.rotation.x -= reach * 0.05;
  } else if (style === 'throw' && right) {
    right.rotation.x = 1.25 + Math.sin(Math.min(1, t / 0.35) * Math.PI) * 0.75 * settle;
    right.rotation.z = reach * 0.25;
    actor.body.rotation.y += Math.sin(t * Math.PI) * 0.22;
  } else if (['slam', 'roar'].includes(style)) {
    actor.arms.forEach((a) => (a.rotation.x += reach * 0.9));
    actor.body.rotation.x += Math.sin(t * Math.PI) * 0.14;
  } else if (['dash', 'jet'].includes(style)) {
    actor.body.rotation.x -= reach * 0.18;
    actor.arms.forEach((a) => (a.rotation.x -= reach * 0.25));
  }
}
// Late presentation runs after combat poses and before skinning, across all 3D modes.
export function finishCharacterPresentation(actor) {
  const m = actor.presentationMotion;
  if (!m || m.applied === m.revision) return;
  m.applied = m.revision;
  if (actor.dead || actor.presentationDefeat || actor.performanceActive) {
    m.feet = [];
    updateSecondaryMotion(actor, m);
    return;
  }
  if (['droideka', 'spider', 'stap'].includes(actor.kind)) {
    updateSecondaryMotion(actor, m);
    return;
  }
  const controls = actor.presentationControls || {};
  if (controls.working) actor.presentationAction = null;
  const grounded = controls.grounded ?? Math.abs(m.vertical) < 0.3;
  const moving = Math.min(1, m.weight),
    run = clamp((m.speed - 5) / 5, 0, 1),
    profile = m.profile;
  if (!controls.working && !actor.defending && !actor.spinning) {
    actor.body.rotation.x +=
      clamp(m.forward / 8, -1, 1) * profile.lean + clamp(m.vertical * 0.004, -0.04, 0.04);
    actor.body.rotation.z -= clamp(m.side / 7, -1, 1) * 0.07 + m.turn * 0.018;
    actor.body.position.y -= moving * (0.045 + run * 0.055);
    actor.body.position.y +=
      Math.sin(m.clock * 2.2 + (actor.phase || 0)) * profile.breath * (1 - moving * 0.65);
    if (grounded && !actor.artAirborne && actor.flipElapsed == null) {
      const stride = Math.cos(m.phase) * moving,
        settle = m.land || 0;
      actor.body.position.y -= 0.116 * settle + 0.026 * stride * stride;
      actor.body.rotation.x += (m.drive || 0) * 0.093 + settle * 0.11;
      actor.body.rotation.z -= (m.bank || 0) * 0.086 + stride * 0.024;
      if (actor.pelvis) actor.pelvis.rotation.y -= stride * 0.072;
      if (actor.spine) actor.spine.rotation.y += stride * (m.attack ? 0.025 : 0.065);
      if (actor.head) actor.head.rotation.x -= (m.drive || 0) * 0.05 + settle * 0.064;
    }
    if (!actor.blade && m.attack > 0 && actor.weapon?.visible) {
      const recoil = Math.exp(-9 * (1 - Math.min(1, m.attack)));
      actor.body.rotation.x -= recoil * 0.064;
      actor.body.rotation.y += recoil * 0.038;
    }
    if (actor.blade && m.attack > 0) {
      const weight = Math.sin(Math.min(1, m.attack) * Math.PI),
        side = (actor.combo || 0) % 2 ? -1 : 1;
      actor.body.position.y -= weight * 0.045;
      actor.body.rotation.z += side * weight * 0.035;
    }
    if (actor.head && !m.attack && !m.guard) {
      actor.head.rotation.y += clamp(m.turn * 0.07, -0.18, 0.18);
      actor.head.rotation.x += Math.sin(m.clock * 1.1) * 0.012;
    }
  }
  if (controls.interacting && !m.attack) {
    actor.body.rotation.x += 0.08;
    if (actor.head) actor.head.rotation.x += 0.12;
    actor.arms.forEach((arm, i) => {
      arm.rotation.x = 1.05 + Math.sin(m.clock * 6 + i) * 0.035;
      arm.rotation.z = i ? -0.12 : 0.2;
    });
    actor.elbows?.forEach((e) => (e.rotation.x = -0.65));
  }
  poseWeaponSupport(actor, m, controls);
  if (
    grounded &&
    !controls.working &&
    !actor.artAirborne &&
    actor.flipElapsed == null &&
    !actor.jetting &&
    !actor.rocketBooting
  )
    solveCharacterFeet(actor, m, controls.floorAt);
  else m.feet = [];
  updateSecondaryMotion(actor, m);
}

export function poseAuxiliaryLimbs(actor) {
  const m = actor.presentationMotion;
  if (!m) return;
  const joints = (actor.auxiliaryMotion ||= []);
  if (!actor.auxiliaryMotionReady) {
    actor.body.traverse((node) => {
      if (node.userData.performanceLimb !== undefined || node.userData.performanceWing)
        joints.push({
          node,
          base: node.rotation.clone(),
          side: node.userData.performanceWing || (node.userData.performanceLimb ? 1 : -1),
          wing: !!node.userData.performanceWing,
        });
    });
    actor.auxiliaryMotionReady = true;
  }
  for (const [i, j] of joints.entries()) {
    j.node.rotation.copy(j.base);
    if (j.wing) {
      j.node.rotation.y += j.side * (Math.sin(m.clock * 3.3 + i) * 0.07 + m.weight * 0.08);
      j.node.rotation.z += j.side * m.turn * 0.025;
    } else {
      j.node.rotation.x += Math.sin(m.phase + i * 0.8 + j.side) * m.weight * 0.18;
      j.node.rotation.z += j.side * (m.guard ? 0.15 : 0);
      if (m.attack > 0) {
        const swing = Math.sin(Math.max(0, Math.min(1, m.attack - i * 0.045)) * Math.PI);
        j.node.rotation.x += swing * 0.45;
        j.node.rotation.z += j.side * swing * 0.35;
      }
      if (actor.presentationAction && !m.attack && !m.guard)
        j.node.rotation.x +=
          0.3 *
          (1 - Math.min(1, actor.presentationAction.elapsed / actor.presentationAction.duration));
    }
  }
}
