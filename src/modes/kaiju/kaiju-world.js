import { groundLight } from '../../world/environment/ground-light.js';
import { landscape } from '../../world/environment/landscape.js';
import { finishScenery } from '../../world/environment/scenery-finish.js';
import { cinematicRenderer } from '../../world/environment/cinematic-renderer.js';
import { surfaceFinish } from '../../world/environment/surface-finish.js';
import { hasContinuousPrimary } from '../../characters/runtime/hero-runtime.js';
import { createLightningStream, poseLightningChannel } from '../../combat/lightning-stream.js';
import { createSniperScope } from '../../ui/sniper-scope.js';
import { createKaijuSky } from './kaiju-sky.js';
import { poseJumpFlip } from '../../input/jump-flip.js';
import { releaseCharacterArtIn } from '../../characters/models/character-assets.js';
import { applyEnvironmentLighting } from '../../world/environment/environment-lighting.js';
import { createCameraFade } from '../../ui/camera-fade.js';
import { constrainCamera, cameraCollisionRadius } from '../../combat/battle-targeting.js';
import { createCommandoSquad } from '../../combat/commando-squad.js';
import { animateCharacterFace } from '../../characters/models/character-face.js';
import { buildHatchling, animateHatchling } from './kaiju-hatchlings.js';
import { buildKaijuLandmark, animateKaijuLandmark } from './kaiju-landmarks.js';
import { collectKaijuScenery, solidKaijuScenery } from './kaiju-scenery.js';
import { createKaijuEffectPool } from './kaiju-effect-pool.js';
import { createMinionFeedback } from './kaiju-minion-feedback.js';
import { passiveRecoveryState } from '../../characters/runtime/hero-recovery.js';
import { passiveRecoveryVisual } from '../../ui/recovery-feedback.js';
import { readBattlePreferences } from '../../ui/battle-preferences.js';
import { hasGuardSaber } from '../../characters/runtime/hero-guard.js';
import { poseSaber } from '../../combat/saber-combat.js';
import { createHeroAbilityVisuals } from '../../characters/effects/hero-ability-visuals.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { poseCharacterDefeat } from '../../characters/animation/character-defeat-motion.js';
import { characterAbilityGesture } from '../../characters/animation/character-presentation.js';
import { animateLocomotion } from '../../combat/frontlines-motion.js';
import { finishCombatMotion, resetCombatMotion } from '../../combat/combat-motion.js';
import { buildQueenGuard, animateQueenGuard } from './kaiju-queen-world.js';
import { buildInteractionProp, updateInteractionProp } from './kaiju-interaction-props.js';
import { drawKaijuAttack } from './kaiju-attack-effects.js';
import { setVizslaWeapon } from '../../characters/runtime/vizsla-weapons.js';
import { buildExpansionArena, buildExpansionProp } from './kaiju-expansion-world.js';
import {
  defaultKaijuView,
  defaultKaijuPitch,
  kaijuCameraPose,
  kaijuLookDelta,
  blendKaijuView,
} from './kaiju-camera.js';
import { currentHero } from './kaiju-simulation.js';
import { installKaijuCutaway } from './kaiju-cutaway.js';
import { createKaijuSetpieces } from './kaiju-setpieces.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
import { buildKaiju, animateKaiju } from './kaiju-models.js';
import { createActor, animateActor } from '../../characters/models/shared-character-actors.js';
import { updateCharacterSkin } from '../../characters/models/character-skin.js';
import {
  currentPhase,
  weakPoint,
  vulnerable,
  targetReady,
  stationReady,
  nextKaijuObjective,
  kaijuTargetColor,
} from './kaiju-simulation.js';
import {
  poseCharacterDance,
  clearCharacterDance,
} from '../../characters/animation/character-dances.js';

const surface = (color, opacity = 0.3) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
function rod(parent, mat, a, b, r = 0.1) {
  const va = new THREE.Vector3(...a),
    vb = new THREE.Vector3(...b),
    delta = vb.clone().sub(va);
  const m = mesh(new THREE.CylinderGeometry(r, r, delta.length(), 8), mat, parent);
  m.position.copy(va.add(vb).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  return m;
}
function dispose(root) {
  releaseCharacterArtIn(root);
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set();
  root.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
      materials.add(m);
      for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
  root.removeFromParent();
}
function buildArena(beast, scene) {
  const group = new THREE.Group();
  scene.add(group);
  const stone = material(beast.ground),
    dark = material(new THREE.Color(beast.ground).multiplyScalar(0.65)),
    light = material(new THREE.Color(beast.ground).lerp(new THREE.Color('#e9d3ad'), 0.25));
  const steel = material('#46545e', { metalness: 0.65, roughness: 0.6 }),
    glow = material(beast.accent, { emissive: beast.accent, emissiveIntensity: 1.2 });
  const r = beast.radius;
  if (beast.id === 'sarlacc') {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, r + 1, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 7, 8.5, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const floor = mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 64 }),
      stone,
      group,
      0,
      -1.1,
      0
    );
    floor.rotation.x = -Math.PI / 2;
  } else {
    const { kind } = landscape(beast);
    const style =
      ['works', 'hangar'].includes(kind) || beast.biome === 'arena'
        ? 'deck'
        : ['mist', 'canopy'].includes(kind)
          ? 'moss'
          : kind === 'basin'
            ? 'gravel'
            : 'rock';
    const base = groundLight(
      surfaceFinish(stone.clone(), kind === 'glacier' ? 'snow' : style, r / 5, r / 5),
      kind
    );
    mesh(new THREE.CylinderGeometry(r + 1, r + 2, 1, 80), base, group, 0, -0.6, 0);
  }
  const ring = mesh(new THREE.TorusGeometry(r, 0.2, 6, 100), glow, group, 0, 0.02, 0);
  ring.rotation.x = Math.PI / 2;
  const rubble = (x, z, size = 2) => {
    const rock = mesh(new THREE.DodecahedronGeometry(size, 0), dark, group, x, size * 0.35, z);
    rock.scale.set(1.4, 0.7, 1);
    rock.rotation.set(x, z, x * 0.4);
  };
  // Decorative solids stay beyond the lit combat boundary. The inner routes remain readable.
  if (buildExpansionArena(beast, group)) {
    // Expansion scenery has its own architecture; shared floor, cutaway and cleanup still apply.
  } else if (beast.biome === 'prison') {
    for (let z = -r; z < r; z += 6)
      for (let x = -r; x < r; x += 6)
        if (Math.hypot(x + 3, z + 3) < r - 1) {
          box(
            group,
            (Math.round(z / 6) + Math.round(x / 6)) % 2 ? steel : dark,
            [5.85, 0.13, 5.85],
            [x + 3, 0, z + 3]
          );
        }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = side * (r + 4),
          z = -30 + i * 22;
        box(group, steel, [5, 25 + i * 4, 6], [x, 12 + i * 2, z]);
        box(group, glow, [0.15, 18, 0.15], [x - side * 2.6, 12, z + 3.1]);
        rod(group, steel, [x, 25, z], [side * 8, 9, -7], 0.32);
        box(group, steel, [10, 1.5, 5], [side * (r + 5), -1, z]);
      }
      box(group, steel, [4, 1, 120], [side * (r + 14), -8, -20]);
    }
    for (let i = 0; i < 12; i++) {
      const cloud = mesh(
        new THREE.SphereGeometry(1, 12, 8),
        surface('#ccdae4', 0.25),
        group,
        Math.sin(i * 2.4) * 70,
        -20 - (i % 3) * 5,
        Math.cos(i * 2.4) * 80
      );
      cloud.scale.set(25, 4, 12);
    }
  } else if (beast.biome === 'palace') {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        x = Math.sin(a) * (r + 4),
        z = Math.cos(a) * (r + 4);
      box(group, stone, [8, 15, 6], [x, 7, z]);
      const cap = mesh(new THREE.CylinderGeometry(4, 4.5, 1.2, 8), light, group, x, 15, z);
      cap.rotation.y = a;
      for (let j = 0; j < 6; j++)
        rod(
          group,
          steel,
          [x + (j - 2.5) * 0.6, 0, z - 3.1],
          [x + (j - 2.5) * 0.6, 7, z - 3.1],
          0.08
        );
    }
    box(group, dark, [14, 16, 2], [0, 8, -r - 2]);
    for (let i = 0; i < 11; i++)
      rod(group, steel, [-6 + i * 1.2, 1, -r], [-6 + i * 1.2, 14, -r], 0.19);
    for (let i = 0; i < 24; i++)
      rubble(Math.sin(i * 2.4) * (r + 0.5), Math.cos(i * 2.4) * (r + 0.5), 1);
  } else if (['desert', 'dunes'].includes(beast.biome)) {
    for (let i = 0; i < 25; i++) {
      const a = i * 2.39996,
        d = r + 15 + (i % 4) * 10;
      const dune = mesh(
        new THREE.SphereGeometry(1, 14, 8),
        i % 2 ? stone : light,
        group,
        Math.sin(a) * d,
        -2,
        Math.cos(a) * d
      );
      dune.scale.set(15, 5 + (i % 5), 13);
    }
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        x = Math.sin(a) * (r + 3),
        z = Math.cos(a) * (r + 3);
      box(group, steel, [6, 3, 9], [x, 1, z]).rotation.y = a;
      for (let j = 0; j < 4; j++)
        rod(group, light, [x, 0.2, z - 3 + j * 2], [x + 5, 0.2, z - 3 + j * 2], 0.18);
    }
    if (beast.biome === 'dunes')
      for (const side of [-1, 1]) {
        box(group, steel, [5, 0.6, 16], [side * 24, 3, -25]);
        for (let i = 0; i < 3; i++)
          rod(group, steel, [side * 24, 0, -30 + i * 5], [side * 24, 3, -30 + i * 5], 0.16);
      }
  } else if (beast.biome === 'ice') {
    const ice = material('#a0d9ed', { metalness: 0.1, roughness: 0.25 });
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2,
        x = Math.sin(a) * (r + 4),
        z = Math.cos(a) * (r + 4);
      const pillar = mesh(
        new THREE.ConeGeometry(3 + (i % 3), 15 + (i % 7), 5),
        i % 2 ? ice : light,
        group,
        x,
        6,
        z
      );
      pillar.rotation.z = Math.sin(i) * 0.25;
      if (i % 3 === 0) rod(group, ice, [x, 12, z], [x * 0.8, 16, z * 0.8], 0.8);
    }
    for (let i = 0; i < 14; i++) {
      const crack = new THREE.Shape();
      crack.moveTo(-0.06, 0);
      crack.lineTo(0.08, 0);
      crack.lineTo(3, 12);
      crack.lineTo(2.7, 12);
      const m = mesh(
        new THREE.ShapeGeometry(crack),
        surface('#386c84', 0.6),
        group,
        Math.sin(i * 2.4) * 20,
        0.02,
        Math.cos(i * 2.4) * 20
      );
      m.rotation.set(-Math.PI / 2, 0, i);
    }
  } else if (beast.biome === 'excavation') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2,
        x = Math.sin(a) * (r + 2),
        z = Math.cos(a) * (r + 2);
      box(group, steel, [5, 7, 5], [x, 3.5, z]);
      rod(group, steel, [x, 7, z], [x * 0.7, 14, z * 0.7], 0.5);
      mesh(new THREE.SphereGeometry(0.6, 8, 8), glow, group, x * 0.7, 14, z * 0.7);
      for (let j = 0; j < 3; j++) box(group, glow, [0.15, 3, 0.1], [x - 1 + j, 4, z + 2.6]);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      box(
        group,
        dark,
        [15, 2, 4],
        [Math.sin(a) * (r + 10), -1, Math.cos(a) * (r + 10)]
      ).rotation.y = a;
    }
  } else if (beast.biome === 'fungal' || beast.biome === 'jungle') {
    const plant = material('#344d3b'),
      cap = material('#b89a68'),
      pink = material('#9e767d', { emissive: '#4f244f', emissiveIntensity: 0.2 });
    for (let i = 0; i < 28; i++) {
      const a = i * 2.39996,
        d = r + 5 + (i % 4) * 4,
        x = Math.sin(a) * d,
        z = Math.cos(a) * d,
        h = 8 + (i % 7);
      if (beast.biome === 'fungal') {
        rod(group, cap, [x, 0, z], [x + Math.sin(i), h, z], 0.8);
        const mushroom = mesh(
          new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
          i % 3 ? pink : light,
          group,
          x,
          h,
          z
        );
        mushroom.scale.set(5, 2, 5);
        rod(group, glow, [x - 0.3, 0, z], [x - 0.3, h - 2, z], 0.08);
      } else {
        rod(group, plant, [x, 0, z], [x + 1, h + 8, z], 1.1);
        mesh(new THREE.IcosahedronGeometry(7, 1), plant, group, x, h + 8, z);
        rod(group, plant, [x, 0, z], [x - 4, 0.1, z + 5], 0.6);
      }
    }
    if (beast.biome === 'fungal') {
      const water = mesh(
        new THREE.CircleGeometry(r - 1, 64),
        surface('#7badb3', 0.13),
        group,
        0,
        0.025,
        0
      );
      water.rotation.x = -Math.PI / 2;
    } else
      for (const side of [-1, 1]) {
        const wreck = new THREE.Group();
        group.add(wreck);
        wreck.position.set(side * (r + 1), 1, 8);
        wreck.rotation.z = side * 0.2;
        box(wreck, steel, [6, 3, 12], [0, 0, 0]);
        box(wreck, glow, [4, 0.1, 0.1], [0, 1.6, 3]);
      }
  } else if (beast.biome === 'arena') {
    for (let tier = 0; tier < 4; tier++) {
      const stand = mesh(
        new THREE.CylinderGeometry(r + 9 + tier * 5, r + 9 + tier * 5, 3, 64, 1, true),
        tier % 2 ? stone : light,
        group,
        0,
        tier * 3,
        0
      );
      stand.material.side = THREE.DoubleSide;
      const ledge = mesh(
        new THREE.TorusGeometry(r + 9 + tier * 5, 0.8, 4, 64),
        dark,
        group,
        0,
        tier * 3 + 1.5,
        0
      );
      ledge.rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      box(group, light, [2, 11, 3], [Math.sin(a) * (r + 9), 5, Math.cos(a) * (r + 9)]).rotation.y =
        a;
    }
  } else {
    for (let i = 0; i < 30; i++) {
      const a = i * 2.39996,
        d = r + 7,
        x = Math.sin(a) * d,
        z = Math.cos(a) * d;
      const rib = mesh(
        new THREE.TorusGeometry(7 + (i % 4), 0.9, 8, 18, Math.PI),
        i % 2 ? stone : dark,
        group,
        x,
        3,
        z
      );
      rib.rotation.y = -a;
      rib.scale.y = 1.6;
      rubble(x, z, 4);
    }
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4;
      const vein = rod(
        group,
        material('#766c88', { emissive: '#40334a', emissiveIntensity: 0.3 }),
        [Math.sin(a) * 12, 0.05, Math.cos(a) * 12],
        [Math.sin(a) * 35, 0.05, Math.cos(a) * 35],
        0.22
      );
      vein.castShadow = false;
    }
  }
  // A lit starting pad provides a scale reference and a quiet briefing space.
  const pad = mesh(new THREE.RingGeometry(2.2, 2.35, 48), glow, group, 0, 0.06, 22);
  pad.rotation.x = -Math.PI / 2;
  const landmark = buildKaijuLandmark(beast, group);
  group.userData.landmark = landmark;
  group.userData.kaijuObstacles = collectKaijuScenery([group], beast.radius - 1);
  consolidateRig(group);
  return group;
}
function buildProp(state, target, parent) {
  const group = new THREE.Group();
  parent.add(group);
  group.position.set(target.x, target.attached ? target.y - 1 : 0, target.z);
  const station = buildInteractionProp(state, target, group);
  const steel = station ? null : material('#515e68', { metalness: 0.5 }),
    glow = station ? null : material('#60dafa', { emissive: '#2899bf', emissiveIntensity: 1.2 }),
    stone = station ? null : material(state.beast.ground),
    flesh = station ? null : material('#90726a');
  const m = currentPhase(state).mechanic;
  if (station) {
    // Full-scale service apparatus shares the existing safe interaction point.
  } else if (buildExpansionProp(state, target, group, { steel, glow, stone, rod, surface })) {
    // The shared marker and target lifecycle are attached below.
  } else if (['sarlacc', 'exogorth', 'acklay', 'summa'].includes(state.beast.id) && m === 'shoot') {
    const organic = material(state.beast.color);
    for (let i = 0; i < 4; i++) {
      const sac = mesh(
        new THREE.SphereGeometry(0.65, 12, 8),
        i === 0 ? glow : flesh,
        group,
        Math.sin(i * 2) * 0.55,
        1.1 + i * 0.22,
        Math.cos(i * 2) * 0.55
      );
      sac.scale.y = 1.4;
    }
    rod(group, organic, [-2, 0, -1], [0, 1.5, 0], 0.4);
    rod(group, organic, [0, 1.5, 0], [2, 0.1, 1], 0.3);
    if (state.beast.id === 'sarlacc')
      rod(group, organic, [0, 0.25, 0], [-target.x * 0.65, 0.1, (-7 - target.z) * 0.65], 0.4);
    if (state.beast.id === 'exogorth')
      for (const side of [-1, 1]) {
        const wing = mesh(new THREE.ConeGeometry(1.5, 0.1, 3), organic, group, side * 1.5, 2, 0);
        wing.rotation.z = side * 0.2;
      }
  } else if (target.attached && m !== 'cut') {
    mesh(
      new THREE.SphereGeometry(0.65, 12, 8),
      state.beast.id === 'reek' ? steel : flesh,
      group,
      0,
      1,
      0
    );
    mesh(new THREE.TorusGeometry(0.8, 0.15, 8, 20), glow, group, 0, 1, 0);
  } else if (state.beast.id === 'gorog' && m === 'shoot') {
    box(group, steel, [3.4, 2.6, 2], [0, 1.3, 0]);
    const hub = mesh(new THREE.TorusGeometry(1, 0.25, 8, 20), glow, group, 0, 2, 1.1);
    hub.rotation.z = Math.PI / 4;
    rod(group, steel, [0, 2, -1], [-target.x * 0.5, 5, -10], 0.18);
  } else if (state.beast.id === 'krayt' && m === 'shoot') {
    mesh(new THREE.CylinderGeometry(0.7, 1.3, 1, 12), steel, group, 0, 0.5, 0);
    rod(group, steel, [0, 0, 0], [0, 4.5, 0], 0.24);
    for (let i = 0; i < 3; i++)
      mesh(new THREE.TorusGeometry(0.65, 0.1, 6, 16), glow, group, 0, 2 + i * 0.6, 0).rotation.x =
        Math.PI / 2;
  } else if (m === 'cut') {
    const organic = [
      'sarlacc',
      'exogorth',
      'krayt',
      'nexu',
      'acklay',
      'zillo',
      'rathtar',
      'summa',
      'mythosaur',
    ].includes(state.beast.id);
    rod(group, organic ? flesh : steel, [-1.8, 0.2, 0], [1.8, 1.2, 0], 0.45);
    mesh(new THREE.TorusGeometry(0.7, 0.12, 6, 16), glow, group, 0, 1.2, 0);
    if (!organic)
      for (let i = -2; i <= 2; i++)
        mesh(new THREE.TorusGeometry(0.5, 0.16, 6, 12), steel, group, i * 0.65, 0.5, 0).rotation.y =
          ((i % 2) * Math.PI) / 2;
  } else if (m === 'lure' || m === 'conductor') {
    if (state.beast.id === 'wampa' || state.beast.id === 'acklay') {
      const disc = mesh(
        new THREE.CircleGeometry(3.3, 24),
        surface(state.beast.accent, 0.48),
        group,
        0,
        0.07,
        0
      );
      disc.rotation.x = -Math.PI / 2;
      for (let i = 0; i < 4; i++)
        rod(
          group,
          glow,
          [Math.sin(i * 2) * 2, 0.1, Math.cos(i * 2) * 2],
          [Math.sin(i * 2 + 1) * 3, 0.1, Math.cos(i * 2 + 1) * 3],
          0.06
        );
    } else {
      mesh(
        new THREE.CylinderGeometry(1.2, 1.5, 7, 8),
        m === 'conductor' ? steel : stone,
        group,
        0,
        3.5,
        0
      );
      for (let i = 0; i < 3; i++) box(group, glow, [0.16, 2, 0.16], [i - 1, 4 + i * 0.5, 1.3]);
    }
  } else if (m === 'icicle') {
    const ice = mesh(new THREE.ConeGeometry(1, 5, 6), material('#b3e3f3'), group, 0, 10, 0);
    ice.rotation.z = Math.PI;
    rod(group, stone, [0, 13, 0], [target.x > 0 ? 12 : -12, 17, -10], 0.4);
  } else if (m === 'mine' || m === 'detonate') {
    mesh(
      new THREE.CylinderGeometry(m === 'mine' ? 1.2 : 0.85, 1, m === 'mine' ? 0.5 : 2.7, 12),
      steel,
      group,
      0,
      m === 'mine' ? 0.3 : 1.35,
      0
    );
    box(group, glow, [0.8, 0.12, 0.8], [0, 1.4, 0]);
  } else if (m === 'parry') {
    // Timed parries happen at the creature, never at an unrelated floor marker.
  } else {
    box(group, steel, [1.8, 1.6, 1.4], [0, 0.8, 0]);
    box(group, glow, [1.3, 0.1, 0.8], [0, 1.65, 0]);
    rod(group, steel, [0, 1.6, 0], [0, 3.6, 0], 0.12);
    mesh(new THREE.SphereGeometry(0.35, 8, 8), glow, group, 0, 3.8, 0);
    if (state.beast.id === 'rancor' && m === 'shoot') {
      for (let i = 0; i < 6; i++)
        rod(group, steel, [-1.5 + i * 0.6, 0, -1], [-1.5 + i * 0.6, 4, -1], 0.07);
    }
  }
  const diamond = mesh(
    new THREE.OctahedronGeometry(0.55),
    new THREE.MeshBasicMaterial({ color: '#60dfff', depthTest: false }),
    group,
    0,
    target.y + 2,
    0
  );
  diamond.renderOrder = 20;
  const halo = mesh(
    new THREE.RingGeometry(1.7, 1.85, 32),
    surface('#68dfff', 0.7),
    group,
    0,
    0.08,
    0
  );
  halo.rotation.x = -Math.PI / 2;
  const locked = new THREE.Group();
  locked.name = 'locked-objective-cross';
  group.add(locked);
  for (const angle of [-Math.PI / 4, Math.PI / 4]) {
    const bar = box(
      locked,
      new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false }),
      [0.12, 1.1, 0.08],
      [0, 0, 0]
    );
    bar.rotation.z = angle;
    bar.renderOrder = 22;
  }
  return { group, diamond, halo, locked };
}
export function createKaijuWorld(canvas, state) {
  const sniperScope = createSniperScope();

  let cameraPreferences = readBattlePreferences();
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cinema = cinematicRenderer(renderer, 0.86);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(state.beast.sky);
  const sky = createKaijuSky(scene, state.beast);
  const profile = landscape(state.beast);
  scene.fog = new THREE.Fog(profile.haze, 49, 165);
  scene.add(new THREE.HemisphereLight('#e6efff', '#4f4238', 2.4));
  const sun = new THREE.DirectionalLight('#ffe3b9', 3.4);
  sun.position.copy(profile.sun).multiplyScalar(55);
  sun.position.y = 35;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, far: 150 });
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.045;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun);
  const fill = new THREE.DirectionalLight(state.beast.accent, 1.5);
  fill.position.set(20, 20, -20);
  scene.add(fill);
  applyEnvironmentLighting(scene, renderer, state.beast);
  const arena = buildArena(state.beast, scene);
  finishScenery(arena, profile.climate === 'hive' ? 'hive' : profile.kind);
  const rig = buildKaiju(state.beast, scene);
  const setpieces = createKaijuSetpieces(scene, state);
  const actors = {
    saber: createActor(state.config.saber, scene),
    blaster: createActor(state.config.blaster, scene),
  };
  const cameraFades = { saber: createCameraFade(), blaster: createCameraFade() };
  const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 350),
    raycaster = new THREE.Raycaster();
  const cutaway = installKaijuCutaway(arena, camera, state.player);
  const props = new THREE.Group(),
    hazards = new THREE.Group(),
    effects = new THREE.Group();
  effects.name = 'kaiju-effects';
  scene.add(props, hazards, effects);
  const attackPool = createKaijuEffectPool(hazards);
  let sceneryClock = 0,
    sceneryPhase = -1,
    sceneryMeshes = [];
  const signatureVisuals = createHeroAbilityVisuals(scene);
  let handoff = null;
  let phase = -1,
    propMeshes = [],
    zoom = 1,
    viewMode = defaultKaijuView(state.beast),
    viewYaw = 0,
    viewPitch = defaultKaijuPitch(state.beast, defaultKaijuView(state.beast)),
    shake = 0,
    dancing = false,
    celebrationTime = 0,
    endingEffectAge = 0,
    lastX = state.player.x,
    lastZ = state.player.z;
  const targetMesh = mesh(new THREE.OctahedronGeometry(1.7), surface('#7ee9ff', 0.5), scene);
  targetMesh.material.depthTest = false;
  targetMesh.renderOrder = 30;
  const finaleBeacon = new THREE.Group();
  const finaleRing = mesh(
    new THREE.TorusGeometry(3, 0.09, 6, 48),
    surface('#69dfff', 0.7),
    finaleBeacon
  );
  finaleRing.rotation.x = Math.PI / 2;
  const finaleDiamond = mesh(
    new THREE.OctahedronGeometry(0.5),
    new THREE.MeshBasicMaterial({ color: '#69dfff', depthTest: false }),
    finaleBeacon,
    0,
    4,
    0
  );
  finaleDiamond.renderOrder = 30;
  scene.add(finaleBeacon);
  finaleBeacon.visible = false;

  const weakHalo = mesh(
    new THREE.TorusGeometry(2.5, 0.09, 6, 32),
    new THREE.MeshBasicMaterial({ color: '#a2ecff', depthTest: false }),
    scene
  );
  weakHalo.renderOrder = 30;
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  const spherePoint = new THREE.Vector3();
  function aim(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((clientY - rect.top) / rect.height) * 2
      ),
      camera
    );
    const candidates = [
      ...state.targets.filter((t) => !t.done),
      ...state.minions.filter((m) => m.warning <= 0),
      ...(vulnerable(state) ? [weakPoint(state)] : []),
    ];
    let hit = null,
      best = Infinity;
    for (const t of candidates) {
      if (
        (t.x - state.player.x) * -Math.sin(viewYaw) + (t.z - state.player.z) * -Math.cos(viewYaw) <
        -0.5
      )
        continue;
      if (
        raycaster.ray.intersectSphere(
          new THREE.Sphere(new THREE.Vector3(t.x, t.y, t.z), t.radius + 0.65),
          spherePoint
        )
      ) {
        const d = raycaster.ray.origin.distanceToSquared(spherePoint);
        if (d < best) {
          best = d;
          hit = t;
        }
      }
    }
    // Authored counters retain their aiming priority. Otherwise a visible body surface
    // catches the cosmetic bolt instead of letting it pass through the creature.
    if (!hit) {
      const contact = raycaster.intersectObject(rig.root, true).find((h) => {
        for (let object = h.object; object; object = object.parent) {
          if (!object.visible) return false;
          if (object === rig.root) return true;
        }
        return false;
      });
      if (contact) {
        best = contact.distance * contact.distance;
        hit = { id: 'armour', x: contact.point.x, y: contact.point.y, z: contact.point.z };
      }
    }
    const obstacle = raycaster.intersectObjects(sceneryMeshes, false).find((contact) => {
      if (!solidKaijuScenery(contact.object)) return false;
      if (
        (contact.point.x - state.player.x) * -Math.sin(viewYaw) +
          (contact.point.z - state.player.z) * -Math.cos(viewYaw) <
        0.2
      )
        return false;
      for (let object = contact.object; object; object = object.parent)
        if (object.userData.kaijuTarget === hit?.id) return false;
      return contact.distance * contact.distance < best - 0.01;
    });
    if (obstacle)
      hit = { id: 'cover', x: obstacle.point.x, y: obstacle.point.y, z: obstacle.point.z };
    return {
      target: hit?.id,
      angle: Math.atan2(raycaster.ray.direction.x, raycaster.ray.direction.z),
      point: hit ? { x: hit.x, y: hit.y, z: hit.z } : raycaster.ray.at(80, new THREE.Vector3()),
    };
  }
  const clearDynamic = (group) => {
    for (const child of [...group.children]) dispose(child);
  };
  const broodRigs = new Map();
  const deltaSquad = createCommandoSquad(scene, {
    player: () => actors.blaster,
    yaw: () => state.player.yaw + Math.PI,
    active: () =>
      state.config[currentPhase(state).role] === 'commandos' && state.status === 'playing',
    safe: () => true,
    fire: () => {},
    dispose: (actor) => {
      actor.root.removeFromParent();
      dispose(actor.root);
    },
  });
  deltaSquad.reset(Object.values(state.config).includes('commandos'));
  const lightningStream = createLightningStream(scene);
  function update(dt, speech) {
    const p = state.player;
    lightningStream.update(
      hasContinuousPrimary(currentHero(state)) &&
        p.channel &&
        state.status === 'playing' &&
        !state.holdingF &&
        state.transition <= 0,
      { x: p.x, y: p.y + 1.3, z: p.z },
      p.lightningTo || { x: p.x, y: p.y + 1.3, z: p.z + 20 },
      state.time,
      heroes[currentHero(state)].color
    );
    animateKaijuLandmark(arena.userData.landmark, state.time);
    const visibleMinions = ['playing', 'paused'].includes(state.status) ? state.minions : [];
    for (const [id, mini] of broodRigs)
      if (
        !state.minions.some((m) => m.id === id) ||
        state.status === 'won' ||
        state.status === 'lost'
      ) {
        dispose(mini.root);
        dispose(mini.feedback.root);
        broodRigs.delete(id);
      }
    for (const m of visibleMinions) {
      let mini = broodRigs.get(m.id);
      if (!mini) {
        mini =
          state.beast.id === 'geonosian-queen'
            ? buildQueenGuard(scene)
            : buildHatchling(state.beast, scene) || buildKaiju(state.beast, scene);
        if (!mini.queenGuard && !mini.hatchling) mini.root.scale.setScalar(0.14);
        mini.feedback = createMinionFeedback();
        scene.add(mini.feedback.root);
        broodRigs.set(m.id, mini);
      }
      if (mini.queenGuard) animateQueenGuard(mini, state, m);
      else if (mini.hatchling) animateHatchling(mini, state, m, dt);
      else
        animateKaiju(
          mini,
          {
            ...state,
            boss: m,
            phaseHp: m.hp,
            maxPhaseHp: m.maxHp || 50,
            attack: null,
            recovery: 0,
          },
          dt
        );
      mini.root.visible = state.status === 'playing' || state.status === 'paused';
      mini.root.position.y = m.warning > 0 ? -Math.max(0, m.warning - 0.5) : 0;
      mini.root.rotation.y = Math.atan2(state.player.x - m.x, state.player.z - m.z);
      mini.body.rotation.x = m.windup > 0 ? -0.25 : 0;
      mini.feedback.update(
        m,
        state.player,
        camera,
        state.status === 'playing' ? dt : 0,
        mini.queenGuard ? 3.2 : mini.healthHeight || state.beast.height * 0.14 + 0.5
      );
    }
    endingEffectAge = ['won', 'lost'].includes(state.status) ? endingEffectAge + dt : 0;
    if (phase !== state.phase) {
      const target = {
        yaw: Math.atan2(state.player.x - state.boss.x, state.player.z - state.boss.z),
        pitch:
          state.beast.id === 'geonosian-queen' && viewMode === 'grounded'
            ? state.phase === 1
              ? -0.08
              : -0.25
            : defaultKaijuPitch(state.beast, viewMode),
      };
      if (phase < 0) {
        viewYaw = target.yaw;
        viewPitch = target.pitch;
      } else if (!cameraPreferences.reduceMotion)
        handoff = { from: { yaw: viewYaw, pitch: viewPitch }, to: target, elapsed: 0 };
      phase = state.phase;
      clearDynamic(props);
      propMeshes = state.targets.map((t) => {
        const p = buildProp(state, t, props);
        p.group.userData.kaijuTarget = t.id;
        return p;
      });
    }
    if (handoff && state.status === 'playing') {
      handoff.elapsed += dt;
      const view = blendKaijuView(handoff.from, handoff.to, handoff.elapsed / 0.9);
      viewYaw = view.yaw;
      viewPitch = view.pitch;
      if (handoff.elapsed >= 0.9) handoff = null;
    }
    const activeHero = currentHero(state),
      health = state.team[currentPhase(state).role];
    const regeneration = passiveRecoveryState(activeHero, health.hp, 180, health.quiet);
    const activeSignature =
      state.abilityVisual && state.abilityVisual.elapsed < state.abilityVisual.duration
        ? state.abilityVisual
        : passiveRecoveryVisual(
            activeHero,
            state.player,
            state.time,
            regeneration.active && state.status === 'playing'
          );
    signatureVisuals.update(activeSignature);
    cutaway();
    animateKaiju(rig, state, dt);
    rig.root.visible = !(
      state.beast.id === 'nexu' &&
      state.attack?.name === 'decoys' &&
      state.attack.age < 1.7 * state.difficulty.tempo
    );
    scene.fog.near = state.attack?.name === 'blizzard' ? 30 : 75;
    scene.fog.far = state.attack?.name === 'blizzard' ? 90 : 210;
    setpieces.update(dt);
    const role = currentPhase(state).role,
      player = actors[role],
      companion = actors[role === 'saber' ? 'blaster' : 'saber'];
    player.root.position.set(state.player.x, state.player.y, state.player.z);
    player.root.rotation.set(
      0,
      state.status === 'briefing' || state.transition > 0
        ? Math.atan2(state.player.x - state.boss.x, state.player.z - state.boss.z)
        : state.player.yaw + Math.PI,
      0
    );
    player.defending =
      player.kind === 'grievous' && state.heroAbility?.hero === 'grievous' && !state.holdingF;
    player.spinning =
      player.kind === 'sidious' &&
      state.heroAbility?.hero === 'sidious' &&
      state.heroAbility.elapsed < 1 &&
      !state.holdingF;
    const moved = Math.hypot(state.player.x - lastX, state.player.z - lastZ) / Math.max(dt, 0.001);
    lastX = state.player.x;
    lastZ = state.player.z;
    for (const actor of Object.values(actors)) {
      actor.chokeUntil = 0;
      if (actor !== player) {
        actor.defending = false;
        actor.spinning = false;
        actor.flipElapsed = null;
        if (actor.flipPivot) poseJumpFlip(actor.flipPivot, null);
      }
      actor.jetting =
        actor === player &&
        ((actor.kind === 'bokatan' && state.player.y > 0) ||
          (['jango', 'sabine'].includes(actor.kind) && state.player.jetting));
      if (actor.kind === 'vizsla') setVizslaWeapon(actor, state.player.blasterMode);
      if (hasGuardSaber(actor.kind) && actor.weapon)
        actor.weapon.visible = actor === player && (player.spinning || state.player.guarding);
    }
    const grip = state.effects.find((e) => e.type === 'choke' && e.phase === state.phase);
    if (currentHero(state) === 'vader' && grip && state.status === 'playing')
      player.chokeUntil = state.time + grip.life;
    const cooldown = state.team[role].cooldown;
    if (cooldown > (player.lastAbilityCooldown || 0) + 0.1 && !state.holdingF)
      characterAbilityGesture(player, state.time, 1.1);
    player.lastAbilityCooldown = cooldown;
    const primaryDuration =
      state.player.primaryDuration ||
      (player.kind === 'vizsla' && state.player.blasterMode
        ? 0.23
        : heroes[player.kind].swing || 0.35);
    player.combo = (state.player.saberChain || 0) % 3;
    const primaryPose = Math.min(1, state.player.shot / primaryDuration);
    player.artJump = state.player.jumps;
    player.artAirborne = state.player.y > 0;
    player.artChain = player.combo + 1;
    player.artHeavy = false;
    player.wreckingPhase =
      state.heroAbility?.hero === 'wrecker' ? state.heroAbility.elapsed / 0.65 : null;
    player.hunterKnifePhase =
      state.heroAbility?.hero === 'hunter' ? Math.min(1, state.heroAbility.elapsed / 0.55) : null;
    animateActor(player, state.time, Math.min(1, moved / 7), primaryPose, state.player.guarding);
    if (hasGuardSaber(player.kind)) poseSaber(player, 0, null, state.player.guarding);
    poseLightningChannel(
      player,
      state.player.channel && state.status === 'playing' && !state.holdingF
    );
    player.presentationControls = {
      ...player.presentationControls,
      working: state.holdingF,
      interacting: !!state.interaction,
      floorAt: () => 0,
    };
    player.flipElapsed = state.player.flipElapsed ?? null;
    if (player.flipPivot) {
      poseJumpFlip(player.flipPivot, player.flipElapsed, state.player.flipAxis);
    }
    animateLocomotion(player, dt, {
      moving: Math.min(1, moved / 7),
      sprinting: state.player.dodge > 0,
      vertical: state.player.vy,
      grounded: state.player.y === 0,
      landing: player.wasAirborne && state.player.y === 0,
      yaw: player.root.rotation.y,
    });
    if (state.player.dodge > 0)
      player.body.rotation.z += Math.sin((state.player.dodge / 0.35) * Math.PI) * 0.25;
    player.wasAirborne = state.player.y > 0;
    companion.presentationControls = { grounded: true, floorAt: () => 0 };
    companion.artAirborne = false;
    const goal = new THREE.Vector3(state.support.x, 0, state.support.z);
    const before = companion.root.position.clone();
    companion.root.position.lerp(goal, Math.min(1, dt * 2));
    companion.root.rotation.y =
      Math.atan2(
        state.boss.x - companion.root.position.x,
        state.boss.z - companion.root.position.z
      ) + Math.PI;
    const supportDuration = heroes[companion.kind].swing || 0.35;
    if (state.supportHits > (companion.lastSupportHits ?? state.supportHits))
      companion.supportShot = supportDuration;
    else companion.supportShot = Math.max(0, (companion.supportShot || 0) - dt);
    companion.wreckingPhase = null;
    const supportPose = Math.min(1, companion.supportShot / supportDuration);
    animateActor(
      companion,
      state.time + 1,
      Math.min(1, before.distanceTo(companion.root.position) / Math.max(dt, 0.001) / 7),
      supportPose,
      supportPose <= 0
    );
    if (state.transition > 0 || state.status === 'briefing' || state.status === 'won') {
      const kind = state.status === 'won' ? 'victory' : 'arrival';
      celebrationTime += dt;
      dancing = true;
      for (const [r, actor] of Object.entries(actors))
        poseCharacterDance(actor, state.config[r], kind, celebrationTime % 3.5);
    } else if (dancing) {
      Object.values(actors).forEach(clearCharacterDance);
      dancing = false;
      celebrationTime = 0;
    }
    for (const actor of Object.values(actors)) {
      if (dancing) resetCombatMotion(actor);
      else
        finishCombatMotion(actor, state.time, {
          attack: actor === player ? primaryPose : supportPose,
          guard: actor === player ? state.player.guarding : supportPose <= 0,
          working: actor === player && state.holdingF,
        });
      actor.lastSupportHits = state.supportHits;
      if (state.status === 'lost' && actor === player) poseCharacterDefeat(actor, dt);
      animateCharacterFace(actor, state.status === 'paused' ? 0 : dt, speech);
      updateCharacterSkin(actor);
      if (
        actor === player &&
        state.player.aimPoint &&
        (role === 'blaster' || (actor.kind === 'vizsla' && state.player.blasterMode)) &&
        (!heroes[actor.kind].force || actor.kind === 'vizsla') &&
        !state.holdingF &&
        !state.player.guarding &&
        !dancing &&
        state.status === 'playing'
      ) {
        for (const weapon of [actor.weapon, actor.offhand].filter(Boolean)) {
          weapon.updateWorldMatrix(true, false);
          const origin = weapon.getWorldPosition(new THREE.Vector3());
          const target = new THREE.Vector3().copy(state.player.aimPoint);
          if (origin.distanceToSquared(target) > 0.01) {
            const facing = new THREE.Quaternion().setFromRotationMatrix(
              new THREE.Matrix4().lookAt(origin, target, new THREE.Vector3(0, 1, 0))
            );
            weapon.quaternion.copy(
              weapon.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(facing)
            );
          }
        }
      }
    }
    finaleBeacon.visible = !!state.finalObjective && state.status === 'playing';
    if (state.finalObjective) {
      const f = state.finalObjective;
      finaleBeacon.position.set(f.x, 0.15, f.z);
      finaleDiamond.rotation.y = state.time;
      finaleRing.material.emissiveIntensity = 0.7 + Math.sin(state.time * 3) * 0.2;
    }
    const nextObjective = nextKaijuObjective(state);
    propMeshes.forEach((p, i) => {
      const t = state.targets[i];
      p.group.visible =
        (!t.done || p.group.userData.station) &&
        (currentPhase(state).mechanic !== 'parry' || i === state.completed);
      p.group.position.set(t.x, t.attached ? t.y - 1 : 0, t.z);
      // Match the main mode's unobstructed shoulder view: nearby props behind the hero must not fill the lens.
      const focus = new THREE.Vector3(state.player.x, state.player.y + 1.4, state.player.z);
      const cameraLine = focus.clone().sub(camera.position),
        length = cameraLine.lengthSq();
      const part = new THREE.Vector3(t.x, t.y, t.z - (p.group.userData.station ? 1.8 : 0)),
        along = part.clone().sub(camera.position).dot(cameraLine) / Math.max(0.001, length);
      const behindPlayer =
        (t.x - state.player.x) * -Math.sin(viewYaw) + (t.z - state.player.z) * -Math.cos(viewYaw) <
        0;
      if (
        (behindPlayer || Math.hypot(t.x - state.player.x, t.z - state.player.z) < t.radius + 0.5) &&
        along > 0 &&
        along < 1.25 &&
        part.distanceTo(camera.position.clone().addScaledVector(cameraLine, along)) < t.radius + 0.8
      )
        p.group.visible = false;

      updateInteractionProp(p.group, state, t, dt);
      p.diamond.visible = p.halo.visible = !t.done;
      p.diamond.rotation.y = state.time;
      p.diamond.position.y =
        (t.attached ? 3 : p.group.userData.stationTop || t.y + 2) +
        Math.sin(state.time * 2 + i) * 0.15;
      const primary = t.id === nextObjective?.id;
      p.diamond.material.transparent = true;
      p.diamond.material.opacity = primary ? 1 : 0.5;
      p.diamond.scale.setScalar(primary ? 1.25 : 0.8);
      p.locked.visible = !t.done && !(stationReady(state, t) || targetReady(state, t));
      p.locked.position.copy(p.diamond.position);
      p.locked.quaternion.copy(camera.quaternion);
      p.locked.scale.copy(p.diamond.scale);
      p.diamond.material.color.set(kaijuTargetColor(state, t));
      p.halo.material.color.set(kaijuTargetColor(state, t));
      p.halo.material.opacity = primary ? 0.85 : 0.3;
    });
    sceneryClock -= dt;
    if (sceneryClock <= 0 || sceneryPhase !== state.phase) {
      sceneryMeshes = [];
      state.scenery = collectKaijuScenery(
        [arena, ...propMeshes.filter((_, i) => !state.targets[i]?.attached).map((p) => p.group)],
        state.beast.radius - 1,
        sceneryMeshes
      );
      sceneryClock = 0.2;
      sceneryPhase = state.phase;
    }
    const weak = weakPoint(state);
    targetMesh.visible = weakHalo.visible = vulnerable(state);
    targetMesh.position.set(weak.x, weak.y, weak.z);
    targetMesh.rotation.set(state.time * 0.4, state.time, 0);
    weakHalo.position.copy(targetMesh.position);
    weakHalo.quaternion.copy(camera.quaternion);
    attackPool.begin();
    state.hazards.forEach((h) => drawKaijuAttack(state, h, hazards, attackPool.tools));
    attackPool.end();
    clearDynamic(effects);
    for (const m of visibleMinions)
      if (m.warning > 0 || m.windup > 0) {
        const ring = mesh(
          new THREE.RingGeometry(1.5, 1.7, 24),
          surface(m.warning > 0 ? '#ffbf59' : '#ff625c', 0.8),
          effects,
          m.x,
          0.04,
          m.z
        );
        ring.rotation.x = -Math.PI / 2;
      }
    for (const e of state.effects) {
      if (e.type === 'channel-contact') continue;
      if (e.life <= endingEffectAge) continue;
      if (e.type === 'salvo') continue;
      if (e.type === 'deflect') {
        const fraction = 1 - e.life / e.total;
        for (let i = 0; i < 7; i++) {
          const angle = i * 2.399;
          const tip = [
            e.x + Math.cos(angle) * (0.2 + fraction * 1.1),
            e.y + Math.sin(angle) * (0.2 + fraction * 1.1),
            e.z + 0.3 * fraction,
          ];
          rod(effects, surface('#ffd39a', e.life / e.total), [e.x, e.y, e.z], tip, 0.035);
        }
        continue;
      }
      if (e.type === 'choke') {
        if (e.phase !== state.phase) continue;
        const target = weakPoint(state);
        for (let i = 0; i < 3; i++) {
          const ring = mesh(
            new THREE.TorusGeometry(1.1 + Math.sin(state.time * 12 + i) * 0.15, 0.055, 6, 28),
            surface(e.color, 0.65),
            effects,
            target.x,
            target.y + (i - 1) * 0.45,
            target.z
          );
          ring.rotation.x = Math.PI / 2;
        }
        continue;
      }
      if (e.type === 'fuel' || e.type === 'ice-fall' || e.type === 'stone-fall') {
        const fraction = 1 - e.life / e.total;
        const x = e.x + (e.to.x - e.x) * fraction,
          z = e.z + (e.to.z - e.z) * fraction;
        const y =
          e.y +
          (e.to.y - e.y) * fraction +
          (e.type === 'fuel' ? Math.sin(fraction * Math.PI) * 7 : 0);
        const piece = mesh(
          e.type === 'fuel'
            ? new THREE.SphereGeometry(0.9, 12, 8)
            : e.type === 'stone-fall'
              ? new THREE.DodecahedronGeometry(1.5)
              : new THREE.ConeGeometry(1, 5, 6),
          e.type === 'fuel'
            ? new THREE.MeshBasicMaterial({ color: e.color || '#ffb363' })
            : material(e.type === 'stone-fall' ? state.beast.ground : '#b3e3f3'),
          effects,
          x,
          y,
          z
        );
        if (e.type === 'ice-fall') piece.rotation.z = Math.PI;
        continue;
      }
      if (e.type === 'ability-impact') {
        const f = 1 - e.life / e.total;
        const flash = mesh(
          new THREE.SphereGeometry(Math.max(0.1, (e.radius || 3) * f), 12, 8),
          surface(e.color, (1 - f) * 0.65),
          effects,
          e.x,
          e.y || 0.5,
          e.z
        );
        for (let i = 0; i < 6; i++)
          mesh(
            new THREE.DodecahedronGeometry(0.18),
            surface('#c5a47d', (1 - f) * 0.6),
            effects,
            e.x + Math.sin(i * 2.4) * f * 3,
            (e.y || 0.5) + Math.sin(f * Math.PI) * 2,
            e.z + Math.cos(i * 2.4) * f * 3
          );
        continue;
      }
      if (e.type === 'lightning') {
        const points = [];
        for (let j = 0; j <= 12; j++) {
          const f = j / 12;
          points.push(
            new THREE.Vector3(
              e.x + (e.to.x - e.x) * f + Math.sin(j * 4 + state.time * 50) * 0.25,
              e.y + (e.to.y - e.y) * f + Math.sin(j * 7) * 0.2,
              e.z + (e.to.z - e.z) * f
            )
          );
        }
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(points),
          new THREE.LineBasicMaterial({ color: e.color || '#c6bdff' })
        );
        effects.add(line);
        continue;
      }
      if (e.type === 'ichor') {
        const f = 1 - e.life / e.total;
        const orb = mesh(
          new THREE.SphereGeometry(0.28, 10, 8),
          surface('#72fa99', 0.85),
          effects,
          e.x + (e.to.x - e.x) * f,
          e.y + (e.to.y - e.y) * f,
          e.z + (e.to.z - e.z) * f
        );
        continue;
      }
      if (e.type === 'bolt')
        rod(
          effects,
          new THREE.MeshBasicMaterial({ color: e.color }),
          [e.x, e.y, e.z],
          [e.to.x, e.to.y, e.to.z],
          0.055
        );
      else {
        const m = mesh(
          new THREE.TorusGeometry(
            e.type === 'slash' ? 2.5 : (1 - e.life / e.total) * 3 + 0.2,
            0.08,
            6,
            24,
            e.type === 'slash' ? Math.PI : Math.PI * 2
          ),
          surface(e.color || '#9deaff', e.life / e.total),
          effects,
          e.x,
          e.y + 0.5,
          e.z
        );
        m.rotation.set(-0.5, state.player.yaw, -0.4);
      }
    }
    const pose = kaijuCameraPose(state.player, {
      yaw: viewYaw,
      pitch: viewPitch,
      zoom,
      mode: viewMode,
      short: currentHero(state) === 'yoda',
      scoped:
        currentHero(state) === 'crosshair' && state.player.scoped && state.status === 'playing',
    });
    const cameraFocus = new THREE.Vector3(
      state.player.x,
      state.player.y + (currentHero(state) === 'yoda' ? 1.05 : 1.7),
      state.player.z
    );
    constrainCamera(
      cameraFocus,
      pose.position,
      sceneryMeshes,
      raycaster,
      cameraCollisionRadius(camera)
    );
    const scoped =
      currentHero(state) === 'crosshair' && state.player.scoped && state.status === 'playing';
    sniperScope.update(scoped);
    camera.fov = scoped ? 24 : 62;
    camera.updateProjectionMatrix();
    if (scoped) camera.position.copy(pose.position);
    else camera.position.lerp(pose.position, 1 - Math.exp(-12 * dt));
    shake = cameraPreferences.reduceMotion ? 0 : state.shake * 0.15;
    camera.position.x += Math.sin(state.time * 70) * shake;
    constrainCamera(
      cameraFocus,
      camera.position,
      sceneryMeshes,
      raycaster,
      cameraCollisionRadius(camera)
    );
    camera.lookAt(camera.position.clone().addScaledVector(pose.forward, 30));
    for (const [role, unit] of Object.entries(actors)) cameraFades[role].update(unit, camera, dt);
    if (deltaSquad.members.length) {
      const aim = {
        x: state.player.x + Math.sin(state.player.yaw) * 30,
        y: state.player.y + 1.5,
        z: state.player.z + Math.cos(state.player.yaw) * 30,
      };
      deltaSquad.members.forEach((m, i) => {
        m.hp = state.commandos[i];
        m.down = m.hp <= 0;
        m.flash = state.player.shot > 0 ? 0.15 : 0;
      });
      deltaSquad.update(dt, state.time, aim);
    }
    sky.position.copy(camera.position);
    const scopedActor = actors[role];
    const wasVisible = scopedActor?.root.visible;
    if (scoped && scopedActor) scopedActor.root.visible = false;
    cinema.render(scene, camera, renderer.shadowMap.enabled);
    if (scopedActor) scopedActor.root.visible = wasVisible;
  }
  const initial = kaijuCameraPose(state.player, {
    yaw: viewYaw,
    pitch: viewPitch,
    mode: viewMode,
    short: currentHero(state) === 'yoda',
  });
  camera.position.copy(initial.position);
  camera.lookAt(camera.position.clone().addScaledVector(initial.forward, 30));
  return {
    clearScope() {
      sniperScope.update(false);
    },
    get heading() {
      return viewYaw;
    },
    get viewMode() {
      return viewMode;
    },
    setView(mode) {
      handoff = null;
      viewMode = mode === 'raised' ? 'raised' : 'grounded';
      viewPitch = defaultKaijuPitch(state.beast, viewMode);
    },
    look(dx, dy, controller = false) {
      handoff = null;
      const delta = kaijuLookDelta(
        dx,
        dy,
        controller ? { sensitivity: 1, invertY: false } : cameraPreferences
      );
      viewYaw += delta.yaw;
      viewPitch = THREE.MathUtils.clamp(viewPitch + delta.pitch, -1.35, 0.7);
    },
    camera,
    setCameraPreferences(next) {
      if (next.reduceMotion) handoff = null;
      cameraPreferences = { ...cameraPreferences, ...next };
    },
    setPerformance(enabled) {
      renderer.setPixelRatio(enabled ? 0.7 : Math.min(devicePixelRatio, 1.5));
      renderer.shadowMap.enabled = !enabled;
      renderer.setSize(innerWidth, innerHeight);
    },
    update,
    aim,
    project(point) {
      const position = new THREE.Vector3(point.x, point.y, point.z);
      const behindPlayer =
        (point.x - state.player.x) * -Math.sin(viewYaw) +
          (point.z - state.player.z) * -Math.cos(viewYaw) <
        -0.5;
      const behind =
        behindPlayer ||
        position.clone().sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3())) <=
          0;
      const v = position.project(camera);
      return {
        x: ((v.x + 1) / 2) * innerWidth,
        y: ((1 - v.y) / 2) * innerHeight,
        visible: !behind && v.z < 1 && v.z > -1,
        bearing: Math.atan2(
          (point.x - state.player.x) * Math.cos(viewYaw) -
            (point.z - state.player.z) * Math.sin(viewYaw),
          -(point.x - state.player.x) * Math.sin(viewYaw) -
            (point.z - state.player.z) * Math.cos(viewYaw)
        ),
        behind,
      };
    },
    zoom(delta) {
      zoom = THREE.MathUtils.clamp(zoom + delta, 0.7, 1.4);
    },
    dispose() {
      lightningStream.dispose();
      sniperScope.dispose();
      Object.values(cameraFades).forEach((f) => f.dispose());
      attackPool.dispose();
      deltaSquad.dispose();
      signatureVisuals.dispose();
      removeEventListener('resize', resize);
      dispose(scene);
      cinema.dispose();
      renderer.dispose();
    },
    renderer,
    actors,
    rig,
    scene,
  };
}
