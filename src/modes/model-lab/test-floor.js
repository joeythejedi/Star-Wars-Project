// Single-model handling test. Reuse the arena's walkable footprint and the
// combat preview's actor poses. Only the practice targets take hits here.
import { THREE as T, box, material } from '../../world/geometry/frontlines-primitives.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
import { moveOnline, solidAt } from '../online/online-rules.js';

export function deckCover(scene, solids) {
  const group = new T.Group();
  const steel = material('#324052', { metalness: 0.56 }),
    edge = material('#667388'),
    stripe = material('#cd8435');
  for (const { x, z, w, h, d } of solids) {
    box(group, steel, [w, h, d], [x, h / 2, z]);
    box(group, edge, [w + 0.06, 0.118, d + 0.06], [x, h - 0.065, z]);
    box(group, stripe, [w + 0.04, 0.12, d + 0.04], [x, h * 0.69, z]);
    for (const s of [-1, 1])
      box(group, edge, [w + 0.08, h, 0.14], [x, h / 2, z + s * (d / 2 - 0.14)]);
  }
  consolidateRig(group);
  scene.add(group);
}

export const testViews = ['Follow', 'Side', 'Front', 'High'];

export function practiceFloor(scene, impacts) {
  const targets = new T.Group();
  const shell = material('#323e51', { metalness: 0.4 }),
    light = material('#ffb942', { emissive: '#f68521', emissiveIntensity: 1.5 });
  for (const [x, z] of [
    [0, -17],
    [-10, -9],
    [10, -9],
    [-8, 15],
    [8, 15],
  ]) {
    const target = new T.Group();
    target.position.set(x, 0, z);
    box(target, shell, [1.7, 0.23, 1.7], [0, 0.115, 0]);
    box(target, shell, [1.25, 2.05, 1.25], [0, 1.15, 0]);
    for (const y of [0.4, 1.4, 1.7]) box(target, light, [1.28, 0.115, 1.28], [0, y, 0]);
    targets.add(target);
  }
  consolidateRig(targets);
  scene.add(targets);
  let hits = 0,
    nextShot = 0;
  function reset(active) {
    targets.visible = active;
    hits = nextShot = 0;
    for (const t of targets.children) {
      t.visible = true;
      t.userData.restore = 0;
    }
  }
  function step(round, dt, input, giant, pair, useHero) {
    const { hero, match, enemy } = round;
    match.time += dt;
    const turn = input.turn || 0;
    hero.yaw += turn * dt * (giant ? 1.8 : 2.5);
    const fx = -Math.sin(hero.yaw),
      fz = -Math.cos(hero.yaw);
    const charging = giant && input.fire;
    const forward = charging ? 1 : input.forward,
      side = charging ? 0 : input.side;
    const speed = ((charging ? 21 : giant ? 8 : 6) * dt) / Math.max(1, Math.hypot(forward, side));
    moveOnline(
      hero,
      (fx * forward - fz * side) * speed,
      (fz * forward + fx * side) * speed,
      match.solids,
      giant ? 5.6 : 1
    );
    if (giant) {
      const state = enemy.arenaGiant.state;
      state.time = match.time;
      state.bossYaw = hero.yaw + Math.PI;
      state.boss.x = hero.x;
      state.boss.z = hero.z;
      state.attack = forward || side ? { name: 'charge', age: match.time, duration: 1 } : null;
      state.recovery = charging ? 1 : 0;
      state.hazards.length = 0;
    } else if (input.fire && match.time >= nextShot) {
      nextShot = match.time + 0.17;
      for (const p of pair) (useHero ? p.hero : p.enemy).lastShot = match.time;
      const shot = {
        x: hero.x + fx,
        y: 1.48,
        z: hero.z + fz,
        vx: fx * 62,
        vy: 0,
        vz: fz * 62,
        color: '#ff9c4b',
      };
      match.bolts.push(shot);
      impacts.muzzle(new T.Vector3(shot.x, shot.y, shot.z), shot.color);
    }
    function hit(point, radius) {
      const t = targets.children.find(
        (t) => t.visible && Math.hypot(t.position.x - point.x, t.position.z - point.z) < radius
      );
      if (!t) return false;
      t.visible = false;
      t.userData.restore = match.time + 3;
      hits++;
      impacts.blast(t.position.clone().setY(1.1), 0.81);
      return true;
    }
    if (charging) hit({ x: hero.x + 6 * fx, z: hero.z + 6 * fz }, 3.35);
    for (const t of targets.children) if (match.time >= t.userData.restore) t.visible = true;
    match.bolts = match.bolts.filter((b) => {
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      if (hit(b, 0.93)) return false;
      if (!solidAt(match.solids, b.x, b.z, 0.1, b.y)) return true;
      impacts.hit(new T.Vector3(b.x, b.y, b.z), b.color);
      return false;
    });
  }
  return {
    reset,
    step,
    get hits() {
      return hits;
    },
  };
}

export function frameTest(camera, { hero, match }, giant, view) {
  const angle = hero.yaw + [0.21, giant ? 2.08 : 1.81, Math.PI - 0.38, 0.1][view];
  const size = (giant ? 4.35 : 1) * Math.max(1, 0.8 / camera.aspect);
  const height = giant ? 3.85 : 1.24;
  const focus = new T.Vector3(hero.x, height, hero.z);
  const high = view === 3;
  const offset = new T.Vector3(
    Math.sin(angle) * (high ? 4.2 : 5.3),
    high ? 6.8 : 1.15,
    Math.cos(angle) * (high ? 4.2 : 5.3)
  ).multiplyScalar(size);
  // Rise above cover near a wall rather than looking through its back face.
  const distance = offset.length();
  for (
    let i = 0;
    i < 30 && solidAt(match.solids, hero.x + offset.x, hero.z + offset.z, 0.3, height + offset.y);
    i++
  ) {
    offset.x *= 0.82;
    offset.z *= 0.82;
    offset.y = Math.sqrt(Math.max(0, distance * distance - offset.x ** 2 - offset.z ** 2));
  }
  camera.position.copy(focus).add(offset);
  camera.lookAt(focus);
}
