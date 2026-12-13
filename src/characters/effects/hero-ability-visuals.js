import { createEraAbilityVisuals } from './era-ability-visuals.js';
import { createWreckingChargeVisuals } from '../../combat/wrecking-charge-visuals.js';
import { createEngineeringProbeVisuals } from './engineering-probe-visuals.js';
import { createBadBatchVisuals } from './bad-batch-visuals.js';
import { createAbilityShapes } from './hero-ability-shapes.js';
import { buildHero } from '../models/frontlines-models.js';
import { animateActor } from '../models/shared-character-actors.js';
import { THREE, mesh } from '../../world/geometry/frontlines-primitives.js';
import { heroes } from '../definitions/hero-catalog.js';
import { heroAbilitySpecs } from '../definitions/hero-powers.js';
const glow = (color, opacity) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
// Fixed geometry pools: dramatic signatures without allocating a particle system every frame.
export function createHeroAbilityVisuals(scene) {
  const root = new THREE.Group();
  root.name = 'hero-signature';
  scene.add(root);
  root.visible = false;
  const flesh = new THREE.MeshStandardMaterial({
    color: '#996c60',
    roughness: 0.78,
    transparent: true,
    opacity: 0.92,
    emissive: '#352018',
    emissiveIntensity: 0.25,
  });
  const tendrils = Array.from({ length: 12 }, (_, i) => {
    const geometry = new THREE.CylinderGeometry(0.025, 0.075, 1, 6, 12, true);
    geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
    const t = mesh(geometry, flesh, root);
    t.userData.rest = new Float32Array(geometry.attributes.position.array);
    t.name = 'gendai-tendril-' + i;
    t.visible = false;
    return t;
  });
  const energy = glow('#a4cfff', 0.7),
    dustMat = glow('#b9a68c', 0.55),
    coreMat = glow('#fff1cd', 0.75);
  const particles = Array.from({ length: 32 }, () =>
    mesh(new THREE.DodecahedronGeometry(0.12), dustMat, root)
  );
  const rings = Array.from({ length: 3 }, () => {
    const m = mesh(new THREE.TorusGeometry(1, 0.035, 6, 64), energy, root);
    m.rotation.x = Math.PI / 2;
    return m;
  });
  const dome = mesh(
    new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    glow('#8cdbff', 0.18),
    root
  );
  const core = mesh(new THREE.SphereGeometry(0.5, 12, 8), coreMat, root);
  const coordinates = new Float32Array(16 * 6 * 6);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(coordinates, 3));
  const bolts = new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({
      color: '#d5b9ff',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  root.add(bolts);
  const prop = new THREE.Group();
  root.add(prop);
  const rocket = mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.85, 10), glow('#b7c7cf', 1), prop);
  rocket.rotation.x = Math.PI / 2;
  const nose = mesh(new THREE.ConeGeometry(0.14, 0.35, 10), coreMat, prop, 0, 0, -0.55);
  nose.rotation.x = -Math.PI / 2;
  const flame = mesh(new THREE.SphereGeometry(0.25, 8, 6), glow('#ffac46', 0.8), prop, 0, 0, 0.6);
  flame.scale.set(0.6, 0.6, 2);
  prop.name = 'ability-projectile';
  const hat = mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.08, 24), energy, prop);
  hat.name = 'ability-hat';
  const blade = mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.5, 8), energy, prop);
  const grenade = new THREE.Group();
  grenade.name = 'ability-grenade';
  prop.add(grenade);
  mesh(new THREE.SphereGeometry(0.22, 12, 10), glow('#87969b', 1), grenade);
  mesh(new THREE.TorusGeometry(0.225, 0.035, 6, 16), glow('#a6e6ff', 1), grenade).rotation.x =
    Math.PI / 2;
  const pin = mesh(
    new THREE.TorusGeometry(0.09, 0.02, 6, 12),
    glow('#dce7eb', 1),
    grenade,
    0,
    0.27,
    0
  );
  const shotPositions = new Float32Array(18),
    shotGeometry = new THREE.BufferGeometry();
  shotGeometry.setAttribute('position', new THREE.BufferAttribute(shotPositions, 3));
  const shotBeam = new THREE.LineSegments(
    shotGeometry,
    new THREE.LineBasicMaterial({
      color: '#ffdc9b',
      transparent: true,
      opacity: 1,
      depthWrite: false,
      toneMapped: false,
    })
  );
  shotBeam.name = 'precision-shot-tracers';
  root.add(shotBeam);
  const recoveryMaterial = glow('#75ff9e', 0.9);
  recoveryMaterial.toneMapped = false;
  const recoveryBars = [
    new THREE.BoxGeometry(0.08, 0.3, 0.04),
    new THREE.BoxGeometry(0.3, 0.08, 0.04),
  ];
  const recoveryIcons = Array.from({ length: 10 }, (_, i) => {
    const g = new THREE.Group();
    g.name = 'healing-cross';
    root.add(g);
    for (const geometry of recoveryBars) mesh(geometry, recoveryMaterial, g);
    return g;
  });
  root.traverse((m) => {
    m.castShadow = false;
    m.receiveShadow = false;
    m.userData.noCollision = true;
    m.userData.noMoveCollision = true;
  });
  const families = createAbilityShapes(root);
  const eraVisuals = createEraAbilityVisuals(scene);
  const batch = createBadBatchVisuals(scene);
  const engineeringProbe = createEngineeringProbeVisuals(scene);
  const wreckingCharge = createWreckingChargeVisuals(scene);
  let disposed = false,
    decoy = null;
  const replacedMaterials = new Set();
  const hologram = glow('#74dfff', 0.55);
  return {
    update(visual) {
      if (disposed) return;
      const eraActive = eraVisuals.update(visual);
      batch.update(visual);
      engineeringProbe.update(visual);
      wreckingCharge.update(visual);
      root.visible = !!visual && visual.elapsed < visual.duration;
      if (eraActive || ['echo', 'tech', 'wrecker'].includes(visual?.hero)) {
        root.visible = false;
        return;
      }
      if (!root.visible) return;
      families.hide();
      tendrils.forEach((t) => (t.visible = false));
      if (decoy) decoy.root.visible = false;
      if (visual.outcome === 'miss') {
        root.position.set(visual.origin.x, visual.origin.y || 0, visual.origin.z);
        dome.visible = core.visible = bolts.visible = prop.visible = shotBeam.visible = false;
        particles.forEach((p) => (p.visible = false));
        recoveryIcons.forEach((p) => (p.visible = false));
        energy.color.set('#ffbc69');
        energy.opacity = 0.45 * (1 - visual.elapsed / visual.duration);
        rings.forEach((ring, i) => {
          ring.visible = i === 0;
          ring.position.set(0, 0.1, 0);
          ring.scale.setScalar(0.4 + visual.elapsed * 0.5);
        });
        return;
      }
      if (
        visual.targetVisible === false ||
        visual.projectileOwned ||
        (['tambor', 'obiwan'].includes(visual.hero) && visual.protection === false)
      ) {
        root.visible = false;
        return;
      }
      const spec = visual.passive
          ? { kind: 'heal', radius: 1.2 }
          : heroAbilitySpecs[visual.hero] || { kind: 'wave' },
        p = visual.hero === 'plo' ? { ...heroes.plo, color: '#ffe26b' } : heroes[visual.hero];
      const time = visual.elapsed,
        progress = Math.min(1, time / visual.duration),
        fade = Math.min(1, (1 - progress) * 4),
        burst = Math.min(1, time * 5);
      const radius = Math.min(visual.radius || spec.radius || 4, 18),
        kind = spec.kind;
      if (kind === 'ricochet') {
        root.position.set(visual.origin.x, visual.origin.y || 0, visual.origin.z);
        root.rotation.y = 0;
        for (const m of [...particles, ...rings, prop, dome, core, bolts, ...recoveryIcons])
          m.visible = false;
        const points = [
          { x: visual.origin.x, y: (visual.origin.y || 0) + 1.35, z: visual.origin.z },
          ...(visual.shotTargets || []),
        ];
        const age = visual.shotElapsed ?? time;
        let travelled = age * 150,
          previous = points[0];
        shotBeam.visible = false;
        for (const next of points.slice(1)) {
          const length = Math.hypot(next.x - previous.x, next.y - previous.y, next.z - previous.z);
          if (travelled <= length + 5) {
            const head = Math.min(1, travelled / Math.max(0.01, length));
            const tail = Math.max(0, (travelled - 5) / Math.max(0.01, length));
            for (const [i, t] of [tail, head].entries())
              shotPositions.set(
                [
                  previous.x + (next.x - previous.x) * t - visual.origin.x,
                  previous.y + (next.y - previous.y) * t - (visual.origin.y || 0),
                  previous.z + (next.z - previous.z) * t - visual.origin.z,
                ],
                i * 3
              );
            shotBeam.visible = true;
            break;
          }
          travelled -= length;
          previous = next;
        }
        shotBeam.material.color.set('#b9f5ce');
        shotBeam.material.opacity = 1;
        shotGeometry.setDrawRange(0, 2);
        shotGeometry.attributes.position.needsUpdate = true;
        shotGeometry.computeBoundingSphere();
        return;
      }
      // Hunter's hand-held blade and contact sparks carry this physical action.
      if (kind === 'triage') {
        const recipient = visual.target || visual.origin;
        root.position.set(recipient.x, recipient.y || 0, recipient.z);
        for (const m of [...particles, ...rings, prop, shotBeam, dome, core, bolts])
          m.visible = false;
        recoveryMaterial.opacity = 0.9 * fade;
        recoveryIcons.forEach((icon, i) => {
          icon.visible = i < 6;
          icon.scale.setScalar(0.75);
          const angle = (i * Math.PI) / 3 + time * 0.4;
          icon.position.set(
            Math.sin(angle) * 0.65,
            0.4 + ((time + i * 0.3) % 1.8),
            Math.cos(angle) * 0.65
          );
          icon.rotation.y = angle;
        });
        return;
      }
      if (kind === 'knife') {
        root.visible = false;
        return;
      }
      root.position.set(visual.origin.x, visual.origin.y || 0, visual.origin.z);
      if (decoy) decoy.root.visible = false;
      if (kind === 'decoy') {
        if (!decoy) {
          decoy = buildHero('quinlan', root);
          decoy.root.name = 'quinlan-holographic-decoy';
          decoy.root.traverse((m) => {
            m.castShadow = false;
            m.receiveShadow = false;
            m.userData.noCollision = true;
            m.userData.noMoveCollision = true;
            if (m.material) {
              for (const mat of Array.isArray(m.material) ? m.material : [m.material])
                replacedMaterials.add(mat);
              m.material = hologram;
            }
          });
        }
        for (const m of [
          ...particles,
          ...rings,
          ...recoveryIcons,
          prop,
          shotBeam,
          dome,
          core,
          bolts,
        ])
          m.visible = false;
        decoy.root.visible = true;
        decoy.root.rotation.y = visual.yaw || 0;
        animateActor(decoy, time, 0, 0, true);
        hologram.opacity = (0.45 + Math.sin(time * 19) * 0.035) * fade;
        return;
      }
      if (families.update(visual, spec, p?.color)) {
        for (const m of [
          ...particles,
          ...rings,
          ...recoveryIcons,
          prop,
          shotBeam,
          dome,
          core,
          bolts,
        ])
          m.visible = false;
        return;
      }
      if (kind === 'regrow')
        tendrils.forEach((t, i) => {
          const angle = (i * Math.PI) / 6,
            emergence = Math.min(1, time * 5, Math.max(0, (visual.duration - time) * 3)),
            len = (visual.healing === false ? 0.5 : 1.1) + Math.sin(time * 4 + i) * 0.12;
          t.visible = !visual.regrowthBroken;
          if (
            !t.visible ||
            (t.userData.poseTime === time &&
              t.userData.poseHealing === visual.healing &&
              t.userData.poseDuration === visual.duration)
          )
            return;
          t.userData.poseTime = time;
          t.userData.poseHealing = visual.healing;
          t.userData.poseDuration = visual.duration;
          t.material.color.set(visual.healing === false ? '#996c60' : '#7da47c');
          t.material.emissive.set(visual.healing === false ? '#352018' : '#24402b');
          t.position.set(Math.sin(angle) * 0.25, 0.85 + (i % 3) * 0.27, Math.cos(angle) * 0.25);
          t.rotation.set(0, angle, 0);
          t.scale.setScalar(emergence);
          const positions = t.geometry.attributes.position,
            rest = t.userData.rest;
          for (let v = 0; v < positions.count; v++) {
            const n = v * 3,
              u = rest[n + 1] + 0.5,
              bend = Math.sin(Math.PI * u),
              phase = time * 3 + i + u * 4;
            positions.setXYZ(
              v,
              rest[n] + bend * Math.sin(phase) * 0.23,
              rest[n + 2] + u * 0.2 + bend * Math.cos(phase) * 0.22,
              u * len
            );
          }
          positions.needsUpdate = true;
          t.geometry.computeVertexNormals();
        });
      energy.color.set(
        ['heal', 'regrow', 'revive'].includes(kind)
          ? visual.healing === false
            ? '#8fabb1'
            : '#75ff9e'
          : p.color || '#a5dfff'
      );
      energy.opacity = (visual.healing === false ? 0.12 : 0.6) * fade;
      if (kind === 'regrow' && time < 0.35) {
        energy.color.set('#d7936f');
        energy.opacity = 0.8 * (1 - time / 0.35);
      }
      coreMat.color.set(visual.hero === 'plo' ? '#fff29a' : '#fff1cd');
      bolts.material.color.set(visual.hero === 'plo' ? '#ffe26b' : '#d5b9ff');
      coreMat.opacity = 0.6 * fade;
      dustMat.opacity = 0.45 * fade;
      dustMat.color.set(kind === 'jet' ? '#ffc467' : '#b9a68c');
      const directed =
        ['lightning', 'choke', 'push', 'pull'].includes(kind) || visual.hero === 'echo';
      const mark = kind === 'mark' || kind === 'premonition';
      const target = visual.target || visual.origin;
      const tx = target.x - visual.origin.x,
        ty = (target.y || 1) - (visual.origin.y || 0),
        tz = target.z - visual.origin.z;
      const storm = ['storm', 'ion', 'snare'].includes(kind) && !directed,
        shield = ['shield', 'heal', 'soresu'].includes(kind),
        projectile = ['rocket', 'grenade', 'hat', 'saber', 'shot'].includes(kind);
      const healingPaused = ['heal', 'regrow'].includes(kind) && visual.healing === false;
      recoveryMaterial.opacity = 0.9 * fade;
      recoveryIcons.forEach((icon, i) => {
        icon.visible =
          ['heal', 'regrow', 'revive'].includes(kind) &&
          !healingPaused &&
          (!visual.passive || i < 3);
        icon.scale.setScalar(visual.passive ? 0.6 : 1);
        const angle = i * 2.4 + time * 0.4;
        const r = 0.7 + (i % 3) * 0.25;
        icon.position.set(
          Math.sin(angle) * r,
          0.35 + ((time * 1.2 + i * 0.25) % 2.5),
          Math.cos(angle) * r
        );
        icon.rotation.y = angle;
      });
      dome.visible = shield && !healingPaused && !visual.passive;
      dome.scale.setScalar(spec.radius || 2.5);
      dome.material.color.set(kind === 'heal' ? '#a4f4a3' : p.color || '#8cdbff');
      dome.material.opacity = 0.15 * fade;
      core.visible = !projectile && !healingPaused && !visual.passive && kind !== 'choke';
      core.position.set(0, 1.1, 0);
      if (mark) core.position.set(tx, ty, tz);
      core.scale.setScalar((storm ? 1.1 : 0.5) + Math.sin(time * 9) * 0.1);
      rings.forEach((ring, i) => {
        ring.visible =
          !projectile && kind !== 'jet' && !directed && !mark && (!visual.passive || i === 0);
        if (kind === 'regrow')
          ring.visible =
            i === 0 && !visual.regrowthBroken && (time < 0.35 || visual.healing === true);
        const r =
          (kind === 'regrow'
            ? time < 0.35
              ? (radius * Math.min(1, time / 0.2)) / 0.65
              : 1.2
            : shield
              ? spec.radius || 2.5
              : radius * burst) *
          (0.65 + i * 0.17);
        ring.scale.setScalar(Math.max(0.1, r));
        ring.position.set(0, 0.08 + i * 0.09, 0);
        ring.rotation.z = time * (i % 2 ? 1 : -1);
      });
      particles.forEach((m, i) => {
        m.visible = !projectile && !directed && !mark && !healingPaused && kind !== 'heal';
        const angle = i * 2.4 + time * (storm ? 3 : 1.4),
          r = radius * (0.25 + (i % 7) / 10) * burst;
        m.position.set(
          Math.sin(angle) * r,
          0.15 + (storm ? (i % 8) * 0.36 : Math.sin(time * 4 + i) * 0.5 + 0.5),
          Math.cos(angle) * r
        );
        if (kind === 'jet')
          m.position.set(
            Math.sin(angle) * 0.35,
            0.8 - (i % 8) * 0.2 - ((time * 3 + i * 0.1) % 1),
            0.25 + Math.cos(angle) * 0.2
          );
        m.scale.setScalar((kind === 'jet' ? 0.7 : 1) * (1 + (i % 3) * 0.5));
        m.rotation.set(time + i, time * 2, time);
      });
      bolts.visible = storm || kind === 'wave' || (directed && kind !== 'choke');
      bolts.material.opacity = 0.8 * fade;
      if (bolts.visible) {
        let index = 0;
        for (let i = 0; i < 16; i++) {
          const angle = (i * Math.PI) / 8 + time * 0.8;
          for (let j = 0; j < 6; j++)
            for (const t of [j / 6, (j + 1) / 6]) {
              const jitter = Math.sin(i * 13 + j * 7 + Math.floor(time * 18)) * 0.2;
              coordinates[index++] = directed
                ? tx * t + jitter
                : Math.sin(angle) * radius * t + jitter;
              coordinates[index++] = directed
                ? 1.2 + (ty - 1.2) * t + jitter
                : 0.9 + Math.sin(t * Math.PI) * (storm ? 2.2 : 0.5) + jitter;
              coordinates[index++] = directed
                ? tz * t - jitter
                : Math.cos(angle) * radius * t - jitter;
            }
        }
        geometry.attributes.position.needsUpdate = true;
        geometry.computeBoundingSphere();
      }
      shotBeam.visible = false;
      if (kind === 'shot') {
        const shotAge = visual.shotElapsed ?? (spec.volleys ? time % (spec.interval || 0.5) : time);
        shotBeam.visible = shotAge < 0.18;
        shotBeam.material.opacity = Math.max(0, 1 - shotAge / 0.18) * fade;
        shotBeam.material.color.set(p.color || '#ffdc9b');
        const targets = (visual.shotTargets?.length ? visual.shotTargets : [target]).slice(0, 3);
        targets.forEach((t, i) => {
          shotPositions.set(
            [
              0,
              1.2,
              0,
              t.x - visual.origin.x,
              (t.y || 1) - (visual.origin.y || 0),
              t.z - visual.origin.z,
            ],
            i * 6
          );
        });
        shotGeometry.setDrawRange(0, targets.length * 2);
        shotGeometry.attributes.position.needsUpdate = true;
        shotGeometry.computeBoundingSphere();
      }
      prop.visible = projectile && kind !== 'shot';
      if (projectile) {
        const target = visual.target || visual.origin,
          travel = Math.min(1, time / Math.max(0.2, spec.delay || 0.35));
        const fraction = ['hat', 'saber'].includes(kind)
          ? Math.sin(Math.min(1, time / 1.1) * Math.PI)
          : travel;
        prop.position.set(
          (target.x - visual.origin.x) * fraction,
          1.2 +
            ((target.y || 1) - (visual.origin.y || 0) - 1.2) * fraction +
            Math.sin(travel * Math.PI) * 2,
          (target.z - visual.origin.z) * fraction
        );
        if (travel >= 1 && !['hat', 'saber'].includes(kind)) {
          prop.visible = false;
          core.visible = true;
          core.position.set(
            target.x - visual.origin.x,
            (target.y || 1) - (visual.origin.y || 0),
            target.z - visual.origin.z
          );
          core.scale.setScalar(
            kind === 'shot'
              ? 0.2 + 0.2 * (1 - progress)
              : Math.max(0.2, (spec.radius || 2) * (1 - progress) * 2)
          );
        }
        prop.rotation.y =
          kind === 'hat' || kind === 'saber'
            ? time * 15
            : Math.atan2(visual.origin.x - target.x, visual.origin.z - target.z);
        if (kind === 'shot') prop.visible = false;
        grenade.visible = kind === 'grenade';
        grenade.rotation.z = time * 8;
        rocket.visible = nose.visible = flame.visible = kind === 'rocket';
        hat.visible = kind === 'hat';
        blade.visible = kind === 'saber';
        hat.scale.setScalar(1);
      }
    },
    dispose() {
      disposed = true;
      eraVisuals.dispose();
      batch.dispose();
      engineeringProbe.dispose();
      wreckingCharge.dispose();
      scene.remove(root);
      const geos = new Set(),
        mats = new Set();
      root.traverse((m) => {
        if (m.geometry) geos.add(m.geometry);
        if (m.material) mats.add(m.material);
      });
      const textures = new Set();
      replacedMaterials.forEach((m) => {
        mats.add(m);
        if (m.map) textures.add(m.map);
        if (m.bumpMap) textures.add(m.bumpMap);
      });
      textures.forEach((t) => t.dispose());
      mats.add(hologram);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
    root,
  };
}
