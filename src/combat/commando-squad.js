import { commandoVitals } from './commando-vitals.js';
import { identifyFriendly } from '../ui/friendly-identification.js';
import { updateCharacterSkin } from '../characters/models/character-skin.js';
import { THREE } from '../world/geometry/frontlines-primitives.js';
import { createActor, animateActor } from '../characters/models/shared-character-actors.js';
import { finishCombatMotion } from './combat-motion.js';
export function createCommandoSquad(scene, api) {
  const members = [];
  let training = { health: 0, damage: 1 };
  const panel = document.createElement('aside');
  panel.className = 'commando-health';
  panel.style.cssText =
    'position:fixed;bottom:225px;left:34px;max-width:260px;background:#102331e8;padding:10px;color:#edf5ff;font:12px system-ui;pointer-events:none;z-index:4';
  panel.hidden = true;
  document.body.append(panel);
  const names = ['Fixer', 'Scorch', 'Sev'],
    colors = ['#74ba82', '#e6be65', '#ba645c'];
  function draw() {
    panel.hidden = !members.length || !api.active() || api.showHealth?.() === false;
    panel.textContent = members
      .map((m) => `${m.name}: ${m.down ? 'DOWN' : Math.ceil(m.hp)}`)
      .join(' · ');
  }
  const squad = {
    members,
    setTraining(health = 0, damage = 1) {
      const prior = training.health;
      training = { health, damage };
      for (const m of members) {
        m.maxHp = 18 + health;
        if (!m.down) m.hp = Math.min(m.maxHp, m.hp + health - prior);
      }
    },
    reset(enabled) {
      for (const m of members) api.dispose(m);
      members.length = 0;
      if (enabled)
        for (let i = 0; i < 3; i++) {
          const m = createActor('commandos', scene);
          Object.assign(m, {
            name: names[i],
            hp: 18 + training.health,
            maxHp: 18 + training.health,
            down: false,
            ally: true,
            commandoMember: true,
            slot: i,
            flash: 0,
          });
          m.root.name = names[i];
          identifyFriendly(m, names[i]);
          m.root.traverse((o) => {
            if (o.material?.color && o.material.color.getHexString() === '3c6e9e')
              o.material.color.set(colors[i]);
          });
          m.root.position.copy(api.player().root.position);
          members.push(m);
        }
      draw();
    },
    snapshot: () => members.map((m) => ({ hp: m.hp, down: m.down })),
    restore(value) {
      const restored = commandoVitals(value, members[0]?.maxHp);
      if (!restored || members.length !== 3) return false;
      members.forEach((m, i) => Object.assign(m, restored[i]));
      draw();
      return true;
    },
    fire(target) {
      if (!api.active()) return;
      for (const m of members)
        if (!m.down) {
          const origin = m.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
          api.fire(origin, target.clone(), true, 14 * training.damage, colors[m.slot]);
          m.flash = 0.18;
        }
    },
    harm(m, amount) {
      if (!m.down) {
        m.hp = Math.max(0, m.hp - amount);
        m.down = m.hp === 0;
        draw();
      }
    },
    revive() {
      let count = 0;
      for (const m of members)
        if (m.down) {
          m.down = false;
          m.hp = m.maxHp;
          count++;
        }
      draw();
      return count;
    },
    update(dt, time, aim) {
      if (!api.active()) {
        for (const m of members) m.root.visible = false;
        draw();
        return;
      }
      for (const m of members) m.root.visible = true;
      const p = api.player().root.position;
      for (const m of members) {
        m.friendlyTag?.update(p);
        if (m.down) {
          m.body.rotation.z = 1.35;
          continue;
        }
        m.body.rotation.z = 0;
        const angle = api.yaw(),
          lateral = [-1.6, 1.6, 0][m.slot],
          back = m.slot === 2 ? 3 : 1.6;
        const goal = new THREE.Vector3(
          p.x + Math.cos(angle) * lateral + Math.sin(angle) * back,
          p.y,
          p.z - Math.sin(angle) * lateral + Math.cos(angle) * back
        );
        const delta = goal.clone().sub(m.root.position),
          distance = delta.length();
        const next = m.root.position.clone().add(delta.multiplyScalar(Math.min(1, dt * 8)));
        if (api.safe(next.x, next.z)) m.root.position.copy(next);
        else if (distance > 8 && api.safe(goal.x, goal.z)) m.root.position.copy(goal);
        m.root.rotation.y = Math.atan2(m.root.position.x - aim.x, m.root.position.z - aim.z);
        m.flash = Math.max(0, m.flash - dt);
        animateActor(m, time, distance > 0.15 ? 1 : 0, m.flash, false);
        if (m.weapon)
          m.weapon.rotation.x = Math.atan2(
            aim.y - (m.root.position.y + 1.4),
            Math.hypot(aim.x - m.root.position.x, aim.z - m.root.position.z)
          );
        finishCombatMotion(m, time);
        updateCharacterSkin(m);
      }
      draw();
    },
    dispose() {
      squad.reset(false);
      panel.remove();
    },
  };
  return squad;
}
