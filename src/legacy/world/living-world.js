import { isInteraction } from '../../input/interactions.js';
// Local, unnamed encounters never revive canonical casualties.
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function createLivingWorld(m) {
  const weather =
    {
      desert: 'dust',
      canyon: 'dust',
      jungle: 'rain',
      village: 'rain',
      witch: 'rain',
      crystal: 'ion',
      foundry: 'ash',
    }[m.backdrop] || 'clear';
  const ground = !['minigame', 'flight', 'special', 'operation', 'training'].includes(m.mode);
  const rescue =
    ground && ['anakin', 'obiwan', 'ahsoka', 'rex', 'padme'].includes(m.hero) && m.mode !== 'duel';
  return {
    weather,
    weatherActive: false,
    visibility: 1,
    casualty: rescue
      ? { x: 120, y: 80, carried: false, rescued: false, lost: false, timer: 100 }
      : null,
    conversation:
      ground && m.mode !== 'duel' ? { x: 780, y: 80, requested: false, resolved: false } : null,
    relicId: m.id,
    relic: ground ? { x: 80, y: 275, collected: false } : null,
    moraleSecured: 0,
  };
}
export function stepLivingWorld(s, input, dt, m) {
  s.weatherActive = s.weather !== 'clear' && s.time % 25 > 14;
  s.visibility = s.weatherActive && (s.weather === 'dust' || s.weather === 'ash') ? 0.65 : 1;
  if (s.weatherActive) {
    if (s.weather === 'ion') s.force = Math.max(0, s.force - dt * 4);
    if (s.weather === 'ash') s.stamina = Math.max(0, s.stamina - dt * 3);
  }
  if (input.interact && !s.useHeld && s.mountedTurret === null) {
    const casualty = s.casualty;
    if (casualty && !casualty.rescued && !casualty.lost && isInteraction(s, 'casualty', casualty)) {
      casualty.carried = !casualty.carried;
      s.events.push('order');
    }
    if (s.relic && !s.relic.collected && isInteraction(s, 'fragment', s.relic)) {
      s.relic.collected = true;
      s.relicCollected = true;
      s.events.push('decode');
    }
    if (s.conversation && !s.conversation.resolved && isInteraction(s, 'contact', s.conversation)) {
      s.conversation.requested = true;
    }
  }
  if (s.casualty && !s.casualty.rescued && !s.casualty.lost) {
    const c = s.casualty;
    c.timer -= dt;
    if (c.carried) {
      c.x = s.x - 18;
      c.y = s.y + 18;
      if (dist(s, s.extraction) < 65) {
        c.carried = false;
        c.rescued = true;
        s.woundedRescued = true;
        s.events.push('heal');
      }
    }
    if (c.timer <= 0 && !c.rescued) {
      c.lost = true;
      c.carried = false;
      s.events.push('objective-hit');
    }
  }
  const commandLost = s.enemies.some((e) => e.dead && e.kind === 'commander');
  for (const e of s.enemies) {
    if (e.dead || e.boss || !e.organic) continue;
    e.morale ??= 100;
    if (e.hp < e.maxHp * 0.4)
      e.morale = Math.max(
        0,
        e.morale - dt * (commandLost ? 35 : e.suppressed > 0 ? 32 : s.kills >= 3 ? 14 : 0)
      );
    if (e.morale <= 0) {
      e.yielding = true;
      e.stun = Math.max(e.stun, 0.15);
      if (input.interact && isInteraction(s, 'surrender', e)) {
        e.surrendered = true;
        e.dead = true;
        s.kills++;
        s.moraleSecured++;
        s.events.push('decode');
      }
    }
  }
}
export function resolveConversation(s, choice) {
  const c = s.conversation;
  if (!c || c.resolved) return;
  c.resolved = true;
  c.requested = false;
  s.dialogueChoice = choice;
  if (choice === 'shelter') {
    s.hp = Math.min(s.maxHp, s.hp + 30);
    s.dialogueReward = 5;
  } else {
    s.force = Math.min(100, s.force + 35);
    s.spawnClock += 8;
    s.scanTime = 30;
    if (s.setpiece?.type === 'evac') s.truceUntil = s.time + 12;
    s.dialogueReward = 5;
  }
  s.events.push('decode');
}
export function drawLivingWorld(c, s, effects = true) {
  if (s.relic && !s.relic.collected) {
    c.strokeStyle = '#d6b9f1';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(s.relic.x, s.relic.y - 12);
    c.lineTo(s.relic.x + 11, s.relic.y);
    c.lineTo(s.relic.x, s.relic.y + 12);
    c.lineTo(s.relic.x - 11, s.relic.y);
    c.closePath();
    c.stroke();
    label(c, 'F / ARCHIVE FRAGMENT', s.relic.x, s.relic.y + 28);
  }
  if (s.conversation && !s.conversation.resolved) {
    const p = s.conversation;
    c.fillStyle = '#a8d5df';
    c.fillRect(p.x - 7, p.y - 9, 14, 18);
    label(c, 'F / LOCAL CONTACT', p.x, p.y + 27);
  }
  if (s.casualty && !s.casualty.rescued && !s.casualty.lost) {
    const p = s.casualty;
    c.fillStyle = '#e7d5b3';
    c.fillRect(p.x - 12, p.y - 4, 24, 8);
    label(
      c,
      p.carried ? 'CARRYING / RETURN TO EXTRACTION' : `F / CARRY · ${Math.ceil(p.timer)}s`,
      p.x,
      p.y + 25
    );
  }
  for (const e of s.enemies)
    if (e.yielding && !e.dead) label(c, 'YIELDING / F TO SECURE', e.x, e.y - 40);
  if (s.weatherActive) {
    c.fillStyle =
      s.weather === 'dust' ? '#ad89571b' : s.weather === 'ash' ? '#a5937d14' : '#8daabb0c';
    c.fillRect(0, 0, 900, 560);
    if (effects)
      for (let i = 0; i < 55; i++) {
        const x = (i * 173 + s.time * (s.weather === 'rain' ? -40 : 55)) % 900,
          y = (i * 89 + s.time * (s.weather === 'rain' ? 390 : 32)) % 560;
        c.strokeStyle = s.weather === 'ion' ? '#baa4ef55' : '#d1dce233';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (s.weather === 'rain' ? -4 : 8), y + (s.weather === 'rain' ? 15 : 2));
        c.stroke();
      }
  }
}
function label(c, t, x, y) {
  c.fillStyle = '#d2dbcf';
  c.font = '8px monospace';
  c.textAlign = 'center';
  c.fillText(t, x, y);
  c.textAlign = 'left';
}
export function fieldStatus(s) {
  return [
    s.weatherActive
      ? {
          dust: 'DUST FRONT · DETECTION RANGE REDUCED',
          rain: 'RAIN · GROUND MOVEMENT SLOWED',
          ash: 'ASH FALL · VISIBILITY + STAMINA AFFECTED',
          ion: 'ION STORM · ENERGY DRAIN',
        }[s.weather]
      : '',
    s.casualty?.carried
      ? 'CARRYING WOUNDED · SLOWER · NO DASH'
      : s.casualty && !s.casualty.rescued && !s.casualty.lost
        ? 'WOUNDED TROOPER · OPTIONAL EXTRACTION RESCUE'
        : '',
    s.woundedRescued ? 'TROOPER EVACUATED' : s.casualty?.lost ? 'LOCAL TROOPER LOST' : '',
    s.moraleSecured ? `${s.moraleSecured} SURRENDERS SECURED` : '',
  ]
    .filter(Boolean)
    .join(' / ');
}
