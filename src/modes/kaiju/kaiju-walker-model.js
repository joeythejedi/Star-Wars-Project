import { THREE, box, mesh, material } from '../../world/geometry/frontlines-primitives.js';
import { rod } from '../../characters/models/frontlines-models.js';
import { registerArm } from './kaiju-choreography.js';
export function buildWalkerCreature(beast, r) {
  const { body, joint, heads, arms, legs } = r,
    metal = material('#858f92', { metalness: 0.7, roughness: 0.5 }),
    dark = material('#293438'),
    edge = material('#a2acaa', { metalness: 0.7 }),
    glow = material('#ff8059', { emissive: '#ef3c24', emissiveIntensity: 0.9 });
  const head = joint(body, [0, 7.8, 0]);
  head.name = 'atst-cockpit';
  heads.push(head);
  box(head, metal, [4.6, 3.3, 3.6], [0, 0.25, 0]);
  const face = box(head, edge, [4.4, 2.5, 0.3], [0, 0.4, 1.9]);
  face.rotation.x = -0.13;
  for (const side of [-1, 1]) {
    box(head, dark, [1.4, 0.7, 0.08], [side * 1.05, 1, 2.08]);
    box(head, glow, [1.1, 0.09, 0.09], [side * 1.05, 1.15, 2.14]);
    const gun = joint(head, [side * 0.8, -0.9, 1.55]);
    gun.name = 'atst-chin-cannon';
    arms.push(gun);
    rod(gun, dark, [0, 0, 0], [0, 0, 2.1], 0.15);
    rod(gun, edge, [0, 0, 1.4], [0, 0, 2.2], 0.19);
    mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 16), glow, gun, 0, 0, 2.22);
    box(head, dark, [0.65, 1, 0.9], [side * 2.45, -0.35, 0]);
    if (side > 0) rod(head, edge, [2.65, -0.35, 0.3], [2.65, -0.35, 0.85], 0.22);
    box(head, glow, [0.2, 0.55, 0.18], [side * 2.45, -0.35, 1.2]);
    for (let i = 0; i < 3; i++) box(head, edge, [0.1, 0.3, 1], [side * 2.8, 0.15 + i * 0.35, 0]);
    const hip = joint(body, [side * 1.5, 5.2, 0]);
    legs.push(hip);
    box(hip, metal, [0.5, 2.7, 0.65], [0, -1.3, 0.3]);
    mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.6, 10), edge, hip, 0, 0, 0).rotation.z =
      Math.PI / 2;
    const knee = joint(hip, [0, -2.6, 0.65]);
    mesh(new THREE.SphereGeometry(0.37, 10, 8), dark, knee);
    rod(knee, edge, [0, 0, 0], [0, -2.4, -0.5], 0.19);
    rod(knee, dark, [side * 0.25, -0.2, 0], [side * 0.25, -2, -0.6], 0.07);
    const foot = joint(knee, [0, -2.4, -0.5]);
    box(foot, metal, [1.5, 0.4, 2], [0, 0, 0.35]);
    for (const x of [-0.5, 0, 0.5]) box(foot, dark, [0.16, 0.18, 1.4], [x, -0.12, 0.5]);
    registerArm(hip, knee, foot);
    mesh(new THREE.CylinderGeometry(0.2, 0.2, 1, 8), glow, knee, 0, -1.35, -0.25);
  }
  box(body, dark, [2.2, 1.4, 2.1], [0, 5.5, 0.1]);
  mesh(new THREE.CylinderGeometry(0.75, 0.9, 1.5, 12), edge, body, 0, 6.2, 0);
  box(body, glow, [1.2, 0.65, 0.35], [0, 5.8, 1.8]);
  box(body, edge, [1.8, 0.6, 0.35], [0, 1.5, 2.2]);
  rod(head, dark, [-1, 1.8, -1], [-1, 3, -1], 0.05);
  box(head, edge, [2.2, 0.2, 2], [0, 2, -0.3]);
  return { head, jaw: null };
}
export function animateWalker(rig, s) {
  if (rig.beast.id !== 'atst') return;
  const a = s.attack,
    h = (s.hazards || []).find((h) => h.attackName === 'atst-stomp'),
    stomp = a?.name === 'atst-stomp' && h;
  if (a) for (const leg of rig.legs) leg.rotation.x = 0;
  if (stomp) {
    const u = Math.min(1, h.age / Math.max(0.1, h.warning)),
      lift = Math.sin(Math.min(1, u) * Math.PI);
    rig.legs[0].rotation.x = -lift * 0.65;
    rig.legs[1].rotation.x = 0;
    rig.legs[0].strikeArm.elbow.rotation.x = lift * 0.7;
  }
  const pulse = a?.name === 'atst-cannon' ? Math.sin(a.age * 12) * 0.035 : 0;
  rig.body.rotation.x = 0;
  rig.body.rotation.z = 0;
  for (const gun of rig.arms) {
    gun.position.z = 1.55 - pulse;
    gun.rotation.set(0, 0, 0);
  }
  for (const head of rig.heads) {
    head.rotation.x = a?.name === 'atst-barrage' ? -0.08 : s.recovery > 0 ? 0.08 : 0;
    head.rotation.y = 0;
    head.rotation.z = 0;
  }
}
