import { THREE } from '../../world/geometry/frontlines-primitives.js';

// Every authored move has a deliberate body action, independent of floor UI.
const groups = {
  strike: [
    'royal-slam',
    'atst-stomp',
    'fist',
    'double-fist',
    'four-arm',
    'claw',
    'triple-claw',
    'leg-stab',
    'trample',
    'timber-slam',
  ],
  bite: ['bite', 'tongue-lash', 'pull'],
  sweep: ['tail', 'sweep', 'tentacle'],
  travel: ['charge', 'shield-ram', 'roll', 'burrow', 'leap', 'pounce', 'breach', 'decoys', 'swoop'],
  spit: ['acid', 'acid-fan', 'gas', 'mud-fling', 'webcast', 'spore-roar', 'hydrojet'],
  cast: [
    'royal-screech',
    'atst-cannon',
    'roar',
    'shockwave',
    'sith-pulse',
    'sonic-hiss',
    'ion-bloom',
    'ion-rake',
    'lightning',
    'gravity-well',
    'tidal-wave',
    'blizzard',
    'molt',
  ],
  throw: ['atst-barrage', 'egg-volley', 'rock', 'debris', 'collapse', 'boulder-roar'],
};
export const kaijuAttackActions = Object.fromEntries(
  Object.entries(groups).flatMap(([kind, moves]) => moves.map((name) => [name, kind]))
);
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export function attackBeat(h) {
  const wind = ease(h.age / Math.max(0.001, h.warning * 0.7));
  const strike = ease((h.age - h.warning * 0.7) / Math.max(0.001, h.warning * 0.3));
  const release = ease((h.age - h.warning - h.duration * 0.3) / Math.max(0.15, h.duration * 0.7));
  return { wind, strike, release, active: h.age >= h.warning, weight: 1 - release };
}
export function registerArm(shoulder, elbow, hand) {
  shoulder.strikeArm = {
    elbow,
    hand,
    upper: elbow.position.clone(),
    lower: hand.position.clone(),
  };
}
export function resetAttackJoints(rig) {
  for (const arm of [...rig.arms, ...rig.legs]) {
    const chain = arm.strikeArm;
    if (!chain) continue;
    arm.scale.setScalar(1);
    chain.elbow.quaternion.identity();
    chain.hand.quaternion.identity();
    chain.hand.scale.setScalar(1);
    const club = chain.hand.getObjectByName('gorax-club');
    if (club) club.scale.setScalar(1);
  }
}
// Analytic two-bone IK: the actual connected wrist meets the committed impact point.
// A modest reach extension accommodates the game's deliberately oversized attack range.
export function placeStrikeHand(arm, worldPoint, weight = 1, maxStretch = 2.8) {
  const chain = arm.strikeArm;
  if (!chain || !weight) return;
  arm.parent.updateWorldMatrix(true, false);
  const goal = arm.parent.worldToLocal(worldPoint.clone()).sub(arm.position);
  const upper = chain.upper,
    lower = chain.lower,
    l1 = upper.length(),
    l2 = lower.length();
  const reach = Math.max(1, goal.length() / ((l1 + l2) * 0.995));
  const stretch = Math.min(maxStretch, reach);
  const extension = 1 + (stretch - 1) * weight;
  arm.scale.setScalar(extension);
  chain.hand.scale.setScalar(1 / extension);
  goal.divideScalar(stretch);
  const distance = Math.min(goal.length(), (l1 + l2) * 0.999);
  const direction = goal.clone().normalize();
  let bend = new THREE.Vector3(Math.sign(arm.position.x) || 1, 0.15, -0.5);
  bend.addScaledVector(direction, -bend.dot(direction)).normalize();
  const along = (l1 * l1 - l2 * l2 + distance * distance) / (2 * Math.max(0.001, distance));
  const elbowGoal = direction
    .clone()
    .multiplyScalar(along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, l1 * l1 - along * along)));
  const q = new THREE.Quaternion().setFromUnitVectors(
    upper.clone().normalize(),
    elbowGoal.clone().normalize()
  );
  arm.quaternion.slerp(q, weight);
  const forearmGoal = goal.clone().sub(elbowGoal).applyQuaternion(q.clone().invert()).normalize();
  chain.elbow.quaternion
    .identity()
    .slerp(
      new THREE.Quaternion().setFromUnitVectors(lower.clone().normalize(), forearmGoal),
      weight
    );
}
export function animateAttack(rig, s) {
  const a = s.attack;
  if (!a || s.status === 'won' || s.beast.id === 'atst') return;
  const kind = kaijuAttackActions[a.name];
  const hazards = s.hazards.filter((h) => h.attackId === a.id);
  const lead = hazards.find((h) => h.age < h.warning + h.duration) || hazards.at(-1);
  if (!lead) return;
  const b = attackBeat(lead),
    lift = b.wind * (1 - b.strike) * b.weight;
  if (kind === 'strike' || kind === 'throw') {
    rig.body.rotation.x += -lift * 0.14 + b.strike * b.weight * 0.14;
    const arms = (['leg-stab', 'trample'].includes(a.name) ? rig.legs : rig.arms).filter(
      (arm) => arm.strikeArm
    );
    hazards
      .filter((h) => h.shape !== 'ring')
      .forEach((h, i) => {
        const arm = h.timber
          ? arms.find((r) => r.getObjectByName('gorax-club'))
          : arms[(i + (a.name === 'fist' ? s.attackIndex : 0)) % Math.max(1, arms.length)];
        if (!arm) return;
        const beat = attackBeat(h);
        const to = h.timber ? h : h.shape === 'cone' ? a.to : h.end || h;
        const start = new THREE.Vector3(
          s.boss.x + Math.sign(arm.position.x) * s.beast.bodyRadius,
          Math.min(32, s.beast.height * 0.95),
          s.boss.z + 2
        );
        const end =
          kind === 'throw'
            ? new THREE.Vector3(
                s.boss.x + Math.sign(arm.position.x) * 3,
                Math.min(18, s.beast.height * 0.6),
                s.boss.z + 7
              )
            : new THREE.Vector3(to.x, 1, to.z);
        // Throws release at the beginning of the projectile flight; slams land at damage onset.
        const fraction =
          kind === 'throw' ? ease(h.age / Math.max(0.001, h.warning * 0.4)) : beat.strike;
        const goal = start.lerp(end, fraction);
        placeStrikeHand(arm, goal, beat.wind * beat.weight);
        if (h.timber) {
          const club = arm.getObjectByName('gorax-club'),
            hand = arm.strikeArm.hand;
          hand.parent.updateWorldMatrix(true, false);
          const heading = new THREE.Vector3(h.end.x - h.x, 0, h.end.z - h.z);
          const rotation = hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
          const direction = heading.clone().normalize().applyQuaternion(rotation);
          hand.quaternion.slerp(
            new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction),
            beat.strike * beat.weight
          );
          club.rotation.x *= 1 - beat.strike;
          club.scale.z = 1 + (Math.min(3.5, heading.length() / 11) - 1) * beat.strike * beat.weight;
        }
      });
    if (!arms.length)
      rig.legs.forEach((leg, i) => {
        leg.rotation.x += (i % 2 ? 1 : -1) * (lift * 0.8 - b.strike * b.weight * 0.45);
      });
  } else if (kind === 'bite' || kind === 'spit' || kind === 'cast') {
    rig.body.rotation.x += -lift * 0.16 + b.strike * b.weight * 0.12;
    rig.heads.forEach((head, i) => {
      head.rotation.x += -lift * 0.35 + b.strike * b.weight * 0.25;
      head.rotation.y = Math.sin(a.age * (kind === 'spit' ? 6 : 2) + i) * lift * 0.16;
    });
    rig.arms.forEach((arm, i) => {
      if (kind === 'cast') arm.rotation.z += (i % 2 ? 1 : -1) * lift * 0.55;
    });
    if (rig.jaw?.lowerJaw)
      rig.jaw.lowerJaw.rotation.x =
        lift * 0.75 + b.strike * b.weight * (a.name === 'bite' ? 0.06 : 0.45);
    if (a.name === 'molt') rig.body.scale.x *= 1 + Math.sin(a.age * 16) * 0.035 * b.weight;
  } else if (kind === 'sweep') {
    rig.body.rotation.y = (-0.35 * b.wind + b.strike * 1.1) * b.weight;
    rig.tails.forEach((tail, i) => {
      tail.rotation.y = (-1.1 * b.wind + b.strike * 2.3) * b.weight * (i % 2 ? -1 : 1);
      tail.rotation.x = -0.12 * b.wind;
    });
    rig.arms.forEach((arm, i) => {
      arm.rotation.z += (i % 2 ? 1 : -1) * b.wind * b.weight * 0.4;
    });
  } else if (kind === 'travel') {
    rig.body.rotation.x += a.name === 'roll' ? 0 : -lift * 0.2 + b.strike * b.weight * 0.16;
    rig.legs.forEach((leg, i) => {
      leg.rotation.x -= lift * 0.14;
      if (['burrow', 'swoop', 'breach', 'leap', 'pounce'].includes(a.name))
        leg.rotation.x += Math.sin(Math.min(1, a.age / a.duration) * Math.PI) * 0.25;
    });
    if (['swoop', 'breach', 'leap', 'pounce'].includes(a.name))
      rig.arms.forEach((arm, i) => {
        arm.rotation.z += (i % 2 ? 1 : -1) * lift * 0.6;
      });
  }
}
