import { holdPrompt } from '../ui/interaction-prompt.js';
import { createFoundrySupport } from './foundry-support.js';
import { createFoundryLava, dressFoundry, factoryMaterial } from '../ui/foundry-presentation.js';
import { THREE, box, material, mesh } from '../world/geometry/frontlines-primitives.js';
import { buildRepublicGunship } from './fleet-models.js';
import { rod } from '../characters/models/frontlines-models.js';

const stages = {
  intro: ['FURNACE NINE', 'Anakin and Rex · Geonosis · an original Clone Wars operation'],
  assault: [
    'Break the loading-yard defence',
    'Clear the marked defenders, then hold F at the blast-door controls.',
  ],
  assembly: [
    'Shut down the assembly presses',
    'Prepare optional support before slicing the central console. Amber floor lights warn before a press falls.',
  ],
  crossing: [
    'Cross the service catwalk',
    'The furnace is destabilising. Cross to the east gantry before the bridge gives way.',
  ],
  guardian: [
    'Defeat the furnace guardian',
    'Pressure its guard with three-hit combos, parry its staff, or shoot the cooling controls to vent the arena.',
  ],
  escape: [
    'Reach the gunship',
    'The reactor is failing. Watch the amber vent warnings and hold F at the pickup zone to board.',
  ],
};
export function createFoundryMission(scene, enabled, terrain, obstacles, api) {
  const root = new THREE.Group();
  root.visible = enabled;
  scene.add(root);
  const support = createFoundrySupport(scene, enabled, obstacles, api);
  let lavaMaterial = null;
  const presses = [],
    sparks = [],
    fallingBridge = [];
  const steel = enabled ? factoryMaterial('#70808b') : material('#58636b');
  const dark = material('#20282d', { metalness: 0.6 });
  const copper = material('#9e5b36', { metalness: 0.65, roughness: 0.56 });
  const amber = new THREE.MeshBasicMaterial({ color: '#ffb95e' });
  const cyan = new THREE.MeshBasicMaterial({ color: '#87e4ed' });
  let stage = 'intro',
    clock = 0,
    charge = 0,
    intro = 0,
    bridgeClock = -1,
    ventClock = 0;
  let stopped = false,
    bridgeGone = false,
    boss = null,
    defenders = [],
    vented = false,
    extraction = 85,
    ventIndex = 0,
    escortClock = 14;

  const introPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-42, 15, 43),
    new THREE.Vector3(-37, 10, 37),
    new THREE.Vector3(-30, 6, 32),
    new THREE.Vector3(-27, 4, 30),
  ]);
  const control = new THREE.Vector3(-24, 0, 23),
    consolePoint = new THREE.Vector3(-20, 0, -10),
    arena = new THREE.Vector3(29, 0, -25),
    exit = new THREE.Vector3(31, 0, 31);
  const signalNodes = enabled ? [control, consolePoint, new THREE.Vector3(40, 0, -30)] : [];
  const signalLights = signalNodes.map((point) => {
    const group = new THREE.Group();
    root.add(group);
    group.position.copy(point);
    const surface = material('#e8bc70', { emissive: '#e8bc70', emissiveIntensity: 1 });
    const core = mesh(new THREE.SphereGeometry(0.13, 8, 6), surface.clone(), group, 0, 1.5, 0);
    const ring = mesh(new THREE.TorusGeometry(0.65, 0.035, 5, 32), surface, group, 0, 0.08, 0);
    ring.rotation.x = -Math.PI / 2;
    group.traverse((o) => (o.userData.noCombatCollision = true));
    return { group, core, ring };
  });
  function solid(size, at, surface = steel) {
    const object = box(root, surface, size, at);
    const collider = {
      x: at[0],
      z: at[2],
      w: size[0] / 2,
      d: size[2] / 2,
      minY: at[1] - size[1] / 2,
      h: at[1] + size[1] / 2,
      disabled: !enabled,
      foundry: true,
    };
    obstacles.push(collider);
    return { object, collider };
  }
  const door = enabled ? solid([30, 5, 0.65], [-24, 2.5, 20]) : null;
  const escapeDoor = enabled ? solid([11.7, 5, 0.65], [30, 2.5, -5]) : null;
  const bridge = enabled ? terrain.surfaces.find((s) => s.x === 4 && s.z === -18) : null;
  const bridgeParts = [];
  const consoleMesh = new THREE.Group();
  root.add(consoleMesh);
  consoleMesh.position.copy(consolePoint);
  const cooling = enabled ? solid([1.8, 2, 1.2], [40, 1, -30], copper) : null;
  const coolingPoint = new THREE.Vector3(40, 0, -30);
  const gunship = new THREE.Group();
  root.add(gunship);
  const shutterLight = new THREE.PointLight('#ff9c54', 25, 26, 1.7);
  shutterLight.position.set(-20, 5, -12);
  root.add(shutterLight);
  if (enabled) {
    const deckSurface = factoryMaterial('#6e6760', { floor: true });
    for (const surface of terrain.surfaces)
      for (const part of surface.parts || [])
        if (part.geometry?.type === 'BoxGeometry' && part.geometry.parameters.height === 1)
          part.material = deckSurface;
    obstacles.filter((o) => o.relay || o.uplink).forEach((o) => (o.disabled = true));
    // Structural scenery stands outside the traversable deck. Vital paths remain open.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const x = side < 0 ? -45 : 47,
          z = 34 - i * 13;
        box(root, copper, [7, 25 + (i % 3) * 6, 10], [x, 4, z]);
        for (let j = 0; j < 4; j++) box(root, dark, [7.1, 0.2, 10.1], [x, 5 + j * 3, z]);
      }
    }
    for (const z of [-4, -14, -23]) {
      solid([1.2, 12, 1.2], [-31, 6, z], copper);
      solid([1.2, 12, 1.2], [-9, 6, z], copper);
      solid([23, 1, 2], [-20, 12, z], dark);
      const press = solid([6, 3.5, 4], [-20, 9, z], steel);
      const warning = box(root, amber, [6, 0.025, 4], [-20, 0.035, z]);
      warning.material = amber.clone();
      warning.material.transparent = true;
      warning.material.opacity = 0.05;
      const pistons = [-1, 1].map((side) =>
        mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 10), steel, root, -20 + side * 2, 10, z)
      );
      presses.push({ ...press, warning, pistons, z, phase: presses.length * 1.7 });
    }
    box(consoleMesh, dark, [1.7, 1.3, 0.8], [0, 0.65, 0]);
    box(consoleMesh, cyan, [1.5, 0.65, 0.05], [0, 1, -0.43]);
    const consoleCollider = { x: -20, z: -10, w: 0.85, d: 0.4, h: 1.3, foundry: true };
    obstacles.push(consoleCollider);
    // Two clear lanes alongside the presses allow players to time their crossing or use cover.
    for (const x of [-28, -12]) for (const z of [-5, -15]) solid([1.6, 1.2, 3], [x, 0.6, z]);
    for (const x of [-3, 3, 9, 15]) {
      const segment = box(root, steel, [5.9, 0.25, 6.8], [x, -0.2, -18]);
      bridgeParts.push(segment);
      for (const side of [-1, 1]) {
        const rail = box(root, amber, [5.9, 0.07, 0.1], [x, 0.1, -18 + side * 3.2]);
        bridgeParts.push(rail);
      }
    }
    for (const x of [16, 42]) for (const z of [-12, -37]) solid([1, 10, 1], [x, 5, z], copper);
    box(root, dark, [29, 0.8, 32], [29, 11, -24]);
    for (const z of [-33, -24, -15]) box(root, amber, [24, 0.08, 0.15], [29, 10.5, z]);
    for (const [x, z] of [
      [20, -31],
      [36, -16],
    ])
      solid([2.8, 1.5, 2], [x, 0.75, z]);
    lavaMaterial = createFoundryLava(root);
    dressFoundry(root, door.object);
    for (let i = 0; i < 36; i++) {
      const spark = box(
        root,
        amber,
        [0.025, 0.12, 0.025],
        [Math.sin(i * 11) * 40, -5 + (i % 8), Math.cos(i * 3) * 45]
      );
      spark.userData.noCombatCollision = true;
      sparks.push(spark);
    }
    for (const x of [-18, 30]) {
      const light = new THREE.PointLight('#ff8740', 35, 40, 1.8);
      light.position.set(x, -3, -18);
      root.add(light);
    }
    const craft = buildRepublicGunship();
    craft.position.y = 2;
    gunship.add(craft);
    gunship.traverse((o) => {
      o.userData.noCombatCollision = true;
      o.castShadow = false;
    });
    cooling.object.userData.foundryControl = true;
    box(cooling.object, cyan, [1.5, 0.4, 0.08], [0, 0.4, -0.65]).userData.foundryControl = true;
  }
  const scenePanel = document.createElement('section');
  scenePanel.className = 'cinematic-panel';
  scenePanel.hidden = true;
  scenePanel.innerHTML =
    '<small>Battlefront 3 / CINEMATIC OPERATION</small><h2>Furnace Nine</h2><p>Anakin & Rex · Geonosis</p><button type="button">Skip scene · Enter</button>';
  document.body.append(scenePanel);
  scenePanel.querySelector('button').onclick = skip;
  const sceneCopy = scenePanel.querySelector('p');
  function gate(target, open, instant = false) {
    if (!target) return;
    target.open = open;
    if (instant || !open) {
      target.object.position.y = open ? 7.7 : 2.5;
      target.object.visible = !open;
      target.collider.minY = open ? 5.2 : 0;
      target.collider.h = open ? 10.2 : 5;
      target.collider.disabled = open;
    }
  }
  function animateDoor(target, dt) {
    if (!target?.open || !target.object.visible) return;
    const before = target.collider.disabled;
    target.object.position.y = Math.min(7.7, target.object.position.y + dt * 2.8);
    target.collider.minY = target.object.position.y - 2.5;
    target.collider.h = target.object.position.y + 2.5;
    target.collider.disabled = target.collider.minY > 2.9;
    if (before !== target.collider.disabled) api.routes();
    if (target.object.position.y >= 7.7) target.object.visible = false;
  }
  function collapseBridge() {
    if (bridge) terrain.removeSurface(bridge);
    const pieces = [...bridgeParts, ...(bridge?.parts || [])];
    for (const [i, part] of pieces.entries()) {
      let falling = fallingBridge[i];
      if (!falling) {
        falling = part.clone();
        root.add(falling);
        falling.userData.noCombatCollision = true;
        fallingBridge.push(falling);
      }
      part.updateWorldMatrix(true, false);
      part.matrixWorld.decompose(falling.position, falling.quaternion, falling.scale);
      falling.userData.fallTime = -i * 0.025;
      falling.userData.startY = falling.position.y;
      falling.visible = true;
      part.visible = false;
    }
    api.routes();
  }
  function transition(next, message) {
    stage = next;
    clock = charge = 0;
    api.notice(message);
    api.radio('REX', message);
    api.routes();
  }
  function arrive(kind, x, z) {
    const e = api.spawn(x, z, kind);
    e.foundryUnit = true;
    return e;
  }
  function reset() {
    if (!enabled) return;
    stage = 'intro';
    support.reset();
    escortClock = 14;
    clock = charge = intro = ventClock = 0;
    fallingBridge.forEach((p) => (p.visible = false));
    bridgeClock = -1;
    stopped = bridgeGone = vented = false;
    boss = null;
    extraction = 85;
    ventIndex = 0;
    gate(door, false);
    gate(escapeDoor, false);
    scenePanel.hidden = false;
    document.body.classList.add('cinematic-active');
    if (bridge) terrain.addSurface(bridge);
    bridgeParts.forEach((p) => {
      p.visible = true;
      p.position.y = p.geometry.parameters.height === 0.25 ? -0.2 : 0.1;
      p.rotation.z = 0;
    });
    defenders = [arrive('droid', -34, 24), arrive('heavy', -20, 24), arrive('droid', -14, 28)];
    defenders.forEach((e) => (e.foundryDefender = true));
    if (cooling) cooling.object.userData.hp = 70;
    api.routes();
  }
  function skip() {
    if (enabled && stage === 'intro') {
      intro = 7;
      scenePanel.hidden = true;
      document.body.classList.remove('cinematic-active');
      transition('assault', 'Take the loading yard. I will cover the blast door.');
      api.cameraReset();
    }
  }
  function target() {
    if (!enabled) return null;
    let position = control,
      name = 'BLAST DOOR · HOLD F';
    if (stage === 'assault' && defenders.some((e) => !e.dead)) {
      position = defenders.find((e) => !e.dead).root.position;
      name = 'CLEAR THE DEFENDERS';
    }
    if (stage === 'assembly') {
      position = consolePoint;
      name = 'PRESS CONTROL · HOLD F';
    }
    if (stage === 'crossing') {
      position = new THREE.Vector3(20, 0, -20);
      name = 'EAST GANTRY · KEEP MOVING';
    }
    if (stage === 'guardian') {
      position = boss?.root.position || arena;
      name = 'FURNACE GUARDIAN';
    }
    if (stage === 'escape') {
      position = exit;
      name = 'GUNSHIP · HOLD F';
    }
    return { position, name, height: 4 };
  }
  function controlHit(object, damage) {
    if (object.userData.supportControl) {
      support.hit(object, damage, stage);
      return true;
    }
    for (let p = object; p; p = p.parent)
      if (p.userData.foundryControl && stage === 'guardian' && !vented) {
        cooling.object.userData.hp = (cooling.object.userData.hp ?? 70) - damage;
        if (cooling.object.userData.hp <= 0) {
          vented = true;
          api.pulse(arena.clone().add(new THREE.Vector3(0, 1, 0)), '#8cecf3', 8);
          if (boss && !boss.dead) {
            boss.guard = 0;
            boss.guardBroken = 3;
            boss.guardRecovery = 3.5;
            boss.stun = 3;
            api.damage(boss, 100);
          }
          api.notice('COOLANT RELEASE · GUARDIAN STAGGERED');
        }
        return true;
      }
    return false;
  }
  function completeChallenge(won) {
    if (!enabled || stage !== 'assembly' || !won) return;
    stopped = true;
    transition('crossing', 'Presses disabled. Move across the catwalk—now!');
    arrive('commando', 23, -27);
    arrive('droid', 35, -30);
  }
  function update(dt, position, working) {
    if (!enabled) return false;
    clock += dt;
    animateDoor(door, dt);
    animateDoor(escapeDoor, dt);
    fallingBridge.forEach((p, i) => {
      if (!p.visible) return;
      p.userData.fallTime += dt;
      const t = Math.max(0, p.userData.fallTime);
      p.position.y = p.userData.startY - t * t * 5;
      p.rotation.z += dt * (i % 2 ? 0.35 : -0.35);
      if (p.position.y < -11) p.visible = false;
    });
    if (lavaMaterial) lavaMaterial.uniforms.time.value = clock + intro;
    intro += stage === 'intro' ? dt : 0;
    if (stage === 'intro') {
      if (intro >= 7) skip();
      return true;
    }
    scenePanel.hidden = true;
    const [title, detail] = stages[stage];
    api.text(title, stage === 'escape' ? `${Math.ceil(extraction)}s · ${detail}` : detail);
    let prompt = '';
    const supportPrompt = support.update(dt, stage, position, working, clock);
    presses.forEach((p) => {
      const cycle = (clock + p.phase) % 5.4;
      const y = stopped
        ? 9
        : cycle < 3.1
          ? 9
          : cycle < 3.9
            ? 9 - ((cycle - 3.1) / 0.8) * 7.5
            : cycle < 4.5
              ? 1.5
              : 1.5 + ((cycle - 4.5) / 0.9) * 7.5;
      const oldTop = p.object.position.y + 1.75;
      const carried =
        Math.abs(position.y - oldTop) < 0.12 &&
        Math.abs(position.x + 20) < 3.2 &&
        Math.abs(position.z - p.z) < 2.2;
      if (carried) {
        const next = position.y + y - p.object.position.y;
        if (next > 9) {
          api.ride(-24.5, Math.min(position.y, 1), position.z);
          api.harm(12, position, true);
        } else api.ride(position.x, next, position.z);
      }
      p.object.position.y = y;
      p.pistons.forEach((piston) => {
        const bottom = y + 1.75;
        piston.position.y = (12 + bottom) / 2;
        piston.scale.y = Math.max(0.1, 12 - bottom);
      });
      const down = y < 4;
      if (p.wasDown !== down) {
        p.wasDown = down;
        api.routes();
      }
      p.collider.minY = y - 1.75;
      p.collider.h = y + 1.75;
      p.warning.material.opacity =
        !stopped && cycle > 2.1 && cycle < 4.5 ? 0.3 + Math.sin(clock * 15) * 0.15 : 0.035;
      if (
        !stopped &&
        y < 2.5 &&
        Math.abs(position.x + 20) < 3.4 &&
        Math.abs(position.z - p.z) < 2.5
      ) {
        api.harm(26 * dt, position, true);
        api.notice('PRESS IMPACT · USE THE SIDE LANE');
      }
    });
    sparks.forEach((p, i) => {
      p.position.y = -7 + ((clock * 1.5 + i * 0.7) % 14);
    });
    if (stage === 'assault' && defenders.every((e) => e.dead) && position.distanceTo(control) < 4) {
      prompt = holdPrompt('open blast door', charge, 2);
      charge = working ? charge + dt : Math.max(0, charge - dt);
      if (charge >= 2) {
        gate(door, true);
        transition('assembly', 'Door is open. Shut down those presses before we lose the walkway.');
        arrive('droid', -27, 2);
        arrive('heavy', -12, -13);
        arrive('droideka', -26, -20);
      }
    }
    if (stage === 'assembly' && position.distanceTo(consolePoint) < 3.5) {
      prompt = holdPrompt('slice the assembly control', charge, 0.8);
      charge = working ? charge + dt : 0;
      if (charge >= 0.8) {
        charge = 0;
        api.challenge({ foundryConsole: true }, 'splice');
      }
    }
    if (
      stage === 'crossing' &&
      bridgeClock < 0 &&
      !bridgeGone &&
      position.x > -6 &&
      position.x < 15 &&
      position.z > -22 &&
      position.z < -14
    ) {
      bridgeClock = 7;
      api.radio('REX', 'The catwalk is breaking apart. Keep moving to the east gantry!');
    }
    if (stage === 'crossing' && position.x > 15 && position.z < -10) {
      if (bridgeClock < 0 && !bridgeGone) bridgeClock = 4;
      transition('guardian', 'The gantry is collapsing! MagnaGuard ahead—watch its staff.');
      boss = arrive('boss', 29, -28);
      boss.objectiveBoss = true;
      boss.foundryBoss = true;
      boss.hp = boss.maxHp = 620;
      if (support.states.power) boss.hp *= 0.75;
      escortClock = 14;
    }
    if (bridgeClock >= 0 && !bridgeGone) {
      bridgeClock -= dt;
      api.notice(`CATWALK FAILURE · ${Math.max(0, Math.ceil(bridgeClock))}s · KEEP MOVING`);
      if (bridgeClock <= 0) {
        bridgeGone = true;
        collapseBridge();
        api.pulse(new THREE.Vector3(5, -2, -18), '#ffbd7a', 5);
      }
    }
    if (stage === 'guardian' && boss && !boss.dead && !support.states.relay) {
      escortClock -= dt;
      if (escortClock <= 0) {
        escortClock = api.difficulty() === 'nightmare' ? 12 : 18;
        const count = ['easy', 'medium'].includes(api.difficulty())
          ? 1
          : api.difficulty() === 'nightmare'
            ? 3
            : 2;
        const points = [
          new THREE.Vector3(17, 0, -34),
          new THREE.Vector3(39, 0, -33),
          new THREE.Vector3(39, 0, -12),
        ];
        const capacity = Math.max(
          0,
          4 - api.enemies().filter((e) => !e.dead && !e.objectiveBoss).length
        );
        for (const point of points
          .filter((p) => p.distanceTo(position) > 9)
          .slice(0, Math.min(count, capacity)))
          api.warn(point, 1.8, () => {
            if (
              stage === 'guardian' &&
              boss &&
              !boss.dead &&
              !support.states.relay &&
              api.enemies().filter((e) => !e.dead && !e.objectiveBoss).length < 4
            )
              arrive('droid', point.x, point.z);
          });
        if (capacity > 0)
          api.radio('REX', 'The dispatch relay is still active. Guardian escorts inbound!');
      }
    }
    if (boss && !boss.dead) boss.phaseTwo = boss.hp < boss.maxHp * 0.5;
    if (stage === 'guardian' && !vented && position.distanceTo(coolingPoint) < 3.5) {
      prompt = holdPrompt('release arena coolant', charge, 1);
      charge = working ? charge + dt : 0;
      if (charge > 1) controlHit(cooling.object, 70);
    }
    if (stage === 'guardian' && boss?.dead) {
      gate(escapeDoor, true);
      transition('escape', 'Guardian down. Reactor is going critical—get to the gunship!');
      gunship.position.set(31, 12, 37);
    }
    if (stage === 'escape') {
      extraction -= dt;
      gunship.position.y = Math.max(1, gunship.position.y - dt * 4);
      ventClock -= dt;
      if (ventClock <= 0) {
        ventClock = 4;
        const point = new THREE.Vector3(
          30 + (ventIndex % 2 ? 2 : -2),
          0,
          [-1, 7, 15, 23][ventIndex++ % 4]
        );
        api.warn(point, 2, () => {
          if (position.distanceTo(point) < 3) api.harm(30, point, true);
        });
      }
      if (position.distanceTo(exit) < 5) {
        prompt = holdPrompt('board gunship', charge, 2);
        charge = working ? charge + dt : 0;
        if (charge >= 2)
          api.finish(
            true,
            'Furnace Nine is out of action. Anakin, Rex and the surviving detachment escaped aboard the gunship.'
          );
      }
      if (extraction <= 0)
        api.finish(false, 'The reactor failed before the team reached extraction.');
    } else {
      gunship.position.set(-27, Math.max(12, 30 - intro * 2), 40);
    }
    api.prompt(supportPrompt || prompt);
    return true;
  }
  function frame(camera, dt) {
    if (!enabled || stage !== 'intro') return false;
    const t = Math.min(1, intro / 7);
    const eased = t * t * (3 - 2 * t);
    camera.position.copy(introPath.getPoint(eased));
    camera.lookAt(-24, 2, 18 - eased * 5);
    sceneCopy.textContent =
      t < 0.35
        ? 'GEONOSIS · THE SECOND REPUBLIC ASSAULT'
        : t < 0.72
          ? 'REX: We breach the blast door, then shut down the assembly line.'
          : 'ANAKIN: Stay close. We get everyone out together.';
    camera.fov = 58;
    camera.updateProjectionMatrix();
    return true;
  }
  return {
    enabled,
    reset,
    update,
    target,
    controlHit,
    completeChallenge,
    frame,
    skip,
    checkpointAnchor() {
      const anchors = {
        assault: [-27, 0, 33],
        assembly: [-27, 0, 12],
        crossing: [-26, 0, -12],
        guardian: [20, 0, -24],
        escape: [30, 0, 3],
      };
      return new THREE.Vector3(...(anchors[stage] || anchors.assault));
    },
    get completedStages() {
      return Math.max(
        0,
        ['intro', 'assault', 'assembly', 'crossing', 'guardian', 'escape'].indexOf(stage) - 1
      );
    },
    get cinematic() {
      return enabled && stage === 'intro';
    },
    get stage() {
      return stage;
    },
    get complete() {
      return enabled && stage === 'escape';
    },
    get supportKey() {
      return JSON.stringify(support.states);
    },
    snapshot() {
      return enabled
        ? {
            stage,
            clock,
            charge,
            stopped,
            bridgeGone,
            bridgeClock,
            vented,
            extraction,
            ventClock,
            ventIndex,
            escortClock,
            support: support.snapshot(),
          }
        : null;
    },
    restore(saved) {
      if (!enabled || !saved) return;
      ({
        stage,
        clock,
        charge,
        stopped,
        bridgeGone,
        bridgeClock,
        vented,
        extraction,
        ventClock,
        ventIndex,
      } = saved);
      support.restore(saved.support);
      escortClock = saved.escortClock ?? 14;
      ventClock = saved.ventClock ?? 0;
      ventIndex = saved.ventIndex ?? 0;
      if (stage === 'escape') gunship.position.set(31, 1, 37);
      if (cooling) cooling.object.userData.hp = vented ? 0 : 70;
      fallingBridge.forEach((p) => (p.visible = false));
      scenePanel.hidden = true;
      document.body.classList.remove('cinematic-active');
      api.cameraReset();
      defenders = api.enemies().filter((e) => e.foundryDefender && !e.dead);
      boss = api.enemies().find((e) => e.objectiveBoss && !e.dead) || null;
      if (boss) boss.foundryBoss = true;
      gate(door, stage !== 'assault', true);
      gate(escapeDoor, stage === 'escape', true);
      if (bridgeGone) {
        terrain.removeSurface(bridge);
        bridgeParts.forEach((p) => (p.visible = false));
      }
      api.routes();
    },
    get signals() {
      return signalLights.map((s, i) => ({
        ...s,
        status:
          i === 0
            ? stage === 'intro'
              ? 'locked'
              : stage === 'assault'
                ? 'ready'
                : 'complete'
            : i === 1
              ? ['intro', 'assault'].includes(stage)
                ? 'locked'
                : stage === 'assembly'
                  ? 'ready'
                  : 'complete'
              : vented
                ? 'complete'
                : stage === 'guardian'
                  ? 'ready'
                  : 'locked',
      }));
    },
    get meshes() {
      if (!enabled) return [];
      root.updateMatrixWorld(true);
      const result = [];
      root.traverse((o) => {
        if (o.isMesh && !o.userData.noCombatCollision) {
          let visible = true;
          for (let p = o; p; p = p.parent) if (!p.visible) visible = false;
          if (visible) result.push(o);
        }
      });
      return [...result, ...support.meshes];
    },
  };
}
