import { THREE } from '../world/geometry/frontlines-primitives.js';

export const reinforcementRules = {
  easy: { initial: 4, cap: 7, objective: 2, interval: 32, patrol: 1, delay: 2.8 },
  medium: { initial: 5, cap: 10, objective: 3, interval: 26, patrol: 2, delay: 2.2 },
  hard: { initial: 6, cap: 13, objective: 4, interval: 21, patrol: 2, delay: 1.7 },
  nightmare: { initial: 8, cap: 17, objective: 5, interval: 16, patrol: 3, delay: 1.2 },
};
export function createReinforcements(api) {
  let rules = reinforcementRules.hard,
    enabled = false,
    queue = [],
    clock = 0,
    nextPatrol = 20,
    roster = [],
    serial = 0,
    alarm = 0,
    settings = {},
    suppressedUntil = 0,
    breatherUntil = 0;
  const recent = [];
  function position(near = null, initial = false, ambush = false) {
    const player = api.player(),
      points = api.points();
    const local =
      initial || ambush
        ? Array.from({ length: 20 }, (_, i) => {
            const a = (i * Math.PI) / 10,
              r = ambush ? 11 + (i % 4) * 3 : 13 + (i % 3) * 3;
            return [player.x + Math.sin(a) * r, player.z + Math.cos(a) * r];
          })
        : [];
    const candidates = [...local, ...points].sort(() => Math.random() - 0.5);
    let selected = null,
      best = -Infinity;
    for (const [x, z] of candidates) {
      const point = api.arrival(
        new THREE.Vector3(x + (Math.random() - 0.5) * 9, 0, z + (Math.random() - 0.5) * 9)
      );
      const distance = point.distanceTo(player);
      if (
        distance < (initial ? 10 : 15) ||
        ((initial || ambush) && distance > 28) ||
        !api.safe(point)
      )
        continue;
      const separation = Math.min(
        30,
        ...api.living().map((e) => e.root.position.distanceTo(point)),
        ...recent.map((p) => p.distanceTo(point))
      );
      const score =
        separation * 2 +
        (api.visible(point) ? 0 : 18) +
        (near ? Math.max(0, 25 - point.distanceTo(near)) * 0.3 : 0) -
        Math.max(0, distance - 45) * 0.3;
      if (score > best) {
        best = score;
        selected = point;
      }
    }
    if (selected) {
      recent.push(selected.clone());
      if (recent.length > 5) recent.shift();
    }
    return selected;
  }
  function deploy(point, kind) {
    const unit = api.spawn(point.x, point.z, kind);
    unit.root.position.y = point.y;
    return unit;
  }
  function reset(difficulty, foes, active, options = {}) {
    settings = options;
    rules = reinforcementRules[difficulty] || reinforcementRules.hard;
    enabled = active;
    roster = foes;
    queue = [];
    recent.length = 0;
    clock = serial = alarm = suppressedUntil = breatherUntil = 0;
    nextPatrol = rules.interval;
    if (!enabled) return;
    // A small separated opening group. The rest arrives over time, never as one pile.
    const opening =
      settings.mode === 'defence' && !settings.approach
        ? 0
        : Math.min(rules.initial, settings.count || rules.initial);
    for (let i = 0; i < opening; i++) {
      const point = position(null, i < 2);
      if (point) deploy(point, roster[serial++ % roster.length]);
    }
    if (opening)
      schedule(
        settings.mode === 'elimination'
          ? Math.max(0, (settings.count || opening) - opening)
          : Math.max(1, rules.initial - 2),
        null,
        7
      );
  }
  function schedule(count, near = null, delay = 0) {
    if (!enabled) return;
    if (clock < suppressedUntil) count = Math.max(1, Math.ceil(count / 2));
    for (let i = 0; i < count && queue.length < rules.cap; i++)
      queue.push({
        at: Math.max(clock + delay + i * rules.delay, breatherUntil),
        near: near?.clone(),
        kind: roster[serial++ % roster.length],
        point: null,
        warning: 0,
      });
  }
  function objective(point) {
    const rest =
      rules === reinforcementRules.easy
        ? 10
        : rules === reinforcementRules.medium
          ? 8
          : rules === reinforcementRules.hard
            ? 6
            : 4;
    breatherUntil = clock + rest;
    // Already announced arrivals finish; unannounced reserves wait through the recovery window.
    queue.forEach((item) => {
      if (!item.point) item.at = Math.max(item.at, breatherUntil);
    });
    schedule(rules.objective, point, rest);
    nextPatrol = Math.max(nextPatrol, breatherUntil + 8);
    api.notice(`OBJECTIVE SECURED · RESERVES RESPOND IN ${rest}s`);
  }
  function challenge(won) {
    if (won) {
      suppressedUntil = clock + 25;
      nextPatrol = Math.max(nextPatrol, clock + rules.interval + 8);
      if (queue.length) queue.splice(0, Math.ceil(queue.length / 2));
      api.notice('NETWORK DISRUPTED · FEWER REINFORCEMENTS');
    } else {
      suppressedUntil = 0;
      nextPatrol = Math.min(nextPatrol, clock + 6);
      alarm = 8;
      schedule(2, null, 3);
      api.notice('ALARM RAISED · ENEMY RESPONSE INBOUND');
    }
  }
  function failureAmbush() {
    const count =
      rules === reinforcementRules.easy
        ? 8
        : rules === reinforcementRules.medium
          ? 10
          : rules === reinforcementRules.hard
            ? 12
            : 16;
    const foes = roster.filter((kind) => !kind.startsWith('boss-'));
    const response = foes.length ? foes : api.failureRoster?.() || ['droid', 'heavy', 'commando'];
    suppressedUntil = breatherUntil = 0;
    alarm = 12;
    const available = Math.max(0, rules.cap * 2 - api.living().length - queue.length);
    const wave = Array.from({ length: Math.min(count, available) }, (_, i) => ({
      at: clock + 1 + i * 0.25,
      near: api.player().clone(),
      kind: response[serial++ % response.length],
      point: null,
      warning: 0,
      ambush: true,
    }));
    // Alarm units take priority over routine patrols, with a bounded temporary population cap.
    queue.unshift(...wave);
    return wave.length;
  }
  function update(dt, phase, ready) {
    if (!enabled && !queue.some((item) => item.ambush)) return;
    clock += dt;
    alarm = Math.max(0, alarm - dt);
    if (
      enabled &&
      clock >= nextPatrol &&
      clock >= breatherUntil &&
      api.living().length + queue.length < rules.cap &&
      !ready &&
      phase !== 'escape' &&
      phase !== 'landing' &&
      settings.mode !== 'elimination' &&
      (settings.mode !== 'defence' || settings.duration)
    ) {
      nextPatrol = clock + rules.interval + Math.random() * 8;
      schedule(rules.patrol, null, 2);
    }
    const item = queue[0];
    if (!item || clock < item.at || api.living().length >= rules.cap * (item.ambush ? 2 : 1))
      return;
    if (!item.point) {
      item.point = position(item.near, false, !!item.ambush);
      if (!item.point) {
        item.at = clock + 2;
        return;
      }
      item.warning = item.ambush ? 1 : 1.5;
      api.warn(item.point, item.warning);
      api.transport?.(item.point, item.kind);
      return;
    }
    item.warning -= dt;
    if (item.warning <= 0) {
      if (item.point.distanceTo(api.player()) < 10 || !api.safe(item.point)) {
        item.point = null;
        item.at = clock + 1;
        return;
      }
      deploy(item.point, item.kind);
      queue.shift();
    }
  }
  return {
    snapshot() {
      return {
        clock,
        nextPatrol,
        serial,
        alarm,
        suppressedUntil,
        breatherUntil,
        queue: queue.map((q) => ({ ...q, near: q.near?.toArray(), point: null, warning: 0 })),
      };
    },
    restore(saved) {
      ({ clock, nextPatrol, serial, alarm, suppressedUntil } = saved);
      breatherUntil = saved.breatherUntil ?? 0;
      queue = saved.queue.map((q) => ({
        ...q,
        near: q.near ? new THREE.Vector3(...q.near) : null,
      }));
      recent.length = 0;
    },
    reset,
    update,
    schedule,
    objective,
    challenge,
    failureAmbush,
    get breathing() {
      return Math.max(0, breatherUntil - clock);
    },
    get pending() {
      return queue.length;
    },
    get active() {
      return enabled || queue.some((item) => item.ambush);
    },
    get rules() {
      return rules;
    },
    get alarm() {
      return alarm;
    },
  };
}
