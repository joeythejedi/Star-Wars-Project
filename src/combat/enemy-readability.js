import { THREE, material, box, mesh } from '../world/geometry/frontlines-primitives.js';

const rules = [
  [/sniper|marksman/, 'marksman', '#ffbf6d'],
  [/rocket|mortar|grenad|flame/, 'ordnance', '#ff8d64'],
  [/repair|medic/, 'support', '#7bd9b1'],
  [/commander|officer|tactical/, 'command', '#f1d07a'],
  [/magna|assassin|duelist|boss/, 'duelist', '#d7a1f2'],
  [/arc|commando|stalker/, 'flanker', '#81c6e0'],
  [/heavy|shield|droideka/, 'heavy', '#e6a783'],
];
export function equipEnemyReadability(enemy) {
  const id = enemy.variant || enemy.kind;
  const [, role, color] = rules.find(([pattern]) => pattern.test(id)) || [null, 'line', '#e9ad79'];
  const mount = enemy.weapon || enemy.gun || enemy.body || enemy.root;
  const root = new THREE.Group();
  mount.add(root);
  // These are physical weapon attachments, not floating health markers.
  const metal = material('#26353e', { metalness: 0.65 });
  const light = material(color, { emissive: color, emissiveIntensity: 0.35 });
  const lamp = mesh(new THREE.SphereGeometry(0.055, 6, 4), light, root, 0.08, 0, -0.18);
  if (role === 'marksman') {
    box(root, metal, [0.075, 0.075, 0.7], [0, 0, -0.4]);
    box(root, metal, [0.1, 0.1, 0.25], [0, 0.15, -0.12]);
    lamp.position.set(0, 0.15, -0.26);
  } else if (role === 'ordnance') {
    for (const side of [-1, 1]) box(root, metal, [0.16, 0.18, 0.5], [side * 0.15, 0, -0.15]);
  } else if (role === 'support') {
    box(root, light, [0.2, 0.05, 0.03], [0, 0.12, -0.13]);
    box(root, light, [0.05, 0.2, 0.03], [0, 0.12, -0.14]);
  } else if (role === 'command') {
    box(root, metal, [0.025, 0.65, 0.025], [-0.16, 0.25, 0.1]);
    lamp.position.set(-0.16, 0.6, 0.1);
  }
  root.traverse((o) => (o.userData.noCombatCollision = true));
  enemy.readability = { root, light, lamp, role };
}
export function updateEnemyReadability(enemies, time) {
  for (const enemy of enemies) {
    const cue = enemy.readability;
    if (!cue) continue;
    const charging =
      !enemy.dead && (enemy.attackPrimed || enemy.castTime > 0 || enemy.telegraph > 0);
    cue.light.emissiveIntensity = charging ? 2.3 + Math.sin(time * 24) * 0.7 : 0.25;
    cue.lamp.scale.setScalar(charging ? 1.6 : 1);
    cue.root.visible = !enemy.dead;
  }
}
