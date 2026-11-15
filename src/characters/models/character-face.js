import { THREE, material, mesh } from '../../world/geometry/frontlines-primitives.js';
import { cloneWarsById } from '../definitions/clone-wars-roster.js';
const tones = {
  quigon: '#bb987e',
  bastila: '#c4a081',
  satele: '#bc997d',
  kit: '#83a781',
  saesee: '#ab8a68',
  ahsoka: '#bd7951',
  maul: '#b44c3c',
  wrecker: '#b7967f',
  tech: '#c1b09a',
  barriss: '#a6b284',
  hunter: '#b68a70',
  mace: '#785342',
  obiwan: '#c3987c',
  dooku: '#c3987c',
  quinlan: '#a6815e',
  gallia: '#b17b5a',
  luminara: '#a9a176',
  shaakti: '#c77c4d',
  kiadi: '#c3987c',
  anakin: '#c3987c',
  padme: '#c3987c',
  aurra: '#cfc8ba',
  ventress: '#c5c7c2',
  sidious: '#b9b4aa',
  plagueis: '#929e9e',
};
export function installCharacterFace(kind, head) {
  if (!tones[kind]) return null;
  const root = new THREE.Group();
  root.name = 'FaceMotion';
  head.add(root);
  const skin = material(cloneWarsById[kind]?.skin || tones[kind], { roughness: 0.86 }),
    mouthSurface = material('#35282a', { roughness: 1 });
  const mouth = new THREE.Group();
  mouth.position.set(0, -0.125, -0.253);
  root.add(mouth);
  const opening = mesh(new THREE.SphereGeometry(1, 16, 8), mouthSurface, mouth);
  opening.scale.set(0.055, 0.006, 0.012);
  const lip = mesh(new THREE.SphereGeometry(1, 16, 8), skin, mouth, 0, -0.014, 0);
  lip.scale.set(0.058, 0.009, 0.012);
  opening.userData.dynamic = true;
  lip.userData.dynamic = true;
  opening.userData.noCombatCollision = lip.userData.noCombatCollision = true;
  const lids = [],
    brows = [];
  const browSurface = material(
    ['maul', 'ventress', 'sidious'].includes(kind) ? '#514444' : '#55483b'
  );
  for (const side of [-1, 1]) {
    const brow = new THREE.Group();
    brow.position.set(side * 0.105, 0.105, -0.253);
    root.add(brow);
    const hair = mesh(new THREE.SphereGeometry(1, 12, 6), browSurface, brow);
    hair.scale.set(0.06, 0.012, 0.012);
    brow.rotation.z = side * 0.1;
    brows.push(brow);
    const lid = new THREE.Group();
    lid.position.set(side * 0.105, 0.045, -0.251);
    root.add(lid);
    const surface = mesh(new THREE.SphereGeometry(1, 16, 8), skin, lid);
    surface.scale.set(0.049, 0.033, 0.012);
    lid.scale.y = 0.001;
    lids.push(lid);
  }
  return {
    root,
    mouth,
    opening,
    lip,
    lids,
    brows,
    tension: 0,
    time: 0,
    level: 0,
    seed: ([...kind].reduce((a, c) => a + c.charCodeAt(0), 0) % 17) / 7,
  };
}
export function animateCharacterFace(actor, dt, speech) {
  const f = actor.face;
  if (!f || dt <= 0) return;
  f.time += Math.min(0.05, dt);
  const goal =
    !actor.dead && speech?.speaker === actor.kind ? Math.min(1, Math.max(0, speech.level || 0)) : 0;
  f.level = THREE.MathUtils.damp(f.level, goal, goal > f.level ? 28 : 14, dt);
  f.opening.scale.y = 0.006 + f.level * 0.032;
  f.lip.position.y = -0.014 - f.level * 0.032;
  const motion = actor.presentationMotion;
  const strain =
    actor.reaction?.remaining > 0 ? 1 : motion?.attack > 0.05 ? 0.8 : motion?.guard ? 0.5 : 0;
  f.tension = THREE.MathUtils.damp(f.tension, strain, 10, dt);
  f.brows?.forEach((b, i) => {
    b.rotation.z = (i ? 1 : -1) * (0.1 + f.tension * 0.28);
    b.position.y = 0.105 - f.tension * 0.018;
  });
  f.mouth.rotation.z = actor.reaction?.remaining > 0 ? 0.12 * Math.sin(f.time * 13) : 0;
  const clock = (f.time + f.seed) % 4.7,
    blink = clock < 0.14 ? Math.sin((Math.PI * clock) / 0.14) : 0;
  for (const lid of f.lids) lid.scale.y = actor.dead ? 0.001 : 0.001 + blink;
}
