import { frontlineByWorld } from '../../modes/frontline/frontline-content.js';
import { holdPrompt } from '../../ui/interaction-prompt.js';
import { hangarVista } from '../../ui/hangar-presentation.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';

export function createFrontierBattlefield(scene, planet, layout, obstacles, relays, api) {
  const root = new THREE.Group();
  scene.add(root);
  const props = [],
    lifts = [],
    platforms = [],
    traffic = [],
    moving = [],
    fighterSolids = [];
  let elapsed = 0,
    interact = 0,
    riding = null,
    support = 0,
    launches = 0,
    liftLatch = false;
  const steel = material('#687b8a', { metalness: 0.65 }),
    dark = material('#283943'),
    gold = material('#d49a4d'),
    glow = material('#70d9f0', { emissive: '#43a9d8', emissiveIntensity: 2 });
  const anchors = [layout.spawn, layout.exit, layout.uplink, ...layout.nodes];
  function solid(size, position, surface = steel) {
    const o = box(root, surface, size, position);
    const collider = {
      x: position[0],
      z: position[2],
      w: size[0] / 2,
      d: size[2] / 2,
      minY: Math.max(0, position[1] - size[1] / 2),
      h: position[1] + size[1] / 2,
      frontier: true,
    };
    obstacles.push(collider);
    return { mesh: o, collider };
  }
  const convoy = frontlineByWorld(planet.id);
  function safeProp(x, z) {
    if (
      convoy &&
      convoy.path.slice(1).some(([bx, bz], i) => {
        const [ax, az] = convoy.path[i];
        const dx = bx - ax,
          dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        return Math.hypot(x - ax - t * dx, z - az - t * dz) < 4.6;
      })
    )
      return false;
    if (planet.id === 'geonosis-foundry') return false;
    return (
      Math.abs(x) < 45 &&
      z > -50 &&
      z < 39 &&
      anchors.every(([a, b]) => Math.hypot(a - x, b - z) > 7) &&
      api.safe(x, z) &&
      [
        [-2.5, 0],
        [2.5, 0],
        [0, -2.5],
        [0, 2.5],
      ].every(([dx, dz]) => api.safe(x + dx, z + dz))
    );
  }
  function prop(type, x, z) {
    const object = solid(
      type === 'barrel' ? [0.85, 1.3, 0.85] : type === 'cover' ? [3, 1.6, 1.2] : [1.2, 1.8, 0.8],
      [x, type === 'barrel' ? 0.65 : 0.9, z],
      type === 'barrel' ? gold : steel
    );
    const p = {
      ...object,
      type,
      position: new THREE.Vector3(x, 0, z),
      hp: type === 'barrel' ? 35 : type === 'cover' ? 120 : 90,
      active: true,
      fieldProp: true,
    };
    object.mesh.userData.fieldProp = p;
    box(object.mesh, glow, [0.35, 0.2, 0.04], [0, 0.25, -0.43]);
    object.mesh.traverse((o) => (o.userData.fieldProp = p));
    props.push(p);
    return p;
  }
  const candidates = [
    ...layout.encounters,
    ...layout.nodes.flatMap(([x, z]) => [
      [x + 9, z + 5],
      [x - 9, z + 5],
    ]),
  ];
  for (const [x, z] of candidates) {
    if (props.length >= 6) break;
    if (safeProp(x, z) && props.every((p) => p.position.distanceTo(new THREE.Vector3(x, 0, z)) > 7))
      prop(props.length === 2 ? 'terminal' : props.length % 3 === 1 ? 'cover' : 'barrel', x, z);
  }
  if (!props.some((p) => p.type === 'terminal'))
    for (const [x, z] of candidates)
      if (safeProp(x, z)) {
        prop('terminal', x, z);
        break;
      }
  if (planet.id === 'ord-mantell-train' && !props.some((p) => p.type === 'terminal')) {
    for (const [x, z] of [
      [5, 33],
      [-5, 16],
      [5, -20],
    ])
      if (api.safe(x, z) && anchors.every(([a, b]) => Math.hypot(a - x, b - z) > 3.7)) {
        prop('terminal', x, z);
        break;
      }
  }
  function platform(x, z, height, index, compact = false) {
    const width = compact ? 9 : 17,
      depth = compact ? 8 : 14,
      offset = compact ? 6 : 10,
      entry = compact ? 2 : 4;
    const deck = solid([width, 0.6, depth], [x, height - 0.3, z]);
    platforms.push({ x, z, w: width / 2, d: depth / 2, height, optional: index === null });
    for (const side of [-1, 1]) {
      solid([0.4, height, 0.4], [x + side * (width / 2 - 1.5), height / 2, z - (depth / 2 - 2)]);
      solid([0.4, height, 0.4], [x + side * (width / 2 - 1.5), height / 2, z + (depth / 2 - 2)]);
    }
    const side = x > 0 ? -1 : 1,
      padX = x + side * offset;
    solid(compact ? [3, 0.6, 3] : [5, 0.6, 4], [
      x + side * (compact ? 4.5 : 8),
      height - 0.3,
      z + entry,
    ]);
    const pad = box(root, dark, [3, 0.25, 3], [padX, -0.125, z + entry]);
    const liftCollider = {
      x: padX,
      z: z + entry,
      w: 1.5,
      d: 1.5,
      minY: 0,
      h: 0,
      disabled: true,
      frontier: true,
    };
    obstacles.push(liftCollider);
    box(pad, glow, [2.4, 0.03, 2.4], [0, 0.14, 0]);
    lifts.push({
      position: new THREE.Vector3(padX, 0, z + entry),
      height,
      optional: index === null,
      pad,
      collider: liftCollider,
    });
    if (index !== null) relays[index].group.position.y = height;
    const obstacle = obstacles.find(
      (o) => o.relay && Math.abs(o.x - x) < 0.1 && Math.abs(o.z - z) < 0.1
    );
    if (obstacle && index !== null) {
      obstacle.minY = height;
      obstacle.h = height + 4;
    }
    deck.mesh.userData.noMovementCollision = false;
  }
  if (planet.id === 'coruscant' || planet.id === 'venator') {
    for (let i = 0; i < 2; i++) platform(...layout.nodes[i], planet.id === 'coruscant' ? 8 : 6, i);
  }
  if (planet.id === 'coruscant') {
    for (let i = 0; i < 22; i++) {
      const x = i % 2 ? -62 : 62,
        z = -80 + i * 7,
        h = 25 + (i % 6) * 8;
      box(root, steel, [10, h, 10], [x, h / 2 - 15, z]);
      for (let y = 0; y < h; y += 4) box(root, glow, [10.1, 0.2, 10.1], [x, y - 15, z]);
    }
    for (let i = 0; i < 15; i++) {
      const speeder = new THREE.Group();
      root.add(speeder);
      box(speeder, material(i % 2 ? '#a86735' : '#507cab'), [1, 0.4, 2.8], [0, 0, 0]);
      box(speeder, glow, [0.8, 0.15, 0.1], [0, 0, 1.5]);
      traffic.push(speeder);
    }
  }
  let tunnel = null,
    tunnelCollider = null;
  if (planet.id === 'ord-mantell-train') {
    const desert = mesh(new THREE.PlaneGeometry(600, 600), material('#9e8061'), root, 0, -14, 0);
    desert.rotation.x = -Math.PI / 2;
    for (const side of [-1, 1]) {
      box(root, dark, [0.18, 0.3, 400], [side * 4, -1.8, 0]);
      for (let i = 0; i < 7; i++)
        box(root, material('#887255'), [16, 12 + (i % 3) * 5, 22], [side * 70, -5, -100 + i * 35]);
    }
    tunnel = new THREE.Group();
    root.add(tunnel);
    box(tunnel, dark, [50, 1, 130], [0, 12, -8]);
    box(tunnel, dark, [1, 30, 130], [-24, -2, -8]);
    box(tunnel, dark, [1, 30, 130], [24, -2, -8]);
    tunnel.visible = false;
    tunnelCollider = {
      x: 0,
      z: -8,
      w: 25,
      d: 65,
      minY: 11.5,
      h: 12.5,
      disabled: true,
      frontier: true,
    };
    obstacles.push(tunnelCollider);

    for (const z of [34, 16, -2, -20, -38]) {
      for (const side of [-1, 1]) {
        solid([0.2, 1, 0.2], [side * 7, 0.5, z - 7]);
        solid([0.2, 1, 0.2], [side * 7, 0.5, z + 7]);
        box(root, glow, [0.12, 0.03, 13], [side * 6.5, 0.03, z]);
      }
      box(root, dark, [12, 3, 12], [0, -2, z]);
      for (const side of [-1, 1])
        for (const dz of [-5, 5]) {
          const wheel = mesh(
            new THREE.CylinderGeometry(0.8, 0.8, 1, 16),
            dark,
            root,
            side * 5,
            -1,
            z + dz
          );
          wheel.rotation.z = Math.PI / 2;
        }
    }
    for (let i = 0; i < 18; i++) {
      const pylon = box(
        root,
        material('#927e63'),
        [2, 22, 2],
        [i % 2 ? 22 : -22, 5, -100 + i * 12]
      );
      moving.push(pylon);
    }
  }
  if (planet.id === 'venator') {
    solid([95, 1, 100], [0, 20, -4], dark);
    for (const side of [-1, 1]) {
      solid([1.5, 20, 94], [side * 44, 10, 0]);
      for (let z = -43; z < 40; z += 12) {
        box(root, steel, [88, 0.6, 0.7], [0, 18, z]);
        box(root, glow, [0.4, 12, 0.4], [side * 42, 10, z]);
      }
    }
    for (let i = 0; i < 4; i++) {
      const fighter = new THREE.Group();
      root.add(fighter);
      fighter.position.set(i % 2 ? 34 : -34, 0.9, 22 - Math.floor(i / 2) * 39);
      box(fighter, steel, [1.8, 0.7, 5], [0, 0, 0]);
      box(fighter, material('#815047'), [7, 0.15, 2.5], [0, 0, 0]);
      box(fighter, dark, [0.8, 0.5, 1.5], [0, 0.4, -0.6]);
      fighter.traverse((object) => {
        if (!object.isMesh) return;
        const collider = { x: 0, z: 0, w: 0, d: 0, minY: 0, h: 0, frontier: true };
        obstacles.push(collider);
        fighterSolids.push({ object, collider });
      });
      fighter.userData.home = fighter.position.clone();
      moving.push(fighter);
    }
    box(root, hangarVista(), [79, 18, 0.1], [0, 9, -49]);
  }
  // One optional support battery creates a concrete battlefield payoff for the terminal.
  let walker = null;
  if (['geonosis', 'anaxes', 'ryloth', 'felucia'].includes(planet.id)) {
    walker = new THREE.Group();
    root.add(walker);
    walker.position.set(-59, 0, -18);
    box(walker, steel, [7, 3, 11], [0, 3, 0]);
    box(walker, dark, [3, 1.4, 3], [0, 4, -2]);
    for (const side of [-1, 1])
      for (const z of [-3.5, 0, 3.5]) {
        const leg = box(walker, steel, [0.6, 3, 0.6], [side * 4, 1.6, z]);
        leg.userData.walkerLeg = true;
      }
    const cannon = box(walker, dark, [0.5, 0.5, 7], [0, 4.6, -4]);
    cannon.rotation.x = 0.1;
    walker.traverse((o) => (o.userData.noCombatCollision = true));
  }
  function syncFighters() {
    root.updateMatrixWorld(true);
    for (const { object, collider } of fighterSolids) {
      const b = new THREE.Box3().setFromObject(object);
      collider.x = (b.min.x + b.max.x) / 2;
      collider.z = (b.min.z + b.max.z) / 2;
      collider.w = (b.max.x - b.min.x) / 2;
      collider.d = (b.max.z - b.min.z) / 2;
      collider.minY = Math.max(0, b.min.y);
      collider.h = b.max.y;
      collider.disabled = b.min.z < -60 || b.min.y > 25;
    }
  }
  function reset() {
    trainSpeed = 1;
    trainDistance = 0;
    elapsed = interact = support = launches = 0;
    riding = null;
    liftLatch = false;
    glow.emissive.set('#43a9d8');
    for (const fighter of moving)
      if (fighter.userData.home) fighter.position.copy(fighter.userData.home);
    syncFighters();
    for (const p of props) {
      p.active = true;
      p.hp = p.type === 'barrel' ? 35 : p.type === 'cover' ? 120 : 90;
      p.mesh.visible = true;
      p.collider.disabled = false;
    }
    for (const lift of lifts) {
      lift.pad.position.y = -0.125;
      lift.collider.disabled = true;
      lift.collider.h = 0;
    }
  }
  function hit(p, damage) {
    if (!p?.active || p.type === 'terminal') return false;
    p.hp -= damage;
    if (p.hp > 0) return true;
    p.active = false;
    p.mesh.visible = false;
    p.collider.disabled = true;
    api.destroyed?.(p);
    api.routes();
    if (p.type === 'cover') {
      api.pulse(p.position.clone().add(new THREE.Vector3(0, 1, 0)), '#abb7c1', 2);
      return true;
    }
    api.pulse(p.position.clone().add(new THREE.Vector3(0, 1, 0)), '#ff9b50', 5);
    for (const e of api.enemies())
      if (!e.dead && e.root.position.distanceTo(p.position) < 6) api.damage(e, 100);
    if (api.player().distanceTo(p.position) < 5) api.harm(20, p.position, true);
    for (const other of props)
      if (
        other.active &&
        other !== p &&
        other.type === 'barrel' &&
        other.position.distanceTo(p.position) < 4
      )
        hit(other, 100);
    return true;
  }
  function complete(p, won) {
    if (!won) return;
    p.active = false;
    p.mesh.children.forEach((o) => {
      if (o.material?.emissive) o.material.emissive.set('#53db8a');
    });
    support = 50;
    launches++;
    api.reinforcements(true);
    api.notice(
      walker
        ? 'SUPPORT BATTERY ONLINE · WALKER FIRE AUTHORIZED'
        : 'LOCAL GRID HACKED · HOSTILE RESPONSE DISRUPTED'
    );
  }
  let trainSpeed = 1,
    trainDistance = 0;
  function advance(dt) {
    elapsed += dt;
    trainDistance += dt * 28 * trainSpeed;
    traffic.forEach((o, i) =>
      o.position.set(
        ((((elapsed * (i % 2 ? 18 : -15) + i * 23) % 180) + 180) % 180) - 90,
        -6 - (i % 3) * 3,
        -35 + i * 5
      )
    );
    if (tunnel) {
      const travel = trainDistance / 28;
      const inside = travel % 42 > 29 && travel % 42 < 37;
      tunnel.visible = inside;
      tunnelCollider.disabled = !inside;
    }
    if (planet.id === 'ord-mantell-train')
      moving.forEach((o, i) => (o.position.z = ((trainDistance + i * 12) % 220) - 110));
    if (planet.id === 'venator')
      moving.forEach((o, i) => {
        if (launches > i) {
          o.position.z -= dt * 16;
          o.position.y += dt * 2;
        }
      });
    syncFighters();
    if (walker) {
      walker.position.z = -18 + Math.sin(elapsed * 0.15) * 8;
      walker.children
        .filter((o) => o.userData.walkerLeg)
        .forEach((leg, i) => (leg.rotation.x = Math.sin(elapsed * 3 + i) * 0.2));
    }
    if (support > 0) {
      support -= dt;
      if (Math.floor((support + dt) / 12) !== Math.floor(support / 12)) {
        const target = api.enemies().find((e) => !e.dead);
        if (target) {
          const origin = walker
            ? walker.position.clone().add(new THREE.Vector3(0, 4.6, -8))
            : target.root.position.clone().add(new THREE.Vector3(12, 20, 8));
          api.fire(
            origin,
            target.root.position.clone().add(new THREE.Vector3(0, 1.2, 0)),
            true,
            85
          );
          api.pulse(origin, '#a9ddff', 0.6);
        }
      }
    }
  }
  function update(dt, working, busy) {
    if (!working) liftLatch = false;
    if (riding) {
      riding.time += dt;
      const t = Math.min(1, riding.time / 2);
      const y = THREE.MathUtils.lerp(riding.from, riding.to, t);
      riding.lift.pad.position.y = y - 0.125;
      riding.lift.collider.h = y;
      riding.lift.collider.minY = Math.max(0, y - 0.25);
      riding.lift.collider.disabled = y < 0.01;
      api.ride(riding.lift.position.x, y, riding.lift.position.z);
      if (t >= 1) {
        api.liftArrived?.(riding.lift, riding.to);
        riding = null;
      }
      return 'LIFT MOVING · STAND BY';
    }
    const position = api.player();
    const lift = lifts.find(
      (l) =>
        Math.hypot(position.x - l.position.x, position.z - l.position.z) < 2.3 &&
        (Math.abs(position.y) < 1 || Math.abs(position.y - l.height) < 1)
    );
    if (lift && !busy) {
      if (working && !liftLatch) interact += dt;
      else interact = 0;
      if (interact > 0.6) {
        liftLatch = true;
        riding = { lift, from: position.y, to: position.y > 2 ? 0 : lift.height, time: 0 };
        interact = 0;
      }
      return holdPrompt(
        position.y > 2
          ? 'descend to lower deck'
          : lift.optional
            ? 'ride lift to overlook'
            : 'ride lift to upper objective',
        interact,
        0.6
      );
    }
    const terminal = props.find(
      (p) => p.active && p.type === 'terminal' && p.position.distanceTo(position) < 3
    );
    if (terminal && !busy) {
      if (working) interact += dt;
      else interact = 0;
      if (interact > 0.6) {
        interact = 0;
        api.challenge(terminal, 'splice');
      }
      return holdPrompt('slice terrain control / authorize support', interact, 0.6);
    }
    interact = 0;
    return '';
  }
  function heightAt(x, z) {
    return Math.max(
      0,
      ...platforms
        .filter((p) => Math.abs(x - p.x) < p.w - 0.7 && Math.abs(z - p.z) < p.d - 0.7)
        .map((p) => p.height)
    );
  }
  function liftFor(target, position) {
    if (target.y < position.y + 2) return null;
    const lift = lifts.find(
      (l) => Math.hypot(target.x - l.position.x, target.z - l.position.z) < 20
    );
    return lift
      ? {
          position: new THREE.Vector3(
            lift.position.x,
            position.y > 2 ? lift.height : 0,
            lift.position.z
          ),
          name: 'SERVICE LIFT · HOLD F',
          height: 3,
        }
      : null;
  }
  syncFighters();
  return {
    snapshot() {
      return {
        support,
        launches,
        trainDistance,
        trainSpeed,
        props: props.map((p) => ({ active: p.active, hp: p.hp })),
      };
    },
    restore(saved) {
      trainDistance = Number.isFinite(saved.trainDistance) ? saved.trainDistance : 0;
      trainSpeed = Number.isFinite(saved.trainSpeed) ? saved.trainSpeed : 1;
      support = saved.support;
      launches = saved.launches;
      saved.props.forEach((data, i) => {
        const p = props[i];
        Object.assign(p, data);
        p.mesh.visible = p.active || p.type === 'terminal';
        p.collider.disabled = !p.mesh.visible;
        if (p.type === 'terminal' && !p.active)
          p.mesh.children.forEach((o) => o.material?.emissive?.set('#53db8a'));
      });
      api.routes();
    },
    reset,
    advance,
    setTrainSpeed(speed) {
      trainSpeed = THREE.MathUtils.clamp(speed, 0, 1);
    },
    update,
    hit,
    complete,
    heightAt,
    liftFor,
    get riding() {
      return !!riding;
    },
    addFiringPerch(x, z, height) {
      const side = x > 0 ? -1 : 1;
      if (
        anchors.some(([a, b]) => Math.hypot(a - x, b - z) < 12) ||
        !api.safe(x + side * 6, z + 2) ||
        ![-3.2, 0, 3.2].every((dx) =>
          [-2.5, 0, 2.5].every((dz) => api.safe(x + dx, z + dz, height))
        )
      )
        return null;
      platform(x, z, height, null, true);
      for (const sign of [-1, 1]) {
        solid([9, 0.85, 0.12], [x, height + 0.425, z + sign * 3.8], gold);
        if (sign !== side) solid([0.12, 0.85, 8], [x + sign * 4.3, height + 0.425, z], gold);
        else solid([0.12, 0.85, 4], [x + sign * 4.3, height + 0.425, z - 2], gold);
      }
      return { platform: platforms.at(-1), lift: lifts.at(-1) };
    },
    addRescueRoof(index, height) {
      const relay = relays[index];
      if (!relay) return null;
      const { x, z } = relay.group.position,
        side = x > 0 ? -1 : 1;
      if (
        !api.safe(x + side * 6, z + 2) ||
        ![-3.2, 0, 3.2].every((dx) =>
          [-2.5, 0, 2.5].every((dz) => api.safe(x + dx, z + dz, height))
        )
      )
        return null;
      platform(x, z, height, index, true);
      for (const sign of [-1, 1]) {
        solid([9, 0.85, 0.12], [x, height + 0.425, z + sign * 3.8], gold);
        if (sign !== side) solid([0.12, 0.85, 8], [x + sign * 4.3, height + 0.425, z], gold);
        else solid([0.12, 0.85, 4], [x + sign * 4.3, height + 0.425, z - 2], gold);
      }
      return { platform: platforms.at(-1), lift: lifts.at(-1) };
    },
    addVantage(x, z, height) {
      const side = x > 0 ? -1 : 1,
        padX = x + side * 10;
      if (
        anchors.some(([a, b]) => Math.abs(a - x) < 9 && Math.abs(b - z) < 8) ||
        !api.safe(padX, z + 4) ||
        ![-1, 1].every((s) => [-5, 5].every((d) => api.safe(x + s * 7, z + d))) ||
        ![-7, 0, 7].every((dx) => [-5, 0, 5].every((dz) => api.safe(x + dx, z + dz, height)))
      )
        return null;
      platform(x, z, height, null);
      for (const s of [-1, 1]) {
        solid([17, 0.9, 0.12], [x, height + 0.45, z + s * 6.8], gold);
        if (s !== side) solid([0.12, 0.9, 14], [x + s * 8.3, height + 0.45, z], gold);
        else {
          solid([0.12, 0.9, 9], [x + s * 8.3, height + 0.45, z - 2.5], gold);
          solid([0.12, 0.9, 1], [x + s * 8.3, height + 0.45, z + 6.5], gold);
        }
      }
      return { x, z, height, lift: lifts.at(-1).position };
    },
    props,
    lifts,
    platforms,
    objective() {
      launches++;
    },
    melee(position) {
      for (const p of props) if (p.position.distanceTo(position) < 3.5) hit(p, 45);
    },
    get meshes() {
      root.updateMatrixWorld(true);
      const result = [];
      root.traverse((o) => {
        if (o.isMesh && !o.userData.noCombatCollision) {
          let visible = true;
          for (let p = o; p; p = p.parent) if (!p.visible) visible = false;
          if (visible) result.push(o);
        }
      });
      return result;
    },
  };
}
