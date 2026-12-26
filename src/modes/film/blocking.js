import {
  beside,
  contact,
  crossing,
  departures,
  directed,
  stepsOf,
  performers,
} from './movement.js';
// Plan motion in script order. Every frame can then be reproduced from its
// shot and time alone, including a seek into the middle of a multi-action line.
import { hash } from './screenplay.js';

const persistent = new Set([
  'Kneel',
  'Crouch',
  'Sit',
  'Meditate',
  'Lie down',
  'Lie face down',
  'Lie on side',
  'Sleep',
  'Fold arms',
  'Hands up',
  'Turn away',
]);
const upright = new Set([
  'Stand',
  'Enter',
  'Exit',
  'Run out',
  'Approach',
  'Follow',
  'Walk',
  'Run',
  'Pace',
  'Back away',
  'Rise',
  'Jump',
  'Strike',
  'Guard',
  'Ignite',
  'Bow',
]);
const reclining = new Set(['Lie down', 'Lie face down', 'Lie on side', 'Sleep']);
const travel = new Set([
  'Walk',
  'Run',
  'Pace',
  'Back away',
  'Enter',
  'Exit',
  'Run out',
  'Approach',
  'Follow',
]);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};

function destination(current, action, side, solo, ordinal) {
  const { x, z } = current;
  if (action === 'Back away')
    return { x: clamp(x - side * 0.41, -2, 2), z: Math.max(-1.76, z - 0.81) };
  if (action === 'Pace') return { x, z };
  const forward = z < -0.47;
  const edge = solo ? 0.65 : 1.38;
  const nextX = solo ? (ordinal % 2 ? -0.54 : 0.54) : -side * (Math.abs(x) > 0.94 ? 0.72 : 1.16);
  return { x: clamp(nextX, -edge, edge), z: forward ? 0.1 : -0.98 };
}

export function planBlocking(shot, states, scene, airlock = false, opening) {
  const steps = stepsOf(shot);
  const actors = steps.map((_, i) => performers(shot, i));
  const result = [];
  for (const [slot, name] of shot.members.entries()) {
    const main = actors[0].includes(name);
    const path = shot.path?.actor === name ? shot.path : null;
    const seed = hash(name + '|' + scene.label);
    const index = scene.members.includes(name) ? scene.members.indexOf(name) : slot;
    const side = index % 2 === 0 ? 1 : -1;
    const solo = scene.members.length < 2 && shot.members.length < 2;
    const mark = solo
      ? ((seed % 9) - 4) * 0.061
      : -side * ((index % 4 < 2 ? 0.96 : 1.83) + ((seed % 9) - 4) * 0.037);
    const first =
      main &&
      travel.has(steps[0]) &&
      !states.has(name) &&
      steps[0] !== 'Pace' &&
      steps[0] !== 'Back away';
    const stance =
      scene.startPoses?.find((p) => p.name === name)?.stance ||
      opening?.get(name)?.stance ||
      'Stand';
    const down = reclining.has(stance);
    let state = states.get(name) || {
      x: first ? mark * 0.78 : mark,
      z: first ? -2.08 : index % 4 < 2 ? -(seed % 6) * 0.058 : -0.92,
      yaw: down ? (solo ? 1.16 : side * 0.61) : solo ? 0 : side * 0.83,
      stance,
    };
    const runs = [];
    for (const [part, step] of steps.entries()) {
      const active = actors[part].includes(name);
      const action = active ? step : 'Hold pose';
      const lane = actors[part].indexOf(name);
      const throughDoor = airlock && actors[part].length <= 2;
      const outside = throughDoor
        ? { x: actors[part].length === 1 ? 0 : -side * 0.41, z: -4.93 }
        : { x: -side * 5.8, z: 0 };
      if (action === 'Enter' && !path)
        state = {
          ...state,
          ...outside,
          yaw: throughDoor ? 0 : (side * Math.PI) / 2,
          stance: 'Stand',
          pinned: false,
        };
      const start = state;
      const next = { ...start };
      if (action === 'Close eyes' || action === 'Sleep') next.eyesClosed = true;
      if (['Open eyes', 'Rise', 'Enter', 'Watch', 'Search'].includes(action)) {
        next.eyesClosed = false;
        if (start.stance === 'Sleep') next.stance = 'Lie down';
      }
      if (persistent.has(action)) next.stance = action;
      else if (action === 'Fall') next.stance = 'Lie down';
      else if (upright.has(action) || path) next.stance = 'Stand';
      else if (
        ['Fold arms', 'Hands up', 'Turn away'].includes(start.stance) &&
        ['Reach', 'Point', 'Wave', 'Shoot', 'Aim', 'Watch', 'Shrug'].includes(action)
      )
        next.stance = 'Stand';
      if (departures.has(action)) Object.assign(next, outside);
      else if (action === 'Enter') Object.assign(next, { x: mark, z: index % 4 < 2 ? 0 : -0.98 });
      else if (travel.has(action)) {
        Object.assign(
          next,
          first && part === 0
            ? { x: mark, z: 0 }
            : destination(start, action, side, solo, shot.ordinal + part)
        );
      } else if (
        main &&
        shot.dialogue &&
        next.stance === 'Stand' &&
        !shot.frame &&
        !start.pinned &&
        (shot.ordinal + seed) % 3 === 1
      ) {
        // A short conversational step, with enough room for the other actor.
        next.x = solo
          ? clamp(start.x + (start.x > 0 ? -0.29 : 0.29), -0.56, 0.56)
          : clamp(start.x + side * (Math.abs(start.x) > 0.9 ? 0.21 : -0.21), -2, 2);
        next.z = clamp(start.z + (start.z < -0.26 ? 0.21 : -0.19), -1.2, 0.32);
      }
      if (!start.pinned) {
        if (reclining.has(next.stance)) next.yaw = solo ? 1.16 : side * 0.61;
        else if (next.stance === 'Turn away' || (action === 'Watch' && !shot.listener))
          next.yaw = side * 2.76;
        else if (active) next.yaw = solo ? side * 0.14 : side * 0.83;
      }
      if (departures.has(action)) next.yaw = Math.atan2(next.x - start.x, next.z - start.z);
      if (path) {
        const a = part / steps.length,
          b = (part + 1) / steps.length;
        state = {
          ...start,
          x: lerp(path.x, path.endX, a),
          z: lerp(path.z, path.endZ, a),
          yaw: path.yaw,
        };
        Object.assign(next, {
          x: lerp(path.x, path.endX, b),
          z: lerp(path.z, path.endZ, b),
          yaw: path.yaw,
          pinned: true,
        });
      }
      runs.push({
        from: state,
        to: next,
        action,
        path: !!path,
        delay: lane > 0 ? lane * 0.056 : 0,
        airlock: throughDoor && crossing(action) && !path,
      });
      state = next;
    }
    states.set(name, state);
    result.push([name, runs]);
  }
  const paths = Object.fromEntries(result);
  // Resolve against both actors' actual marks after their paths exist.
  // Later holds share the corrected end position when the actor stops.
  for (const [part, action] of steps.entries()) {
    const close = contact.has(action) || (shot.listener && beside(action, shot.text));
    if (!directed.has(action) && !close) continue;
    for (const name of actors[part]) {
      const runs = Object.hasOwn(paths, name) && paths[name];
      const run = runs?.[part];
      const target = [shot.listener, ...(shot.others || []), ...shot.members].find(
        (n) => n && n !== name && !actors[part].includes(n) && Object.hasOwn(paths, n)
      );
      if (!run || !target || run.path || run.from.pinned) continue;
      const other = paths[target][part].to;
      const { from, to } = run;
      const dx = from.x - other.x,
        dz = from.z - other.z;
      const span = Math.hypot(dx, dz) || 1;
      if (close) {
        // Approach from the side of a reclining actor, level with the
        // shoulders. A standing partner needs more room in front instead.
        if (reclining.has(from.stance)) continue;
        const down = reclining.has(other.stance);
        const lateral = dx >= 0 ? 1 : -1;
        const sine = Math.sin(other.yaw),
          cosine = Math.cos(other.yaw);
        if (down) {
          const along = other.stance === 'Lie face down' ? 0.48 : -0.48;
          const x = other.x + sine * along,
            z = other.z + cosine * along;
          to.x = clamp(x + lateral * cosine * 0.78, -2.35, 2.35);
          to.z = clamp(z - lateral * sine * 0.78, -1.9, 0.42);
          to.yaw = Math.atan2(x - to.x, z - to.z);
          to.stance = action === 'Crouch' ? 'Crouch' : 'Kneel';
        } else {
          to.x = other.x + ((dx || (dz ? 0 : lateral)) * 0.98) / span;
          to.z = other.z + (dz * 0.98) / span;
          to.yaw = Math.atan2(other.x - to.x, other.z - to.z);
        }
        // Do not drag an already seated or kneeling performer along the floor.
        if (from.stance !== 'Stand') {
          to.x = from.x;
          to.z = from.z;
        }
        run.settle = from.stance === 'Stand' && Math.hypot(to.x - from.x, to.z - from.z) > 0.15;
      } else if (action === 'Follow') {
        to.x = clamp(other.x + (dx >= 0 ? 0.83 : -0.83), -2.3, 2.3);
        to.z = clamp(other.z - 0.8, -1.9, 0.25);
      } else if (action !== 'Face') {
        const end = action === 'Approach' ? Math.min(span, 1.08) : span + 0.84;
        to.x = clamp(other.x + (dx * end) / span, -2.35, 2.35);
        to.z = clamp(other.z + (dz * end) / span, -1.9, 0.32);
      }
      if (!close) to.yaw = Math.atan2(other.x - to.x, other.z - to.z);
      for (const later of runs.slice(part + 1)) {
        if (travel.has(later.action) || later.path) break;
        later.to.x = to.x;
        later.to.z = to.z;
        if (later.action === 'Hold pose') {
          later.to.yaw = to.yaw;
          later.to.stance = to.stance;
        }
      }
    }
  }
  // Close the gap before exchanging an object. Preserve explicit floor marks
  // and keep the new positions on the next cut via the shared end states.
  if (shot.stage && shot.stage.from !== shot.stage.holder && steps.length === 1) {
    const [a, b] = [shot.stage.from, shot.stage.holder].map(
      (n) => Object.hasOwn(paths, n) && paths[n][0].to
    );
    if (a && b && !a.pinned && !b.pinned && a.stance === 'Stand' && b.stance === 'Stand') {
      const dx = b.x - a.x,
        dz = b.z - a.z;
      const span = Math.hypot(dx, dz);
      const step = Math.max(0, (span - 1.09) / 2) / Math.max(span, 0.001);
      a.x += step * dx;
      a.z += step * dz;
      b.x -= step * dx;
      b.z -= step * dz;
      a.yaw = Math.atan2(dx, dz + 0.28);
      b.yaw = Math.atan2(-dx, -dz + 0.28);
    }
  }
  return paths;
}

export function motionAt(run, t, beatDuration) {
  const { from, to, action, path } = run;
  if (run.delay) t = clamp((t - run.delay) / (1 - run.delay), 0, 1);
  // Wait for the blades to part, or finish crossing before they close.
  if (run.airlock) t = clamp((t - (action === 'Enter' ? 0.16 : 0)) / 0.81, 0, 1);
  const pace = action === 'Pace' && !path;
  const small = !travel.has(action) && !path && !run.settle;
  const transition =
    action === 'Fall' ? 0.68 : reclining.has(from.stance) || reclining.has(to.stance) ? 1.62 : 1.04;
  const mix = run.settle
    ? ease((t - 0.36) / 0.34)
    : ease(t / Math.min(0.92, transition / beatDuration));
  const walking = travel.has(action) || path;
  const delay = walking && from.stance !== 'Stand' ? Math.min(0.56, transition / beatDuration) : 0;
  const phase = run.settle ? clamp(t / 0.43, 0, 1) : clamp((t - delay) / (1 - delay), 0, 1);
  const progress = small
    ? ease((t - 0.12) / Math.min(0.75, 0.81 / beatDuration))
    : phase - Math.sin(phase * Math.PI * 2) * 0.035;
  const span = Math.hypot(to.x - from.x, to.z - from.z);
  let x = lerp(from.x, to.x, progress),
    z = lerp(from.z, to.z, progress);
  const turn = to.yaw - from.yaw;
  let yaw = from.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * mix;
  const travelWeight = Math.min(ease(phase * 6), ease((1 - phase) * 6));
  if (pace) {
    const dir = from.x > 0 ? 1 : -1;
    x += dir * 0.42 * Math.sin(progress * Math.PI) ** 2;
    z -= 1.31 * Math.sin(progress * Math.PI) ** 2;
    yaw = lerp(yaw, dir * (2.86 - 2.98 * ease((progress - 0.41) / 0.18)), travelWeight);
  } else if (span > 0.12 && action !== 'Back away') {
    const heading = Math.atan2(to.x - from.x, to.z - from.z);
    const angle = Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw));
    yaw += angle * (small ? 0.17 : 1) * travelWeight;
  }
  const distance = pace ? 2.75 : span;
  const fraction = pace
    ? (progress < 0.5 ? 0 : 1) + (progress < 0.5 ? 0.5 : -0.5) * Math.sin(progress * Math.PI) ** 2
    : progress;
  return {
    x,
    z,
    yaw,
    from: from.stance,
    to: to.stance,
    mix,
    eyeClosure: lerp(
      Number(from.eyesClosed ?? (from.stance === 'Sleep' || action === 'Open eyes')),
      Number(to.eyesClosed ?? to.stance === 'Sleep'),
      ease((t - 0.11) / 0.33)
    ),
    settling: run.settle,
    walking: distance > 0.1 && (!run.settle || phase < 1),
    travelWeight,
    distance,
    fraction,
    backward: action === 'Back away',
  };
}
