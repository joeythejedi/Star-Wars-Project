import { holdPrompt } from '../ui/interaction-prompt.js';
import { createOperationSetpiece } from './squad-operation-setpieces.js';
import { THREE, material, mesh, box } from '../world/geometry/frontlines-primitives.js';
import { createActor, animateActor } from '../characters/models/shared-character-actors.js';

// Each finale owns its props and state; the operation director owns stage transitions.
export function createOperationFinale(scene, definition, layout, api) {
  const setpiece = createOperationSetpiece(scene, definition, layout, api);
  if (setpiece) return setpiece;
  const type = definition?.finale;
  const root = new THREE.Group();
  root.name = 'operation-finale';
  scene.add(root);
  root.userData.dynamic = true;
  root.visible = false;
  const sites = [],
    blasts = [];
  let celebration = -1;
  const shield =
    type === 'network'
      ? mesh(
          new THREE.SphereGeometry(1.5, 16, 12),
          new THREE.MeshBasicMaterial({
            color: '#72b7ed',
            transparent: true,
            opacity: 0.14,
            depthWrite: false,
          }),
          root,
          0,
          1.25,
          0
        )
      : null;
  if (shield) {
    shield.visible = false;
    shield.userData.noCombatCollision = true;
  }
  const cyan = material('#83d7e3', { emissive: '#47a5b8', emissiveIntensity: 1 });
  const amber = material('#efae66', { emissive: '#c16a2c', emissiveIntensity: 1.1 });
  let escort = null,
    leader = null,
    armed = [],
    progress = 0,
    fuse = 0,
    started = false;
  let escortDistance = 1,
    ambush = 0,
    animationTime = 0,
    blockedTime = 0;
  const exit = new THREE.Vector3(layout.exit[0], 0, layout.exit[1]);
  const points =
    type === 'demolition'
      ? [
          [-6, 4],
          [6, 4],
          [0, -5],
        ].map(([x, z]) => new THREE.Vector3(layout.nodes[2][0] + x, 0, layout.nodes[2][1] + z))
      : type === 'network'
        ? layout.nodes.map(([x, z]) => new THREE.Vector3(x + 3, 0, z + 3))
        : [];
  for (const candidate of points) {
    const point = api.arrival(candidate);
    const group = new THREE.Group();
    group.name = `${type}-site-${sites.length}`;
    group.position.copy(point);
    root.add(group);
    if (type === 'demolition') {
      // The projected charge sites have no solid volume across a walkway.
      const ring = mesh(new THREE.TorusGeometry(0.75, 0.045, 5, 28), amber, group, 0, 0.08, 0);
      ring.rotation.x = Math.PI / 2;
      box(group, amber, [0.24, 0.07, 0.32], [0, 0.05, 0]);
    } else {
      mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 6), cyan, group, 0, 1.4, 0);
      for (const y of [1, 1.5, 2])
        mesh(new THREE.TorusGeometry(0.5, 0.025, 5, 24), cyan, group, 0, y, 0).rotation.x =
          Math.PI / 2;
    }
    group.traverse((o) => (o.userData.noCombatCollision = true));
    sites.push(group);
    if (type === 'demolition') {
      const blast = new THREE.Group();
      root.add(blast);
      blast.position.copy(point);
      blast.visible = false;
      const flare = mesh(
        new THREE.SphereGeometry(1, 12, 8),
        new THREE.MeshBasicMaterial({
          color: '#ffc982',
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
        blast,
        0,
        1,
        0
      );
      const smoke = mesh(
        new THREE.SphereGeometry(1, 12, 8),
        new THREE.MeshBasicMaterial({
          color: '#3b3935',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
        blast,
        0,
        1.5,
        0
      );
      const ring = mesh(
        new THREE.TorusGeometry(1, 0.06, 5, 40),
        new THREE.MeshBasicMaterial({
          color: '#efb177',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
        blast,
        0,
        0.15,
        0
      );
      ring.rotation.x = -Math.PI / 2;
      blast.traverse((o) => {
        o.userData.noCombatCollision = true;
        o.castShadow = false;
      });
      blasts.push({ root: blast, flare, smoke, ring });
    }
  }
  function reset() {
    if (escort) api.dispose(escort);
    escort = null;
    celebration = -1;
    blasts.forEach((b) => (b.root.visible = false));
    if (shield) shield.visible = false;
    leader = null;
    started = false;
    progress = fuse = ambush = animationTime = blockedTime = 0;
    armed = sites.map(() => false);
    root.visible = false;
    sites.forEach((s) => {
      s.visible = true;
      s.scale.setScalar(1);
    });
  }
  function start(boss) {
    if (!type) return;
    started = true;
    root.visible = true;
    leader = boss;
    if (type === 'escort') {
      escort = createActor('clone-medic', scene);
      Object.assign(escort, {
        ally: true,
        missionEscort: true,
        name: 'Medic CT-7906 “Patch”',
        hp: api.escortHealth(),
        maxHp: api.escortHealth(),
        down: false,
      });
      escort.root.position.copy(
        api.arrival(new THREE.Vector3(layout.nodes[2][0] + 3, 0, layout.nodes[2][1] + 3))
      );
      if (escort.weapon) escort.weapon.visible = false;
      escort.root.traverse((o) => (o.userData.noCombatCollision = true));
      escortDistance = Math.max(1, escort.root.position.distanceTo(exit));
    }
    if (type === 'network' && leader) {
      leader.shield = 240;
      shield.visible = true;
      shield.position.copy(leader.root.position).y += 1.25;
    }
  }
  function update(dt, position, working, stage) {
    if (!type || !started) return false;
    animationTime += dt;
    if (type === 'demolition' && stage === 3) {
      fuse = Math.max(0, fuse - dt);
      if (!fuse)
        api.finish(false, 'The demolition charges detonated before your squad reached extraction.');
      return false;
    }
    if (stage !== 2) return false;
    if (type === 'escort') return updateEscort(dt, position);
    const unfinished = armed.filter((v) => !v).length;
    const index = sites.findIndex((s, i) => !armed[i] && s.position.distanceTo(position) < 2.6);
    api.text(
      `3 / 4 · ${definition.controls[2]}`,
      type === 'network'
        ? `${unfinished} shield transmitters remain. The commander's shield regenerates until every transmitter is offline. Follow the signal waypoints.`
        : `${armed.filter(Boolean).length} / 3 charges planted. The escape countdown starts only after the last charge. Clear nearby guards before planting.`
    );
    const contested =
      type === 'demolition' &&
      api
        .enemies()
        .some(
          (e) =>
            !e.dead &&
            e.root.position.distanceTo(position) < 5 &&
            api.clear(e.root.position, position)
        );
    const interactionSeconds = api.specialist('clone-engineer') ? 1.4 : 2;
    progress = index >= 0 && working && !contested ? progress + dt : 0;
    api.prompt(
      index < 0
        ? type === 'network'
          ? 'Follow the shield transmitter waypoint'
          : 'Follow the demolition charge waypoint'
        : contested
          ? 'Charge site contested · clear nearby defenders'
          : holdPrompt(
              type === 'network' ? 'disable transmitter' : 'plant charge',
              progress,
              interactionSeconds
            )
    );
    if (index >= 0 && progress >= interactionSeconds) {
      armed[index] = true;
      sites[index].visible = false;
      progress = 0;
      api.notice(type === 'network' ? 'TRANSMITTER OFFLINE' : 'DEMOLITION CHARGE ARMED');
      api.checkpoint();
      if (type === 'network' && armed.some((v) => !v))
        api.reinforce(sites[index].position, ['umbaran', 'commando']);
    }
    if (type === 'network') {
      shield.visible = !!leader && !leader.dead && armed.some((v) => !v);
      if (leader) shield.position.copy(leader.root.position).y += 1.25;
      if (leader && !leader.dead) {
        if (armed.some((v) => !v)) leader.shield = Math.max(leader.shield, 240);
        else {
          leader.shield = 0;
          leader.shieldDelay = 999;
        }
      }
      if (armed.every(Boolean)) {
        api.text(
          '3 / 4 · Defeat the exposed command unit',
          'The signal network is down. Its shield cannot recharge. Finish the command unit, then extract.'
        );
        api.prompt('COMMAND SHIELD DOWN · ATTACK THE MARKED UNIT');
      }
      return armed.every(Boolean) && !!leader?.dead;
    }
    if (armed.every(Boolean)) {
      fuse = { easy: 115, medium: 100, hard: 85, nightmare: 70 }[api.difficulty()] || 85;
      if (api.specialist('clone-engineer')) fuse += 20;
      api.radio(
        `Charges armed. ${fuse} seconds to reach the extraction pad. Rally your squad and move.`
      );
      return true;
    }
    return false;
  }
  function updateEscort(dt, position) {
    if (!escort || escort.down || escort.hp <= 0) {
      api.finish(false, 'The clone medic was lost before reaching the evacuation point.');
      return false;
    }
    const p = escort.root.position,
      distance = p.distanceTo(exit),
      near = position.distanceTo(p) < 12;
    const threatened = api
      .enemies()
      .some((e) => !e.dead && e.root.position.distanceTo(p) < 7 && api.clear(e.root.position, p));
    let moving = 0;
    if (near && !threatened && distance > 2.8) {
      const direction = api.direction(p, exit),
        before = p.clone();
      api.move(escort.root, direction.x * dt * 3.1, direction.z * dt * 3.1);
      escort.root.rotation.y = Math.atan2(-direction.x, -direction.z);
      moving = p.distanceTo(before) > 0.001 ? 1 : 0;
      blockedTime = moving ? 0 : blockedTime + dt;
      if (blockedTime > 2) {
        api.routes();
        blockedTime = 0;
      }
    }
    animateActor(escort, animationTime, moving);
    const completed = THREE.MathUtils.clamp(1 - distance / escortDistance, 0, 1);
    if (ambush < 2 && completed >= (ambush + 1) * 0.3) {
      ambush++;
      api.reinforce(p, ['security', 'droid']);
      api.radio('Ambush on the evacuation route. Keep the medic covered; rally your squad.');
      api.checkpoint();
    }
    api.text(
      '3 / 4 · Escort Patch to evacuation',
      `${Math.ceil(escort.hp)} / ${escort.maxHp} medic health · ${Math.ceil(distance)} m to extraction. Stay within 12 m to lead him. Hostile bolts can hit him; your own fire is safe.`
    );
    api.prompt(
      !near
        ? 'Return to the medic · escort waiting'
        : threatened
          ? 'Medic taking cover · clear enemies within 7 m'
          : 'Escort moving · cover the evacuation route'
    );
    return distance < 2.8;
  }
  function target(position) {
    if (!started) return null;
    if (type === 'escort' && escort)
      return {
        position: escort.root.position,
        name: `ESCORT PATCH · ${Math.ceil(escort.hp)} HP`,
        height: 3,
      };
    const remaining = sites.filter((s, i) => !armed[i]);
    remaining.sort(
      (a, b) => a.position.distanceToSquared(position) - b.position.distanceToSquared(position)
    );
    if (remaining.length)
      return {
        position: remaining[0].position,
        name:
          type === 'network'
            ? 'DISABLE SHIELD TRANSMITTER · HOLD F'
            : 'PLANT DEMOLITION CHARGE · HOLD F',
        height: 3,
      };
    if (type === 'network' && leader && !leader.dead)
      return { position: leader.root.position, name: 'EXPOSED COMMAND UNIT', height: 3 };
    return null;
  }
  return {
    celebrate() {
      if (type === 'demolition') celebration = 0;
    },
    afterBattle(dt, active) {
      if (celebration < 0) return;
      if (!active) {
        blasts.forEach((b) => (b.root.visible = false));
        return;
      }
      celebration += dt;
      blasts.forEach((b, i) => {
        const t = celebration - 1.4 - i * 0.2;
        b.root.visible = t > 0 && t < 5;
        if (!b.root.visible) return;
        b.flare.scale.setScalar(1 + Math.min(1.4, t) * 3);
        b.flare.material.opacity = Math.max(0, 0.8 - t * 0.55);
        b.smoke.position.y = 1.5 + t * 1.1;
        b.smoke.scale.set(1 + t * 0.8, 1.5 + t * 0.9, 1 + t * 0.8);
        b.smoke.material.opacity = Math.max(0, Math.min(0.55, t - 0.15) * (1 - t / 5));
        b.ring.scale.setScalar(1 + t * 6);
        b.ring.material.opacity = Math.max(0, 0.8 - t * 0.5);
      });
    },
    reset,
    start,
    update,
    target,
    get escort() {
      return escort;
    },
    get fuse() {
      return fuse;
    },
    get type() {
      return type;
    },
    get report() {
      return type === 'escort' && escort
        ? `Medic Patch ${escort.hp > 0 ? 'survived' : 'was lost'} (${Math.ceil(escort.hp)} HP).`
        : type === 'demolition' && started
          ? `${armed.filter(Boolean).length} demolition charges armed.`
          : type === 'network' && started
            ? `${armed.filter(Boolean).length} shield transmitters disabled.`
            : null;
    },
    snapshot() {
      return type && started
        ? {
            type,
            armed: [...armed],
            fuse,
            ambush,
            escort: escort
              ? {
                  hp: escort.hp,
                  maxHp: escort.maxHp,
                  position: escort.root.position.toArray(),
                  distance: escortDistance,
                }
              : null,
          }
        : null;
    },
    restore(saved, boss) {
      if (!saved || saved.type !== type) return;
      start(boss);
      armed = sites.map((_, i) => saved.armed?.[i] === true);
      sites.forEach((s, i) => (s.visible = !armed[i]));
      fuse = Number.isFinite(saved.fuse) ? Math.max(0, Math.min(150, saved.fuse)) : 0;
      ambush = Number.isInteger(saved.ambush) ? Math.max(0, Math.min(2, saved.ambush)) : 0;
      if (escort && saved.escort) {
        const data = saved.escort;
        escort.hp = THREE.MathUtils.clamp(data.hp, 0, escort.maxHp);
        escort.down = escort.hp <= 0;
        if (
          Array.isArray(data.position) &&
          data.position.length === 3 &&
          data.position.every(Number.isFinite)
        )
          escort.root.position.copy(api.arrival(new THREE.Vector3().fromArray(data.position)));
        escortDistance = Number.isFinite(data.distance)
          ? Math.max(1, data.distance)
          : escortDistance;
      }
    },
  };
}
