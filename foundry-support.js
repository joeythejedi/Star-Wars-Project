import { THREE, box, material, mesh } from './frontlines-primitives.js';
import { createActor, animateActor } from './geonosis-actors.js';
import { updateCharacterSkin } from './character-skin.js';

export function createFoundrySupport(scene, enabled, obstacles, api) {
  const root = new THREE.Group();
  root.visible = enabled;
  scene.add(root);
  const states = { relay: false, rescue: false, power: false };
  const definitions = [
    {
      id: 'relay',
      name: 'Jam dispatch relay',
      benefit: 'Prevents guardian escort waves',
      at: [-35, 0, 4],
      duration: 2.5,
    },
    {
      id: 'rescue',
      name: 'Rescue the pinned trooper',
      benefit: 'Field medic restores squad; limited healing during the duel',
      at: [-13, 0, 3],
      duration: 3,
    },
    {
      id: 'power',
      name: 'Sabotage power coupling',
      benefit: 'Guardian starts at 75% health',
      at: [-27, 0, -21],
      duration: 2,
    },
  ];
  const pieces = [],
    panel = document.createElement('aside');
  panel.className = 'foundry-support';
  panel.hidden = true;
  panel.innerHTML = '<strong>OPTIONAL / SHAPE THE FINAL ENCOUNTER</strong>';
  document.getElementById('hud').append(panel);
  let charge = 0,
    activeId = '',
    medicClock = 0,
    powerHp = 60;
  let trooper = null;
  if (enabled) {
    const steel = material('#56626a', { metalness: 0.6 });
    for (const definition of definitions) {
      const row = document.createElement('p');
      row.textContent = definition.name;
      const benefit = document.createElement('small');
      benefit.textContent = definition.benefit;
      row.append(benefit);
      row.title = definition.benefit;
      panel.append(row);
      const position = new THREE.Vector3(...definition.at);
      const signal = material('#63d4c7', { emissive: '#38cdbd', emissiveIntensity: 1 });
      const group = new THREE.Group();
      group.position.copy(position);
      root.add(group);
      const collider = { x: position.x, z: position.z, w: 0.55, d: 0.5, h: 1.4, foundry: true };
      if (definition.id === 'rescue') {
        trooper = createActor('clone-trooper', root);
        trooper.root.position.copy(position);
        group.visible = false;
      } else {
        box(group, steel, [1.1, 1.4, 1], [0, 0.7, 0]);
        box(group, signal, [0.8, 0.45, 0.05], [0, 1, 0.53]);
        if (definition.id === 'power')
          group.traverse((o) => {
            if (o.isMesh) {
              o.userData.foundryControl = true;
              o.userData.supportControl = 'power';
            }
          });
      }
      const marker = mesh(
        new THREE.TorusGeometry(0.23, 0.025, 5, 20),
        signal,
        root,
        position.x,
        2.7,
        position.z
      );
      marker.userData.noCombatCollision = true;
      const labelCanvas = document.createElement('canvas');
      labelCanvas.width = 512;
      labelCanvas.height = 96;
      const ctx = labelCanvas.getContext('2d');
      ctx.fillStyle = '#0c1a24df';
      ctx.fillRect(0, 0, 512, 96);
      ctx.fillStyle = '#a3e4d6';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        definition.id === 'relay'
          ? 'DISPATCH RELAY'
          : definition.id === 'rescue'
            ? 'PINNED TROOPER'
            : 'POWER COUPLING',
        256,
        60
      );
      const texture = new THREE.CanvasTexture(labelCanvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const label = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: texture, depthTest: true, transparent: true })
      );
      label.position.set(position.x, 3.3, position.z);
      label.scale.set(3.5, 0.66, 1);
      root.add(label);
      obstacles.push(collider);
      pieces.push({ ...definition, position, group, signal, collider, row, marker, label });
    }
  }
  function complete(id) {
    if (states[id]) return;
    states[id] = true;
    charge = 0;
    const item = pieces.find((p) => p.id === id);
    if (item) {
      item.signal.emissiveIntensity = 0.15;
      item.row.dataset.complete = 'true';
    }
    if (id === 'rescue') api.rescue();
    api.radio('REX', `${item.name} complete. ${item.benefit}.`);
    api.notice(`SUPPORT SECURED · ${item.benefit.toUpperCase()}`);
  }
  return {
    update(dt, stage, player, working, time) {
      if (!enabled) return '';
      panel.hidden = !['assembly', 'crossing', 'guardian'].includes(stage);
      for (const piece of pieces) {
        piece.marker.visible = stage === 'assembly' && !states[piece.id];
        piece.label.visible = piece.marker.visible;
        piece.marker.rotation.y += dt;
      }
      if (trooper) {
        trooper.root.visible = ['assault', 'assembly'].includes(stage);
        let moving = 0;
        if (states.rescue && stage === 'assembly') {
          const destination = new THREE.Vector3(-12, 0, 10);
          const direction = destination.clone().sub(trooper.root.position).normalize();
          if (trooper.root.position.distanceTo(destination) > 1) {
            const ownCollider = pieces.find((p) => p.id === 'rescue').collider;
            ownCollider.disabled = true;
            api.move(trooper.root, direction.x * dt * 3, direction.z * dt * 3);
            ownCollider.disabled = false;
            trooper.root.rotation.y = Math.atan2(-direction.x, -direction.z);
            moving = 1;
          }
        }
        animateActor(trooper, time, moving);
        if (!states.rescue) {
          trooper.body.position.y -= 0.6;
          trooper.body.rotation.x = 0.3;
          trooper.knees?.forEach((k) => (k.rotation.x = -1.1));
        }
        const collider = pieces.find((p) => p.id === 'rescue').collider;
        collider.x = trooper.root.position.x;
        collider.z = trooper.root.position.z;
        collider.disabled = !trooper.root.visible;
        updateCharacterSkin(trooper);
      }
      if (stage === 'guardian' && states.rescue) {
        medicClock += dt;
        if (medicClock >= 5) {
          medicClock -= 5;
          api.heal(5, 0.6);
        }
      }
      if (stage !== 'assembly') {
        charge = 0;
        activeId = '';
        return '';
      }
      const nearest = pieces
        .filter((p) => !states[p.id] && p.position.distanceTo(player) < 2.8)
        .sort(
          (a, b) => a.position.distanceToSquared(player) - b.position.distanceToSquared(player)
        )[0];
      if (!nearest) {
        charge = 0;
        activeId = '';
        return '';
      }
      if (activeId !== nearest.id) {
        charge = 0;
        activeId = nearest.id;
      }
      charge = working ? charge + dt : 0;
      const prompt = `Hold F · ${nearest.name} · ${Math.floor((charge / nearest.duration) * 100)}% · ${nearest.benefit}`;
      if (charge >= nearest.duration) complete(nearest.id);
      return prompt;
    },
    hit(object, damage, stage) {
      if (object.userData.supportControl !== 'power' || stage !== 'assembly' || states.power)
        return false;
      powerHp -= damage;
      if (powerHp <= 0) complete('power');
      return true;
    },
    reset() {
      Object.keys(states).forEach((k) => (states[k] = false));
      charge = medicClock = 0;
      activeId = '';
      powerHp = 60;
      for (const p of pieces) {
        p.row.dataset.complete = 'false';
        p.signal.emissiveIntensity = 1;
        p.collider.disabled = false;
        p.marker.visible = false;
        p.label.visible = false;
      }
      if (trooper) trooper.root.position.set(-13, 0, 3);
      panel.hidden = true;
    },
    snapshot() {
      return { ...states, medicClock, powerHp };
    },
    restore(saved) {
      this.reset();
      if (!saved) return;
      Object.keys(states).forEach((k) => (states[k] = saved[k] === true));
      medicClock = saved.medicClock ?? 0;
      powerHp = saved.powerHp ?? 60;
      for (const p of pieces)
        if (states[p.id]) {
          p.row.dataset.complete = 'true';
          p.signal.emissiveIntensity = 0.15;
        }
    },
    get states() {
      return { ...states };
    },
    get meshes() {
      const result = [];
      root.updateMatrixWorld(true);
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
