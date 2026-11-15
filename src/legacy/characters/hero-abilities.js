import { notice } from './hero-combat.js';

const abilities = {
  plo: {
    name: 'Wolfpack rally',
    cooldown: 9,
    energy: 20,
    description: 'Heal nearby allies and interrupt pursuers without moving the rescue position.',
  },
  anakin: {
    name: 'Force grip',
    cooldown: 5,
    energy: 20,
    description: 'Interrupt one visible opponent in front of you.',
  },
  maul: {
    name: 'Saber ward',
    cooldown: 4,
    energy: 0,
    description: 'Turn the double blade into a short defensive counter.',
  },
  ahsoka: {
    name: 'Acrobatic evade',
    cooldown: 1.4,
    energy: 0,
    description: 'Flip in your movement direction with a brief evasive window.',
  },
  obiwan: {
    name: 'Soresu brace',
    cooldown: 5,
    energy: 10,
    description: 'Brace against incoming attacks and prepare a riposte.',
  },
  dooku: {
    name: 'Disarm',
    cooldown: 5,
    energy: 15,
    description: 'Interrupt a visible opponent and expose their guard.',
  },
  ventress: {
    name: 'Smoke veil',
    cooldown: 7,
    energy: 0,
    description: 'Break distant targeting with a short smoke screen.',
  },
  plagueis: {
    name: 'Force crush',
    cooldown: 6,
    energy: 20,
    description: 'Crush and interrupt nearby enemies inside a frontal cone.',
  },
  rex: {
    name: 'Suppressing burst',
    cooldown: 4,
    energy: 0,
    description: 'Fire a short burst and suppress visible enemies in its path.',
  },
  padme: {
    name: 'Precision shot',
    cooldown: 4,
    energy: 0,
    description: 'Fire one powerful aimed blaster shot.',
  },
};

export function signatureFor(hero, mission = {}, disciplineId) {
  if (hero === 'maul' && mission.setpiece === 'bridge')
    return {
      name: 'Force vault',
      cooldown: 1.4,
      energy: 0,
      description: 'Vault across the broken skybridge.',
    };
  if (hero === 'maul' && mission.forceOnly)
    return {
      name: 'Force shove',
      cooldown: 4,
      energy: 15,
      description: 'Push nearby pursuers away without a weapon.',
    };
  const base = abilities[hero];
  return {
    ...base,
    cooldown:
      hero === 'ahsoka' && disciplineId === 'flow'
        ? 0.65
        : Math.min(base.cooldown, mission.dashRecovery || base.cooldown),
  };
}

export function stepSignature(state, dt) {
  state.signatureTime = Math.max(0, (state.signatureTime || 0) - dt);
}

export function useSignature(state, input, mission, api) {
  const ability = signatureFor(state.heroId, mission, state.disciplineId);
  if (state.heroId === 'maul' && ability.name === 'Saber ward' && state.saber) {
    notice(state, 'Recall your saber before using the ward.');
    return false;
  }
  if (state.force < ability.energy) {
    notice(state, `Q requires ${ability.energy} energy.`);
    return false;
  }
  const facing = (enemy) =>
    Math.abs(
      Math.atan2(
        Math.sin(Math.atan2(enemy.y - state.y, enemy.x - state.x) - state.angle),
        Math.cos(Math.atan2(enemy.y - state.y, enemy.x - state.x) - state.angle)
      )
    ) < 0.85;
  const visible = state.enemies.filter(
    (enemy) => !enemy.dead && facing(enemy) && !api.lineBlocked(state, enemy, state.obstacles)
  );
  const targets = visible.filter((enemy) => Math.hypot(enemy.x - state.x, enemy.y - state.y) < 210);
  if (['anakin', 'dooku'].includes(state.heroId) && !targets.length) {
    notice(state, 'Aim at an opponent within reach.');
    return false;
  }
  state.force -= ability.energy;
  state.stamina -= 15;
  state.dashQueue = 0;
  state.dashCooldown = ability.cooldown;
  state.signatureTime = 0.65;
  state.signatureKind = state.heroId;
  state.events.push('signature');
  if (state.techniqueId === 'afterimage')
    state.decoys.push({ x: state.x, y: state.y, hp: 30, maxHp: 30, invulnerable: 0, life: 3 });
  state.stats.signatureUses = (state.stats.signatureUses || 0) + 1;
  notice(state, ability.name.toUpperCase());
  if (state.heroId === 'plo') {
    for (const ally of state.allies || [])
      if (ally.hp > 0 && Math.hypot(ally.x - state.x, ally.y - state.y) < 230)
        ally.hp = Math.min(ally.maxHp || 100, ally.hp + 25);
    for (const enemy of targets) {
      enemy.stun = Math.max(enemy.stun, 1.2);
      enemy.windup = 0;
      enemy.suppressed = 4;
    }
    state.force = Math.min(100, state.force + 5);
  } else if (state.heroId === 'ahsoka' || ability.name === 'Force vault') {
    const length = Math.hypot(input.x || 0, input.y || 0);
    state.dashX = length ? (input.x || 0) / length : Math.cos(state.angle);
    state.dashY = length ? (input.y || 0) / length : Math.sin(state.angle);
    state.dash = 0.23;
    state.invulnerable = state.heroId === 'ahsoka' ? 0.3 : 0.12;
    state.events.push('dash');
  } else if (['anakin', 'dooku'].includes(state.heroId)) {
    const target = targets.sort(
      (a, b) => Math.hypot(a.x - state.x, a.y - state.y) - Math.hypot(b.x - state.x, b.y - state.y)
    )[0];
    target.stun = Math.max(target.stun || 0, target.boss ? 0.45 : 1.4);
    target.windup = 0;
    target.guardBroken = 2;
    target.exposed = 2;
    state.signatureTarget = { x: target.x, y: target.y };
    if (state.heroId === 'anakin') api.hitEnemy(state, target, 18, true);
  } else if (state.heroId === 'obiwan' || (state.heroId === 'maul' && !mission.forceOnly)) {
    state.signatureTime = 1;
    state.riposte = 2.5;
    if (state.heroId === 'maul')
      for (const enemy of targets)
        if (Math.hypot(enemy.x - state.x, enemy.y - state.y) < 110)
          api.hitEnemy(state, enemy, 24, true);
  } else if (state.heroId === 'ventress') {
    state.smoke.push({
      x: state.x,
      y: state.y,
      radius: 95,
      life: state.disciplineId === 'survivor' ? 4 : 3,
    });
    for (const enemy of visible) {
      enemy.windup = 0;
      enemy.cooldown = Math.max(enemy.cooldown, 1);
    }
  } else if (state.heroId === 'plagueis' || mission.forceOnly) {
    for (const enemy of targets) {
      api.hitEnemy(state, enemy, 24, true);
      enemy.stun = Math.max(enemy.stun || 0, enemy.boss ? 0.35 : 1.2);
      if (mission.forceOnly)
        api.move(
          enemy,
          Math.cos(state.angle) * 65,
          Math.sin(state.angle) * 65,
          state.obstacles,
          15
        );
    }
  } else {
    for (const offset of state.heroId === 'rex' ? [-0.06, 0, 0.06] : [0])
      state.bullets.push({
        x: state.x + Math.cos(state.angle) * 32,
        y: state.y + Math.sin(state.angle) * 32,
        vx: Math.cos(state.angle + offset) * 650,
        vy: Math.sin(state.angle + offset) * 650,
        life: 1.2,
        friendly: true,
        playerShot: true,
        damage: state.heroId === 'rex' ? 13 : 65,
        color: '#c2edff',
      });
    if (state.heroId === 'rex')
      for (const enemy of visible)
        if (Math.hypot(enemy.x - state.x, enemy.y - state.y) < 420) {
          enemy.suppressed = 3;
          enemy.windup = 0;
        }
    state.stats.shots += state.heroId === 'rex' ? 3 : 1;
    state.muzzle = 0.12;
    state.events.push('shot');
  }
  return true;
}

export function drawSignature(c, s, color) {
  if (!s.signatureTime) return;
  c.save();
  c.strokeStyle = color + 'aa';
  c.lineWidth = 2;
  if (s.signatureTarget && ['anakin', 'dooku'].includes(s.signatureKind)) {
    c.setLineDash([4, 5]);
    c.beginPath();
    c.moveTo(s.x, s.y);
    c.lineTo(s.signatureTarget.x, s.signatureTarget.y);
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    c.arc(s.signatureTarget.x, s.signatureTarget.y, 23, 0, Math.PI * 2);
    c.stroke();
  } else if (['maul', 'obiwan', 'plagueis'].includes(s.signatureKind)) {
    c.beginPath();
    c.arc(s.x, s.y, s.signatureKind === 'plagueis' ? 80 : 37, s.angle - 1.2, s.angle + 1.2);
    c.stroke();
  }
  c.restore();
}
