import { buildPersonalFinisherSets } from './personal-finisher-sets.js';
import { secondFinishers } from './second-expansion-finishers.js';
// Cosmetic winner choreography. Contact remains at 3.85s; damage and simulation belong to the duel controller.
// Pose: torso pitch/yaw/roll, left/right shoulder pitch, left/right spread, step, head pitch.
export const bladeFinishers = {
  anakin: {
    name: 'Driving cut',
    vault: 'forward',
    lift: 0.7,
    turn: 1,
    poses: [
      [0.16, -0.35, -0.08, 0.6, 2.4, 0.3, -0.4, 0.3, -0.12],
      [0.1, 0.5, 0.05, 1.4, 0.5, 0.2, -0.5, -0.25, -0.08],
      [0.32, -0.3, -0.1, 0.8, -0.4, 0.3, -0.6, 0.4, -0.15],
    ],
  },
  obiwan: {
    name: 'Soresu counter',
    vault: 'side',
    lift: 0.3,
    turn: -1,
    poses: [
      [0.06, 0.3, 0.04, 1.5, 1.8, 0.25, -0.2, 0.15, -0.06],
      [0.1, -0.4, -0.05, 1.2, 1.5, 0.35, -0.35, -0.15, -0.1],
      [0.18, 0.35, 0.02, 1.1, 0.1, 0.2, -0.25, 0.22, -0.08],
    ],
  },
  ahsoka: {
    name: 'Twin cross',
    vault: 'side',
    lift: 1,
    turn: 1,
    poses: [
      [0.1, -0.5, -0.15, 2.1, 0.7, 0.8, -0.8, 0.45, -0.1],
      [-0.05, 0.55, 0.12, 0.5, 2.1, -0.6, 0.6, -0.4, 0.05],
      [0.25, 0, 0, -0.2, -0.2, 0.7, -0.7, 0.35, -0.12],
    ],
  },
  yoda: {
    name: 'Low vault',
    vault: 'forward',
    lift: 1.2,
    turn: -1,
    poses: [
      [0.35, -0.4, -0.15, 0.8, 2.2, 0.25, -0.3, 0.55, -0.15],
      [-0.1, 0.5, 0.1, 1.6, 0.7, 0.4, -0.5, -0.5, 0.05],
      [0.4, -0.4, -0.05, 1, -0.5, 0.3, -0.4, 0.5, -0.2],
    ],
  },
  dooku: {
    name: 'Fencing riposte',
    vault: 'side',
    lift: 0.2,
    turn: -1,
    poses: [
      [0.04, 0.4, 0.03, 0.5, 1.9, 0.15, -0.2, 0.12, -0.06],
      [0.08, -0.35, -0.02, 1.3, 1.4, 0.2, -0.25, -0.15, -0.08],
      [0.18, 0.45, 0, 0.4, -0.25, 0.15, -0.1, 0.25, -0.06],
    ],
  },
  maul: {
    name: 'Double-blade wheel',
    vault: 'side',
    lift: 0.8,
    turn: 1,
    poses: [
      [0.18, -0.65, -0.2, 2.2, 0.6, 0.6, -0.6, 0.5, -0.12],
      [0.05, 0.7, 0.18, 0.6, 2.2, -0.5, 0.5, -0.5, -0.08],
      [0.3, -0.6, -0.12, -0.1, 0.2, 0.6, -0.6, 0.4, -0.15],
    ],
  },
  ventress: {
    name: 'Scissor finish',
    vault: 'back',
    lift: 0.85,
    turn: -1,
    poses: [
      [0.1, 0.55, 0.16, 0.6, 2, 0.65, -0.7, 0.4, -0.08],
      [-0.05, -0.6, -0.12, 2, 0.6, -0.55, 0.55, -0.4, 0.03],
      [0.22, 0.1, 0, -0.3, -0.3, -0.2, 0.2, 0.35, -0.12],
    ],
  },
  grievous: {
    name: 'Four-arm trap',
    vault: 'side',
    lift: 0.45,
    turn: 1,
    poses: [
      [0.32, -0.7, -0.15, 2.3, 0.5, 0.95, -0.9, 0.45, -0.2],
      [0.22, 0.7, 0.12, 0.4, 2.4, 0.8, -0.8, -0.45, -0.12],
      [0.48, 0, 0, -0.3, -0.3, 0.85, -0.85, 0.4, -0.24],
    ],
  },
  vader: {
    name: 'Overhead execution',
    vault: 'brace',
    lift: 0.06,
    turn: 0.5,
    poses: [
      [0.08, -0.25, 0, 1.6, 2.5, 0.15, -0.15, 0.15, -0.1],
      [0.12, 0.25, 0, 1.4, 1.7, 0.2, -0.2, -0.12, -0.12],
      [0.38, 0, 0, -0.3, -0.4, 0.1, -0.1, 0.3, -0.2],
    ],
  },
  plo: {
    name: 'Diagonal riposte',
    vault: 'back',
    lift: 0.55,
    turn: -1,
    poses: [
      [0.12, 0.35, 0.08, 1.3, 2.2, 0.3, -0.4, 0.28, -0.12],
      [0.08, -0.45, -0.08, 1.5, 1.2, 0.4, -0.35, -0.25, -0.08],
      [0.28, 0.4, 0.1, 0.7, -0.4, 0.25, -0.55, 0.3, -0.15],
    ],
  },
};
Object.assign(bladeFinishers, secondFinishers);
export const heroFinisherSets = buildPersonalFinisherSets(bladeFinishers);
const smooth = (t) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
export function applyBladeFinisher(actor, time, variant = 0) {
  const set = heroFinisherSets[actor.kind];
  const p = set?.[Number.isInteger(variant) && variant >= 0 && variant < 3 ? variant : 0];
  if (!p) return false;
  const t = Math.max(0, Math.min(4.5, time)),
    pivot = actor.flipPivot || actor.body;
  if (t < 0.8) {
    const f = smooth(t / 0.8),
      hop = Math.sin((t / 0.8) * Math.PI) * p.lift;
    if (p.vault === 'side') pivot.rotation.z += Math.PI * 2 * f * Math.sign(p.turn);
    else if (p.vault !== 'brace')
      pivot.rotation.x += Math.PI * 2 * f * (p.vault === 'back' ? -1 : 1);
    else actor.body.rotation.x -= Math.sin(f * Math.PI) * 0.16;
    pivot.position.y += hop;
  }
  if (t >= 0.8 && t < 1.5) {
    const progress = smooth((t - 0.8) / 0.7);
    actor.body.rotation.y +=
      p.vault === 'brace' || p.spin === 'pivot'
        ? Math.sin(progress * Math.PI) * 0.8 * (p.pivotTurn ?? p.turn)
        : Math.PI * 2 * Math.sign(p.turn) * progress;
  }
  // Wind-up, exchange, cover and committed final cut, each smoothly interpolated.
  const frames = [
    [1.5, p.poses[0]],
    [2.2, p.poses[1]],
    [3.2, p.poses[0]],
    [3.85, p.poses[2]],
    [4.5, p.poses[1]],
  ];
  let left = frames[0],
    right = frames[0];
  for (let i = 1; i < frames.length; i++) {
    right = frames[i];
    if (t <= right[0]) break;
    left = right;
  }
  const f = smooth((t - left[0]) / Math.max(0.01, right[0] - left[0]));
  const v = left[1].map((n, i) => n + (right[1][i] - n) * f);
  actor.body.rotation.x += v[0];
  actor.body.rotation.y += v[1];
  actor.body.rotation.z += v[2];
  (actor.arms || []).forEach((a, i) => {
    a.rotation.x = v[3 + (i % 2)] + (i > 1 ? 0.4 : 0);
    a.rotation.z = v[5 + (i % 2)] * (i > 1 ? 1.3 : 1);
  });
  (actor.elbows || []).forEach((e, i) => (e.rotation.x = -0.25 - Math.abs(v[3 + (i % 2)]) * 0.25));
  (actor.legs || []).forEach((l, i) => (l.rotation.x += (i % 2 ? -1 : 1) * v[7]));
  (actor.knees || []).forEach((k) => (k.rotation.x = -Math.abs(v[7]) * 0.5));
  if (actor.head) actor.head.rotation.x += v[8];
  const tendrils =
    actor.kind === 'durge' && actor.weapon?.getObjectByName('durge-primary-tendrils');
  if (tendrils && t >= 3.2)
    tendrils.scale.z = 0.17 + 0.9 * Math.sin(Math.min(1, (t - 3.2) / 1.3) * Math.PI);

  return true;
}
