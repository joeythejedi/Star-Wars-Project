import { THREE } from './frontlines-primitives.js';
export function sampleKaijuWeight(rig, s, dt) {
  const m = (rig.weightMotion ||= {
    x: s.boss.x,
    z: s.boss.z,
    yaw: s.bossYaw,
    phase: 0,
    speed: 0,
    turn: 0,
  });
  const distance = Math.hypot(s.boss.x - m.x, s.boss.z - m.z),
    angle = Math.atan2(Math.sin(s.bossYaw - m.yaw), Math.cos(s.bossYaw - m.yaw));
  const moving = distance < 10 && dt > 0 ? distance / dt : 0;
  m.speed = THREE.MathUtils.damp(m.speed, moving, 7, dt);
  m.turn = THREE.MathUtils.damp(m.turn, dt ? THREE.MathUtils.clamp(angle / dt, -2, 2) : 0, 5, dt);
  if (distance < 10) m.phase += (distance * Math.PI * 2) / Math.max(3, rig.beast.height * 0.24);
  m.x = s.boss.x;
  m.z = s.boss.z;
  m.yaw = s.bossYaw;
  return m;
}
export function applyKaijuWeight(rig, s) {
  if (s.status === 'won') return;
  const m = rig.weightMotion;
  rig.body.scale.x *= 1 + Math.sin(s.time * 0.85) * 0.004;
  rig.body.scale.z *= 1 + Math.sin(s.time * 0.85 + 0.4) * 0.007;
  if (!s.attack) {
    rig.body.rotation.z -= m.turn * 0.018;
    rig.heads.forEach((head) => (head.rotation.y += m.turn * 0.035));
    rig.tails.forEach((tail, i) => (tail.rotation.y -= m.turn * 0.055 * (i % 2 ? -0.7 : 1)));
  }
}
