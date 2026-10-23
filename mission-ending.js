import { THREE, material, box } from './frontlines-primitives.js';
import { buildRepublicGunship } from './fleet-models.js';
import { animateActor } from './geonosis-actors.js';

// Results are committed before this optional scene, so skipping or reloading is safe.
export function createMissionEnding(scene, camera, planet, terrain, api) {
  const panel = document.createElement('section');
  panel.className = 'mission-ending';
  panel.hidden = true;
  panel.innerHTML =
    '<p class="eyebrow">OPERATION SECURED</p><h2></h2><p class="ending-copy"></p><button type="button">Continue to field report · Enter</button>';
  document.body.append(panel);
  let active = false,
    time = 0,
    craft = null,
    boarding = [],
    anchor = null,
    starts = [];
  const indoor = [
    'venator',
    'invisible-hand',
    'ilum',
    'geonosis-foundry',
    'ord-mantell-train',
  ].includes(planet);
  function clearCraft() {
    if (!craft) return;
    scene.remove(craft);
    const geometry = new Set(),
      materials = new Set();
    craft.traverse((o) => {
      if (o.geometry) geometry.add(o.geometry);
      if (o.material) materials.add(o.material);
    });
    geometry.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    craft = null;
  }
  function skip() {
    if (!active) return;
    active = false;
    panel.hidden = true;
    clearCraft();
    api.done();
  }
  panel.querySelector('button').onclick = skip;
  function start({ allies, civilians, player, separatist, shutdown }) {
    reset();
    active = true;
    time = 0;
    anchor = player.root.position.clone();
    const locals = civilians.filter((c) => c.helped && c.root.visible);
    // Only nearby survivors board on camera. Distant secured people use a separate evacuation team.
    boarding = [...allies.filter((a) => !a.down), ...locals].filter(
      (a) => a.root.position.distanceTo(anchor) < 14
    );
    starts = boarding.map((a) => a.root.position.clone());
    const rescued = locals.length;
    panel.querySelector('h2').textContent = indoor
      ? 'The position is secure.'
      : 'Extraction confirmed.';
    panel.querySelector('.ending-copy').textContent = [
      shutdown ? 'Facility controls are offline.' : 'Your objective is secured.',
      `${allies.filter((a) => !a.down).length} squad members survived.`,
      rescued ? `${rescued} non-combatant${rescued === 1 ? '' : 's'} secured for evacuation.` : '',
    ]
      .filter(Boolean)
      .join(' ');
    panel.hidden = false;
    if (!indoor) {
      craft = new THREE.Group();
      scene.add(craft);
      if (!separatist) craft.add(buildRepublicGunship());
      else {
        // Original Separatist shuttle silhouette; no Republic markings on Sith extractions.
        const hull = material('#596a70', { metalness: 0.65 }),
          dark = material('#202e38');
        box(craft, hull, [3, 2.8, 6], [0, 0.6, 0]);
        box(craft, dark, [2.6, 0.6, 1.2], [0, 1.4, -2.5]);
        for (const side of [-1, 1]) {
          const wing = box(craft, hull, [0.2, 5, 3], [side * 2.6, 1.8, 0.5]);
          wing.rotation.z = side * -0.55;
          box(
            craft,
            material('#94d8ee', { emissive: '#529db8' }),
            [0.7, 0.6, 0.15],
            [side * 0.8, 0, 3.05]
          );
        }
      }
      craft.traverse((o) => (o.userData.noCombatCollision = true));
      craft.position.copy(anchor).add(new THREE.Vector3(0, 5, 5));
    }
  }
  function update(dt) {
    if (!active) return;
    time += dt;
    for (let i = 0; i < boarding.length; i++) {
      const unit = boarding[i],
        p = unit.root.position;
      const target = anchor.clone().add(new THREE.Vector3((i % 2 ? 1 : -1) * 0.8, 0, 2));
      const direction = target.sub(p);
      direction.y = 0;
      const distance = direction.length();
      if (distance > 0.5 && time < 4) {
        direction.normalize();
        const step = Math.min(distance, dt * 2.7);
        const x = p.x + direction.x * step,
          z = p.z + direction.z * step;
        // Never walk through a wall or off a deck for the sake of an ending shot.
        if (terrain.floorAt(x, z, 0.45) !== null && api.safe(x, z)) {
          p.x = x;
          p.z = z;
          unit.root.rotation.y = Math.atan2(-direction.x, -direction.z);
          if (unit.kind) animateActor(unit, time, 1);
          else if (unit.legs)
            unit.legs.forEach(
              (leg, j) => (leg.rotation.x = Math.sin(time * 9 + j * Math.PI) * 0.45)
            );
        }
      }
      if (!indoor && distance < 1 && time > 2.5) unit.root.visible = false;
    }
    if (craft) {
      craft.position.y =
        anchor.y + (time < 1.5 ? 5 - time * 2 : time < 4 ? 2 : 2 + (time - 4) ** 2 * 3);
      craft.position.z = anchor.z + 5 + Math.max(0, time - 4) * 5;
    }
    const desired = anchor.clone().add(new THREE.Vector3(10, 5.5, 11));
    // Use the existing swept camera collision solver.
    api.camera(anchor.clone().add(new THREE.Vector3(0, 1.4, 0)), desired);
    camera.position.lerp(desired, 1 - Math.exp(-dt * 2));
    camera.lookAt(anchor.x, anchor.y + 1.5 + Math.max(0, time - 4) * 0.5, anchor.z + 2);
    if (time > 6.5) skip();
  }
  function reset() {
    active = false;
    panel.hidden = true;
    clearCraft();
    boarding.forEach((a, i) => {
      a.root.visible = true;
      a.root.position.copy(starts[i]);
    });
    boarding = [];
    starts = [];
  }
  return {
    start,
    update,
    skip,
    reset,
    get active() {
      return active;
    },
  };
}
