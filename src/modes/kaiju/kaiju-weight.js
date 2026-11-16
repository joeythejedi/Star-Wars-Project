import { placeStrikeHand } from './kaiju-choreography.js';
import { THREE } from '../../world/geometry/frontlines-primitives.js';
// Mass and stride describe the existing anatomy, independently of combat speed and damage.
export const kaijuMassProfiles = {
  atst: { mass: 1.3, stride: 4, gait: 'biped', breath: 0.01 },
  gorog: { mass: 1.8, stride: 8, gait: 'biped', breath: 0.48 },
  rancor: { mass: 1.3, stride: 5, gait: 'biped', breath: 0.7 },
  wampa: { mass: 0.8, stride: 3.4, gait: 'biped', breath: 0.9 },
  sarlacc: { mass: 2, stride: 8, gait: 'rooted', breath: 0.35 },
  krayt: { mass: 1.9, stride: 10, gait: 'serpentine', breath: 0.42 },
  acklay: { mass: 0.9, stride: 4.6, gait: 'crawler', breath: 0.85 },
  reek: { mass: 1.4, stride: 4.8, gait: 'quadruped', breath: 0.65 },
  nexu: { mass: 0.6, stride: 3.2, gait: 'quadruped', breath: 1.1 },
  zillo: { mass: 2.2, stride: 9, gait: 'biped', breath: 0.32 },
  exogorth: { mass: 2.4, stride: 12, gait: 'rooted', breath: 0.28 },
  roggwart: { mass: 1.5, stride: 6, gait: 'biped', breath: 0.62 },
  gundark: { mass: 0.9, stride: 4, gait: 'biped', breath: 0.96 },
  oggdo: { mass: 0.7, stride: 3, gait: 'crawler', breath: 1.04 },
  terentatek: { mass: 1.4, stride: 4.5, gait: 'biped', breath: 0.58 },
  drexl: { mass: 1, stride: 6, gait: 'winged', breath: 0.72 },
  summa: { mass: 2, stride: 11, gait: 'aquatic', breath: 0.38 },
  rathtar: { mass: 0.8, stride: 4, gait: 'tentacled', breath: 1.02 },
  fambaa: { mass: 1.9, stride: 7.5, gait: 'quadruped', breath: 0.44 },
  krykna: { mass: 0.85, stride: 4.2, gait: 'crawler', breath: 0.82 },
  mudhorn: { mass: 1.6, stride: 4.4, gait: 'quadruped', breath: 0.6 },
  gorax: { mass: 1.7, stride: 7, gait: 'biped', breath: 0.52 },
  mythosaur: { mass: 2.3, stride: 10.5, gait: 'quadruped', breath: 0.3 },
  colo: { mass: 1.8, stride: 9, gait: 'aquatic', breath: 0.46 },
  klorslug: { mass: 1.2, stride: 5.5, gait: 'serpentine', breath: 0.55 },
  mynock: { mass: 0.5, stride: 3, gait: 'winged', breath: 1.15 },
  'geonosian-queen': { mass: 1.6, stride: 5, gait: 'rooted', breath: 0.5 },
};
export function sampleKaijuWeight(rig, s, dt) {
  const m = (rig.weightMotion ||= {
    x: s.boss.x,
    z: s.boss.z,
    yaw: s.bossYaw,
    phase: 0,
    speed: 0,
    turn: 0,
    acceleration: 0,
    profile: kaijuMassProfiles[rig.beast.id] || kaijuMassProfiles.rancor,
  });
  if (!(dt > 0) || !Number.isFinite(dt)) return m;
  const distance = Math.hypot(s.boss.x - m.x, s.boss.z - m.z),
    angle = Math.atan2(Math.sin(s.bossYaw - m.yaw), Math.cos(s.bossYaw - m.yaw)),
    moving = distance < 10 ? distance / dt : 0,
    before = m.speed,
    mass = m.profile.mass;
  m.speed = THREE.MathUtils.damp(m.speed, moving, 7 / Math.sqrt(mass), dt);
  m.acceleration = THREE.MathUtils.damp(
    m.acceleration,
    THREE.MathUtils.clamp((m.speed - before) / dt, -8, 8),
    6 / mass,
    dt
  );
  m.turn = THREE.MathUtils.damp(m.turn, THREE.MathUtils.clamp(angle / dt, -2, 2), 5 / mass, dt);
  if (distance < 10) m.phase += (distance * Math.PI * 2) / m.profile.stride;
  m.x = s.boss.x;
  m.z = s.boss.z;
  m.yaw = s.bossYaw;
  return m;
}
export function createKaijuFeet(legs, root) {
  root.updateMatrixWorld(true);
  return legs
    .filter((hip) => hip.strikeArm)
    .map((hip) => {
      const { elbow: knee, hand: foot } = hip.strikeArm;
      const rest = root.worldToLocal(foot.getWorldPosition(new THREE.Vector3()));
      return {
        hip,
        knee,
        foot,
        rest,
        anchor: new THREE.Vector3(),
        goal: new THREE.Vector3(),
        planted: false,
        applied: false,
        hipQ: new THREE.Quaternion(),
        kneeQ: new THREE.Quaternion(),
        footQ: new THREE.Quaternion(),
        hipScale: new THREE.Vector3(),
        footScale: new THREE.Vector3(),
      };
    });
}
export function clearKaijuGrounding(rig) {
  for (const f of rig.feet || []) {
    if (!f.applied) continue;
    f.hip.quaternion.copy(f.hipQ);
    f.knee.quaternion.copy(f.kneeQ);
    f.foot.quaternion.copy(f.footQ);
    f.hip.scale.copy(f.hipScale);
    f.foot.scale.copy(f.footScale);
    f.applied = false;
  }
}
export function applyKaijuGrounding(rig, s) {
  const m = rig.weightMotion,
    grounded = ['biped', 'quadruped', 'crawler'].includes(m.profile.gait);
  const active =
    s.status !== 'won' &&
    grounded &&
    m.speed > 0.15 &&
    (!s.attack || ['charge', 'shield-ram'].includes(s.attack.name));
  if (!active) {
    for (const f of rig.feet || []) f.planted = false;
    return;
  }
  rig.root.updateMatrixWorld(true);
  for (const [i, f] of rig.feet.entries()) {
    f.hipQ.copy(f.hip.quaternion);
    f.kneeQ.copy(f.knee.quaternion);
    f.footQ.copy(f.foot.quaternion);
    f.hipScale.copy(f.hip.scale);
    f.footScale.copy(f.foot.scale);
    f.applied = true;
    const offset =
      m.profile.gait === 'quadruped'
        ? [0, Math.PI, Math.PI, 0][i % 4]
        : m.profile.gait === 'crawler'
          ? ((i % (rig.feet.length / 2)) * Math.PI * 2) / (rig.feet.length / 2) +
            (i < rig.feet.length / 2 ? 0 : Math.PI)
          : i * Math.PI;
    const phase = m.phase + offset,
      stance = Math.sin(phase) <= 0;
    f.goal.copy(f.rest);
    rig.root.localToWorld(f.goal);
    f.goal.y = Math.max(0.18, Math.min(1.2, f.rest.y));
    if (stance) {
      if (!f.planted || Math.hypot(f.anchor.x - f.goal.x, f.anchor.z - f.goal.z) > m.profile.stride)
        f.anchor.copy(f.goal);
      f.planted = true;
      f.goal.copy(f.anchor);
    } else {
      f.planted = false;
      f.goal.y += Math.sin(phase) * Math.min(1.6, rig.beast.height * 0.065);
    }
    placeStrikeHand(f.hip, f.goal, Math.min(1, m.speed / 0.8), 1.08);
    f.foot.rotation.x = -(f.hip.rotation.x + f.knee.rotation.x + rig.body.rotation.x) * 0.8;
    f.foot.rotation.z = -(f.hip.rotation.z + f.knee.rotation.z + rig.body.rotation.z) * 0.7;
  }
}
export function applyKaijuWeight(rig, s) {
  if (s.status === 'won') return;
  const m = rig.weightMotion,
    profile = m.profile;
  rig.body.scale.x *= 1 + Math.sin(s.time * profile.breath) * 0.004;
  rig.body.scale.z *= 1 + Math.sin(s.time * profile.breath + 0.4) * 0.007;
  if (!s.attack) {
    rig.body.rotation.z -= m.turn * 0.018 * profile.mass;
    rig.body.rotation.x += m.acceleration * 0.005 * profile.mass;
    rig.heads.forEach((head) => (head.rotation.y += m.turn * 0.035));
    rig.tails.forEach((tail, i) => (tail.rotation.y -= m.turn * 0.055 * (i % 2 ? -0.7 : 1)));
  }
  const grounded = !['rooted', 'aquatic', 'serpentine', 'tentacled', 'winged'].includes(
    profile.gait
  );
  if (
    grounded &&
    m.speed > 0.15 &&
    (!s.attack || ['charge', 'shield-ram'].includes(s.attack.name))
  ) {
    const stride = Math.min(1, m.speed / 4);
    rig.body.position.y -=
      Math.abs(Math.sin(m.phase)) * Math.min(0.32, rig.beast.height * 0.012) * stride;
    rig.body.rotation.z += Math.sin(m.phase) * 0.018 * profile.mass * stride;
  }
}
