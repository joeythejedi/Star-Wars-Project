import {
  poseCharacterDance,
  clearCharacterDance,
  performanceDurations,
  characterDances,
} from '../characters/animation/character-dances.js';
import { THREE, material, box } from '../world/geometry/frontlines-primitives.js';
import { buildRepublicGunship } from '../story/fleet-models.js';
import { animateActor } from '../characters/models/geonosis-actors.js';
import { createOrbitalView } from './mission-arrival.js';

// Settlement happens once before the film; every exit reveals the same saved result.
export function createMissionEnding(scene, camera, planet, terrain, api) {
  const panel = document.createElement('section');
  panel.className = 'mission-ending';
  panel.hidden = true;
  panel.innerHTML =
    '<p class="eyebrow">OPERATION SECURED</p><h2></h2><p class="ending-copy"></p><button type="button">Continue to field report · Enter</button>';
  document.body.append(panel);
  const indoor = ['invisible-hand', 'ilum', 'venator', 'jedi-temple'].includes(planet.id);
  let active = false,
    time = 0,
    craft = null,
    orbit = null,
    boarding = [],
    anchor = null,
    starts = [],
    exterior = false,
    winner = null,
    victoryClock = 0,
    duel = false;
  function buildCraft(separatist) {
    const root = new THREE.Group();
    root.name = 'extraction-transport';
    if (!separatist) root.add(buildRepublicGunship());
    else {
      const hull = material('#596a70', { metalness: 0.65 }),
        dark = material('#202e38');
      box(root, hull, [3, 2.8, 6], [0, 0.6, 0]);
      box(root, dark, [2.6, 0.6, 1.2], [0, 1.4, -2.5]);
      for (const side of [-1, 1]) {
        const wing = box(root, hull, [0.2, 5, 3], [side * 2.6, 1.8, 0.5]);
        wing.rotation.z = side * -0.55;
        box(
          root,
          material('#94d8ee', { emissive: '#529db8' }),
          [0.7, 0.6, 0.15],
          [side * 0.8, 0, 3.05]
        );
      }
    }
    root.traverse((o) => (o.userData.noCombatCollision = true));
    return root;
  }
  function clearCraft() {
    if (!craft) return;
    craft.parent?.remove(craft);
    const geometries = new Set(),
      materials = new Set();
    craft.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material) materials.add(o.material);
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    craft = null;
  }
  function skip() {
    if (!active) return;
    active = false;
    panel.hidden = true;
    if (winner) clearCharacterDance(winner);
    winner = null;
    clearCraft();
    api.done();
  }
  panel.querySelector('button').onclick = skip;
  function reset() {
    active = false;
    panel.hidden = true;
    if (winner) clearCharacterDance(winner);
    winner = null;
    clearCraft();
    boarding.forEach((u, i) => {
      u.root.visible = starts[i].visible;
      u.root.position.copy(starts[i].position);
    });
    boarding = [];
    starts = [];
    exterior = false;
  }
  function start({ allies, civilians, player, separatist, shutdown, duel: duelOnly = false }) {
    reset();
    active = true;
    time = 0;
    victoryClock = 0;
    winner = player;
    duel = duelOnly;
    anchor = player.root.position.clone();
    const locals = civilians.filter((c) => c.helped && c.root.visible);
    boarding = [player, ...allies.filter((a) => !a.down), ...locals].filter(
      (a) => a.root.position.distanceTo(anchor) < 14
    );
    starts = boarding.map((u) => ({ position: u.root.position.clone(), visible: u.root.visible }));
    panel.querySelector('.eyebrow').textContent = 'OPERATION SECURED';
    panel.querySelector('h2').textContent = indoor
      ? 'Position secured · evacuating'
      : 'Board the extraction transport';
    panel.querySelector('.ending-copy').textContent = [
      shutdown ? 'Facility controls are offline.' : 'Your objective is secured.',
      `${allies.filter((a) => !a.down).length} squad members survived.`,
      locals.length ? `${locals.length} non-combatants secured for evacuation.` : '',
    ]
      .filter(Boolean)
      .join(' ');
    panel.hidden = false;
    if (duel) {
      panel.querySelector('.eyebrow').textContent = 'BOSS BATTLE / VICTORY';
      panel.querySelector('h2').textContent =
        characterDances[player.kind]?.victory.name || 'Victory';
      panel.querySelector('.ending-copy').textContent =
        'Opponent defeated. Your result is already recorded.';
      return;
    }
    panel.querySelector('h2').textContent =
      characterDances[player.kind]?.victory.name || 'Objective secured';
    craft = buildCraft(separatist);
    if (!indoor) {
      scene.add(craft);
      craft.position.copy(anchor).add(new THREE.Vector3(0, 3, 3));
    }
  }
  function departure() {
    exterior = true;
    if (!orbit) orbit = createOrbitalView(planet, camera.aspect);
    orbit.scene.add(craft);
    craft.scale.setScalar(0.12);
    craft.position.set(-1.5, -0.8, 6);
    craft.rotation.set(0, Math.PI * 0.8, 0);
    boarding.forEach((u) => (u.root.visible = false));
    panel.querySelector('.eyebrow').textContent = 'EXTRACTION COMPLETE';
    panel.querySelector('h2').textContent = 'Leaving the operation zone';
    panel.querySelector('.ending-copy').textContent =
      'The survivors are aboard. Your mission results have been recorded.';
  }
  function update(dt) {
    if (!active) return;
    if (winner && victoryClock < performanceDurations.victory) {
      victoryClock = Math.min(performanceDurations.victory, victoryClock + dt);
      poseCharacterDance(winner, winner.kind, 'victory', victoryClock);
      const desired = anchor.clone().add(new THREE.Vector3(4.5, 2.8, -5));
      const target = anchor.clone().add(new THREE.Vector3(0, 1.3, 0));
      api.camera(target, desired);
      camera.position.lerp(desired, Math.min(1, dt * 5));
      camera.lookAt(target);
      if (victoryClock >= performanceDurations.victory) {
        clearCharacterDance(winner);
        winner = null;
        if (!duel)
          panel.querySelector('h2').textContent = indoor
            ? 'Position secured · evacuating'
            : 'Board the extraction transport';
        if (duel) skip();
      }
      return;
    }
    time += dt;
    if (!exterior && time > 4) departure();
    if (exterior) {
      const t = time - 4;
      orbit.camera.aspect = camera.aspect;
      orbit.camera.updateProjectionMatrix();
      orbit.camera.position.set(0, 0.5, 10);
      orbit.camera.lookAt(0.6, 0, 0);
      orbit.globe.rotation.y += dt * 0.025;
      craft.position.set(-1.5 + t * 2, -0.8 + t * 0.35, 6 - t * 8);
      craft.scale.setScalar(0.12 / (1 + t * 0.15));
      if (time > 7.5) skip();
      return;
    }
    if (!indoor) {
      craft.position.y = anchor.y + Math.max(0.85, 3 - time * 1.4);
      for (let i = 0; i < boarding.length; i++) {
        const unit = boarding[i],
          p = unit.root.position,
          target = anchor.clone().add(new THREE.Vector3(i % 2 ? 0.8 : -0.8, 0, 3));
        const delta = target.clone().sub(p);
        delta.y = 0;
        if (delta.length() > 0.6) {
          const direction = api.direction ? api.direction(p, target) : delta.normalize();
          const step = Math.min(delta.length(), dt * 3.4),
            x = p.x + direction.x * step,
            z = p.z + direction.z * step;
          if (terrain.floorAt(x, z, 0.45) !== null && api.safe(x, z)) {
            p.x = x;
            p.z = z;
            unit.root.rotation.y = Math.atan2(-direction.x, -direction.z);
            if (unit.kind) animateActor(unit, time, 1);
            else
              unit.legs?.forEach(
                (leg, j) => (leg.rotation.x = Math.sin(time * 9 + j * Math.PI) * 0.45)
              );
          }
        } else if (time > 1.5) unit.root.visible = false;
      }
    }
    const desired = anchor.clone().add(new THREE.Vector3(9, 5, 11)),
      target = anchor.clone().add(new THREE.Vector3(0, 1.5, 1));
    api.camera(target, desired);
    camera.position.lerp(desired, 1 - Math.exp(-dt * 2));
    camera.lookAt(target);
  }
  return {
    start,
    reset,
    skip,
    update,
    get active() {
      return active;
    },
    get exterior() {
      return exterior;
    },
    render(renderer) {
      if (!active || !exterior) return false;
      renderer.render(orbit.scene, orbit.camera);
      return true;
    },
  };
}
