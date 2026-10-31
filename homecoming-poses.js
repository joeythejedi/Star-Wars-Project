// Small character gestures use the same joints as combat, without moving the collision root.
const signatures = {
  quinlan: { beat: 0.8, hop: 0, sway: 0.04, bow: 0.2 },
  gallia: { beat: 0.7, hop: 0, sway: 0.03, bow: 0.23 },
  saesee: { beat: 0.5, hop: 0, sway: 0.02, bow: 0.22 },
  wolffe: { beat: 0.65, hop: 0, sway: 0.025, bow: 0.15 },
  echo: { beat: 0.6, hop: 0, sway: 0.02, bow: 0.18 },
  krell: { beat: 0.6, hop: 0.01, sway: 0.05, bow: 0.14 },
  hondo: { beat: 1.1, hop: 0.01, sway: 0.1, bow: 0.13 },
  bossk: { beat: 0.65, hop: 0, sway: 0.055, bow: 0.12 },
  tambor: { beat: 0.4, hop: 0, sway: 0.015, bow: 0.12 },
  poggle: { beat: 0.8, hop: 0, sway: 0.04, bow: 0.19 },
  mace: { beat: 0.55, hop: 0, sway: 0.02, bow: 0.2 },
  aayla: { beat: 1.3, hop: 0.025, sway: 0.07, bow: 0.18 },
  kit: { beat: 1.15, hop: 0, sway: 0.06, bow: 0.2 },
  kiadi: { beat: 0.5, hop: 0, sway: 0.02, bow: 0.23 },
  luminara: { beat: 0.45, hop: 0, sway: 0.015, bow: 0.25 },
  shaakti: { beat: 0.6, hop: 0, sway: 0.025, bow: 0.27 },
  cody: { beat: 0.7, hop: 0, sway: 0.02, bow: 0.12 },
  aurra: { beat: 0.75, hop: 0, sway: 0.04, bow: 0.1 },
  vizsla: { beat: 1, hop: 0, sway: 0.055, bow: 0.13 },
  trench: { beat: 0.4, hop: 0, sway: 0.02, bow: 0.14 },
  tarfful: { beat: 0.75, hop: 0.02, sway: 0.06, bow: 0.25 },
  vader: { beat: 0.35, hop: 0, sway: 0.015, bow: 0.12 },
  talzin: { beat: 0.55, hop: 0.025, sway: 0.035, bow: 0.3 },
  embo: { beat: 0.85, hop: 0, sway: 0.045, bow: 0.18 },
  anakin: { beat: 1.1, hop: 0.06, sway: 0.09, bow: 0.16 },
  rex: { beat: 0.7, hop: 0, sway: 0.025, bow: 0.12 },
  obiwan: { beat: 0.8, hop: 0, sway: 0.04, bow: 0.23 },
  ahsoka: { beat: 1.7, hop: 0.17, sway: 0.13, bow: 0.14 },
  yoda: { beat: 2, hop: 0.22, sway: 0.09, bow: 0.25 },
  plo: { beat: 0.6, hop: 0, sway: 0.025, bow: 0.21 },
  padme: { beat: 1, hop: 0.025, sway: 0.06, bow: 0.16 },
  maul: { beat: 1.5, hop: 0.08, sway: 0.16, bow: 0.12 },
  dooku: { beat: 0.5, hop: 0, sway: 0.02, bow: 0.28 },
  ventress: { beat: 1.35, hop: 0.04, sway: 0.12, bow: 0.09 },
  plagueis: { beat: 0.45, hop: 0, sway: 0.02, bow: 0.26 },
  sidious: { beat: 1.1, hop: 0.02, sway: 0.06, bow: 0.24 },
  grievous: { beat: 1.6, hop: 0.045, sway: 0.11, bow: 0.13 },
  savage: { beat: 0.8, hop: 0.09, sway: 0.12, bow: 0.2 },
  cadbane: { beat: 0.9, hop: 0, sway: 0.065, bow: 0.11 },
  jango: { beat: 1, hop: 0.025, sway: 0.07, bow: 0.18 },
};
export function poseHomecoming(actor, hero, time, won) {
  const s = signatures[hero] || signatures.anakin,
    phase = time * 6 * s.beat,
    wave = Math.sin(phase);
  actor.body.position.y = won ? Math.max(0, wave) * s.hop : 0;
  actor.body.rotation.set(won ? 0 : s.bow, 0, wave * (won ? s.sway : s.sway * 0.35));
  actor.arms.forEach((arm, i) => {
    arm.rotation.x = won ? -0.8 + Math.sin(phase + i) * 0.2 : s.bow;
    arm.rotation.z = (i ? 1 : -1) * (won ? 0.4 : 0.08);
  });
  actor.head && (actor.head.rotation.x = won ? 0 : s.bow);
  const right = actor.arms[1],
    left = actor.arms[0];
  if (!right || !left) return;
  if (!won) {
    if (['rex', 'jango', 'cadbane'].includes(hero)) {
      right.rotation.x = -1.45;
      actor.elbows?.[1] && (actor.elbows[1].rotation.x = -0.7);
    } else if (['dooku', 'plagueis', 'plo', 'yoda'].includes(hero)) {
      left.rotation.x = right.rotation.x = -0.4;
      left.rotation.z = -0.15;
      right.rotation.z = 0.15;
    } else if (hero === 'grievous')
      actor.arms.forEach((arm, i) => (arm.rotation.x = 0.3 + i * 0.13));
    else if (['maul', 'savage', 'anakin'].includes(hero)) {
      right.rotation.x = 0.1;
      right.rotation.z = 0.32;
      left.rotation.x = 0.1;
    } else {
      actor.body.rotation.y = Math.sin(phase * 0.35) * 0.12;
      right.rotation.x = -0.5;
    }
    return;
  }
  switch (hero) {
    case 'quinlan':
      left.rotation.x = -0.35;
      right.rotation.x = -0.7;
      actor.head && (actor.head.rotation.y = wave * 0.1);
      break;
    case 'gallia':
      left.rotation.x = -0.6;
      right.rotation.x = -0.45;
      actor.head && (actor.head.rotation.x = 0.13);
      break;
    case 'saesee':
      left.rotation.x = right.rotation.x = -0.35;
      actor.body.rotation.x = 0.07;
      break;
    case 'wolffe':
      right.rotation.x = -1.8;
      left.rotation.x = 0.1;
      break;
    case 'echo':
      left.rotation.x = -0.6;
      right.rotation.x = -1.2;
      break;
    case 'krell':
      left.rotation.x = right.rotation.x = -0.4;
      actor.body.rotation.y = wave * 0.06;
      break;
    case 'hondo':
      left.rotation.x = -1.4 + wave * 0.15;
      right.rotation.x = -0.25;
      break;
    case 'bossk':
      left.rotation.x = 0.1;
      right.rotation.x = -0.55;
      actor.head && (actor.head.rotation.y = wave * 0.12);
      break;
    case 'tambor':
      left.rotation.x = right.rotation.x = -0.5;
      break;
    case 'poggle':
      left.rotation.x = -1;
      right.rotation.x = -0.4;
      break;
    case 'mace':
      right.rotation.x = -0.35;
      left.rotation.x = -0.55;
      actor.body.rotation.x = 0.05;
      break;
    case 'aayla':
      right.rotation.x = -0.6;
      left.rotation.x = -1.25 + wave * 0.15;
      actor.head && (actor.head.rotation.z = 0.08);
      break;
    case 'kit':
      left.rotation.x = -1.4;
      left.rotation.z = -0.35;
      right.rotation.x = -0.3;
      break;
    case 'kiadi':
      left.rotation.x = right.rotation.x = -0.4;
      actor.head && (actor.head.rotation.x = 0.12);
      break;
    case 'luminara':
      left.rotation.x = right.rotation.x = -0.75;
      left.rotation.z = -0.12;
      right.rotation.z = 0.12;
      break;
    case 'shaakti':
      left.rotation.x = -0.9;
      right.rotation.x = -0.5;
      actor.head && (actor.head.rotation.x = 0.18);
      break;
    case 'cody':
      right.rotation.x = -1.9;
      right.rotation.z = 0.15;
      left.rotation.x = 0.1;
      break;
    case 'aurra':
      right.rotation.x = -0.3;
      left.rotation.x = 0.15;
      actor.head && (actor.head.rotation.y = wave * 0.16);
      break;
    case 'vizsla':
      right.rotation.x = -1.2;
      left.rotation.x = -0.4;
      actor.body.rotation.y = wave * 0.05;
      break;
    case 'trench':
      left.rotation.x = -0.6;
      right.rotation.x = -0.35;
      actor.head && (actor.head.rotation.x = -0.08);
      break;
    case 'talzin':
      left.rotation.x = right.rotation.x = -0.95;
      left.rotation.z = -0.5;
      right.rotation.z = 0.5;
      actor.body.rotation.y = Math.sin(time * 1.2) * 0.2;
      break;
    case 'embo':
      right.rotation.x = -1.7;
      right.rotation.z = -0.3;
      left.rotation.x = 0.1;
      if (actor.head) actor.head.rotation.x = 0.15;
      break;
    case 'anakin':
      right.rotation.x = -1.7 + wave * 0.35;
      left.rotation.x = 0.1;
      break;
    case 'rex':
      right.rotation.x = -1.8;
      right.rotation.z = 0.22;
      left.rotation.x = 0.06;
      actor.elbows?.[1] && (actor.elbows[1].rotation.x = -0.9);
      break;
    case 'obiwan':
      actor.body.rotation.x = Math.max(0, Math.sin(time * 2)) * 0.16;
      left.rotation.x = right.rotation.x = -0.2;
      break;
    case 'ahsoka':
      actor.body.rotation.y = Math.sin(time * 2.2) * 0.7;
      left.rotation.x = right.rotation.x = -1.1;
      break;
    case 'yoda':
      actor.body.rotation.y = time * 1.4;
      left.rotation.z = -0.9;
      right.rotation.z = 0.9;
      break;
    case 'plo':
      right.rotation.x = -0.9;
      right.rotation.z = -0.1;
      left.rotation.x = 0.1;
      actor.head && (actor.head.rotation.x = Math.sin(time * 2) * 0.1);
      break;
    case 'padme':
      right.rotation.x = -1.4;
      right.rotation.z = 0.5 + wave * 0.2;
      left.rotation.x = 0.15;
      break;
    case 'tarfful':
      left.rotation.x = right.rotation.x = -1.35 + wave * 0.12;
      left.rotation.z = -0.55;
      right.rotation.z = 0.55;
      actor.head && (actor.head.rotation.x = -0.12);
      break;
    case 'maul':
      actor.body.rotation.y = Math.sin(time * 2) * 1.1;
      left.rotation.z = -0.8;
      right.rotation.z = 0.8;
      break;
    case 'dooku':
      actor.body.rotation.x = Math.max(0, Math.sin(time * 1.5)) * 0.2;
      right.rotation.x = -0.6;
      left.rotation.x = 0.3;
      break;
    case 'ventress':
      actor.body.rotation.y = Math.sin(time * 2.5) * 0.4;
      right.rotation.x = -0.3;
      left.rotation.x = -1.3;
      break;
    case 'plagueis':
      left.rotation.x = right.rotation.x = -1.1;
      left.rotation.z = -0.3;
      right.rotation.z = 0.3;
      break;
    case 'sidious':
      actor.body.rotation.x = -0.1 + wave * 0.035;
      actor.head && (actor.head.rotation.x = -0.14);
      left.rotation.x = right.rotation.x = -0.75 + wave * 0.15;
      break;
    case 'grievous':
      actor.arms.forEach((arm, i) => {
        arm.rotation.x = -1 + Math.sin(phase + (i * Math.PI) / 2) * 0.5;
        arm.rotation.z = (i % 2 ? 1 : -1) * 0.8;
      });
      break;
    case 'savage':
      right.rotation.x = -1.6;
      left.rotation.x = -1.6 + wave * 0.25;
      actor.body.rotation.x = wave * 0.07;
      break;
    case 'cadbane':
      right.rotation.x = -1.5;
      left.rotation.x = 0.1;
      actor.head && (actor.head.rotation.x = 0.12 + Math.sin(time * 2) * 0.06);
      break;
    case 'jango':
      right.rotation.x = -1.3;
      left.rotation.x = -0.6;
      actor.head && (actor.head.rotation.x = Math.sin(time * 3) * 0.1);
      break;
  }
}
