import { THREE } from '../../world/geometry/frontlines-primitives.js';
// Existing pit/fall finales stay authored; other creatures settle according to their anatomy.
const legacy = new Set([
  'gorog',
  'sarlacc',
  'krayt',
  'exogorth',
  'acklay',
  'zillo',
  'summa',
  'rathtar',
  'mythosaur',
  'colo',
]);
export const kaijuDefeatProfiles = {
  atst: {
    style: 'hydraulic-buckle',
    sink: 0.17,
    pitch: 0.35,
    roll: 0.12,
    arms: 0.15,
    legs: 0.7,
    duration: 4,
  },
  gorog: { style: 'prison-fall' },
  sarlacc: { style: 'pit-retreat' },
  krayt: { style: 'sand-retreat' },
  exogorth: { style: 'frozen-retreat' },
  acklay: { style: 'broken-leg-fold' },
  zillo: { style: 'exhausted-settle' },
  summa: { style: 'maelstrom-descent' },
  rathtar: { style: 'tentacle-deflate' },
  mythosaur: { style: 'heavy-grounding' },
  colo: { style: 'pool-descent' },
  rancor: {
    style: 'kneeling-collapse',
    sink: 0.18,
    pitch: 0.36,
    roll: 0.12,
    arms: 0.65,
    legs: 0.6,
    duration: 3.2,
  },
  wampa: {
    style: 'backward-stumble',
    sink: 0.17,
    pitch: -0.12,
    roll: 0.95,
    back: 0.12,
    arms: 0.4,
    legs: 0.45,
    duration: 2.8,
  },
  reek: {
    style: 'front-knee-buckle',
    sink: 0.24,
    pitch: 0.22,
    roll: 0.26,
    legs: 0.75,
    duration: 3,
  },
  nexu: {
    style: 'low-predator-slump',
    sink: 0.18,
    pitch: 0.13,
    roll: 0.35,
    legs: 0.65,
    tail: 0.85,
    duration: 2.4,
  },
  roggwart: {
    style: 'arm-braced-fall',
    sink: 0.17,
    pitch: 0.12,
    roll: -0.72,
    arms: 0.9,
    legs: 0.5,
    duration: 3.2,
  },
  gundark: {
    style: 'four-arm-crumple',
    sink: 0.2,
    pitch: 0.26,
    roll: 0.58,
    arms: 0.8,
    legs: 0.7,
    duration: 2.9,
  },
  oggdo: {
    style: 'deflated-crouch',
    sink: 0.12,
    pitch: 0.08,
    roll: 0.04,
    squash: 0.48,
    legs: 0.65,
    duration: 2.8,
  },
  terentatek: {
    style: 'tusk-braced-kneel',
    sink: 0.22,
    pitch: 0.45,
    roll: -0.13,
    arms: 1.05,
    legs: 0.6,
    duration: 3.4,
  },
  drexl: {
    style: 'wing-folded-landing',
    sink: 0.13,
    pitch: 0.2,
    roll: -0.18,
    arms: 1.15,
    legs: 0.3,
    duration: 3.5,
  },
  fambaa: { style: 'heavy-kneel', sink: 0.17, pitch: 0.2, roll: 0.08, legs: 0.68, duration: 3.5 },
  krykna: {
    style: 'inward-leg-fold',
    sink: 0.18,
    pitch: 0.1,
    roll: 0.06,
    legs: 0.95,
    duration: 3.1,
  },
  mudhorn: {
    style: 'horn-first-slump',
    sink: 0.2,
    pitch: 0.3,
    roll: -0.32,
    legs: 0.7,
    duration: 2.9,
  },
  gorax: {
    style: 'forward-kneel',
    sink: 0.21,
    pitch: 0.42,
    roll: 0.06,
    arms: 0.9,
    legs: 0.65,
    duration: 3.5,
  },
  klorslug: {
    style: 'coiled-deflation',
    sink: 0.13,
    pitch: 0.07,
    roll: 0.12,
    squash: 0.38,
    tail: 0.8,
    duration: 3,
  },
  mynock: {
    style: 'folded-wing-grounding',
    sink: 0.12,
    pitch: 0.3,
    roll: 0.6,
    arms: 1.3,
    legs: 0.3,
    duration: 2.3,
  },
  'geonosian-queen': {
    style: 'royal-abdomen-settle',
    sink: 0.17,
    pitch: 0.18,
    roll: 0,
    squash: 0.08,
    arms: 0.5,
    legs: 0.7,
    tail: 0.35,
    duration: 3.5,
  },
};
const hitTint = new THREE.Color('#b9c9d1');
export function clearKaijuReactionOffsets(rig) {
  const motion = rig.creatureReaction;
  if (!motion?.offsets) return;
  rig.body.rotation.x -= motion.offsets.bodyX;
  rig.body.position.z -= motion.offsets.bodyZ;
  rig.body.position.x -= motion.offsets.bodySide || 0;
  rig.body.rotation.z -= motion.offsets.bodyRoll || 0;
  rig.arms.forEach((arm, i) => (arm.rotation.x -= motion.offsets.armX?.[i] || 0));
  rig.heads.forEach((head, i) => {
    head.rotation.x -= motion.offsets.headX;
    head.rotation.z -= motion.offsets.headZ[i];
  });
  rig.tails.forEach((tail, i) => (tail.rotation.y -= motion.offsets.tailY[i]));
  motion.offsets = null;
}
function eyeLights(rig) {
  const materials = new Set();
  for (const head of rig.heads)
    head.traverse((object) => {
      if (object.material?.emissiveIntensity > 0) materials.add(object.material);
    });
  return [...materials].map((material) => ({ material, intensity: material.emissiveIntensity }));
}
function pose(object) {
  return {
    position: object.position.clone(),
    rotation: object.rotation.clone(),
    scale: object.scale.clone(),
  };
}
function copyPose(destination, object) {
  destination.position.copy(object.position);
  destination.rotation.copy(object.rotation);
  destination.scale.copy(object.scale);
}
function applyPose(object, source) {
  object.position.copy(source.position);
  object.rotation.copy(source.rotation);
  object.scale.copy(source.scale);
}
export function applyKaijuReactions(rig, s, dt) {
  const motion = (rig.creatureReaction ||= {
    phase: s.phase,
    hp: s.phaseHp,
    pulse: 0,
    side: 0,
    front: 1,
    wear: 0,
    skinColor: rig.surfaces.skin.color.clone(),
    roughness: rig.surfaces.skin.roughness,
    body: pose(rig.body),
    arms: rig.arms.map(pose),
    legs: rig.legs.map(pose),
    tails: rig.tails.map(pose),
    heads: rig.heads.map(pose),
    emissive: rig.surfaces.skin.emissive.clone(),
    intensity: rig.surfaces.skin.emissiveIntensity,
    eyes: eyeLights(rig),
    finished: false,
    endBody: pose(rig.body),
  });
  const profile = kaijuDefeatProfiles[rig.beast.id] || {};
  if (s.status === 'playing') {
    motion.pulse = Math.max(0, motion.pulse - dt * 3.5);
    if ((motion.phase === s.phase || s.arena) && s.phaseHp < motion.hp) {
      const damage = motion.hp - s.phaseHp,
        max = Math.max(1, s.maxPhaseHp || 300);
      motion.pulse = Math.min(1, motion.pulse + damage / Math.max(40, max * 0.15));
      motion.wear = Math.min(1, motion.wear + (damage / max) * 0.65);
      const dx = s.player.x - s.boss.x,
        dz = s.player.z - s.boss.z,
        length = Math.max(0.01, Math.hypot(dx, dz));
      motion.side = (dx * Math.cos(s.bossYaw) - dz * Math.sin(s.bossYaw)) / length;
      motion.front = (dx * Math.sin(s.bossYaw) + dz * Math.cos(s.bossYaw)) / length;
    }
    motion.phase = s.phase;
    motion.hp = s.phaseHp;
    motion.finished = false;
  }
  // Wear follows real lost HP, never phase changes or rejected armour hits.
  if (!(rig.beast.id === 'exogorth' && s.phase === 2)) {
    rig.surfaces.skin.color.copy(motion.skinColor).multiplyScalar(1 - motion.wear * 0.35);
    rig.surfaces.skin.roughness = Math.min(1, motion.roughness + motion.wear * 0.06);
  }
  if (s.status !== 'won') {
    motion.eyes.forEach((eye) => (eye.material.emissiveIntensity = eye.intensity));
    copyPose(motion.body, rig.body);
    rig.arms.forEach((m, i) => copyPose(motion.arms[i], m));
    rig.legs.forEach((m, i) => copyPose(motion.legs[i], m));
    rig.tails.forEach((m, i) => copyPose(motion.tails[i], m));
    rig.heads.forEach((m, i) => copyPose(motion.heads[i], m));
    const hit = motion.pulse;
    if (!hit) {
      rig.surfaces.skin.emissive.copy(motion.emissive);
      rig.surfaces.skin.emissiveIntensity = motion.intensity;
      return;
    }
    motion.offsets = {
      bodyX: -hit * (rig.beast.height > 20 ? 0.018 : 0.045),
      bodyZ: -hit * rig.beast.height * 0.006 * motion.front,
      bodySide: -hit * rig.beast.height * 0.004 * motion.side,
      bodyRoll: hit * motion.side * 0.035,
      armX: rig.arms.map((arm) =>
        !s.attack && Math.sign(arm.position.x) === Math.sign(motion.side) ? -hit * 0.14 : 0
      ),
      headX: -hit * 0.1,
      headZ: rig.heads.map((_, i) => hit * (i % 2 ? -0.04 : 0.04)),
      tailY: rig.tails.map((_, i) => hit * Math.sin(i * 1.7) * 0.16),
    };
    rig.body.rotation.x += motion.offsets.bodyX;
    rig.body.position.z += motion.offsets.bodyZ;
    rig.body.position.x += motion.offsets.bodySide;
    rig.body.rotation.z += motion.offsets.bodyRoll;
    rig.arms.forEach((arm, i) => (arm.rotation.x += motion.offsets.armX[i]));
    rig.heads.forEach((head, i) => {
      head.rotation.x -= hit * 0.1;
      head.rotation.z += hit * (i % 2 ? -0.04 : 0.04);
    });
    rig.tails.forEach((tail, i) => (tail.rotation.y += hit * Math.sin(i * 1.7) * 0.16));
    rig.surfaces.skin.emissive.copy(motion.emissive).lerp(hitTint, hit * 0.09);
    rig.surfaces.skin.emissiveIntensity = motion.intensity + hit * 0.35;
    return;
  }
  motion.pulse = 0;
  rig.surfaces.skin.emissive.copy(motion.emissive);
  rig.surfaces.skin.emissiveIntensity = motion.intensity;
  const duration = profile.duration || 3.5,
    t = Math.min(1, rig.defeatTime / duration),
    ease = t * t * (3 - 2 * t),
    settle = Math.max(0, (t - 0.2) / 0.8);
  if (!legacy.has(rig.beast.id)) {
    applyPose(rig.body, motion.body);
    rig.body.position.y -= rig.beast.height * (profile.sink || 0.15) * ease;
    rig.body.position.z -= rig.beast.height * (profile.back || 0) * ease;
    rig.body.rotation.x += (profile.pitch || 0) * ease;
    rig.body.rotation.z += (profile.roll || 0) * ease;
    rig.body.scale.y *= 1 - (profile.squash || 0) * ease;
  }
  rig.arms.forEach((arm, i) => {
    applyPose(arm, motion.arms[i]);
    if (profile.style?.includes('wing')) {
      arm.rotation.y += (i % 2 ? 1 : -1) * 1.25 * ease;
      arm.rotation.z += (i % 2 ? -1 : 1) * 0.15 * ease;
      arm.scale.y *= 1 - 0.45 * ease;
    } else {
      arm.rotation.x += (profile.arms || 0.35) * ease;
      arm.rotation.z += (i % 2 ? 1 : -1) * ease * 0.18;
    }
  });
  rig.legs.forEach((leg, i) => {
    const legacyZ = leg.rotation.z;
    applyPose(leg, motion.legs[i]);
    if (legacy.has(rig.beast.id)) leg.rotation.z = legacyZ;
    else {
      leg.rotation.x += (profile.legs || 0.35) * ease;
      leg.rotation.z += (i < rig.legs.length / 2 ? 1 : -1) * ease * 0.2;
    }
  });
  rig.tails.forEach((tail, i) => {
    applyPose(tail, motion.tails[i]);
    tail.rotation.x += (profile.tail || 0.25) * ease;
    tail.rotation.y += Math.sin(i * 1.7) * settle * 0.25;
  });
  rig.heads.forEach((head, i) => {
    applyPose(head, motion.heads[i]);
    head.rotation.x += ease * (profile.style?.includes('wing') ? 0.7 : 0.28);
    head.rotation.z += (i % 2 ? 1 : -1) * ease * 0.08;
  });
  motion.eyes.forEach(
    (eye) => (eye.material.emissiveIntensity = eye.intensity * (1 - ease * 0.95))
  );
  if (rig.jaw?.lowerJaw) rig.jaw.lowerJaw.rotation.x = 0.3 * (1 - ease) + 0.08;
  if (t === 1) {
    if (!motion.finished) {
      copyPose(motion.endBody, rig.body);
      motion.finished = true;
    }
    applyPose(rig.body, motion.endBody);
  }
}
