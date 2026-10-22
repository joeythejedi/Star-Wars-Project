import { THREE, material, mesh, box } from './frontlines-primitives.js';
import { ellipsoid, rod, consolidateRig } from './frontlines-models.js';
import { overlapsBody } from './frontlines-collision.js';

const populations = {
  'geonosis-foundry': ['Assembly service droid', 'droid'],
  coruscant: ['Coruscant commuter', 'civilian'],
  venator: ['Hangar technician', 'worker'],
  'ord-mantell-train': ['Freight crew', 'worker'],
  geonosis: ['Geonosian worker', 'worker'],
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
  malastare: ['Dug maintenance worker', 'critter'],
  mustafar: ['Mining service droid', 'droid'],
  'invisible-hand': ['Non-combat service droid', 'droid'],
};
function buildBystander(scene, kind, index) {
  const root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  scene.add(root);
  root.userData.dynamic = true;
  const cloth = material(['#787c79', '#8b6e54', '#687d86', '#8a8271'][index % 4]),
    skin = material(
      kind === 'rodian'
        ? '#729879'
        : kind === 'twilek'
          ? '#8db3be'
          : kind === 'tall'
            ? '#b7b9ac'
            : '#b7a68a'
    ),
    dark = material('#303d42'),
    fur = material('#746045');
  const legs = [],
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
    const tall = kind === 'tall',
      h = tall ? 2.5 : wookiee ? 2.45 : 1.8;
    ellipsoid(
      body,
      wookiee ? fur : cloth,
      [wookiee ? 0.36 : 0.25, h * 0.27, 0.22],
      [0, h * 0.57, 0]
    );
    ellipsoid(body, wookiee ? fur : skin, [0.18, tall ? 0.27 : 0.21, 0.18], [0, h, 0]);
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.14, h * 0.37, 0);
      body.add(leg);
      rod(leg, wookiee ? fur : dark, [0, 0, 0], [0, -h * 0.36, 0], 0.085);
      legs.push(leg);
      rod(
        body,
        wookiee ? fur : cloth,
        [side * 0.24, h * 0.8, 0],
        [side * 0.3, h * 0.4, -0.04],
        0.075
      );
    }
    if (kind === 'twilek')
      for (const side of [-1, 1])
        rod(body, skin, [side * 0.15, h, 0.08], [side * 0.19, h - 0.5, 0.16], 0.075, 0.025);
    if (kind === 'rodian') {
      for (const side of [-1, 1])
        ellipsoid(body, dark, [0.065, 0.07, 0.045], [side * 0.12, h + 0.02, -0.15]);
      rod(body, skin, [0, h - 0.04, -0.14], [0, h - 0.04, -0.28], 0.045);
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
  });
  return { root, body, legs };
}
export function createAmbientLife(scene, planet, terrain, obstacles, layout) {
  const [name, kind] = populations[planet.id] || ['Local worker', 'worker'];
  let seed = [...planet.id].reduce((n, c) => n * 7 + c.charCodeAt(0), 17) >>> 0;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const staticBlocked = (x, z, r = 0.35) =>
    obstacles.some((o) => !o.ambient && overlapsBody(o, x, z, r, 0, 2.3));
  const safe = (x, z) =>
    Math.abs(x) < 45 &&
    z > -50 &&
    z < 39 &&
    terrain.floorAt(x, z, 0.5) !== null &&
    !staticBlocked(x, z);
  const civilians = [];
  for (let i = 0; i < 6; i++) {
    let point = null;
    for (let attempt = 0; attempt < 180; attempt++) {
      const x = -40 + random() * 80,
        z = -46 + random() * 80;
      if (
        safe(x, z) &&
        [layout.spawn, layout.exit, layout.uplink, ...layout.nodes].every(
          ([a, b]) => Math.hypot(a - x, b - z) > 5
        ) &&
        civilians.every((c) => Math.hypot(c.home.x - x, c.home.z - z) > 2)
      ) {
        point = new THREE.Vector3(x, 0, z);
        break;
      }
    }
    if (!point) continue;
    const rig = buildBystander(scene, kind, i),
      collider = {
        x: point.x,
        z: point.z,
        w: 0.23,
        d: 0.23,
        h: ['tall', 'wookiee'].includes(kind)
          ? 2.8
          : ['grazer', 'critter', 'droid'].includes(kind)
            ? 1
            : 2.1,
        ambient: true,
      };
    rig.root.position.copy(point);
    obstacles.push(collider);
    civilians.push({
      ...rig,
      home: point.clone(),
      target: point.clone(),
      collider,
      mood: 'idle',
      timer: 2 + random() * 3,
      phase: random() * 6,
      name,
    });
  }
  function move(c, dx, dz) {
    const p = c.root.position;
    if (safe(p.x + dx, p.z)) p.x += dx;
    if (safe(p.x, p.z + dz)) p.z += dz;
    c.collider.x = p.x;
    c.collider.z = p.z;
  }
  return {
    civilians,
    reset() {
      for (const c of civilians) {
        c.root.position.copy(c.home);
        c.target.copy(c.home);
        c.mood = 'idle';
        c.timer = 1;
        c.collider.x = c.home.x;
        c.collider.z = c.home.z;
      }
    },
    update(dt, player, enemies, combat = false) {
      for (const c of civilians) {
        c.timer -= dt;
        const p = c.root.position,
          near = player.distanceTo(p),
          threat =
            near < 5 ||
            (combat && near < 20) ||
            enemies.some((e) => !e.dead && e.root.position.distanceTo(p) < 6);
        if (threat && c.mood !== 'hiding' && (c.mood !== 'fleeing' || c.timer <= 0)) {
          let best = null,
            score = -Infinity;
          for (let attempt = 0; attempt < 24; attempt++) {
            const a = random() * Math.PI * 2,
              r = 6 + random() * 9,
              x = p.x + Math.cos(a) * r,
              z = p.z + Math.sin(a) * r;
            if (!safe(x, z)) continue;
            const cover = obstacles.some(
              (o) => !o.ambient && o.h > 1 && Math.hypot(o.x - x, o.z - z) < 5
            );
            const s = Math.hypot(x - player.x, z - player.z) + (cover ? 8 : 0);
            if (s > score) {
              score = s;
              best = new THREE.Vector3(x, 0, z);
            }
          }
          if (best) {
            c.target.copy(best);
            c.mood = 'fleeing';
            c.timer = 3;
          }
        }
        if (c.mood === 'hiding' && c.timer <= 0 && near > 9) {
          c.mood = 'idle';
          c.timer = 4;
        }
        if (c.mood === 'idle' && c.timer <= 0) {
          const x = c.home.x + (random() - 0.5) * 7,
            z = c.home.z + (random() - 0.5) * 7;
          if (safe(x, z)) c.target.set(x, 0, z);
          c.timer = 4 + random() * 4;
        }
        const delta = c.target.clone().sub(p);
        delta.y = 0;
        const distance = delta.length();
        if (distance > 0.3 && c.mood !== 'hiding') {
          delta.normalize();
          const speed = c.mood === 'fleeing' ? 3.7 : 1;
          const before = p.clone();
          move(c, delta.x * dt * speed, delta.z * dt * speed);
          c.root.rotation.y = Math.atan2(-delta.x, -delta.z);
          c.phase += dt * (c.mood === 'fleeing' ? 13 : 6);
          c.legs.forEach((leg, i) => (leg.rotation.x = Math.sin(c.phase + i * Math.PI) * 0.5));
          if (p.distanceTo(before) < 0.001 && c.timer <= 0) {
            c.target.copy(p);
            c.mood = 'hiding';
            c.timer = 4;
          }
        } else if (c.mood === 'fleeing') {
          c.mood = 'hiding';
          c.timer = 5;
        }
        c.body.rotation.x = c.mood === 'hiding' ? 0.3 : 0;
        c.body.position.y = c.mood === 'hiding' ? -0.18 : 0;
        if (near < 3 && c.mood === 'hiding') {
          c.mood = 'idle';
          c.timer = 0;
        }
      }
    },
  };
}
