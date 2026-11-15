import { holdPrompt } from '../ui/interaction-prompt.js';
import { breachMethod } from '../combat/breach-methods.js';
import { THREE, box, material } from '../world/geometry/frontlines-primitives.js';

// The objective engine still owns the operation. This director owns its approach and escape.
export function createSortie(scene, layout, obstacles, api) {
  const root = new THREE.Group();
  let method = breachMethod('rex'),
    breachOutcome = null,
    challengePending = false;
  scene.add(root);
  let active = false,
    phase = 'operations',
    clock = 0,
    charge = 0,
    boarding = 0,
    entry = [],
    opening = 0,
    collapseClock = 0,
    warnings = [],
    door = null,
    collider = null;
  const transport = new THREE.Group();
  root.add(transport);
  const hull = material('#c9c8b5', { metalness: 0.45 }),
    red = material('#733f35'),
    black = material('#25303a');
  box(transport, hull, [2.8, 1.7, 6], [0, 1, 0]);
  box(transport, black, [2.2, 1, 1.8], [0, 1.6, -2.3]);
  box(transport, red, [10, 0.22, 2.4], [0, 1.5, 0.4]);
  for (const side of [-1, 1]) {
    box(transport, hull, [1, 1.4, 3.8], [side * 4, 1.3, 0.6]);
    box(transport, black, [0.7, 0.7, 0.3], [side * 4, 1.3, 2.6]);
    const glow = box(
      transport,
      material('#6fe1ff', { emissive: '#49c7ff', emissiveIntensity: 2 }),
      [0.42, 0.42, 0.12],
      [side * 4, 1.3, 2.78]
    );
    glow.castShadow = false;
  }
  transport.traverse((o) => (o.userData.noCombatCollision = true));
  const transportColliders = transport.children
    .filter((o) => o.isMesh)
    .map((object) => {
      const collider = { x: 0, z: 0, w: 0, d: 0, h: 0, minY: 0, disabled: true, sortie: true };
      obstacles.push(collider);
      return { object, collider };
    });
  const panel = document.getElementById('sortie-status');
  function clear() {
    if (collider) {
      const i = obstacles.indexOf(collider);
      if (i >= 0) obstacles.splice(i, 1);
    }
    collider = null;
    if (door) {
      root.remove(door);
      door.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      door = null;
    }
    for (const warning of warnings) {
      root.remove(warning.ring);
      warning.ring.geometry.dispose();
      warning.ring.material.dispose();
    }
    warnings = [];
  }
  function reset(enabled, mission, opposition) {
    clear();
    method = breachMethod(api.hero());
    breachOutcome = null;
    challengePending = false;
    for (const { collider } of transportColliders) collider.disabled = true;
    active = enabled;
    phase = enabled ? 'landing' : 'operations';
    clock = charge = boarding = opening = collapseClock = 0;
    entry = [...opposition]
      .sort(
        (a, b) =>
          Math.hypot(a.root.position.x - layout.spawn[0], a.root.position.z - layout.spawn[1]) -
          Math.hypot(b.root.position.x - layout.spawn[0], b.root.position.z - layout.spawn[1])
      )
      .slice(0, 2);
    root.visible = enabled;
    panel.hidden = !enabled;
    transport.visible = true;
    transport.position.set(layout.spawn[0], 8, layout.spawn[1] + 5);
    transport.rotation.y = layout.heading;
    if (!enabled) return;

    hull.color.set(mission.enemyFaction === 'republic' ? '#7e919b' : '#c9c8b5');
    red.color.set(mission.enemyFaction === 'republic' ? '#365d7f' : '#733f35');
    panel.textContent =
      mission.mode === 'sabotage'
        ? 'INSERTION / SECURE → BREACH → OBJECTIVE → EXTRACTION'
        : 'INSERTION / SECURE → OBJECTIVE → EXTRACTION';
    if (mission.mode === 'sabotage') {
      // The breach sits beside the existing control site, preserving authored paths on narrow decks.
      const [x, z] = layout.nodes[0];
      door = new THREE.Group();
      root.add(door);
      door.position.set(x, 0, z - 1.3);
      box(door, material('#5d6970'), [4.8, 3.8, 0.5], [0, 1.9, 0]);
      box(
        door,
        material('#e4ac65', { emissive: '#a95c1d', emissiveIntensity: 0.5 }),
        [0.1, 3.3, 0.1],
        [0, 1.8, 0.3]
      );
      collider = { x, z: z - 1.3, w: 2.4, d: 0.25, h: 3.8, sortie: true };
      obstacles.push(collider);
      api.routesChanged();
    }
    api.objectivesVisible(false);
    syncTransport();
  }
  function setPhase(next, text) {
    phase = next;
    clock = 0;
    if (next === 'operations') api.operationStarted();
    api.notice(text);
  }
  function warningAt(point) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.5, 0.065, 6, 40),
      new THREE.MeshBasicMaterial({
        color: '#ff995e',
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.copy(point);
    ring.position.y = 0.12;
    root.add(ring);
    warnings.push({ point, ring, remaining: 1.5 });
    api.debris(point);
  }
  function syncTransport() {
    for (const { collider } of transportColliders)
      collider.disabled = !active || !transport.visible;
    transport.updateMatrixWorld(true);
    for (const { object, collider } of transportColliders) {
      const bounds = new THREE.Box3().setFromObject(object);
      collider.x = (bounds.min.x + bounds.max.x) / 2;
      collider.z = (bounds.min.z + bounds.max.z) / 2;
      collider.w = (bounds.max.x - bounds.min.x) / 2;
      collider.d = (bounds.max.z - bounds.min.z) / 2;
      collider.minY = bounds.min.y;
      collider.h = bounds.max.y;
    }
  }
  function update(...args) {
    const handled = advance(...args);
    syncTransport();
    return handled;
  }
  function advance(dt, mission, position, working, ready) {
    if (!active) return false;
    clock += dt;
    if (phase !== 'landing' && phase !== 'escape') {
      transport.position.y += dt * 7;
      transport.position.z += dt * 3;
      transport.visible = transport.position.y < 40;
    }
    if (opening > 0 && door) {
      opening = Math.max(0, opening - dt);
      door.position.y = (method.id === 'force' ? 4.2 : -4) * (1 - opening);
      collider.minY = Math.max(0, door.position.y);
      collider.h = Math.max(0, door.position.y + 3.8);
      collider.disabled = opening < 0.08;
      if (!opening) {
        door.visible = false;
        api.routesChanged();
      }
    }
    if (phase === 'landing') {
      transport.position.y = Math.max(1.2, 8 - clock * 3);
      api.text(
        'Touch down · establish the landing zone',
        'Your transport is setting down. Move off the ramp and prepare to engage.'
      );
      if (clock > 2.4) setPhase('secure', 'SECURE THE APPROACH');
      return true;
    }
    if (phase === 'secure') {
      const living = entry.filter((e) => !e.dead);
      api.text(
        `Secure the landing zone · ${living.length} hostiles`,
        'Clear the marked approach before the objective becomes available.'
      );
      if (!living.length) {
        if (door) setPhase('breach', `APPROACH CLEAR · ${method.label.toUpperCase()}`);
        else {
          setPhase('operations', 'APPROACH CLEAR · PROCEED TO THE OBJECTIVE');
          api.objectivesVisible(true);
        }
      }
      return true;
    }
    if (phase === 'breach') {
      api.text('Breach the control-room shutter', method.instruction);
      const near =
        position.distanceTo(new THREE.Vector3(layout.nodes[0][0], 0, layout.nodes[0][1] + 1)) < 3.5;
      api.prompt(
        near
          ? holdPrompt(
              method.label,
              charge,
              method.seconds,
              method.cost ? `${method.cost} energy` : ''
            )
          : ''
      );
      if (near && working && !challengePending) charge = Math.min(method.seconds, charge + dt);
      else if (!near || !working) charge = 0;
      if (charge >= method.seconds && !challengePending) {
        if (method.id === 'slice') {
          challengePending = true;
          api.challenge({ sortieBreach: true }, 'splice');
        } else if (api.spendEnergy(method.cost)) openBreach();
        else api.prompt(`Need ${method.cost} energy to ${method.label.toLowerCase()}`);
      }
      return true;
    }
    if (phase === 'operations') {
      panel.textContent = 'OBJECTIVE / COMPLETE THE OPERATION';
      if (!ready) return false;
      setPhase(
        'escape',
        mission.mode === 'sabotage'
          ? 'CHARGES ARMED · EVACUATE BEFORE COLLAPSE'
          : 'OBJECTIVE SECURED · EXTRACTION UNDER FIRE'
      );
      transport.visible = true;
      transport.position.set(layout.exit[0], 1.2, layout.exit[1] + 5);
      for (let i = 0; i < 3; i++) api.reinforce(i + 3);
    }
    if (phase === 'escape') {
      const limit = mission.mode === 'sabotage' ? 85 : 100;
      panel.textContent = `EXTRACTION / ${Math.max(0, Math.ceil(limit - clock))} SECONDS`;
      api.text(
        mission.mode === 'sabotage'
          ? 'The facility is collapsing · reach the transport'
          : 'Fight your way to extraction',
        `${Math.max(0, Math.ceil(limit - clock))}s until the extraction window closes. Amber rings warn of incoming debris or artillery.`
      );
      collapseClock -= dt;
      if (collapseClock <= 0) {
        collapseClock = 3.5;
        warningAt(
          position.clone().add(new THREE.Vector3(Math.sin(clock) * 3, 0, Math.cos(clock) * 3))
        );
      }
      for (let i = warnings.length - 1; i >= 0; i--) {
        const w = warnings[i];
        w.remaining -= dt;
        w.ring.material.opacity = 0.55 + Math.sin(clock * 15) * 0.3;
        if (w.remaining <= 0) {
          api.pulse(w.point.clone().add(new THREE.Vector3(0, 2, 0)), '#ff9d65', 5);

          if (position.distanceTo(w.point) < 2.5) api.harm(24, w.point, true);
          root.remove(w.ring);
          w.ring.geometry.dispose();
          w.ring.material.dispose();
          warnings.splice(i, 1);
        }
      }
      const near =
        position.distanceTo(new THREE.Vector3(...[layout.exit[0], 0, layout.exit[1]])) < 5;
      if (near) api.prompt(holdPrompt('board transport', boarding, 2));
      boarding = near && working ? boarding + dt : 0;
      if (boarding >= 2)
        api.finish(true, 'Your squad extracted as the position came under heavy fire.');
      else if (clock >= limit)
        api.finish(false, 'The extraction window closed before you boarded the transport.');
      return true;
    }
    return false;
  }
  function openBreach() {
    if (phase !== 'breach') return;
    breachOutcome = { method: method.id, label: method.label, quiet: method.quiet };
    api.pulse(
      door.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
      method.quiet ? '#87d4f1' : '#ffba75',
      method.quiet ? 1.5 : 4
    );
    opening = 1;
    api.routesChanged();
    setPhase(
      'operations',
      method.quiet ? 'SHUTTER OPEN · ALARM BYPASSED' : 'BREACH OPEN · ALARM TRIGGERED'
    );
    api.objectivesVisible(true);
    if (method.quiet) api.quietBreach();
    else for (let i = 0; i < 3; i++) api.reinforce(i);
  }
  function target() {
    if (!active || phase === 'operations') return null;
    if (phase === 'landing' || phase === 'secure') {
      const enemy = entry.find((e) => !e.dead);
      return {
        position: enemy
          ? enemy.root.position
          : new THREE.Vector3(layout.spawn[0], 0, layout.spawn[1]),
        name: 'SECURE APPROACH',
        height: 3,
      };
    }
    return {
      position: new THREE.Vector3(
        phase === 'breach' ? layout.nodes[0][0] : layout.exit[0],
        0,
        phase === 'breach' ? layout.nodes[0][1] + 1 : layout.exit[1]
      ),
      name: phase === 'breach' ? method.label.toUpperCase() : 'BOARD TRANSPORT · HOLD F',
      height: 4,
    };
  }
  return {
    snapshot() {
      return { phase, clock, charge, boarding, opening, collapseClock, breachOutcome };
    },
    restore(saved) {
      ({ phase, clock, charge, boarding, opening, collapseClock } = saved);
      breachOutcome = saved.breachOutcome || null;
      if (door && ['operations', 'escape'].includes(phase)) {
        door.visible = false;
        collider.disabled = true;
        opening = 0;
      }
      transport.visible = phase === 'escape';
      if (phase === 'escape') transport.position.set(layout.exit[0], 1.2, layout.exit[1] + 5);
      api.objectivesVisible(phase === 'operations' || phase === 'escape');
      syncTransport();
      api.routesChanged();
    },
    openingVisible(show) {
      root.visible = active && show;
    },
    completeArrival() {
      if (!active) return;
      root.visible = true;
      if (phase === 'landing') {
        setPhase('secure', 'LANDING COMPLETE · SECURE THE APPROACH');
        transport.position.y = 45;
        transport.visible = false;
        syncTransport();
      }
    },
    completeBreach(won) {
      challengePending = false;
      charge = 0;
      if (won) openBreach();
    },
    get breachOutcome() {
      return breachOutcome;
    },
    reset,
    update,
    target,
    get active() {
      return active;
    },
    get phase() {
      return phase;
    },
    get meshes() {
      return active
        ? [
            ...transport.children.filter((o) => o.isMesh && transport.visible),
            ...(door && door.visible ? door.children.filter((o) => o.isMesh) : []),
          ]
        : [];
    },
  };
}
