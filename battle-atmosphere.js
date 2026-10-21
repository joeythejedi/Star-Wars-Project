import { THREE, box, material } from './frontlines-primitives.js';

// Distant battle traffic never participates in gameplay collision or damage.
export function createBattleAtmosphere(scene, planet) {
  const root = new THREE.Group();
  scene.add(root);
  const traffic = [],
    bolts = [];
  const hull = material('#667685', { metalness: 0.6, roughness: 0.42 });
  const glow = new THREE.MeshBasicMaterial({ color: '#90dfff' });
  for (let i = 0; i < 3; i++) {
    const ship = new THREE.Group();
    root.add(ship);
    box(ship, hull, [1.2, 0.6, 3.5], [0, 0, 0]);
    box(ship, hull, [5, 0.16, 1.2], [0, 0, 0.3]);
    box(ship, glow, [0.7, 0.25, 0.2], [0, 0, 1.8]);
    ship.position.set(-100 + i * 70, 27 + i * 7, -85 - i * 15);
    ship.rotation.y = Math.PI / 2;
    traffic.push(ship);
  }
  for (let i = 0; i < 12; i++) {
    const bolt = box(
      root,
      new THREE.MeshBasicMaterial({ color: i % 2 ? '#7de1ff' : '#ff8164' }),
      [0.1, 0.1, 4],
      [0, 0, 0]
    );
    bolts.push(bolt);
  }
  root.traverse((o) => {
    o.userData.noCombatCollision = true;
    o.castShadow = false;
  });
  // Interior hangars keep the distant traffic beyond the forward bay window.
  if (planet === 'venator' || planet === 'invisible-hand') root.position.z = -35;
  let clock = 0,
    messageTime = 0,
    phase = '',
    lastObjective = 0,
    lastLow = -100;
  const panel = document.createElement('div');
  panel.className = 'battle-radio';
  panel.setAttribute('role', 'status');
  document.getElementById('hud').append(panel);
  function radio(speaker, text) {
    panel.replaceChildren();
    const name = document.createElement('strong');
    name.textContent = speaker;
    const copy = document.createElement('span');
    copy.textContent = text;
    panel.append(name, copy);
    panel.hidden = false;
    messageTime = 7;
  }
  return {
    radio,
    reset() {
      clock = messageTime = lastObjective = 0;
      phase = '';
      lastLow = -100;
      panel.hidden = true;
    },
    update(dt, data) {
      clock += dt;
      messageTime = Math.max(0, messageTime - dt);
      panel.hidden = messageTime <= 0;
      traffic.forEach((ship, i) => {
        ship.position.x = ((clock * (9 + i * 2) + i * 70) % 260) - 130;
      });
      bolts.forEach((bolt, i) => {
        bolt.position.set(
          Math.sin(i * 8.3) * 90,
          20 + (i % 5) * 6,
          -65 - ((clock * 40 + i * 13) % 110)
        );
      });
      if (phase !== data.phase) {
        phase = data.phase;
        if (phase === 'secure')
          radio(
            'FIELD CONTROL',
            'Landing zone is contested. Clear the approach; watch your flanks.'
          );
        if (phase === 'operations')
          radio('FIELD CONTROL', 'The approach is clear. Follow your objective markers.');
        if (phase === 'escape')
          radio('EXTRACTION', 'Transport inbound. Move to the pickup point and hold F to board.');
      }
      if (data.completed > lastObjective) {
        lastObjective = data.completed;
        radio(
          'FIELD CONTROL',
          'Objective confirmed. Enemy response teams are moving—check your rear.'
        );
      }
      if (data.health < 0.25 && clock - lastLow > 30 && !messageTime) {
        lastLow = clock;
        radio('FIELD CONTROL', 'Your vitals are critical. Break line of sight and regroup.');
      }
    },
  };
}
