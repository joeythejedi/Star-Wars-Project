import { holdPrompt } from '../../ui/interaction-prompt.js';
import { decorateLandmark } from '../locations/frontlines-landmarks.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { rod, ellipsoid, consolidateRig } from '../../characters/models/frontlines-models.js';
import { layout } from '../../ui/frontlines-layout.js';
import { mapFeatures, featureHelp } from '../layouts/map-features.js';

const bridgeSpans = {
  kamino: [
    [13, -2, 26, 6],
    [26, -10, 6, 20],
  ],
  'cato-neimoidia': [[-28, -9, 6, 24]],
  mygeeto: [[0, 5, 48, 6]],
  teth: [[0, -14, 54, 6]],
  mustafar: [[0, 8, 48, 6]],
};
export function createWorldFeatures(
  scene,
  planet,
  terrain,
  obstacles,
  gates = [],
  arrangement = layout
) {
  const recipe = mapFeatures[planet.id];
  const group = new THREE.Group();
  scene.add(group);
  const metal = material('#66757b', { metalness: 0.65, roughness: 0.5 });
  const dark = material('#29383e');
  const gold = material('#ccae70');
  const glow = material('#83dcd6', { emissive: '#4bbfbd', emissiveIntensity: 1.6 });
  scene.updateMatrixWorld(true);
  const placementMeshes = [];
  scene.traverse((object) => {
    if (!object.isMesh) return;
    for (let parent = object; parent; parent = parent.parent)
      if (parent.userData.noCombatCollision || !parent.visible) return;
    placementMeshes.push(object);
  });
  const placementRay = new THREE.Raycaster();
  const occupiedVisually = (x, z) => {
    placementRay.set(new THREE.Vector3(x, 70, z), new THREE.Vector3(0, -1, 0));
    placementRay.far = 69.2;
    return placementRay.intersectObjects(placementMeshes, false).length > 0;
  };
  const features = (recipe?.features || []).map(([type, name], index) => {
    const gate = type === 'gate' ? gates[0] : null;
    let position;
    if (gate) position = gate.control;
    else {
      const target = arrangement.nodes[index];
      let best = null;
      for (const radius of [7, 10, 13, 17]) {
        for (let i = 0; i < 16; i++) {
          const angle = (i * Math.PI) / 8,
            x = target[0] + Math.cos(angle) * radius,
            z = target[1] + Math.sin(angle) * radius;
          if (Math.abs(x) > 44 || z < -49 || z > 38 || terrain.floorAt(x, z, 1.2) === null)
            continue;
          if (
            [arrangement.spawn, arrangement.exit, arrangement.uplink, ...arrangement.nodes].some(
              ([a, b]) => Math.hypot(a - x, b - z) < 6
            )
          )
            continue;
          if (obstacles.some((o) => Math.abs(x - o.x) < o.w + 2 && Math.abs(z - o.z) < o.d + 2))
            continue;
          if (occupiedVisually(x, z)) continue;
          best = [x, z];
          break;
        }
        if (best) break;
      }
      position = best || [arrangement.spawn[0] + 3, arrangement.spawn[1] - 2];
    }
    const root = new THREE.Group();
    root.position.set(position[0], 0, position[1]);
    group.add(root);
    const stone = material(
      ['dathomir', 'teth', 'ryloth'].includes(planet.id) ? '#8b7664' : '#738c87'
    );
    const organic = ['felucia', 'kashyyyk', 'dathomir', 'ilum'].includes(planet.id);
    const accent = glow.clone();
    if (organic)
      accent.color.set(
        planet.id === 'dathomir' ? '#89e894' : planet.id === 'ilum' ? '#b6ecff' : '#d3bb83'
      );
    const ring = mesh(
      new THREE.TorusGeometry(3.8, 0.055, 6, 48),
      new THREE.MeshBasicMaterial({ color: '#f5c77c', transparent: true, opacity: 0.75 }),
      root,
      0,
      0.07,
      0
    );
    ring.rotation.x = Math.PI / 2;
    ring.visible = false;
    const effect = ellipsoid(
      root,
      new THREE.MeshBasicMaterial({
        color: organic ? '#99cf94' : '#8bc9ef',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
      [3.8, 2, 3.8],
      [0, 1, 0]
    );
    effect.visible = false;
    let beamMesh = null;
    if (type === 'beam') {
      beamMesh = rod(
        root,
        new THREE.MeshBasicMaterial({
          color: planet.id === 'muunilinst' ? '#91e3a7' : '#a5f0ed',
          transparent: true,
          opacity: 0.8,
        }),
        [0, 1, -10],
        [0, 1, 2],
        0.07
      );
      beamMesh.visible = false;
    }
    let cargo = null;
    if (planet.id === 'dathomir' && type === 'power') {
      for (let i = 0; i < 3; i++)
        box(root, stone, [2.5 - i * 0.4, 0.3, 1.8 - i * 0.2], [0, 0.2 + i * 0.3, 0]);
      mesh(new THREE.OctahedronGeometry(0.5), accent, root, 0, 1.4, 0);
    } else if (planet.id === 'kashyyyk' && type === 'launch') {
      for (let i = 0; i < 8; i++)
        box(root, material('#756044'), [0.22, 0.22, 2.2], [-1 + i * 0.3, 0.25, 0]);
    } else if (type === 'fire') {
      for (const side of [-1, 1]) {
        mesh(new THREE.CylinderGeometry(0.4, 0.6, 1.8, 9), stone, root, side * 1.2, 0.9, 0);
        mesh(new THREE.ConeGeometry(0.35, 1.5, 8), accent, root, side * 1.2, 2.3, 0);
      }
    } else if (type === 'wind') {
      for (const side of [-1, 1]) {
        const fin = mesh(new THREE.DodecahedronGeometry(1.2, 0), stone, root, side * 1.5, 1, 0);
        fin.scale.set(0.5, 1.5, 1);
      }
    } else if (['launch', 'trap', 'ice', 'focus'].includes(type)) {
      for (let i = 0; i < 7; i++) {
        const angle = (i * Math.PI * 2) / 7;
        if (type === 'ice' || type === 'focus') {
          const crystal = mesh(
            new THREE.ConeGeometry(0.25 + i * 0.025, 1.5 + i * 0.2, 5),
            accent,
            root,
            Math.sin(angle) * 1.3,
            0.8,
            Math.cos(angle) * 1.3
          );
          crystal.rotation.z = Math.sin(angle) * 0.3;
        } else {
          mesh(
            new THREE.CylinderGeometry(0.16, 0.3, 1 + i * 0.1, 9),
            stone,
            root,
            Math.sin(angle) * 1.2,
            0.5,
            Math.cos(angle) * 1.2
          );
          ellipsoid(
            root,
            accent,
            [0.65, 0.2, 0.65],
            [Math.sin(angle) * 1.2, 1 + i * 0.1, Math.cos(angle) * 1.2]
          );
        }
      }
    } else if (type === 'heal' && ['serenno', 'saleucami', 'ryloth'].includes(planet.id)) {
      for (let i = 0; i < 3; i++)
        mesh(
          new THREE.CylinderGeometry(1.4 - i * 0.3, 1.5 - i * 0.3, 0.3, 20),
          stone,
          root,
          0,
          0.2 + i * 0.45,
          0
        );
      mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.03, 24), accent, root, 0, 0.38, 0);
      if (planet.id === 'ryloth') {
        for (const x of [-1.8, 1.8]) rod(root, stone, [x, 0, 0], [x, 3, 0], 0.08);
        box(root, material('#c09e78'), [4, 0.1, 3], [0, 3, 0]);
      }
    } else if (type === 'crane') {
      for (const side of [-1, 1]) {
        box(root, metal, [0.35, 7, 0.35], [side * 2.5, 3.5, 0]);
        rod(root, gold, [side * 2.5, 1, 0], [side * 1.8, 6, 0], 0.06);
      }
      box(root, metal, [6, 0.45, 1], [0, 7, 0]);
      cargo = box(root, dark, [2.4, 1.5, 2.4], [0, 5.5, 0]);
      rod(root, metal, [0, 7, 0], [0, 4.7, 0], 0.045);
    } else if (type === 'lure' || type === 'rod') {
      rod(root, metal, [0, 0, 0], [0, type === 'rod' ? 8 : 5, 0], 0.12);
      for (const side of [-1, 1]) rod(root, gold, [0, 3, 0], [side * 1.5, 4.5, 0], 0.07);
      mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 24), accent, root, 0, 4.8, 0);
      ellipsoid(root, accent, [0.25, 0.25, 0.25], [0, type === 'rod' ? 8 : 5, 0]);
    } else if (type === 'coolant' || type === 'power' || type === 'blast') {
      for (const side of [-1, 1]) {
        mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.8, 14), metal, root, side * 0.8, 1.4, 0);
        for (let y = 0.4; y < 3; y += 0.8)
          mesh(
            new THREE.TorusGeometry(0.57, 0.05, 6, 16),
            gold,
            root,
            side * 0.8,
            y,
            0
          ).rotation.x = Math.PI / 2;
      }
      rod(root, metal, [-0.8, 2.8, 0], [0.8, 2.8, 0], 0.12);
    } else {
      for (const side of [-1, 1]) {
        box(root, stone, [0.5, 3, 0.6], [side * 1.5, 1.5, 0]);
        box(root, gold, [0.65, 0.2, 0.75], [side * 1.5, 2.8, 0]);
      }
      box(root, metal, [3.5, 0.4, 0.6], [0, 3, 0]);
      if (type === 'shield' || type === 'veil')
        ellipsoid(root, accent, [1.3, 0.5, 1.3], [0, 0.5, 0]);
    }
    const terminal = organic
      ? mesh(new THREE.CylinderGeometry(0.35, 0.5, 0.8, 7), stone, root, 0, 0.4, 1.8)
      : box(root, dark, [0.8, 1, 0.65], [0, 0.5, 1.8]);
    terminal.userData.dynamic = true;
    obstacles.push({ x: position[0], z: position[1] + 1.8, w: 0.4, d: 0.325, h: 1 });
    if (organic) mesh(new THREE.OctahedronGeometry(0.18), accent, root, 0, 1.05, 1.8);
    else box(root, accent, [0.55, 0.35, 0.03], [0, 0.8, 2.14]);
    // Props stay outside required routes; visual particles do not intercept combat rays.
    root.traverse((o) => {
      o.userData.noCombatCollision = true;
    });
    const spans = [];
    if (type === 'bridge')
      for (const [x, z, w, d] of bridgeSpans[planet.id] || []) {
        const surface = { x: arrangement.mirrored ? -x : x, z, w, d };
        const deck = box(group, metal, [w, 0.4, d], [surface.x, -0.23, z]);
        deck.visible = false;
        const frame = material(
          planet.id === 'kamino'
            ? '#b6ccd2'
            : planet.id === 'teth'
              ? '#9d806d'
              : planet.id === 'cato-neimoidia'
                ? '#8c967c'
                : '#444f55',
          { metalness: 0.5 }
        );
        const alongX = w > d,
          length = alongX ? w : d;
        for (let segment = -length / 2 + 2; segment < length / 2; segment += 4) {
          const a = alongX ? [segment, -0.35, 0] : [0, -0.35, segment],
            b = alongX ? [segment + 2, -1.3, 0] : [0, -1.3, segment + 2],
            c = alongX ? [segment + 4, -0.35, 0] : [0, -0.35, segment + 4];
          rod(deck, frame, a, b, 0.11);
          rod(deck, frame, b, c, 0.11);
        }
        for (const side of [-1, 1]) {
          const edge = box(deck, glow, [w, 0.025, 0.09], [0, 0.23, side * (d / 2 - 0.25)]);
        }
        spans.push({ surface, deck });
      }
    if (cargo) cargo.userData.dynamic = true;
    const animateDetail = decorateLandmark(root, planet.id, index);
    consolidateRig(root);
    root.traverse((o) => {
      o.userData.noCombatCollision = true;
    });
    terminal.userData.noCombatCollision = false;
    return {
      type,
      animateDetail,
      name,
      root,
      ring,
      effect,
      cargo,
      beamMesh,
      glowTime: 0,
      gate,
      spans,
      progress: 0,
      cooldown: 0,
      active: 0,
      armed: 0,
      tick: 0,
      used: false,
      position: root.position.clone(),
    };
  });
  let clock = 0;
  function reset() {
    clock = 0;
    for (const f of features) {
      f.progress = f.cooldown = f.active = f.armed = f.tick = f.glowTime = 0;
      f.used = false;
      f.ring.visible = f.effect.visible = false;
      if (f.beamMesh) f.beamMesh.visible = false;
      if (f.cargo) f.cargo.position.y = 5.5;
      if (f.gate) {
        f.gate.root.visible = true;
        f.gate.obstacle.disabled = false;
      }
      for (const s of f.spans) {
        s.deck.visible = false;
        terrain.removeSurface(s.surface);
      }
    }
  }
  return {
    features,
    reset,
    update(dt, context) {
      clock += dt;
      let prompt = '';
      for (const f of features) {
        f.animateDetail?.(clock);
        f.cooldown = Math.max(0, f.cooldown - dt);
        f.active = Math.max(0, f.active - dt);
        f.glowTime = Math.max(0, f.glowTime - dt);
        f.tick -= dt;
        const distance = f.position.distanceTo(context.position);
        const natural = ['wind', 'fire', 'ice'].includes(f.type);
        if (natural) {
          const phase = (clock + features.indexOf(f) * 3) % 13;
          f.armed = phase < 2 ? 2 - phase : 0;
          f.active = phase >= 2 && phase < 5 ? 5 - phase : 0;
        }
        if (f.armed > 0 && !natural) {
          f.armed = Math.max(0, f.armed - dt);
          if (f.armed === 0) f.active = ['blast', 'crane', 'rod'].includes(f.type) ? 1 : 6;
        }
        f.ring.visible = f.armed > 0 || f.active > 0;
        f.effect.visible = f.type !== 'beam' && (f.active > 0 || f.glowTime > 0);
        if (f.beamMesh) f.beamMesh.visible = f.active > 0;
        f.ring.material.color.set(f.armed > 0 ? '#f2c16d' : '#f87752');
        if (f.cargo) f.cargo.position.y = f.active > 0 ? 0.8 : 5.5;
        if (f.active > 0 && f.tick <= 0) {
          f.tick = 0.35;
          const danger = ['blast', 'crane', 'rod', 'wind', 'fire', 'ice'].includes(f.type);
          if (distance < 3.8 && danger) {
            if (f.type === 'wind') context.push(1.8, 0);
            else
              context.harm(['blast', 'crane', 'rod'].includes(f.type) ? 24 : 5, f.position, true);
          }
          for (const enemy of context.enemies)
            if (
              !enemy.dead &&
              (f.type === 'beam'
                ? Math.abs(enemy.root.position.x - f.position.x) < 1.2 &&
                  enemy.root.position.z - f.position.z >= -10 &&
                  enemy.root.position.z - f.position.z <= 2
                : enemy.root.position.distanceTo(f.position) < 4.5)
            ) {
              if (f.type === 'wind') {
                context.moveEnemy(enemy.root, 1.8, 0);
                continue;
              }
              enemy.stun = Math.max(enemy.stun, f.type === 'trap' || f.type === 'ice' ? 1 : 0.15);
              enemy.shield = 0;
              context.enemyHit(enemy, ['blast', 'crane', 'rod'].includes(f.type) ? 65 : 12);
            }
        }
        if (distance < 3.1 && !natural) {
          prompt =
            f.used && ['bridge', 'gate'].includes(f.type)
              ? `${f.name} · SHORTCUT OPEN`
              : f.cooldown > 0
                ? `${f.name} · recharging ${Math.ceil(f.cooldown)}s`
                : holdPrompt(f.name, f.progress * 1.1, 1.1);
          if (context.working && !context.objectiveBusy && f.cooldown === 0 && !f.used) {
            f.progress += dt / 1.1;
            if (f.progress >= 1) {
              f.progress = 0;
              f.cooldown = 26;
              if (f.type === 'gate' && f.gate) {
                f.gate.root.visible = false;
                f.gate.obstacle.disabled = true;
                f.used = true;
                context.routesChanged();
              } else if (f.type === 'bridge') {
                for (const s of f.spans) {
                  s.deck.visible = true;
                  terrain.addSurface(s.surface);
                }
                f.used = true;
                context.routesChanged();
              } else if (f.type === 'heal') context.heal(40);
              else if (f.type === 'power') context.energize(65);
              else if (f.type === 'launch') context.launch(12);
              else if (f.type === 'focus') context.focus(12);
              else if (f.type === 'shield') {
                context.shield(8, f.position);
                f.glowTime = 8;
              } else if (f.type === 'veil') context.veil(10);
              else if (f.type === 'coolant') context.cool(16);
              else if (f.type === 'lure') context.lure(f.position, 10);
              else f.armed = 1.7;
              context.notice(f.name.toUpperCase());
            }
          } else if (!context.working) f.progress = Math.max(0, f.progress - dt);
        }
        // Repeatable stations recharge; permanent shortcuts stay open until Retry.
        if (!['gate', 'bridge'].includes(f.type)) f.used = false;
        if (natural && distance < 8 && (f.armed > 0 || f.active > 0))
          prompt = `${f.name} · ${f.armed > 0 ? 'AMBER WARNING — LEAVE THE RING' : 'ACTIVE — KEEP CLEAR'}`;
      }
      return prompt;
    },
  };
}
export { featureHelp };
