import { wildlifeIntent, wildlifePredatorThreat, createWildlifeNest } from './wildlife-ecology.js';
import { createCivilianActivity } from './civilian-activities.js';
import { finishAmbientMotion, resetAmbientMotion } from './ambient-motion.js';
import { ambientResident, backgroundPoint } from './ambient-populations.js';
import { residentShape, residentSkin, dressResident } from './ambient-resident-models.js';
import { holdPrompt } from '../../ui/interaction-prompt.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from '../../characters/models/frontlines-models.js';
import { overlapsBody } from '../geometry/frontlines-collision.js';
import { createNavigator } from '../geometry/frontlines-terrain.js';
import { wildlifeProfile, buildWildlife } from './frontlines-wildlife.js';
import { wildlifeProfilesFor } from './wildlife-content.js';
import { buildHabitatWildlife } from './habitat-wildlife.js';

const populations = {
  'bracca-breaker-yard': ['Salvage crew', 'worker'],
  'geonosis-canyon-front': ['Geonosian foundry worker', 'geonosian'],
  'ryloth-canal-front': ['Twi’lek warehouse worker', 'twilek'],
  'muunilinst-western-front': ['Muun bank attendant', 'muun'],
  'daro-relay-yard': ['Clone maintenance crew', 'clone'],
  'felucia-medical-grove': ['Field medical droid', 'droid'],
  'vanqor-ravine-trail': ['Ravine scavenger', 'critter'],
  'hoth-sled-trail': ['Snow burrower', 'critter'],
  'tatooine-basin-trail': ['Basin womp rat', 'critter'],
  'kashyyyk-shadow-track': ['Wookiee trail keeper', 'wookiee'],
  'kamino-records-wing': ['Kaminoan archive researcher', 'kaminoan'],
  'nalhutta-canals': ['Dock worker', 'worker'],
  'sullust-relay': ['Survey maintenance droid', 'droid'],
  'iktotch-observatory': ['Observatory technician', 'worker'],
  'aleen-relief': ['Relief worker', 'civilian'],
  'skako-signal-vault': ['Vault service droid', 'droid'],
  'umbara-command-court': ['Night crawler', 'critter'],
  'florrum-pirate-haven': ['Haven mechanic', 'worker'],
  'wasskah-hunting-camp': ['Canopy critter', 'critter'],
  'metalorn-assembly': ['Assembly service droid', 'droid'],
  'geonosis-spire-court': ['Hive maintenance droid', 'droid'],
  'dantooine-outpost': ['Outpost farmer', 'civilian'],
  'maridun-refuge': ['Refuge attendant', 'civilian'],
  'moncala-galleries': ['Gallery maintenance droid', 'droid'],
  'mygeeto-interchange': ['Tramway worker', 'worker'],
  'geonosis-catacombs': ['Survey service droid', 'droid'],
  'kamino-annex': ['Annex medical technician', 'tall'],
  'utapau-basin': ['Pau’an basin worker', 'tall'],
  'florrum-salvage': ['Salvage worker', 'worker'],
  'concordia-foundry': ['Mine maintenance droid', 'droid'],
  'anaxes-command': ['Command service droid', 'droid'],
  'vader-fortress': ['Fortress maintenance droid', 'droid'],
  'felucia-farmstead': ['Felucian farm resident', 'civilian'],
  'dathomir-sanctuary': ['Sanctuary scavenger', 'critter'],
  'jedi-temple': ['Temple archivist', 'civilian'],
  'geonosis-foundry': ['Assembly service droid', 'droid'],
  coruscant: ['Coruscant commuter', 'civilian'],
  venator: ['Hangar technician', 'worker'],
  'ord-mantell-train': ['Freight crew', 'worker'],
  geonosis: ['Assembly service droid', 'droid'],
  felucia: ['Felucian marsh grazer', 'grazer'],
  kashyyyk: ['Wookiee villager', 'wookiee'],
  ryloth: ['Twi’lek civilian', 'twilek'],
  rodia: ['Rodian civilian', 'rodian'],
  naboo: ['Naboo civilian', 'civilian'],
  kamino: ['Kaminoan technician', 'tall'],
  dathomir: ['Dathomir scavenger', 'grazer'],
  ilum: ['Ice-cave critter', 'critter'],
  umbara: ['Umbaran night grazer', 'grazer'],
  serenno: ['Serenno resident', 'civilian'],
  muunilinst: ['Muun bank clerk', 'tall'],
  teth: ['Monastery attendant', 'civilian'],
  'skako-minor': ['Refinery technician', 'worker'],
  mandalore: ['Mandalorian resident', 'civilian'],
  mygeeto: ['Banking district worker', 'worker'],
  'cato-neimoidia': ['Neimoidian clerk', 'tall'],
  saleucami: ['Homestead settler', 'civilian'],
  anaxes: ['Shipyard engineer', 'worker'],
  utapau: ['Pau’an dock worker', 'tall'],
  malastare: ['Circuit technician', 'worker'],
  mustafar: ['Mining service droid', 'droid'],
  'invisible-hand': ['Non-combat service droid', 'droid'],
};
export function buildBystander(scene, kind, index) {
  const root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  scene.add(root);
  root.userData.dynamic = true;
  const cloth = material(
      (kind === 'kaminoan'
        ? ['#e4e6df', '#cad9df', '#d4e0db', '#e9e4d8']
        : ['#787c79', '#8b6e54', '#687d86', '#8a8271'])[index % 4]
    ),
    skin = material(residentSkin(kind, index)),
    dark = material('#303d42'),
    fur = material('#746045');
  const arms = [],
    legs = [],
    animal = ['grazer', 'critter'].includes(kind),
    wookiee = kind === 'wookiee',
    droid = kind === 'droid';
  if (animal) {
    ellipsoid(body, fur, [0.45, 0.3, 0.65], [0, 0.5, 0]);
    ellipsoid(body, skin, [0.2, 0.22, 0.25], [0, 0.65, -0.65]);
    for (const x of [-0.3, 0.3])
      for (const z of [-0.38, 0.38]) {
        const leg = new THREE.Group();
        leg.position.set(x, 0.45, z);
        body.add(leg);
        rod(leg, fur, [0, 0, 0], [0, -0.4, 0], 0.06);
        legs.push(leg);
      }
    rod(body, fur, [0, 0.55, 0.5], [0.1, 0.7, 1.1], 0.06, 0.015);
  } else if (droid) {
    box(body, cloth, [0.65, 0.6, 0.55], [0, 0.4, 0]);
    ellipsoid(body, dark, [0.2, 0.17, 0.18], [0, 0.85, -0.15]);
    box(body, material('#81b5ce', { emissive: '#4b829d' }), [0.2, 0.05, 0.03], [0, 0.88, -0.31]);
    for (const x of [-0.35, 0.35])
      mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 12), dark, body, x, 0.2, 0).rotation.z =
        Math.PI / 2;
  } else {
    const h = wookiee ? 2.45 : residentShape(kind).height,
      torsoTop = h - residentShape(kind).neck - 0.22,
      legTop = h * 0.37;
    ellipsoid(
      body,
      wookiee ? fur : cloth,
      [wookiee ? 0.36 : 0.25, (torsoTop - legTop) / 2, 0.22],
      [0, (torsoTop + legTop) / 2, 0]
    );
    dressResident(body, kind, index, wookiee ? fur : skin, cloth, dark, h);
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.14, h * 0.37, 0);
      body.add(leg);
      rod(
        leg,
        wookiee ? fur : dark,
        [0, 0, 0],
        kind === 'dug' ? [0, 0.17, -0.25] : [0, -h * 0.36, 0],
        0.085
      );
      legs.push(leg);
      if (kind !== 'dug') {
        const arm = new THREE.Group();
        arm.position.set(side * 0.24, torsoTop - 0.08, 0);
        arm.userData.dynamic = true;
        body.add(arm);
        rod(
          arm,
          wookiee ? fur : cloth,
          [0, 0, 0],
          [side * 0.06, h * 0.4 - torsoTop + 0.08, -0.04],
          0.075
        );
        arms.push(arm);
      }
    }
    if (wookiee) {
      rod(body, cloth, [-0.3, h * 0.8, -0.23], [0.28, h * 0.42, -0.23], 0.065);
      for (let i = 0; i < 7; i++)
        box(body, dark, [0.08, 0.12, 0.05], [-0.27 + i * 0.08, h * 0.78 - i * 0.12, -0.25]);
    }
  }
  consolidateRig(body);
  root.traverse((o) => {
    o.userData.noCombatCollision = true;
    o.userData.noMovementCollision = true;
  });
  return { root, body, legs, arms };
}
export function createAmbientLife(
  scene,
  planet,
  terrain,
  obstacles,
  layout,
  { wildlifeOnly = false } = {}
) {
  const [name, kind] = populations[planet.id] || ['Local worker', 'worker'];
  const fauna = wildlifeProfile(planet.id);
  let seed = [...planet.id].reduce((n, c) => n * 7 + c.charCodeAt(0), 17) >>> 0;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const staticBlocked = (x, z, r = 0.4) =>
    obstacles.some((o) => !o.ambient && overlapsBody(o, x, z, r, 0, 2.3));
  const anchors = [layout.spawn, layout.exit, layout.uplink, ...layout.nodes];
  const safe = (x, z) =>
    Math.abs(x) < 45 &&
    z > -50 &&
    z < 39 &&
    terrain.floorAt(x, z, 0.6) !== null &&
    !staticBlocked(x, z);
  const awayFromObjectives = (x, z) => backgroundPoint(x, z, layout);
  const navigation = createNavigator(
    (x, z) => (safe(x, z) && awayFromObjectives(x, z) ? terrain.floorAt(x, z) : null),
    staticBlocked
  );
  const civilians = [];
  let clock = 0,
    routeClock = 0,
    interaction = null,
    evacuation = false;
  const noises = [];
  for (let i = 0; i < (wildlifeOnly ? 0 : fauna ? 9 : 6); i++) {
    const animal = !!fauna && (i >= 4 || ['grazer', 'critter'].includes(kind));
    let point = null;
    for (let attempt = 0; attempt < 200; attempt++) {
      const x = -40 + random() * 80,
        z = -46 + random() * 80;
      if (
        safe(x, z) &&
        awayFromObjectives(x, z) &&
        civilians.every((c) => Math.hypot(c.home.x - x, c.home.z - z) > 2)
      ) {
        point = new THREE.Vector3(x, 0, z);
        break;
      }
    }
    if (!point) continue;
    const [localName, localKind] = ambientResident(planet.id, i) || [name, kind];
    const rig = animal ? buildWildlife(scene, fauna) : buildBystander(scene, localKind, i);
    const collider = {
      x: point.x,
      z: point.z,
      w: 0.3,
      d: 0.3,
      h: animal ? 1.2 : 2.8,
      ambient: true,
      disabled: true,
    };
    obstacles.push(collider);
    rig.root.position.copy(point);
    civilians.push({
      ...rig,
      home: point.clone(),
      target: point.clone(),
      collider,
      animal,
      ecologySpecies: animal ? fauna[1] : null,
      name: animal ? fauna[0] : localName,
      localSpecies: animal ? null : localKind,
      nonBlocking: true,
      mood: 'idle',
      timer: 1 + random() * 3,
      phase: random() * 6,
      alarmUntil: 0,
      rethink: 0,
      stuck: 0,
      helped: false,
      progress: 0,
    });
  }
  for (const [index, citizen] of civilians.entries())
    if (
      safe(citizen.home.x, citizen.home.z - 1.2) &&
      awayFromObjectives(citizen.home.x, citizen.home.z - 1.2)
    )
      citizen.activity = createCivilianActivity(scene, citizen, planet.id, index);
  const additions = wildlifeProfilesFor(planet.id);
  const safeFor = (c, x, z) =>
    (!c.habitat ||
      (x >= c.habitat.minX && x <= c.habitat.maxX && z >= c.habitat.minZ && z <= c.habitat.maxZ)) &&
    safe(x, z) &&
    awayFromObjectives(x, z) &&
    (!c.clearance ||
      (!staticBlocked(x, z, c.clearance) &&
        terrain.floorAt(x, z, c.clearance) !== null &&
        awayFromObjectives(x, z)));
  const faunaNavigators = new Map(
    additions.map((profile) => [
      profile.species,
      createNavigator(
        (x, z) => (safeFor(profile, x, z) ? terrain.floorAt(x, z) : null),
        (x, z) => staticBlocked(x, z, profile.clearance)
      ),
    ])
  );
  const navigatorFor = (c) => faunaNavigators.get(c.species) || navigation;
  const clearFaunaNavigation = () => faunaNavigators.forEach((n) => n.clear());
  const localEscapePoints = (c, x, z) =>
    Array.from({ length: 12 }, (_, i) => {
      const angle = (i * Math.PI) / 6;
      return new THREE.Vector3(x + Math.cos(angle) * 1.2, 0, z + Math.sin(angle) * 1.2);
    }).filter((p) =>
      [1 / 3, 2 / 3, 1].every((t) => safeFor(c, x + (p.x - x) * t, z + (p.z - z) * t))
    );
  for (const addition of additions) {
    let centre = null;
    for (let i = 0; i < addition.count; i++) {
      let point = null;
      for (let attempt = 0; attempt < 300; attempt++) {
        const x = centre
            ? centre.x + (random() - 0.5) * 9
            : addition.habitat
              ? addition.habitat.minX + random() * (addition.habitat.maxX - addition.habitat.minX)
              : -38 + random() * 76,
          z = centre
            ? centre.z + (random() - 0.5) * 9
            : addition.habitat
              ? addition.habitat.minZ + random() * (addition.habitat.maxZ - addition.habitat.minZ)
              : -44 + random() * 76;
        if (
          safeFor(addition, x, z) &&
          awayFromObjectives(x, z) &&
          localEscapePoints(addition, x, z).length > 0 &&
          civilians.every((c) => Math.hypot(c.home.x - x, c.home.z - z) > 2.2)
        ) {
          point = new THREE.Vector3(x, terrain.floorAt(x, z), z);
          break;
        }
      }
      if (!point) continue;
      centre ||= point.clone();
      const rig = buildHabitatWildlife(scene, addition, addition.scales[i]);
      rig.root.position.copy(point);
      // These shy animals add life without occupying a corridor or blocking a shot.
      const collider = { x: point.x, z: point.z, w: 0, d: 0, h: 0, ambient: true, disabled: true };
      civilians.push({
        ...rig,
        home: point.clone(),
        target: point.clone(),
        collider,
        animal: true,
        species: addition.species,
        habitat: addition.habitat,
        clearance: addition.clearance,
        nonBlocking: true,
        name: addition.name,
        mood: 'idle',
        timer: 1 + random() * 3,
        phase: random() * 6,
        alarmUntil: 0,
        rethink: 0,
        stuck: 0,
        helped: false,
        progress: 0,
      });
    }
  }
  const nested = new Set();
  for (const c of civilians)
    if (c.animal && !nested.has(c.species || c.ecologySpecies)) {
      c.nest = createWildlifeNest(scene, c);
      if (c.nest) nested.add(c.species || c.ecologySpecies);
    }
  function protectedFrom(point, threat) {
    const delta = threat.clone().sub(point),
      length = delta.length();
    if (!length) return false;
    for (let t = 0.5; t < length - 0.5; t += 0.5) {
      const x = point.x + (delta.x * t) / length,
        z = point.z + (delta.z * t) / length;
      if (staticBlocked(x, z, 0.05)) return true;
    }
    return false;
  }
  function shelter(c, threat) {
    let best = null,
      score = -Infinity;
    // Sample actual back faces of cover as well as open escape positions.
    const candidates = obstacles
      .filter(
        (o) =>
          !o.ambient &&
          !o.disabled &&
          o.h > 1 &&
          Math.hypot(o.x - c.root.position.x, o.z - c.root.position.z) < 16
      )
      .slice(0, 28)
      .map((o) => {
        const d = new THREE.Vector3(o.x - threat.x, 0, o.z - threat.z).normalize();
        return new THREE.Vector3(o.x + d.x * (o.w + 1.1), 0, o.z + d.z * (o.d + 1.1));
      });
    for (let i = 0; i < 18; i++) {
      const a = random() * Math.PI * 2,
        r = 5 + random() * 10;
      candidates.push(
        c.root.position.clone().add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r))
      );
    }
    for (const p of candidates) {
      if (!safeFor(c, p.x, p.z) || !awayFromObjectives(p.x, p.z)) continue;
      const value =
        p.distanceTo(threat) -
        p.distanceTo(c.root.position) * 0.35 +
        (protectedFrom(p, threat) ? 18 : 0);
      if (value > score) {
        best = p;
        score = value;
      }
    }
    if (c.species && best) {
      const direction = navigatorFor(c).direction(c.root.position, best);
      if (
        direction.lengthSq() < 0.0001 ||
        !safeFor(c, c.root.position.x + direction.x * 0.2, c.root.position.z + direction.z * 0.2)
      ) {
        // A coarse navigation grid can miss a small refuge beside a tree or console.
        // Skitter to nearby supported cover rather than pushing against its collider.
        best =
          localEscapePoints(c, c.root.position.x, c.root.position.z).sort(
            (a, b) =>
              b.distanceTo(threat) +
              (protectedFrom(b, threat) ? 18 : 0) -
              (a.distanceTo(threat) + (protectedFrom(a, threat) ? 18 : 0))
          )[0] || c.root.position;
      }
    }
    if (best) c.target.copy(best);
    c.mood = 'fleeing';
    c.rethink = 2;
  }
  function noise(point, radius = 22) {
    // Coalesce automatic fire rather than allocating an event for every bolt.
    const nearby = noises.find((n) => n.point.distanceTo(point) < 5);
    if (nearby) {
      nearby.until = clock + 1;
      nearby.radius = Math.max(radius, nearby.radius);
    } else {
      if (noises.length >= 12) noises.shift();
      noises.push({ point: point.clone(), radius, until: clock + 1 });
    }
  }
  function evacuationTarget(c, origin) {
    const candidates = [];
    for (let x = -42; x <= 42; x += 6)
      for (let z = -46; z <= 38; z += 6) {
        if (!safeFor(c, x, z) || !awayFromObjectives(x, z)) continue;
        const point = new THREE.Vector3(x, c.home.y, z);
        const travel = point.distanceTo(c.root.position);
        if (travel < 8 || travel > 48) continue;
        candidates.push({
          point,
          score:
            point.distanceTo(origin) + Math.min(25, point.distanceTo(c.home)) * 0.5 - travel * 0.15,
        });
      }
    const navigator = navigatorFor(c);
    for (const { point } of candidates.sort((a, b) => b.score - a.score).slice(0, 12)) {
      const direction = navigator.direction(c.root.position, point);
      if (
        direction.lengthSq() > 0.0001 &&
        safeFor(c, c.root.position.x + direction.x * 0.2, c.root.position.z + direction.z * 0.2)
      ) {
        c.target.copy(point);
        c.mood = 'fleeing';
        return;
      }
    }
    shelter(c, origin);
  }
  function gunfire(origin) {
    noise(origin, 24);
    if (evacuation) return;
    evacuation = true;
    for (const c of civilians) {
      if (!c.root.visible) continue;
      c.evacuating = true;
      c.evacuated = false;
      c.evacuationAttempts = 0;
      c.evacuationOrigin = origin.clone();
      c.alarmUntil = clock + 99999;
      evacuationTarget(c, origin);
    }
  }
  function reset() {
    noises.length = 0;
    clock = routeClock = 0;
    evacuation = false;
    interaction = null;
    navigation.clear();
    clearFaunaNavigation();
    for (const c of civilians) {
      // Other battlefield controllers may have placed machinery since construction.
      if (!safeFor(c, c.home.x, c.home.z)) {
        const alternate = Array.from({ length: 900 }, (_, i) => [
          -43 + (i % 30) * 3,
          -48 + Math.floor(i / 30) * 3,
        ]).find(([x, z]) => safeFor(c, x, z));
        if (alternate) c.home.set(alternate[0], 0, alternate[1]);
      }
      c.root.visible = safeFor(c, c.home.x, c.home.z);
      c.root.position.copy(c.home);
      c.target.copy(c.home);
      c.activity?.root.position.copy(c.home).add(new THREE.Vector3(0, 0, -1.2));
      c.activity?.update(0, false);
      c.body.position.y = 0;
      c.body.rotation.x = 0;
      c.resetAnimation?.();
      resetAmbientMotion(c);
      c.mood = 'idle';
      c.behaviour = '';
      delete c.ecologyOffset;
      if (c.nest) c.nest.position.copy(c.home);
      c.evacuating = c.evacuated = false;
      c.evacuationAttempts = 0;
      c.evacuationElapsed = 0;
      c.evacuationOrigin = null;
      c.timer = 1;
      c.alarmUntil = 0;
      c.helped = false;
      c.progress = 0;
      c.collider.disabled = c.nonBlocking || !c.root.visible;
      c.collider.x = c.home.x;
      c.collider.z = c.home.z;
    }
  }
  function update(dt, player, enemies, combat = false) {
    clock += dt;
    routeClock -= dt;
    if (routeClock <= 0) {
      navigation.clear();
      clearFaunaNavigation();
      routeClock = 3;
    }
    if (combat) noise(player, 20);
    for (let i = noises.length - 1; i >= 0; i--) if (noises[i].until < clock) noises.splice(i, 1);
    for (const c of civilians) {
      if (!c.root.visible) {
        c.activity?.update(0, false);
        continue;
      }
      c.timer -= dt;
      c.rethink -= dt;
      const p = c.root.position;
      const enemy = enemies.find((e) => !e.dead && e.root.position.distanceTo(p) < 8);
      const heard = noises.find((n) => n.point.distanceTo(p) < n.radius);
      const startled = c.animal && player.distanceTo(p) < 3;
      const threat =
        enemy?.root.position ||
        heard?.point ||
        (startled ? player : null) ||
        wildlifePredatorThreat(c, civilians);
      if (threat && !c.evacuating) {
        c.alarmUntil = clock + 10;
        if (c.rethink <= 0 && (c.mood !== 'hiding' || !protectedFrom(p, threat)))
          shelter(c, threat);
      }
      if (c.mood === 'hiding' && clock > c.alarmUntil) {
        c.mood = 'returning';
        c.target.copy(c.home);
        c.timer = 4;
      }
      const intent = wildlifeIntent(c, clock, civilians, safeFor);
      c.behaviour = intent?.mode || '';
      if (intent) c.target.set(intent.x, c.home.y, intent.z);
      if (!intent && c.mood === 'idle' && c.timer <= 0) {
        const leader = c.animal
          ? civilians.find(
              (other) => other.animal && other !== c && (!c.species || c.species === other.species)
            )
          : null;
        const center =
          leader && leader.root.position.distanceTo(c.home) < 9 ? leader.root.position : c.home;
        const x = center.x + (random() - 0.5) * 6,
          z = center.z + (random() - 0.5) * 6;
        if (c.activity && Math.floor(clock / 12) % 2 === 0) c.target.copy(c.home);
        else if (safeFor(c, x, z) && Math.hypot(x - c.home.x, z - c.home.z) < 5)
          c.target.set(x, c.home.y, z);
        c.timer = 4 + random() * 5;
      }
      const distance = p.distanceTo(c.target);
      if (c.evacuating) c.evacuationElapsed = (c.evacuationElapsed || 0) + dt;
      if (c.evacuating && (distance < 0.8 || c.evacuationElapsed >= 25)) {
        c.evacuated = true;
        c.root.visible = false;
        c.activity?.update(0, false);
        c.collider.disabled = true;
        continue;
      }
      let moving = false;
      if (distance > 0.45 && c.mood !== 'hiding') {
        const direction = navigatorFor(c).direction(p, c.target),
          speed = c.mood === 'fleeing' ? (c.animal ? 4.8 : 3.6) : 0.85;
        const before = p.clone(),
          step = dt * speed;
        if (safeFor(c, p.x + direction.x * step, p.z)) p.x += direction.x * step;
        if (safeFor(c, p.x, p.z + direction.z * step)) p.z += direction.z * step;
        c.root.rotation.y = Math.atan2(-direction.x, -direction.z);
        c.phase += p.distanceTo(before) * 4.8;
        c.legs.forEach((leg, i) => (leg.rotation.x = Math.sin(c.phase + (i % 2) * Math.PI) * 0.48));
        moving = p.distanceToSquared(before) >= 0.000001;
        c.stuck = !moving ? c.stuck + dt : 0;
        if (c.stuck > 2 && c.evacuating) {
          c.evacuationAttempts++;
          c.stuck = 0;
          if (c.evacuationAttempts >= 4) {
            c.evacuated = true;
            c.root.visible = false;
            c.collider.disabled = true;
          } else evacuationTarget(c, c.evacuationOrigin);
        } else if (c.stuck > 2) {
          c.target.copy(p);
          c.mood = 'hiding';
          c.stuck = 0;
          c.alarmUntil = Math.max(c.alarmUntil, clock + 3);
        }
      } else if (c.mood === 'fleeing') c.mood = 'hiding';
      else if (c.mood === 'returning') c.mood = 'idle';
      c.body.rotation.x =
        c.mood === 'hiding'
          ? 0.22
          : c.animal && distance < 0.5
            ? Math.sin(clock * 1.4 + c.phase) * 0.12
            : 0;
      c.body.position.y = c.mood === 'hiding' ? -0.16 : 0;
      if (!moving) c.legs.forEach((leg) => (leg.rotation.x = 0));
      c.animate?.({
        time: clock,
        phase: c.phase,
        moving,
        mood: c.mood,
        dt,
      });
      if (!moving && c.behaviour === 'feeding')
        c.body.rotation.x += 0.2 + Math.sin(clock * 2 + c.phase) * 0.06;
      if (!moving && c.behaviour === 'nesting') c.body.position.y -= 0.08;
      const working =
        !!c.activity &&
        c.mood === 'idle' &&
        !c.evacuating &&
        !threat &&
        p.distanceTo(c.home) < 0.6 &&
        !moving;
      c.activity?.update(dt, working);
      if (working) c.root.rotation.y = 0;
      finishAmbientMotion(c, dt);
      c.collider.x = p.x;
      c.collider.z = p.z;
    }
  }
  function assist(dt, player, working, busy = false) {
    const c =
      !busy &&
      civilians.find(
        (c) =>
          !c.animal &&
          !c.evacuating &&
          c.root.visible &&
          !c.helped &&
          player.distanceTo(c.root.position) < 2.8 &&
          clock > c.alarmUntil
      );
    if (interaction && interaction !== c) interaction.progress = 0;
    interaction = c || null;
    if (!c) return null;
    c.target.copy(c.root.position);
    c.progress = working ? Math.min(1.5, c.progress + dt) : 0;
    if (c.progress >= 1.5) {
      c.helped = true;
      c.mood = 'hiding';
      c.alarmUntil = clock + 99999;
      return { complete: true, name: c.name };
    }
    return {
      prompt: holdPrompt(`secure ${c.name.toLowerCase()}`, c.progress, 1.5),
    };
  }
  return {
    civilians,
    reset,
    update,
    noise,
    gunfire,
    assist,
    get rescued() {
      return civilians.filter((c) => c.helped).length;
    },
    snapshot() {
      return civilians.map((c) => ({
        helped: c.helped,
        position: c.root.position.toArray(),
        evacuating: !!c.evacuating,
        evacuated: !!c.evacuated,
        evacuationOrigin: c.evacuationOrigin?.toArray(),
      }));
    },
    restore(saved) {
      if (!Array.isArray(saved)) return;
      saved.slice(0, civilians.length).forEach((s, i) => {
        const c = civilians[i];
        if (s.helped === true) c.helped = true;
        if (
          Array.isArray(s.position) &&
          s.position.length === 3 &&
          s.position.every(Number.isFinite) &&
          safeFor(c, s.position[0], s.position[2])
        )
          c.root.position.fromArray(s.position);
        if (s.evacuating === true || s.evacuated === true) {
          evacuation = true;
          c.evacuating = true;
          c.evacuated = s.evacuated === true;
          c.evacuationOrigin =
            Array.isArray(s.evacuationOrigin) &&
            s.evacuationOrigin.length === 3 &&
            s.evacuationOrigin.every(Number.isFinite)
              ? new THREE.Vector3().fromArray(s.evacuationOrigin)
              : c.home.clone();
          c.alarmUntil = clock + 99999;
          if (c.evacuated) {
            c.root.visible = false;
            c.collider.disabled = true;
          } else evacuationTarget(c, c.evacuationOrigin);
        } else if (c.helped) {
          c.mood = 'hiding';
          c.target.copy(c.root.position);
          c.alarmUntil = clock + 99999;
        }
      });
    },
  };
}
