import { holdPrompt } from '../ui/interaction-prompt.js';
import { THREE, material, mesh, box } from '../world/geometry/frontlines-primitives.js';

export function createOperationSetpiece(scene, definition, layout, api) {
  const type = definition?.finale;
  if (!['artillery', 'prisms', 'brakes'].includes(type)) return null;
  const root = new THREE.Group();
  root.name = 'operation-setpiece';
  root.userData.dynamic = true;
  root.visible = false;
  scene.add(root);
  const sites = [],
    colliders = [],
    targets = [];
  const cyan = material('#86d5ed', { emissive: '#4baecb', emissiveIntensity: 0.8 });
  const gold = material('#e9bb70', { emissive: '#b87931', emissiveIntensity: 0.7 });
  let active = false,
    leader = null,
    clock = 0,
    progress = 0,
    completed = 0,
    previousWorking = false,
    lockIndex = -1,
    reload = 0,
    strike = null;
  let turns = [0, 0, 0],
    destroyed = [false, false, false];
  const desired = [1, 3, 2].map((v, i) => (v + ((layout.variant || 0) >>> i)) % 4);
  const order = [2, 0, 1];
  if (type !== 'artillery')
    for (let i = 0; i < 3; i++) {
      const point = api.arrival(
        new THREE.Vector3(
          layout.nodes[i][0] + (type === 'prisms' ? 3 : 0),
          0,
          layout.nodes[i][1] + 3
        )
      );
      const group = new THREE.Group();
      group.name = `${type}-site-${i}`;
      group.position.copy(point);
      root.add(group);
      const ring = mesh(new THREE.TorusGeometry(0.9, 0.04, 5, 32), cyan, group, 0, 0.07, 0);
      ring.rotation.x = -Math.PI / 2;
      const rotor = new THREE.Group();
      group.add(rotor);
      if (type === 'prisms') {
        mesh(new THREE.OctahedronGeometry(0.5), gold, rotor, 0, 1.1, 0);
        box(rotor, gold, [0.08, 0.08, 1.2], [0, 1.1, -0.55]);
        const socket = box(group, cyan, [0.22, 0.05, 0.8], [0, 0.04, 0]);
        socket.rotation.y = (desired[i] * Math.PI) / 2;
        socket.position.set(
          -Math.sin((desired[i] * Math.PI) / 2) * 1.4,
          0.04,
          -Math.cos((desired[i] * Math.PI) / 2) * 1.4
        );
        const collider = {
          x: point.x,
          z: point.z,
          w: 0.46,
          d: 0.46,
          h: 1.65,
          minY: 0.55,
          disabled: true,
        };
        api.obstacle(collider);
        colliders.push(collider);
      } else box(rotor, gold, [0.18, 0.65, 0.18], [0, 0.4, 0]);
      group.traverse((o) => (o.userData.noCombatCollision = true));
      sites.push({ root: group, rotor });
    }
  const strikeMarker = mesh(new THREE.TorusGeometry(2, 0.06, 5, 36), gold, root, 0, 0.1, 0);
  strikeMarker.rotation.x = -Math.PI / 2;
  strikeMarker.visible = false;
  function reset() {
    active = false;
    root.visible = false;
    targets.length = 0;
    leader = null;
    clock = progress = completed = reload = 0;
    previousWorking = false;
    lockIndex = -1;
    strike = null;
    turns = [0, 0, 0];
    destroyed = [false, false, false];
    strikeMarker.visible = false;
    colliders.forEach((c) => (c.disabled = true));
    api.routes();
  }
  function start(boss) {
    active = true;
    root.visible = true;
    leader = boss;
    colliders.forEach((c) => (c.disabled = false));
    api.routes();
    clock = { easy: 125, medium: 110, hard: 95, nightmare: 80 }[api.difficulty()] || 95;
    if (api.specialist('clone-engineer')) clock += 10;
    if (type === 'artillery') {
      const points = [
        [-9, 6],
        [9, 6],
        [0, -5],
      ].map(([x, z]) =>
        api.arrival(new THREE.Vector3(layout.nodes[2][0] + x, 0, layout.nodes[2][1] + z))
      );
      const more = api.reinforce(points[1], ['crab', 'droideka']);
      targets.push(boss, ...more);
      targets.forEach((e, i) => {
        e.operationTarget = `artillery-${i}`;
        e.hp = e.maxHp = 800;
        e.root.position.copy(points[i]);
        e.shield = 0;
      });
    }
    updateProps();
  }
  function updateProps() {
    sites.forEach((s, i) => {
      s.rotor.rotation.y =
        type === 'prisms'
          ? (turns[i] * Math.PI) / 2
          : order.slice(0, completed).includes(i)
            ? Math.PI / 2
            : 0;
      s.root.visible = true;
    });
  }
  function update(dt, position, working, stage) {
    if (!active || stage !== 2) return false;
    reload = Math.max(0, reload - dt);
    if (type === 'artillery') return artillery(dt, position, working);
    const index = sites.findIndex((s) => s.root.position.distanceTo(position) < 2.6);
    if (type === 'prisms') {
      if (working && !previousWorking && index >= 0) {
        turns[index] = (turns[index] + 1) % 4;
        api.checkpoint();
        updateProps();
      }
      previousWorking = working;
      const aligned = turns.filter((v, i) => v === desired[i]).length;
      api.text(
        '3 / 4 · Align the kyber relay',
        `${aligned} / 3 relays aligned. Match each gold arm to its blue floor socket. Tap F to turn a prism one quarter-turn; release F before turning again. Clear the guardian to recover the records.`
      );
      api.prompt(
        index < 0
          ? 'Find an unaligned crystal relay'
          : `Tap F · turn prism · ${['NORTH', 'EAST', 'SOUTH', 'WEST'][turns[index]]} → socket ${['NORTH', 'EAST', 'SOUTH', 'WEST'][desired[index]]}`
      );
      return aligned === 3 && (!leader || leader.dead);
    }
    clock = Math.max(0, clock - dt);
    if (!clock) {
      api.finish(
        false,
        'The runaway train reached the destroyed bridge before its brakes were restored.'
      );
      return false;
    }
    api.trainSpeed(Math.max(0.05, 1 - completed / 3));
    api.text(
      `3 / 4 · STOP THE TRAIN · ${Math.ceil(clock)}s`,
      `Brake circuits ${completed} / 3. Follow the marked order: locomotive → rear carriage → middle carriage. Hold F to reset a brake. A wrong circuit costs 8 seconds. Falling from the train is fatal.`
    );
    api.prompt(
      index < 0
        ? 'Reach the next brake circuit'
        : holdPrompt(
            index === order[completed] ? 'reset marked brake' : 'wrong brake circuit',
            progress,
            1.5
          )
    );
    if (!working) previousWorking = false;
    progress = index >= 0 && working && !previousWorking ? progress + dt : 0;
    if (progress >= 1.5) {
      previousWorking = true;
      progress = 0;
      if (index === order[completed]) {
        completed++;
        api.notice('BRAKE CIRCUIT RESTORED · TRAIN SLOWING');
        api.checkpoint();
      } else {
        clock = Math.max(0, clock - 8);
        api.notice('WRONG CIRCUIT · 8 SECONDS LOST');
      }
      updateProps();
    }
    if (completed === 3) {
      api.trainSpeed(0);
      api.radio('Emergency brakes are holding. The train is stopped; reach the rear pickup point.');
      return true;
    }
    return false;
  }
  function artillery(dt, position, working) {
    targets.forEach((e, i) => {
      if (e?.dead) destroyed[i] = true;
    });
    if (strike) {
      strike.remaining -= dt;
      strikeMarker.visible = true;
      strikeMarker.position.copy(strike.point);
      strikeMarker.position.y += 0.12;
      if (strike.remaining <= 0) {
        api.pulse(strike.point.clone().add(new THREE.Vector3(0, 1, 0)), '#ffbd78', 6);
        for (const e of api.enemies())
          if (!e.dead && e.root.position.distanceTo(strike.point) < 5)
            api.damage(e, 10000, { guardResolved: true });
        strike = null;
        strikeMarker.visible = false;
        api.checkpoint();
      }
    }
    const aim = api.aimPoint();
    const index = targets.findIndex(
      (e) =>
        e &&
        !e.dead &&
        aim.distanceTo(e.root.position.clone().add(new THREE.Vector3(0, 1.2, 0))) < 3.5 &&
        api.clear(position, e.root.position)
    );
    if (index !== lockIndex) {
      lockIndex = index;
      progress = 0;
    }
    progress = working && index >= 0 && !reload && !strike ? progress + dt : 0;
    api.text(
      '3 / 4 · Designate the armored column',
      `${destroyed.filter(Boolean).length} / 3 armored units destroyed. Aim at an armored target and hold F for 1.5 seconds to call a strike. You cannot move or guard while designating. Amber rings show the impact area.`
    );
    api.prompt(
      reload > 0
        ? `ARTILLERY RELOADING · ${reload.toFixed(1)}s`
        : index < 0
          ? 'Aim the reticle at an armored target · hold F to designate'
          : holdPrompt('target lock', progress, 1.5)
    );
    if (progress >= 1.5) {
      strike = { point: targets[index].root.position.clone(), remaining: 1.2 };
      reload = 4;
      progress = 0;
      api.notice('FIRE MISSION CONFIRMED · IMPACT INBOUND');
    }
    return targets.length === 3 && targets.every((e, i) => destroyed[i] || e?.dead);
  }
  function target(position) {
    if (!active) return null;
    if (type === 'artillery') {
      const enemy = targets.find((e, i) => !destroyed[i] && e && !e.dead);
      return enemy
        ? { position: enemy.root.position, name: 'DESIGNATE ARMOR · AIM + HOLD F', height: 3 }
        : null;
    }
    const i =
      type === 'brakes'
        ? order[Math.min(2, completed)]
        : turns.findIndex((v, i) => v !== desired[i]);
    if (i >= 0)
      return {
        position: sites[i].root.position,
        name: type === 'brakes' ? 'RESET THIS BRAKE · HOLD F' : 'ALIGN CRYSTAL · TAP F',
        height: 3,
      };
    return leader && !leader.dead
      ? { position: leader.root.position, name: 'DEFEAT THE RELAY GUARDIAN', height: 3 }
      : null;
  }
  return {
    reset,
    start,
    update,
    target,
    celebrate() {},
    afterBattle() {},
    get type() {
      return type;
    },
    get escort() {
      return null;
    },
    get fuse() {
      return type === 'brakes' && completed < 3 && active ? clock : 0;
    },
    get report() {
      return !active
        ? null
        : type === 'prisms'
          ? `${turns.filter((v, i) => v === desired[i]).length} crystal relays aligned.`
          : type === 'brakes'
            ? `${completed} brake circuits restored.`
            : `${targets.filter((e, i) => destroyed[i] || e?.dead).length} armored units destroyed.`;
    },
    interactionNear(position) {
      return sites.some(
        (s, i) =>
          s.root.position.distanceTo(position) < 2 && (type !== 'prisms' || turns[i] !== desired[i])
      );
    },
    get meshes() {
      return type === 'prisms' && active ? sites.flatMap((s) => s.rotor.children) : [];
    },
    snapshot() {
      return active
        ? {
            type,
            clock,
            completed,
            turns: [...turns],
            destroyed: targets.map((e, i) => destroyed[i] || e?.dead === true),
            strike: strike ? { point: strike.point.toArray(), remaining: strike.remaining } : null,
          }
        : null;
    },
    restore(saved, boss) {
      if (!saved || saved.type !== type) return;
      active = true;
      root.visible = true;
      leader = boss;
      clock = saved.clock;
      completed = saved.completed;
      turns = [...saved.turns];
      destroyed = [...saved.destroyed];
      targets.length = 0;
      if (type === 'artillery')
        for (let i = 0; i < 3; i++)
          targets.push(api.enemies().find((e) => e.operationTarget === `artillery-${i}`) || null);
      strike = saved.strike
        ? {
            point: new THREE.Vector3().fromArray(saved.strike.point),
            remaining: saved.strike.remaining,
          }
        : null;
      colliders.forEach((c) => (c.disabled = false));
      updateProps();
      if (type === 'brakes') api.trainSpeed(Math.max(0, 1 - completed / 3));
      api.routes();
    },
  };
}
