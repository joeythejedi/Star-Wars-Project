import { ease } from './blocking.js';

// Angles use the actor's forward direction. The battle rigs and the custom
// cast have opposite local axes, so convert only when writing to each joint.
const positions = {
  // chest pitch, thigh pitch, knee bend, spread, neck pitch, rest height
  Stand: [0, 0, 0, 0, 0, 1],
  Sit: [-0.12, 1.81, 0.56, 0.12, 0.11, 0.205],
  Meditate: [0, 1.56, 1.67, 0.88, 0.12, 0.205],
  Crouch: [0.51, 1.46, 2.27, 0.16, -0.41, 0.46],
  Kneel: [0.13, 1.49, 1.47, 0.06, -0.1, 0.57],
  'Lie down': [-1.54, 1.52, 0.06, 0.07, 0.06, 0.265],
  'Lie on side': [-1.54, 2.17, 0.99, 0.1, 0.04, 0.342],
  Sleep: [-1.54, 1.63, 0.15, 0.08, 0.08, 0.265],
  'Lie face down': [1.52, -1.53, 0.05, 0.045, -0.12, 0.26],
};
const lerp = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
function shape(stance) {
  return Object.hasOwn(positions, stance) ? positions[stance] : positions.Stand;
}
function posture(from, to, mix, action) {
  const a = shape(from),
    b = shape(to);
  // Roll through a seated position so the feet stay clear of the floor.
  if (action !== 'Fall' && from !== to) {
    const sit = positions.Sit;
    if (a === positions.Stand && ['Sleep', 'Lie down', 'Lie on side'].includes(to))
      return mix < 0.54
        ? blend(a, sit, ease(mix / 0.54))
        : blend(sit, b, ease((mix - 0.54) / 0.46));
    if (b === positions.Stand && ['Sleep', 'Lie down', 'Lie on side'].includes(from))
      return mix < 0.46
        ? blend(a, sit, ease(mix / 0.46))
        : blend(sit, b, ease((mix - 0.46) / 0.54));
  }
  return blend(a, b, mix);
}
// Each foot takes turns holding a mark while the hip moves past it. Solve
// the two links from the ankle target instead of swinging through the ground.
function gait(motion, scale, running) {
  if (!motion.walking) return null;
  const distance = motion.distance / scale;
  const count = Math.max(1, Math.ceil(distance / (running ? 0.78 : 0.62)));
  const width = distance / count;
  const progress = count * motion.fraction,
    plant = Math.round(progress);
  const u =
    plant === 0
      ? progress * 2
      : plant === count
        ? 1 + 2 * (progress - count)
        : progress - plant + 0.5;
  const swing = lerp(Math.max(0, plant - 1), Math.min(count, plant + 1), ease(u));
  const sign = motion.backward ? -1 : 1;
  const hip = Math.sqrt(0.92 ** 2 - ((plant - progress) * width) ** 2);
  return {
    hip: hip + 0.08,
    stride: Math.sin(Math.PI * progress) * Math.min(1, width * 1.9) * sign,
    leg(side) {
      const fixed = (plant % 2 === 0) === (side === 1);
      const z = ((fixed ? plant : swing) - progress) * width * sign;
      const clearance = (running ? 0.22 : 0.14) * Math.min(1, width * 2.8);
      const y = hip - (fixed ? 0 : Math.sin(u * Math.PI) ** 2 * clearance);
      const half = Math.acos(Math.min(1, Math.hypot(z, y) / 0.92));
      return [Math.atan2(z, y) + half, 2 * half];
    },
  };
}

export function act(person, motion, action, time, t, speaking, mood, seed, question) {
  const { pivot, hip, limbs, head, pitchSign: axis } = person;
  const { from, to, mix } = motion;
  const step = gait(motion, person.height, action === 'Run');
  const stride = step?.stride || 0;
  const weight = (name) => (from === name ? 1 - mix : 0) + (to === name ? mix : 0);
  const rolled = weight('Lie on side');
  const rest = rolled + weight('Lie down') + weight('Sleep') + weight('Lie face down');
  const sitting = weight('Sit') + weight('Meditate');
  const crouch = weight('Crouch'),
    kneel = weight('Kneel');
  const low = rest + sitting + crouch + kneel;
  const sleep = weight('Sleep');
  const [tilt, legAngle, kneeAngle, spread, neck, height] = posture(from, to, mix, action);
  const pulse = Math.sin(Math.PI * t) ** 2;
  const phase = (seed % 67) + time * (mood === 'Afraid' ? 3.6 : 2.05);
  const breath = Math.sin(phase);
  const sway = speaking ? Math.sin(phase * 0.59) : 0;
  const armed = ['Shoot', 'Aim', 'Ignite', 'Strike', 'Guard'].includes(action);
  const strideWeight = motion.walking ? 1 : 0;
  const energy = { Quiet: 0.42, Angry: 1.3, Excited: 1.28, Sad: 0.54 }[mood] || 1;
  // Mouth shapes follow the audio. Give the hands a slower phrase arc so
  // they don't snap back to rest in every gap between syllables.
  const phrase = speaking ? Math.min(ease(t * 6), ease((1 - t) * 5)) * (1 - rest) : 0;
  const accent = phrase * energy * (0.43 + 0.57 * Math.sin(time * 2.95 + seed) ** 2);
  const expression = pulse * (1 - rest);
  // Make one deliberate movement on the narrated beat. Keep a quiet
  // hold before returning to the previous mark, independent of frame rate.
  const hold = ease((t - 0.08) / 0.32) * (1 - ease((t - 0.77) / 0.23)) * (1 - rest);
  const direction = seed % 2 ? 1 : -1;
  const scan =
    action === 'Search'
      ? direction *
        (ease(t / 0.26) - 2 * ease((t - 0.32) / 0.39) + ease((t - 0.8) / 0.2)) *
        (1 - rest)
      : 0;
  const vertical = action === 'Look up' ? -hold : action === 'Look down' ? hold : 0;
  const watch = action === 'Watch' ? hold : 0;
  const inhale =
    action === 'Take a breath' ? (ease(t / 0.42) - ease((t - 0.5) / 0.5)) * (1 - rest) : 0;
  const listening = action === 'Listen' ? expression : 0;
  const thinking = action === 'Think' ? expression : 0;
  const laugh = action === 'Laugh' ? expression * (0.55 + 0.45 * Math.cos(t * 6 * Math.PI)) : 0;
  const sigh = action === 'Sigh' ? Math.sin(Math.PI * ease(t)) * (1 - rest) : 0;
  const asking = question ? phrase * ease((t - 0.16) * 2.5) : 0;
  const emphasis = ({ Angry: 0.14, Afraid: -0.1, Quiet: 0.11, Sad: 0.08 }[mood] || 0.04) * accent;
  const bow = action === 'Bow' ? pulse * 0.73 : 0;
  const shock = action === 'Recoil' ? Math.sin(Math.PI * ease((t - 0.1) / 0.56)) : 0;
  const jump = action === 'Jump' ? Math.max(0, 1 - ((t - 0.5) / 0.3) ** 2) : 0;
  const bend =
    action === 'Jump'
      ? Math.sin(Math.PI * ease(t / 0.26)) + 0.78 * Math.sin(Math.PI * ease((t - 0.79) / 0.21))
      : 0;
  const attending = action === 'Check on' || action === 'Take hand';
  const assist =
    attending && !rest
      ? ease((t - (motion.settling ? 0.48 : 0.06)) / 0.25) * (1 - ease((t - 0.84) / 0.16))
      : 0;
  const lean =
    assist * (action === 'Check on' ? 0.73 : 0.26) +
    bow -
    0.31 * shock +
    0.24 * bend +
    emphasis +
    0.16 * listening +
    0.09 * sigh -
    0.1 * laugh +
    0.004 * breath * (1 - rest) +
    0.08 * watch +
    0.09 * vertical -
    0.11 * inhale;
  const swing = 0.028 * sway * (1 - low) + stride * 0.044;
  const support = height - 0.105 * assist * kneel - 0.14 * bend + 0.56 * jump;
  pivot.rotation.x += axis * (tilt + lean);
  // Roll towards the open side of the shot.
  pivot.rotation.y -= axis * rolled * 1.36 * (motion.yaw < 0 ? -1 : 1);
  pivot.rotation.z = axis * swing;
  pivot.position.y = hip * (step && height > 0.99 ? step.hip : support + 0.0015 * breath);
  head.rotation.x += axis * (neck - 0.36 * lean + accent * 0.062);
  head.rotation.z += axis * (sleep * 0.3 + 0.042 * sway * (1 - rest));
  head.rotation.z += axis * (0.22 * listening + 0.13 * asking - 0.09 * thinking);
  head.rotation.x += axis * (0.32 * thinking + 0.23 * sigh - 0.21 * laugh - 0.12 * asking);
  head.rotation.y += (seed % 2 ? 1 : -1) * (0.29 * thinking - 0.24 * listening);
  head.rotation.x += axis * (0.39 * vertical - 0.12 * inhale - 0.07 * watch);
  head.rotation.y += 0.58 * scan + direction * watch * 0.12;
  pivot.rotation.y += scan * 0.29;
  if (action === 'Shake head') head.rotation.y += 0.45 * Math.sin(4 * Math.PI * t) * pulse;
  if (action === 'Shrug') head.rotation.z += axis * 0.18 * pulse;
  // Breathing, gaze and blinking still read when the torso is resting.
  const awake = Math.max(0, rest - sleep);
  const look =
    (action === 'Open eyes' ? 0.19 : action === 'Listen' ? 0.13 : action === 'Think' ? 0.075 : 0) *
    pulse *
    awake;
  head.rotation.x += axis * look;
  head.rotation.y += direction * look * 0.78;
  if (awake && action === 'Take a breath') pivot.position.y += 0.035 * pulse * awake;
  const closure = motion.eyeClosure ?? sleep;
  if (person.lids) for (const lid of person.lids) lid.scale.y = Math.max(lid.scale.y, closure);
  if (person.eyes)
    for (const eye of person.eyes) eye.scale.y = Math.min(eye.scale.y, 1 - closure * 0.91);
  if (person.cape) person.cape.scale.y = 1 - 0.52 * (sitting + crouch + kneel) - 0.19 * rest;
  if (person.shadow)
    person.shadow.scale.set(1 + 0.25 * low, 0.68 + 2.31 * rest + 0.77 * sitting, 1);

  let floor = 0;
  for (const { side, arm, elbow, leg, knee } of limbs) {
    const back = side === 1 ? kneel : 0;
    const [thigh, shin] =
      step && height > 0.99
        ? step.leg(side)
        : [
            legAngle - 1.56 * back + 0.53 * bend + jump * (side > 0 ? 0.85 : 0.28),
            kneeAngle + 1.06 * bend + 0.88 * jump,
          ];
    // The hip pitch also rotates the leg's parent. Subtract it to maintain
    // the planned thigh angle and keep the supporting foot grounded.
    leg.rotation.set(
      -axis * (thigh + tilt + lean + (action === 'Run' ? 0.18 : 0)),
      0,
      side * spread
    );
    knee.rotation.set(axis * shin, 0, -side * weight('Meditate') * 1.39);
    const legDrop =
      (0.46 * Math.cos(thigh) + 0.46 * Math.cos(thigh - shin)) * Math.cos(spread) + 0.08;
    floor = Math.max(floor, legDrop);
    if (armed) continue;
    let shoulder = -axis * arm.rotation.x,
      forearm = -axis * elbow.rotation.x,
      fan = arm.rotation.z * side,
      cross = 0;
    const leading = side === (seed % 2 ? 1 : -1);
    if (action !== 'Point' && action !== 'Reach') {
      shoulder = 0.09 - side * stride * 0.54 + 0.008 * breath + 0.16 * inhale;
      forearm = 0.14 + 0.34 * Math.abs(stride);
      fan = 0.13 + 0.09 * inhale;
      const gesture = accent * (leading ? 1 : 0.43);
      shoulder += gesture * (0.4 + 0.21 * Math.sin(phase * 1.32));
      forearm += gesture * (0.71 + 0.22 * Math.cos(phase * 1.68));
      fan += gesture * (0.14 + 0.11 * sway);
      const open = asking + (mood === 'Excited' ? accent * 0.64 : 0);
      fan += open * 0.32 + laugh * 0.14;
      forearm += open * 0.36 + laugh * 0.55 + listening * 0.33;
      if (leading) {
        shoulder += 0.38 * thinking;
        forearm += 1.95 * thinking;
        cross -= 0.65 * thinking;
      }
      shoulder += sigh * 0.19;
      const resting = weight('Meditate') + weight('Sit') + kneel + crouch;
      shoulder += resting * 0.36;
      forearm += resting * 0.61;
      cross -= resting * 0.34;
      const folded = weight('Fold arms');
      shoulder = lerp(shoulder, 0.52, folded);
      forearm = lerp(forearm, 0.67, folded);
      cross = lerp(cross, -1.3, folded);
      fan = lerp(fan, side === 1 ? -0.22 : -0.06, folded);
      const greeting = action === 'Wave' && leading ? Math.min(ease(t * 4), ease((1 - t) * 4)) : 0;
      const up = weight('Hands up') + greeting;
      shoulder = lerp(shoulder, 1.33, Math.min(1, up));
      forearm = lerp(forearm, 1.56, Math.min(1, up));
      fan += up * 0.58;
      cross += greeting * Math.sin(t * Math.PI * 7) * 0.71;
      if (action === 'Shrug') {
        fan += pulse * 0.59;
        forearm += pulse * 1.59;
      }
      shoulder += jump * 1.8 + shock * 0.87;
      forearm += shock * 0.53;
      fan += jump * 0.41 + 0.18 * shock;
      shoulder = lerp(shoulder, side === 1 ? 0.12 : 0.28, rest);
      fan = lerp(fan, side === 1 ? 0.33 : 0.16, rest);
      forearm = lerp(forearm, 0.12, rest);
      if (side === -1) {
        forearm += sleep * 0.7;
        cross -= sleep * 0.8;
      }
      shoulder += rolled * 0.94;
      forearm += rolled * 1.12;
    }
    arm.rotation.set(-axis * shoulder, 0, fan * side);
    elbow.rotation.set(-axis * forearm, 0, cross * side);
  }
  if (action !== 'Jump' && weight('Meditate') < 0.2)
    pivot.position.y = Math.max(pivot.position.y, floor * hip);
  person.down = rest;
  person.low = 1 - Math.min(1, pivot.position.y / hip);
  person.gaze =
    (1 - Math.abs(scan)) *
    (1 - Math.abs(vertical)) *
    (1 - rest) *
    (1 - weight('Turn away')) *
    (1 - strideWeight * motion.travelWeight);
}
