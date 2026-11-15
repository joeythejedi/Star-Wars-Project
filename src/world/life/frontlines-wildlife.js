import { THREE, material } from '../geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../../characters/models/frontlines-models.js';

// Original low-poly fauna. Profiles deliberately exclude industrial interiors.
const habitats = {
  'bracca-breaker-yard': ['Scrap glider', 'glider', '#8b8571', '#555f56'],
  'geonosis-canyon-front': ['Canyon rock beetle', 'beetle', '#a37550', '#68583a'],
  'ryloth-canal-front': ['Young rycrit', 'grazer', '#b49d79', '#766751'],
  'muunilinst-western-front': ['Avenue glider', 'glider', '#8c9a8b', '#617269'],
  'daro-relay-yard': ['Daro canopy glider', 'glider', '#8aa77c', '#58746b'],
  'felucia-medical-grove': ['Grove gelagrub', 'grub', '#ba8159', '#61a5a4'],
  'vanqor-ravine-trail': ['Vanqor canopy glider', 'glider', '#9b8971', '#58634a'],
  'hoth-sled-trail': ['Hoth ice crawler', 'beetle', '#cbd7da', '#7f99a8'],
  'tatooine-basin-trail': ['Dune rock beetle', 'beetle', '#a28657', '#5d4934'],
  'nalhutta-canals': ['Canal scavenger', 'beetle', '#7b8563', '#b3a76b'],
  'aleen-relief': ['Aleen canyon grazer', 'grazer', '#b1a281', '#7e7057'],
  'umbara-command-court': ['Umbaran night crawler', 'grub', '#51476a', '#78a6af'],
  'wasskah-hunting-camp': ['Wasskah canopy glider', 'glider', '#9e8b65', '#647656'],
  'florrum-pirate-haven': ['Salvage beetle', 'beetle', '#9c805c', '#c0ae79'],
  'geonosis-spire-court': ['Spire rock beetle', 'beetle', '#ae8559', '#5a4634'],
  'dantooine-outpost': ['Dantooine plains grazer', 'grazer', '#99967a', '#c6b68d'],
  'maridun-refuge': ['Maridun grassland glider', 'glider', '#b3a46c', '#d3ba86'],
  'geonosis-catacombs': ['Geonosian vault beetle', 'beetle', '#926744', '#5a4031'],
  'florrum-salvage': ['Florrum scrap beetle', 'beetle', '#997a4f', '#c4ad74'],
  felucia: ['Felucian gelagrub', 'grub', '#ba8159', '#61a5a4'],
  kashyyyk: ['Canopy glider', 'glider', '#998966', '#526f63'],
  geonosis: ['Geonosian rock beetle', 'beetle', '#a66440', '#542f29'],
  naboo: ['Young shaak', 'grazer', '#bd8772', '#e1c6a4'],
  ryloth: ['Rycrit calf', 'grazer', '#a9947c', '#766858'],
  dathomir: ['Marsh scavenger', 'beetle', '#725b62', '#a18678'],
  ilum: ['Ice-cave crawler', 'beetle', '#aec4ce', '#637985'],
  umbara: ['Nocturnal crawler', 'grub', '#514571', '#74aba2'],
  teth: ['Canopy glider', 'glider', '#b59a69', '#775c84'],
  rodia: ['Wetland grazer', 'grazer', '#739279', '#b5ad70'],
  saleucami: ['Homestead grazer', 'grazer', '#9c8067', '#c8b7a2'],
  malastare: ['Rock beetle', 'beetle', '#847356', '#c2a16c'],
};
export function wildlifeProfile(planet) {
  return habitats[planet];
}
export function buildWildlife(scene, profile) {
  const [, kind, color, accent] = profile;
  const root = new THREE.Group(),
    body = new THREE.Group(),
    legs = [];
  root.add(body);
  scene.add(root);
  const hide = material(color),
    detail = material(accent),
    eye = material('#17222a');
  const grub = kind === 'grub',
    beetle = kind === 'beetle',
    glider = kind === 'glider';
  const length = grub ? 1.2 : 0.65;
  ellipsoid(body, hide, [beetle ? 0.48 : 0.4, grub ? 0.32 : 0.4, length], [0, 0.55, 0]);
  ellipsoid(body, detail, [0.23, 0.26, 0.3], [0, 0.72, -length]);
  for (const side of [-1, 1]) {
    ellipsoid(body, eye, [0.055, 0.065, 0.055], [side * 0.16, 0.83, -length - 0.21]);
    if (beetle || grub)
      rod(body, detail, [side * 0.13, 0.9, -length], [side * 0.3, 1.18, -length - 0.3], 0.025);
    if (glider) {
      ellipsoid(body, detail, [0.7, 0.035, 0.48], [side * 0.7, 0.66, 0.1]);
      rod(body, hide, [0, 0.6, 0.5], [side * 0.25, 0.7, 1.2], 0.07, 0.015);
    }
    const count = grub ? 5 : beetle ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.3, 0.52, -length * 0.65 + i * ((length * 1.3) / (count - 1)));
      body.add(leg);
      rod(leg, detail, [0, 0, 0], [side * 0.22, -0.27, 0.05], 0.055);
      rod(leg, hide, [side * 0.22, -0.27, 0.05], [side * 0.28, -0.5, -0.1], 0.035);
      legs.push(leg);
    }
  }
  if (grub)
    for (let i = 0; i < 6; i++)
      ellipsoid(body, detail, [0.42, 0.05, 0.1], [0, 0.83, -0.8 + i * 0.34]);
  if (beetle) rod(body, detail, [0, 0.94, -0.5], [0, 0.94, 0.5], 0.025);
  if (!beetle && !grub && !glider)
    for (const side of [-1, 1])
      rod(
        body,
        detail,
        [side * 0.15, 0.95, -length],
        [side * 0.26, 1.3, -length + 0.1],
        0.07,
        0.015
      );
  consolidateRig(body);
  root.userData.dynamic = true;
  root.traverse((o) => (o.userData.noCombatCollision = true));
  return { root, body, legs };
}
