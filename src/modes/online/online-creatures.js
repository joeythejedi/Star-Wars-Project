import { onlineFloorAt } from './online-rules.js';
import { kaijus } from '../kaiju/kaiju-content.js';
import { createArenaCreature, stepArenaCreature } from '../arena/arena-creature.js';
import { kaijuHazardContains } from '../kaiju/kaiju-hazard-contact.js';
import { clampArenaPosition } from '../arena/arena-content.js';
export function stepOnlineCreature(s, e, dt, players, hurt) {
  const beast = kaijus.find((b) => b.id === e.kind);
  if (!beast) return;
  if (!e.arenaGiant)
    e.arenaGiant = {
      state: createArenaCreature(beast, players[0]?.hero || 'rex', e),
      allowAttack: true,
      radius: beast.bodyRadius,
    };
  const g = e.arenaGiant,
    state = g.state,
    target = players
      .filter((p) => p.hp > 0 && !p.dead && !p.down)
      .sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0];
  if (!target) return;
  const damage = stepArenaCreature(
    state,
    e,
    {
      hero: target.hero,
      position: target,
      velocity: target.vy || 0,
      guard: target.guard,
      invulnerable: Math.max(0, (target.creatureInvulnerable || 0) - s.time),
    },
    dt,
    {
      allowAttack: g.allowAttack,
      supported: (p) => onlineFloorAt(s.solids, p.x, p.z, Math.min(4, beast.bodyRadius)) !== null,
      constrain: (p) => clampArenaPosition(s.config.map, p, beast.bodyRadius),
    }
  );
  if (damage > 0) {
    hurt(target, damage, e, true);
    target.creatureInvulnerable = s.time + state.player.invulnerable;
  }
  for (const p of players.filter((p) => p !== target && p.hp > 0 && !p.dead && !p.down)) {
    if (
      Math.hypot(p.x - state.boss.x, p.z - state.boss.z) < beast.bodyRadius * 0.55 &&
      p.y < beast.height * 0.7
    )
      hurt(p, 4 * dt, e, true);
    if ((p.creatureInvulnerable || 0) > s.time) continue;
    for (const h of state.hazards)
      if (
        h.age >= h.warning &&
        h.age < h.warning + h.duration &&
        !h.decoy &&
        !(h.jumpable && p.y > 0.9) &&
        kaijuHazardContains(state, h, p, dt)
      ) {
        hurt(p, h.damage, e, !h.parryable);
        p.creatureInvulnerable = s.time + 0.75;
        break;
      }
  }
  e.x = state.boss.x;
  e.z = state.boss.z;
  e.yaw = state.bossYaw || 0;
  e.phase = state.phase;
  e.kaiju = {
    time: state.time,
    phase: state.phase,
    phaseTime: state.phaseTime,
    boss: state.boss,
    bossYaw: state.bossYaw,
    attack: state.attack,
    attackIndex: state.attackIndex,
    hazards: state.hazards,
    recovery: state.recovery,
    status: state.status,
    scars: state.scars,
  };
}
