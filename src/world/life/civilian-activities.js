import { THREE, material, box } from '../geometry/frontlines-primitives.js';
const research = new Set([
  'kamino',
  'kamino-annex',
  'iktotch-observatory',
  'jedi-temple',
  'muunilinst',
]);
const trade = new Set([
  'ryloth',
  'rodia',
  'naboo',
  'saleucami',
  'dantooine-outpost',
  'maridun-refuge',
  'cato-neimoidia',
]);
export function civilianActivity(planet, kind) {
  if (['grazer', 'critter'].includes(kind)) return '';
  return research.has(planet) ? 'research' : trade.has(planet) ? 'market' : 'maintenance';
}
// Decorations never enter navigation, weapons or objective collision lists.
export function createCivilianActivity(scene, citizen, planet, index) {
  const kind = civilianActivity(planet, citizen.localSpecies);
  if (citizen.animal || !kind) return null;
  const root = new THREE.Group();
  root.name = `civilian-${kind}`;
  root.position.copy(citizen.home);
  root.position.z -= 1.2;
  root.userData.noCombatCollision = true;
  root.userData.noMovementCollision = true;
  scene.add(root);
  const metal = material('#495c67'),
    cloth = material(kind === 'market' ? '#ad7657' : '#91bbc4'),
    glow = material(kind === 'research' ? '#69dfff' : '#ffc872', {
      emissive: kind === 'research' ? '#248db8' : '#ac6a24',
      emissiveIntensity: 0.8,
    });
  const top = kind === 'market' ? 0.7 : 1.15;
  box(root, metal, [1.25, 0.08, 0.65], [0, top, 0]);
  for (const x of [-0.5, 0.5]) box(root, metal, [0.08, top, 0.08], [x, top / 2, 0]);
  let moving;
  if (kind === 'research') {
    box(root, metal, [0.65, 0.12, 0.45], [0, top + 0.1, 0]);
    moving = box(root, glow, [0.38, 0.5, 0.04], [0, top + 0.55, 0]);
    for (const y of [0.4, 0.55, 0.7]) box(moving, cloth, [0.28, 0.02, 0.015], [0, y - 0.55, -0.03]);
  } else if (kind === 'market') {
    for (let i = 0; i < 5; i++)
      box(
        root,
        i % 2 ? cloth : glow,
        [0.2, 0.22, 0.2],
        [((i % 3) - 0.9) * 0.32, top + 0.15, Math.floor(i / 3) * 0.22 - 0.1]
      );
    moving = box(root, cloth, [0.36, 0.24, 0.26], [0.4, top + 0.4, 0]);
  } else {
    box(root, metal, [0.8, 0.25, 0.55], [0, top + 0.16, 0]);
    moving = box(root, glow, [0.11, 0.08, 0.03], [0.15, top + 0.34, -0.26]);
    for (const x of [-0.3, 0, 0.3]) box(root, cloth, [0.08, 0.05, 0.3], [x, top + 0.3, 0]);
  }
  let clock = index;
  return {
    kind,
    root,
    update(dt, working) {
      clock += dt;
      root.visible = citizen.root.visible || !!citizen.evacuating || !!citizen.evacuated;
      moving.visible = working || kind !== 'maintenance';
      if (kind === 'research') moving.rotation.y = Math.sin(clock * 0.7) * 0.18;
      if (kind === 'market')
        moving.position.y = top + 0.4 + (working ? Math.sin(clock * 1.5) * 0.07 : 0);
      if (kind === 'maintenance')
        moving.scale.setScalar(working ? 0.6 + Math.sin(clock * 19) ** 2 * 0.8 : 1);
      for (const [i, arm] of (citizen.arms || []).entries()) {
        arm.rotation.x = working
          ? 0.65 + Math.sin(clock * (kind === 'maintenance' ? 3 : 1.4) + i) * 0.2
          : 0;
        arm.rotation.z = working ? (i ? -0.12 : 0.12) : 0;
      }
    },
  };
}
