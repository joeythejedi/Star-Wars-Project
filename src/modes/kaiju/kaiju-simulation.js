import { walkerAnatomy, walkerWeakPoints, walkerReady, walkerAttack } from './kaiju-walker.js';
import {
  strideScale,
  hasContinuousPrimary,
  secondJumpPresentation,
} from '../../characters/runtime/hero-runtime.js';
import { kaijuHazardContains } from './kaiju-hazard-contact.js';
import { jetpackFlight } from '../../characters/runtime/jetpack-flight.js';
import { beginKaijuFinale, stepKaijuFinale } from './kaiju-finales.js';
import { saberRhythm } from '../../combat/saber-rhythms.js';
import { resolveKaijuScenery, kaijuSceneryBlocksSegment } from './kaiju-obstacles.js';
import { canSaberGuard } from '../../characters/runtime/hero-guard.js';
import {
  castKaijuHero,
  updateKaijuHero,
  kaijuHeroDamageScale,
  kaijuHeroMitigation,
  kaijuHeroHurt,
  kaijuHeroSpeed,
} from './kaiju-hero-abilities.js';
import { shockwaveCrosses } from './kaiju-shockwaves.js';
import { queenAnatomy, queenWeakPoints, queenReady, queenAttack } from './kaiju-queen.js';
import {
  wildsAnatomy,
  wildsWeakPoints,
  wildsReady,
  wildsAttack,
  prepareWildsProps,
  stepWilds,
  wildsInteraction,
} from './kaiju-wilds.js';
import {
  frontierAnatomy,
  frontierWeakPoints,
  frontierReady,
  frontierAttack,
} from './kaiju-frontier.js';
import { passiveHealing } from '../../characters/runtime/hero-recovery.js';
import { stepBrood } from './kaiju-minions.js';
import { jumpLimit, jumpSpeed, fallingSpeed } from '../../characters/runtime/hero-traversal.js';
import { kaijuAbility, isKaijuRangedHero as isBlasterHero } from './kaiju-abilities.js';
import {
  expansionAnatomy,
  expansionWeakPoints,
  expansionInteractionMechanics,
  expansionInteractionReady,
} from './kaiju-expansion.js';
import { kaijuById, kaijuDifficulties } from './kaiju-content.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { isSaberHero } from '../boss-battle/boss-battle-rules.js';
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const point = (x, z, y = 0) => ({ x, z, y });
export function kaijuConfig(selection = {}, random = Math.random) {
  const pick = (value, list, fallback) =>
    value === 'random'
      ? list[Math.min(list.length - 1, Math.max(0, Math.floor(random() * list.length)))]
      : list.includes(value)
        ? value
        : fallback;
  const ids = Object.keys(heroes);
  return {
    beast: kaijuById(selection.beast).id,
    saber: pick(selection.saber, ids.filter(isSaberHero), 'anakin'),
    blaster: pick(selection.blaster, ids.filter(isBlasterHero), 'rex'),
    difficulty: Object.hasOwn(kaijuDifficulties, selection.difficulty)
      ? selection.difficulty
      : 'standard',
    hub: selection.hub === 'dark' ? 'dark' : 'light',
  };
}
export function createKaiju(selection) {
  const config = kaijuConfig(selection),
    beast = kaijuById(config.beast);
  const state = {
    config,
    beast,
    difficulty: kaijuDifficulties[config.difficulty],
    status: 'briefing',
    time: 0,
    phase: 0,
    phaseTime: 0,
    transition: 0,
    boss: point(0, -7),
    bossYaw: 0,
    attack: null,
    attackIndex: 0,
    nextAttack: 3,
    recovery: 0,
    hazards: [],
    scars: [],
    effects: [],
    serial: 0,
    minions: [],
    broodClock: 16,
    targets: [],
    completed: 0,
    phaseHp: 0,
    maxPhaseHp: 0,
    hits: 0,
    dodges: 0,
    parries: 0,
    team: {
      saber: { hp: 180, energy: 100, cooldown: 0, quiet: 0 },
      blaster: { hp: 180, energy: 100, cooldown: 0, quiet: 0 },
    },
    player: {
      ...point(0, 20),
      yaw: 0,
      vy: 0,
      jumps: 0,
      jumpHeld: false,
      flipElapsed: null,
      abilityHeld: false,
      blasterMode: false,
      invulnerable: 0,
      shot: 0,
      dodge: 0,
      guardAge: 99,
      guardHeld: false,
      guarding: false,
    },
    interaction: null,
    supportTimer: 2,
    support: { x: 3.5, z: 22.5, y: 0 },
    supportHits: 0,
    primaryActions: 0,
    commandos: [18, 18, 18],
    holdingF: false,
    message: '',
    messageTime: 0,
    shake: 0,
  };
  const phase = Number(selection?.practicePhase) - 1;
  if (Number.isInteger(phase) && phase >= 0 && phase < beast.phases.length) {
    state.phase = phase;
    state.practice = {
      practicePhase: phase + 1,
      practiceSpeed: [50, 75].includes(Number(selection.practiceSpeed))
        ? Number(selection.practiceSpeed)
        : 100,
    };
  }
  startPhase(state);
  return state;
}
export const currentPhase = (s) => s.beast.phases[s.phase];
export const currentHero = (s) => s.config[currentPhase(s).role];
export const activeHealth = (s) => s.team[currentPhase(s).role];
export function notice(s, text) {
  s.message = text;
  s.messageTime = 3.5;
}
const anatomicalTargets = {
  ...queenAnatomy,
  ...walkerAnatomy,
  ...expansionAnatomy,
  ...frontierAnatomy,
  ...wildsAnatomy,
  gorog: {
    1: [
      [-13, 1.1, 5],
      [13, 1.1, 5],
    ],
  },
  zillo: {
    1: [
      [-2.5, 1.4, 1.5],
      [2.5, 1.4, 1.5],
      [0, 1.4, -3],
    ],
  },
  krayt: {
    1: [
      [-2.8, 1.5, 4],
      [2.8, 1.5, 0],
      [-2.8, 1.5, -5],
    ],
  },
  acklay: {
    0: [
      [-5.5, 1.2, -4],
      [5.5, 1.2, 0],
      [-5.5, 1.2, 4],
    ],
    1: [
      [-1.3, 6.8, 4.6],
      [0, 7.5, 4.8],
      [1.3, 6.8, 4.6],
    ],
  },
  reek: {
    0: [
      [-2.9, 4.8, -3],
      [2.9, 4.8, 0],
      [0, 6.8, 3],
    ],
    2: [
      [-2.6, 6.2, 6.5],
      [2.6, 6.2, 6.5],
    ],
  },
  nexu: {
    1: [
      [1, 2.3, -10],
      [3, 2.2, -13],
      [1, 2, -16],
    ],
  },
};
function positionTargets(s) {
  if (currentPhase(s).mechanic === 'parry') {
    s.targets.forEach((t) =>
      Object.assign(t, { x: s.boss.x, z: s.boss.z + 1, y: s.beast.height * 0.7 })
    );
    return;
  }
  const anchors = anatomicalTargets[s.beast.id]?.[s.phase];
  if (!anchors) return;
  const yaw = s.beast.stationary ? 0 : s.bossYaw;
  s.targets.forEach((t, i) => {
    let [x, y, z] = anchors[i];
    if (s.beast.id === 'drexl' && s.attack?.name === 'swoop')
      y += Math.sin(Math.min(1, s.attack.age / s.attack.duration) * Math.PI) * 6;
    if (s.beast.id === 'rathtar' && s.attack?.name === 'roll') {
      const angle = -Math.PI * 4 * Math.min(1, s.attack.age / s.attack.duration),
        oldY = y - 5;
      y = 5 + oldY * Math.cos(angle) - z * Math.sin(angle);
      z = oldY * Math.sin(angle) + z * Math.cos(angle);
    }
    Object.assign(t, {
      x: s.boss.x + x * Math.cos(yaw) + z * Math.sin(yaw),
      z: s.boss.z + z * Math.cos(yaw) - x * Math.sin(yaw),
      y,
      attached: true,
    });
  });
}
function startPhase(s) {
  s.minions = [];
  s.heroAbility = null;
  s.abilityVisual = null;
  s.broodClock = 16;
  const p = currentPhase(s);
  s.phaseTime = 0;
  s.completed = 0;
  s.attackIndex = 0;
  s.nextAttack = 3;
  s.attack = null;
  s.recoveryFrom = null;
  s.recovery = 0;
  s.hazards = [];
  s.interaction = null;
  s.maxPhaseHp = p.health * 2.6 * s.difficulty.health;
  s.phaseHp = s.maxPhaseHp;
  s.supportTimer = 2;
  s.targets = Array.from({ length: p.count }, (_, i) => {
    // Every objective sits on an accessible ring; lure props are farther out than the creature.
    const a = (i / p.count) * Math.PI * 1.55 - Math.PI * 0.77;
    const r = ['lure', 'mine', 'conductor', 'icicle', 'reveal'].includes(p.mechanic)
      ? 20
      : p.role === 'saber'
        ? 12
        : 21;
    return {
      id: `phase-${s.phase}-${i}`,
      x: Math.sin(a) * r,
      z: 1 + Math.cos(a) * r,
      y: p.mechanic === 'icicle' ? 10 : p.role === 'saber' ? 1.1 : 2,
      radius: p.role === 'saber' ? 1.35 : 1.6,
      hp: 80,
      done: false,
      armed: false,
      name: ['relay', 'rune', 'beacon', 'bell', 'hive-bell'].includes(p.mechanic)
        ? `${p.target} ${i + 1}`
        : p.target,
    };
  });
  positionTargets(s);
  prepareWildsProps(s);
  if (p.mechanic === 'gate') Object.assign(s.targets[0], { x: 20, z: 12, y: 1.2 });
  s.player.invulnerable = 3;
  s.player.jumps = 0;
  s.player.jumpHeld = false;
  notice(s, `${p.role.toUpperCase()} LEADS · ${p.name}`);
}
export function setArenaKaijuPhase(s, phase) {
  if (!Number.isInteger(phase) || phase < 0 || phase >= s.beast.phases.length) return;
  s.phase = phase;
  startPhase(s);
  s.transition = 0;
  s.player.invulnerable = 0;
}
export function beginKaiju(s) {
  if (s.status === 'briefing') {
    s.status = 'playing';
    s.transition = 2.8;
  }
}
export function setKaijuPaused(s, paused) {
  if (paused && s.status === 'playing') {
    s.status = 'paused';
    s.interaction = null;
  } else if (!paused && s.status === 'paused') s.status = 'playing';
}
function completeTarget(s, target) {
  if (target.done) return;
  target.done = true;
  s.completed++;
  s.shake = 0.35;
  const mechanic = currentPhase(s).mechanic;
  s.effects.push({
    ...target,
    type: ['detonate', 'vent'].includes(mechanic)
      ? 'fuel'
      : mechanic === 'shatter'
        ? 'stone-fall'
        : mechanic === 'icicle'
          ? 'ice-fall'
          : 'burst',
    to: ['detonate', 'vent'].includes(mechanic)
      ? weakPoint(s)
      : { x: target.x, y: 0.5, z: target.z },
    life: mechanic === 'detonate' ? 1.2 : 0.8,
    total: mechanic === 'detonate' ? 1.2 : 0.8,
    color:
      mechanic === 'vent'
        ? '#c09aff'
        : ['mine', 'detonate'].includes(mechanic)
          ? '#ffb363'
          : '#89ecff',
  });
  notice(
    s,
    s.completed >= currentPhase(s).count
      ? 'COUNTER COMPLETE · attack the blue weak point during recovery'
      : `${target.name} · ${s.completed}/${currentPhase(s).count}`
  );
  if (s.completed >= currentPhase(s).count) {
    s.recovery = Math.max(s.recovery, 6);
    s.attack = null;
    s.nextAttack = Math.max(s.nextAttack, 7);
  }
}
export function vulnerable(s) {
  return (
    !s.finalObjective &&
    s.completed >= currentPhase(s).count &&
    s.recovery > 0 &&
    !s.transition &&
    s.status === 'playing'
  );
}
// Local anatomical anchors match the procedural rigs. Saber windows lower a limb/root.
const weakAnchors = {
  ...queenWeakPoints,
  ...walkerWeakPoints,
  ...expansionWeakPoints,
  ...frontierWeakPoints,
  ...wildsWeakPoints,
  gorog: [
    [0, 15.8, 7],
    [-13, 2.2, 4.8],
    [0, 22.2, 9],
  ],
  rancor: [
    [0, 8.3, 5.5],
    [-5.4, 1.5, 2.2],
    [0, 8.3, 5.5],
  ],
  sarlacc: [
    [0, 3, 0],
    [0, 1.5, 10.5],
    [0, 3, 0],
  ],
  wampa: [
    [3.5, 1.6, 2.5],
    [1.9, 5.6, 1],
    [0.9, 1.3, 1.4],
  ],
  zillo: [
    [0, 10, 3],
    [2, 2.2, 1.5],
    [0, 17, -2.6],
  ],
  krayt: [
    [0, 4.2, 12],
    [2, 2, 2],
    [0, 4.2, 12],
  ],
  acklay: [
    [0, 3, 3],
    [0, 5.8, 4.5],
    [0, 2, 4.3],
  ],
  reek: [
    [0, 4, 7],
    [3.2, 2, 0],
    [0, 5.5, 5.8],
  ],
  nexu: [
    [0, 4, 4.2],
    [3, 2, 0],
    [0, 4, 4.2],
  ],
  exogorth: [
    [0, 16.2, 3.5],
    [0, 1.5, 10.5],
    [0, 16.2, 3.5],
  ],
};
export function weakPoint(s) {
  const [x, y, z] = weakAnchors[s.beast.id][s.phase];
  const yaw = s.beast.stationary ? 0 : s.bossYaw;
  return {
    id: 'weak',
    x: s.boss.x + x * Math.cos(yaw) + z * Math.sin(yaw),
    z: s.boss.z + z * Math.cos(yaw) - x * Math.sin(yaw),
    y,
    radius: currentPhase(s).role === 'saber' ? 1.5 : 1.8,
    name: currentPhase(s).weak,
  };
}
function bossLimit(s) {
  const [x, , z] = weakAnchors[s.beast.id][s.phase];
  return (
    s.beast.radius -
    Math.max(
      s.beast.bodyRadius + 2,
      Math.hypot(x, z),
      ...(anatomicalTargets[s.beast.id]?.[s.phase] || []).map(([tx, , tz]) => Math.hypot(tx, tz))
    ) -
    3
  );
}
export function stationReady(s, t) {
  if (t.done || t.armed || s.transition > 0) return false;
  const m = currentPhase(s).mechanic;
  if (
    !['activate', 'detonate', 'mine', 'gate', 'winch', ...expansionInteractionMechanics].includes(m)
  )
    return false;
  return (
    walkerReady(s) &&
    expansionInteractionReady(s, t) &&
    (m !== 'gate' || (s.recovery > 0 && s.recoveryFrom === 'charge')) &&
    (m !== 'winch' || (s.recovery > 0 && ['fist', 'double-fist'].includes(s.recoveryFrom)))
  );
}
export function kaijuTargetColor(s, t) {
  return stationReady(s, t) || targetReady(s, t) ? '#69dfff' : '#ff5364';
}
export function targetReady(s, t) {
  if (t.done) return false;
  if (s.minions.includes(t)) return t.warning <= 0;
  if (!walkerReady(s)) return false;
  if (!queenReady(s, t) || !frontierReady(s, t) || !wildsReady(s, t)) return false;
  const mechanic = currentPhase(s).mechanic;
  if (mechanic === 'icicle') return distance(t, s.boss) < 9;
  if (mechanic === 'cut' && s.beast.id === 'rathtar')
    return s.recovery > 0 && s.attack?.name !== 'roll';
  if (mechanic === 'tether') return s.recovery > 0 && s.recoveryFrom === 'breach';
  if (mechanic === 'shatter')
    return s.recovery > 0 && ['roar', 'four-arm'].includes(s.recoveryFrom);
  if (mechanic === 'horn') return s.recovery > 0;
  if (mechanic === 'reveal') return distance(t, s.boss) < 11;
  if (mechanic === 'detonate') return t.armed && s.attack?.name === 'pull';
  return [
    'shoot',
    'cut',
    'tongue-lock',
    'rune',
    'web-anchor',
    'carapace',
    'bell',
    'capacitor',
  ].includes(mechanic);
}
export function hitKaijuTarget(s, id, amount, source = currentPhase(s).role) {
  if (s.status !== 'playing' || s.transition || s.finalObjective || source !== currentPhase(s).role)
    return false;
  const minion = s.minions.find((m) => m.id === id);
  if (minion) {
    if (minion.warning > 0) return false;
    minion.hp -= amount;
    if (minion.hp <= 0) s.minions = s.minions.filter((m) => m !== minion);
    return true;
  }
  if (id === 'weak') {
    if (!vulnerable(s)) {
      notice(s, 'ARMOURED · complete the phase counter and wait for recovery');
      return false;
    }
    s.phaseHp = Math.max(0, s.phaseHp - Math.min(amount, 120));
    s.hits++;
    if (s.phaseHp === 0) {
      if (s.practice || s.phase === s.beast.phases.length - 1) {
        if (s.phase === s.beast.phases.length - 1 && beginKaijuFinale(s)) return true;
        s.status = 'won';
        s.minions = [];
        s.attack = null;
        s.hazards = [];
        s.interaction = null;
        notice(s, 'KAIJU NEUTRALIZED · TEAM VICTORY');
      } else {
        s.phase++;
        Object.assign(s.player, {
          x: 0,
          z: 22,
          y: 0,
          vy: 0,
          jumps: 0,
          jumpHeld: false,
          flipElapsed: null,
          abilityHeld: false,
          blasterMode: false,
          yaw: 0,
          shot: 0,
          dodge: 0,
          guarding: false,
          guardAge: 99,
          guardHeld: false,
        });
        Object.assign(s.support, { x: 3.5, z: 24.5, y: 0 });
        Object.assign(s.boss, { x: 0, z: -7 });
        s.bossYaw = 0;
        startPhase(s);
        s.transition = 4;
      }
    }
    return true;
  }
  const t = s.targets.find((t) => t.id === id);
  if (!t || t.done) return false;
  if (
    currentPhase(s).mechanic === 'cut' &&
    s.recovery <= 0 &&
    ['krayt', 'nexu'].includes(s.beast.id)
  ) {
    notice(s, 'Wait for it to land or surface before cutting');
    return false;
  }
  if (!targetReady(s, t)) {
    notice(s, mechanismHint(s));
    return false;
  }
  t.hp -= ['icicle', 'reveal', 'detonate', 'shatter', 'tether'].includes(currentPhase(s).mechanic)
    ? t.hp
    : Math.min(amount, 120);
  if (t.hp <= 0) completeTarget(s, t);
  return true;
}
export function mechanismHint(s) {
  const m = currentPhase(s).mechanic;
  return (
    {
      'hive-bell': 'Use any unused resonance gong after a royal screech',
      'hive-purge': 'Clear brood guards, then use a fumigator after the egg volley',
      relay: 'Use each command relay in any order',
      'web-anchor': 'Shoot the silk anchors during a web cast',
      beacon: 'Use any unused beacon during sonic-hiss recovery',
      steam: 'Use a cooling pump during mud-volley recovery',
      gantry: 'Use a gantry winch during timber-slam recovery',
      bell: 'Shoot the next log bell during boulder-roar recovery',
      carapace: 'Shoot dorsal plates while the brood mother moults',
      fumigate: 'Use a vent during the spore roar',
      capacitor: 'Shoot charge blisters during ion-bloom recovery',
      circuit: 'Hold F at matching A/B feeder pairs before they reconnect',
      'tongue-lock': 'Shoot tongue nodes during the committed tongue lash',
      rune: 'Shoot the next numbered rune during Sith-pulse recovery',
      drain: 'Open a sluice during acid recovery',
      ward: 'Seal a feeding ward during roar recovery',
      ground: 'Use a harpoon during swoop recovery',
      pressure: 'Use a pump during hydrojet recovery',
      overload: 'Use the transformer during tail recovery',
      seal: 'Use a bulkhead during roll recovery',
      vent: 'Open a plasma vent during INHALE',
      shatter: 'Shoot cracked stone during roar or four-arm recovery',
      tether: 'Shoot the spool during breach recovery',
      lure: 'Bait a locked charge through the marked prop',
      parry: 'Time right mouse just before the claw impact',
      activate: 'Hold F near the marked console',
      mine: 'Hold F to arm it, then lure the beast over it',
      detonate: 'Arm with F, then shoot it during INHALE',
      conductor: 'Bait a lightning strike onto the conductor',
      gate: 'Hold F at the lever during charge recovery',
      winch: 'Hold F at a winch while the Gorog recovers from a fist slam',
      icicle: 'Lure the creature below the icicle before shooting',
      horn: 'Shoot the horn roots during charge recovery',
      reveal: 'Shoot the flare when the real hunter is nearby',
    }[m] || currentPhase(s).instruction
  );
}
export function recentKaijuDamage(s) {
  const totals = new Map();
  for (const { time, source, amount } of s.recentHits || []) {
    if (s.time - time <= 10) totals.set(source, (totals.get(source) || 0) + amount);
  }
  return [...totals]
    .sort((a, b) => b[1] - a[1])
    .map(([name, amount]) => name.replaceAll('-', ' ') + ' · ' + Math.round(amount) + ' HP');
}
function hurt(s, amount, parryable = false, contact = false, source = 'Brood') {
  if (s.player.invulnerable > 0 || s.player.dodge > 0 || s.transition || s.status !== 'playing')
    return;
  const p = s.player;
  const soresu =
    currentHero(s) === 'obiwan' &&
    s.heroAbility?.kind === 'soresu' &&
    s.heroAbility.remaining > 0 &&
    !s.holdingF;
  if (
    (soresu || (parryable && p.guarding && p.guardAge <= s.difficulty.parry)) &&
    canSaberGuard(currentHero(s), s.player.blasterMode)
  ) {
    s.player.invulnerable = 0.7;
    s.parries++;
    notice(s, 'PERFECT PARRY');
    s.recovery = Math.max(s.recovery, 2);
    if (currentPhase(s).mechanic === 'parry') {
      const target = s.targets.find((t) => !t.done);
      if (target) completeTarget(s, target);
    }
    s.effects.push({ ...p, type: 'burst', life: 0.6, total: 0.6, color: '#8be5ff' });
    return;
  }
  if (currentHero(s) === 'commandos' && !contact)
    s.commandos = s.commandos.map((h) => Math.max(0, h - amount * s.difficulty.damage * 0.65));
  const guarded = p.guarding && parryable && canSaberGuard(currentHero(s), s.player.blasterMode);
  activeHealth(s).quiet = 0;
  const hpBefore = activeHealth(s).hp;
  activeHealth(s).hp = Math.max(
    0,
    activeHealth(s).hp - kaijuHeroMitigation(s, amount) * s.difficulty.damage * (guarded ? 0.3 : 1)
  );
  if (hpBefore > activeHealth(s).hp) {
    s.recentHits ||= [];
    while (s.recentHits.length && s.time - s.recentHits[0].time > 10) s.recentHits.shift();
    s.recentHits.push({ time: s.time, source, amount: hpBefore - activeHealth(s).hp });
  }
  if (kaijuHeroHurt(s, hpBefore - activeHealth(s).hp)) notice(s, 'REGROWTH BROKEN · FIND COVER');
  if (!contact) {
    p.invulnerable = 0.75;
    s.shake = 0.45;
  }
  if (activeHealth(s).hp <= 0) {
    s.status = 'lost';
    s.minions = [];
    s.attack = null;
    s.interaction = null;
  }
}
const lineDistance = (p, a, b) => {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return distance(p, { x: a.x + dx * t, z: a.z + dz * t });
};
function addHazard(s, shape, x, z, radius, warning, damage, extra = {}) {
  s.hazards.push({
    id: ++s.serial,
    shape,
    x,
    z,
    radius,
    age: 0,
    attackName: s.attack?.name,
    attackId: s.attack?.id,
    warning: warning * s.difficulty.tempo,
    duration: 0.45,
    damage,
    hit: false,
    ...extra,
  });
}
function startAttack(s) {
  const p = currentPhase(s),
    name = p.attacks[s.attackIndex++ % p.attacks.length];
  const at = { ...s.player },
    boss = { ...s.boss };
  s.bossYaw = Math.atan2(at.x - boss.x, at.z - boss.z);
  const tempo = s.difficulty.tempo;
  s.attack = {
    name,
    id: s.attackIndex,
    age: 0,
    duration: 2.2 * tempo,
    from: boss,
    to: at,
    locked: false,
  };
  s.recovery = 0;
  const ring = (radius, warning, extra = {}) =>
    addHazard(s, 'ring', boss.x, boss.z, radius, warning, 26, { jumpable: true, ...extra });
  const circle = (x, z, r, warning, extra = {}) =>
    addHazard(s, 'circle', x, z, r, warning, 28, extra);
  const lane = (from, to, width, warning, extra = {}) =>
    addHazard(s, 'line', from.x, from.z, width, warning, 32, { end: to, ...extra });
  walkerAttack(s, name, addHazard);
  queenAttack(s, name, addHazard);
  frontierAttack(s, name, addHazard);
  wildsAttack(s, name, addHazard);
  switch (name) {
    case 'fist':
      circle(at.x, at.z, 4.5, 1.45, { parryable: true });
      break;
    case 'double-fist':
      circle(at.x - 4, at.z, 5, 1.4);
      circle(at.x + 4, at.z + 3, 5, 2.1);
      s.attack.duration = 2.6 * tempo;
      break;
    case 'sweep':
    case 'tail':
      ring(16, 1.65, { inner: s.beast.bodyRadius - 1, parryable: true });
      break;
    case 'ion-rake':
      for (let i = -1; i <= 1; i++)
        lane(
          { x: boss.x + i * 5, z: boss.z },
          { x: at.x + i * 5, z: at.z + 6 },
          2,
          1.4 + (i + 1) * 0.3,
          { ion: true }
        );
      s.attack.duration = 2.9 * tempo;
      break;
    case 'four-arm':
      for (let i = 0; i < 4; i++)
        circle(at.x + (i % 2 ? 3 : -3), at.z + (i > 1 ? 4 : 0), 3.5, 1.3 + i * 0.28, {
          parryable: true,
        });
      s.attack.duration = 3 * tempo;
      break;
    case 'roar':
      addHazard(s, 'cone', boss.x, boss.z, 24, 1.8, 24, {
        angle: Math.atan2(at.x - boss.x, at.z - boss.z),
        spread: 0.6,
      });
      s.attack.duration = 2.5 * tempo;
      break;
    case 'gravity-well':
      circle(at.x, at.z, 7, 2.2, { gravity: true, duration: 2, damage: 24 });
      circle(-at.x * 0.5, at.z - 7, 5, 2.8, { gravity: true, duration: 2, damage: 24 });
      s.attack.duration = 3.2 * tempo;
      break;
    case 'tidal-wave':
      for (let i = 0; i < 3; i++)
        lane(
          { x: -s.beast.radius, z: at.z - 7 + i * 7 },
          { x: s.beast.radius, z: at.z - 7 + i * 7 },
          2,
          1.5 + i * 0.5,
          { jumpable: true, water: true }
        );
      s.attack.duration = 3.2 * tempo;
      break;
    case 'tentacle':
      for (let i = 0; i < 4; i++) {
        const a = Math.atan2(at.x - boss.x, at.z - boss.z) + (i - 1.5) * 0.38;
        lane(
          boss,
          { x: boss.x + Math.sin(a) * 34, z: boss.z + Math.cos(a) * 34 },
          1.8,
          1.4 + i * 0.3,
          { jumpable: true, tentacle: true }
        );
      }
      s.attack.duration = 3 * tempo;
      break;
    case 'shockwave':
      ring(31, 1.25, { travellingWave: true, duration: 2 * tempo });
      s.attack.duration = 3.7 * tempo;
      break;
    case 'claw':
    case 'bite':
      addHazard(s, 'cone', boss.x, boss.z, name === 'bite' ? 17 : 23, 1.25, 30, {
        angle: Math.atan2(at.x - boss.x, at.z - boss.z),
        spread: 0.75,
        parryable: true,
      });
      break;
    case 'roll':
    case 'shield-ram':
    case 'charge':
    case 'burrow': {
      const dx = at.x - boss.x,
        dz = at.z - boss.z,
        len = Math.hypot(dx, dz) || 1;
      const end = {
        x: clamp(boss.x + (dx / len) * 37, -s.beast.radius + 4, s.beast.radius - 4),
        z: clamp(boss.z + (dz / len) * 37, -s.beast.radius + 4, s.beast.radius - 4),
      };
      const endRadius = Math.hypot(end.x, end.z);
      const arenaLimit = bossLimit(s);
      if (endRadius > arenaLimit) {
        end.x *= arenaLimit / endRadius;
        end.z *= arenaLimit / endRadius;
      }
      s.attack.to = end;
      s.attack.duration = 2.7 * tempo;
      lane(
        boss,
        end,
        name === 'roll'
          ? s.beast.bodyRadius + 0.5
          : name === 'burrow'
            ? 4
            : name === 'shield-ram'
              ? 5.5
              : 3.2,
        1.7,
        {
          duration: 0.8 * tempo,
          jumpable: name === 'burrow',
          crush: true,
        }
      );
      break;
    }
    case 'breach':
    case 'leap':
    case 'pounce':
      circle(at.x, at.z, name === 'pounce' ? 4 : 6, 1.7, { crush: true });
      s.attack.duration = 2.3 * tempo;
      break;
    case 'decoys':
      for (let i = 0; i < 3; i++)
        circle(at.x + (i - 1) * 6, at.z + (i % 2) * 5, 4, 1.3 + i * 0.45, { decoy: i !== 1 });
      s.attack.to = { x: at.x, z: at.z + 5 };
      s.attack.duration = 2.8 * tempo;
      break;
    case 'triple-claw':
    case 'leg-stab':
      for (let i = -1; i <= 1; i++)
        lane(
          { x: boss.x + i * 6, z: boss.z },
          { x: at.x + i * 5, z: at.z + 5 },
          2.2,
          1.25 + (i + 1) * 0.35,
          { parryable: true }
        );
      s.attack.duration = 2.8 * tempo;
      break;
    case 'acid':
    case 'gas':
    case 'acid-fan':
      for (let i = 0; i < (name === 'acid-fan' ? 5 : 3); i++)
        circle(
          at.x + Math.sin(i * 2.4) * 8,
          at.z + Math.cos(i * 2.4) * 8,
          name === 'gas' ? 5 : 3.4,
          1.6 + i * 0.15,
          { duration: name === 'gas' ? 6 : 4, damage: 17, acid: true }
        );
      break;
    case 'lightning':
      circle(at.x, at.z, 4.6, 2, { conductor: true });
      s.attack.duration = 2.5 * tempo;
      break;
    case 'pull':
      ring(28, 3.4, { inner: 0, jumpable: false, damage: 24 });
      s.attack.duration = 4 * tempo;
      notice(s, 'INHALE · move outward; armed fuel can be shot now');
      break;
    case 'blizzard':
      lane({ x: -s.beast.radius, z: at.z }, { x: s.beast.radius, z: at.z }, 5, 2, {
        duration: 2.2,
        damage: 20,
      });
      s.attack.duration = 3.2 * tempo;
      break;
    case 'trample':
      for (let i = 0; i < 5; i++)
        circle(at.x + Math.sin(i * 1.7) * 8, at.z + Math.cos(i * 1.7) * 8, 4, 1.1 + i * 0.25, {
          jumpable: true,
        });
      s.attack.duration = 2.9 * tempo;
      break;
    case 'collapse':
    case 'debris':
    case 'rock':
      for (let i = 0; i < 5; i++)
        circle(
          at.x + Math.sin(i * 2.2 + s.attackIndex) * 11,
          at.z + Math.cos(i * 2.2 + s.attackIndex) * 11,
          name === 'collapse' ? 5 : 3,
          1.5 + i * 0.22,
          { falling: true, duration: name === 'collapse' ? 4 : 0.5 }
        );
      s.attack.duration = 3.2 * tempo;
      break;
  }
  notice(
    s,
    `${name.replaceAll('-', ' ').toUpperCase()} · ${name === 'charge' ? 'bait the lane, then dodge' : name === 'shockwave' ? 'jump as the bright wave reaches you' : name === 'tail' ? 'jump the impact' : name === 'pull' ? 'INHALE · move outward' : 'watch its wind-up and dodge the strike'}`
  );
}
function stepHazards(s, dt) {
  for (const h of s.hazards) {
    h.age += dt;
    if (h.gravity && !s.holdingF && h.age < h.warning + h.duration) {
      const d = distance(s.player, h);
      if (d > 1 && d < h.radius + 4) {
        s.player.x += ((h.x - s.player.x) / d) * dt * 2.5;
        s.player.z += ((h.z - s.player.z) / d) * dt * 2.5;
      }
    }
    if (h.age < h.warning || h.age > h.warning + h.duration) continue;
    if (!h.hit) {
      h.hit = true;
      s.shake = Math.max(s.shake, 0.25);
      if (!h.acid && !h.decoy && ['circle', 'line'].includes(h.shape)) {
        s.scars.push({
          id: h.id,
          x: h.end ? h.end.x : h.x,
          z: h.end ? h.end.z : h.z,
          radius: Math.min(4, h.radius),
        });
        if (s.scars.length > 16) s.scars.shift();
      }
    }
    // A charge must physically reach a counter, rather than breaking it at the lane's first frame.
    for (const t of s.targets.filter((t) => !t.done)) {
      const m = currentPhase(s).mechanic;
      if (
        (m === 'lure' &&
          h.crush &&
          (h.shape !== 'line' || distance(t, s.boss) < s.beast.bodyRadius + 2) &&
          (h.shape === 'line'
            ? lineDistance(t, h, h.end) <= h.radius + 1.5
            : distance(t, h) <= h.radius + 2)) ||
        (m === 'conductor' && h.conductor && distance(t, h) < h.radius + 1.5) ||
        (m === 'mine' &&
          t.armed &&
          h.crush &&
          (!h.end || distance(t, s.boss) < s.beast.bodyRadius + 2) &&
          (h.end ? lineDistance(t, h, h.end) < h.radius + 2 : distance(t, h) < h.radius + 2))
      )
        completeTarget(s, t);
    }
    const p = s.player,
      within = kaijuHazardContains(s, h, p, dt);
    if (within && !h.decoy && !(h.jumpable && p.y > 0.9)) {
      const before = activeHealth(s).hp;
      hurt(s, h.damage, h.parryable, false, h.attackName || 'Arena hazard');
      if (h.energyDrain && !h.drained && activeHealth(s).hp < before) {
        activeHealth(s).energy = Math.max(0, activeHealth(s).energy - h.energyDrain);
        h.drained = true;
      }
    }
  }
  s.hazards = s.hazards.filter((h) => h.age < h.warning + h.duration);
}
export function stepKaiju(s, input, dt) {
  if (s.status !== 'playing') return;
  dt = (clamp(dt, 0, 0.05) * (s.practice?.practiceSpeed ?? 100)) / 100;
  s.time += dt;
  s.messageTime = Math.max(0, s.messageTime - dt);
  s.shake = Math.max(0, s.shake - dt);
  s.effects = s.effects.filter((e) => (e.life -= dt) > 0);
  if (s.transition > 0) {
    s.transition = Math.max(0, s.transition - dt);
    return;
  }
  s.phaseTime += dt;
  stepWilds(s, notice);
  s.holdingF = !!input.interact;
  const movementFrom = { x: s.player.x, z: s.player.z };
  const p = s.player,
    phase = currentPhase(s),
    profile = heroes[currentHero(s)],
    health = activeHealth(s);
  health.quiet += dt;
  if (!input.interact) health.hp = passiveHealing(currentHero(s), health.hp, 180, health.quiet, dt);
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  p.dodge = Math.max(0, p.dodge - dt);
  p.shot = Math.max(0, p.shot - dt);
  for (const member of Object.values(s.team)) {
    member.energy = Math.min(100, member.energy + dt * 7);
    member.cooldown = Math.max(0, member.cooldown - dt);
  }
  const interactable =
    !s.finalObjective &&
    s.targets.find(
      (t) =>
        !t.done &&
        !t.armed &&
        distance(t, p) < 3.5 &&
        [
          'activate',
          'detonate',
          'mine',
          'gate',
          'winch',
          ...expansionInteractionMechanics,
        ].includes(phase.mechanic)
    );
  const guardPressed = !!input.guard && !p.guardHeld;
  p.scoped = currentHero(s) === 'crosshair' && !!input.guard && !input.interact;
  p.guardHeld = !!input.guard;
  p.guardAge += dt;
  // Holding F locks movement, guard and actions even before a valid prop is acquired.
  if (input.interact) {
    p.guarding = false;
    if (interactable && stationReady(s, interactable)) {
      if (s.interaction?.id !== interactable.id)
        s.interaction = { id: interactable.id, progress: 0 };
      s.interaction.progress += dt;
      if (s.interaction.progress >= 1.6) {
        if (['mine', 'detonate'].includes(phase.mechanic)) {
          interactable.armed = true;
          notice(
            s,
            phase.mechanic === 'mine'
              ? 'MINE ARMED · bait a charge through it'
              : 'FUEL ARMED · shoot during INHALE'
          );
        } else if (!wildsInteraction(s, interactable, completeTarget, notice))
          completeTarget(s, interactable);
        s.interaction = null;
      }
    } else s.interaction = null;
  } else {
    s.interaction = null;
    if (guardPressed) p.guardAge = 0;
    p.guarding = !!input.guard && canSaberGuard(currentHero(s), s.player.blasterMode);
    if (currentHero(s) === 'talzin' && input.guard && p.shot <= 0 && health.energy >= 1.5) {
      health.energy -= 1.5;
      p.shot = 0.25;
      const end = { x: p.x + Math.sin(p.yaw) * 14, y: p.y + 1.4, z: p.z + Math.cos(p.yaw) * 14 };
      const target = [
        ...s.minions.filter((m) => m.warning <= 0),
        ...(vulnerable(s) ? [weakPoint(s)] : []),
      ].find(
        (t) =>
          Math.hypot(t.x - p.x, t.z - p.z) < 14 &&
          ((t.x - p.x) * Math.sin(p.yaw) + (t.z - p.z) * Math.cos(p.yaw)) /
            Math.max(0.01, Math.hypot(t.x - p.x, t.z - p.z)) >
            0.8 &&
          !kaijuSceneryBlocksSegment({ x: p.x, y: p.y + 1.4, z: p.z }, t, s.scenery)
      );
      const castOrigin = { x: p.x, y: p.y + 1.4, z: p.z };
      s.secondaryShots = (s.secondaryShots || 0) + 1;
      if (target) hitKaijuTarget(s, target.id, 5);
      s.effects.push({
        type: 'lightning',
        ...castOrigin,
        to: target || end,
        color: '#67ef8a',
        life: 0.2,
        total: 0.2,
      });
    }
    let dx = input.x || 0,
      dz = input.z || 0;
    const length = Math.hypot(dx, dz);
    if (length > 1) {
      dx /= length;
      dz /= length;
    }
    if (input.dodge && health.energy >= 25 && p.dodge <= 0) {
      p.dodge = 0.35;
      health.energy -= 25;
      s.dodges++;
    }
    const speed =
      (profile.speed || 7) *
      kaijuHeroSpeed(s) *
      (p.dodge > 0 ? 3.2 : strideScale(dx, dz, p.yaw + Math.PI) * (p.guarding ? 0.5 : 1.25));
    p.x += dx * speed * dt;
    p.z += dz * speed * dt;
    if (input.jump && !p.jumpHeld && p.jumps < jumpLimit(currentHero(s), profile.force)) {
      p.jumps++;
      if (p.jumps === 2) {
        const pose = secondJumpPresentation(currentHero(s), { x: dx, z: dz, yaw: p.yaw + Math.PI });
        p.flipElapsed = pose.elapsed;
        p.flipAxis = pose.axis;
      }
      p.vy = jumpSpeed(currentHero(s), profile.force, p.jumps);
    }
    const technique = kaijuAbility(currentHero(s), phase.role);
    if (
      input.ability &&
      (technique.id !== 'weaponswap' || !p.abilityHeld) &&
      health.cooldown <= 0 &&
      health.energy >= technique.cost
    ) {
      let canCast = true;
      const weak = weakPoint(s);
      if (technique.id === 'choke') {
        const dx = weak.x - p.x,
          dz = weak.z - p.z,
          planar = Math.hypot(dx, dz);
        if (s.beast.id === 'terentatek') {
          notice(s, 'FORCE RESISTANT · use primary weapons against this guardian');
          canCast = false;
        } else if (!vulnerable(s)) {
          notice(s, 'FORCE CHOKE · complete the phase counter and wait for the exposed weak point');
          canCast = false;
        } else if (Math.hypot(planar, weak.y - p.y - 1.4) > 18) {
          notice(s, 'FORCE CHOKE · move within 18m of the weak point');
          canCast = false;
        } else if (planar > 0.2 && (Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz) / planar < 0.65) {
          notice(s, 'FORCE CHOKE · face the exposed weak point');
          canCast = false;
        }
      }
      if (canCast) {
        health.energy -= technique.cost;
        health.cooldown = technique.cooldown;
        if (technique.id === 'choke') {
          s.effects.push({
            ...weak,
            type: 'choke',
            phase: s.phase,
            life: 3,
            total: 3,
            color: '#ef6872',
          });
          castKaijuHero(s, currentHero(s), health, {
            notice,
            weak: weakPoint,
            exposed: vulnerable,
            hit: hitKaijuTarget,
          });
        } else if (
          !castKaijuHero(s, currentHero(s), health, {
            notice,
            weak: weakPoint,
            exposed: vulnerable,
            hit: hitKaijuTarget,
          })
        ) {
          health.energy += technique.cost;
          health.cooldown = 0;
        }
      }
    }
  }
  if (s.status !== 'playing' || phase !== currentPhase(s)) return;
  updateKaijuHero(s, health, dt, input, {
    notice,
    weak: weakPoint,
    exposed: vulnerable,
    hit: hitKaijuTarget,
  });
  if (s.status !== 'playing' || phase !== currentPhase(s)) return;
  p.abilityHeld = !!input.ability;
  p.jumpHeld = !!input.jump;
  p.jetting = false;
  const jet = jetpackFlight(
    {
      hero: currentHero(s),
      held: !!input.jump && !input.interact,
      boosted: s.heroAbility?.hero === 'jango' && s.heroAbility.remaining > 0,
      velocity: p.vy,
      height: p.y,
      energy: health.energy,
      exhausted: p.jetExhausted,
    },
    dt
  );
  if (jet) {
    p.jetExhausted = jet.exhausted;
    p.jetting = !input.interact && jet.jetting;
    health.energy = jet.energy;
    if (p.jetting) p.vy = jet.velocity;
  }
  if (!s.arena) {
    if (!p.jetting) p.vy = fallingSpeed(currentHero(s), p.vy, dt, p.jumps === 2);
    p.y = Math.max(0, p.y + p.vy * dt);
    if (p.y === 0) {
      p.vy = 0;
      p.jumps = 0;
      p.flipElapsed = null;
    } else if (p.flipElapsed != null) {
      p.flipElapsed += dt;
      if (p.flipElapsed >= 0.48) p.flipElapsed = null;
    }
  }
  if (!input.interact && !s.arena)
    Object.assign(
      p,
      resolveKaijuScenery(
        movementFrom,
        p,
        s.scenery,
        currentHero(s) === 'yoda' ? 1.2 : 2,
        0.45,
        s.beast.radius - 2
      )
    );
  const beforeAttackMove = { x: p.x, z: p.z };
  const len = Math.hypot(p.x, p.z),
    limit = s.beast.radius - 2;
  if (!s.arena && len > limit) {
    p.x *= limit / len;
    p.z *= limit / len;
  }
  if (stepKaijuFinale(s, dt)) return;
  if (
    ['sarlacc', 'exogorth', 'colo'].includes(s.beast.id) &&
    distance(p, s.boss) < s.beast.bodyRadius + 2
  ) {
    let dx = p.x - s.boss.x,
      dz = p.z - s.boss.z;
    if (Math.hypot(dx, dz) < 0.001) dz = 1;
    const d = Math.hypot(dx, dz);
    p.x = s.boss.x + (dx / d) * (s.beast.bodyRadius + 2);
    p.z = s.boss.z + (dz / d) * (s.beast.bodyRadius + 2);
    hurt(s, 15, false, false, 'Body impact');
  }
  if (distance(p, s.boss) < s.beast.bodyRadius * 0.55 && p.y < s.beast.height * 0.7)
    hurt(s, 4 * dt, false, true, 'Close contact');
  stepBrood(s, dt, hurt, notice);
  s.recovery = Math.max(0, s.recovery - dt);
  if (s.attack) {
    const a = s.attack;
    a.age += dt;
    const progress = clamp((a.age / s.difficulty.tempo - 1.7) / 0.65, 0, 1);
    if (
      [
        'charge',
        'shield-ram',
        'swoop',
        'roll',
        'burrow',
        'leap',
        'pounce',
        'breach',
        'decoys',
      ].includes(a.name) &&
      !s.beast.stationary
    ) {
      s.boss.x = a.from.x + (a.to.x - a.from.x) * progress;
      s.boss.z = a.from.z + (a.to.z - a.from.z) * progress;
    }
    if (a.name === 'pull' && !input.interact) {
      const dx = s.boss.x - p.x,
        dz = s.boss.z - p.z,
        d = Math.hypot(dx, dz) || 1;
      p.x += (dx / d) * dt * 3.4;
      p.z += (dz / d) * dt * 3.4;
    }
    if (a.age >= a.duration) {
      s.recoveryFrom = a.name;
      s.attack = null;
      s.recovery = Math.max(s.recovery, phase.role === 'saber' ? 4.5 : 3.8);
      s.nextAttack = s.recovery + 0.8;
    }
  } else {
    s.nextAttack -= dt;
    if (s.nextAttack <= 0 && !s.arenaDeferAttack) startAttack(s);
    if (
      !s.beast.stationary &&
      !(s.beast.id === 'atst' && s.phase >= 2) &&
      s.recovery <= 0 &&
      distance(s.boss, p) > 15
    ) {
      const dx = p.x - s.boss.x,
        dz = p.z - s.boss.z,
        d = Math.hypot(dx, dz);
      s.boss.x += (dx / d) * dt * 1.5;
      s.boss.z += (dz / d) * dt * 1.5;
    }
  }
  if (s.beast.stationary) {
    s.boss.x = 0;
    s.boss.z = -7;
  } else {
    const d = Math.hypot(s.boss.x, s.boss.z),
      limit = bossLimit(s);
    if (!s.arena && d > limit) {
      s.boss.x *= limit / d;
      s.boss.z *= limit / d;
    }
  }
  if (!s.attack && s.recovery <= 0) s.bossYaw = Math.atan2(p.x - s.boss.x, p.z - s.boss.z);
  if (!input.interact && !s.arena)
    Object.assign(
      p,
      resolveKaijuScenery(
        beforeAttackMove,
        p,
        s.scenery,
        currentHero(s) === 'yoda' ? 1.2 : 2,
        0.45,
        s.beast.radius - 2
      )
    );
  positionTargets(s);
  stepHazards(s, dt);
  s.supportTimer -= dt;
  const weak = weakPoint(s),
    reserve = phase.role === 'saber' ? 'blaster' : 'saber';
  const closeAssist = reserve === 'saber' && weak.y <= 3.5 && !s.beast.stationary;
  const goal =
    vulnerable(s) && closeAssist
      ? { x: weak.x + 1.5, z: weak.z + 1.5 }
      : { x: s.player.x + 3.5, z: s.player.z + 2.5 };
  const supportDistance = distance(s.support, goal);
  if (supportDistance > 0.2) {
    const stride = Math.min(supportDistance, dt * 9);
    s.support.x += ((goal.x - s.support.x) / supportDistance) * stride;
    s.support.z += ((goal.z - s.support.z) / supportDistance) * stride;
  }
  if (
    vulnerable(s) &&
    !kaijuSceneryBlocksSegment({ ...s.support, y: 1.4 }, weak, s.scenery) &&
    s.supportTimer <= 0 &&
    !input.interact &&
    (reserve === 'blaster' || (closeAssist && distance(s.support, weak) < 4.5))
  ) {
    s.supportTimer = 2.2;
    s.effects.push({
      ...s.support,
      y: 1.4,
      type: reserve === 'saber' ? 'slash' : 'bolt',
      to: weak,
      life: 0.16,
      total: 0.16,
      color: '#a5eccd',
    });
    hitKaijuTarget(s, 'weak', 12 * (s.heroAbility?.rally || 1));
    s.supportHits++;
  }
}
export function fireKaiju(s, targetId, direction, aimPoint) {
  if (s.heroAbility?.hero === 'wrecker' && s.heroAbility.elapsed < 0.65) return false;
  if (s.status !== 'playing' || s.transition || s.interaction || s.holdingF || s.player.shot > 0)
    return false;
  const phase = currentPhase(s),
    hero = heroes[currentHero(s)];
  const melee = phase.role === 'saber' && !(currentHero(s) === 'vizsla' && s.player.blasterMode);
  let target =
    targetId === 'weak'
      ? weakPoint(s)
      : ['armour', 'cover'].includes(targetId) &&
          aimPoint &&
          [aimPoint.x, aimPoint.y, aimPoint.z].every(Number.isFinite)
        ? { ...aimPoint, id: targetId }
        : [...s.targets, ...s.minions].find((t) => t.id === targetId);
  if (!target && melee) {
    const angle = direction ?? s.player.yaw;
    target = [
      ...s.targets.filter((t) => !t.done),
      ...s.minions.filter((m) => m.warning <= 0),
      ...(vulnerable(s) ? [weakPoint(s)] : []),
    ]
      .filter(
        (t) =>
          distance(t, s.player) <= 5 &&
          Math.abs(
            Math.atan2(
              Math.sin(Math.atan2(t.x - s.player.x, t.z - s.player.z) - angle),
              Math.cos(Math.atan2(t.x - s.player.x, t.z - s.player.z) - angle)
            )
          ) < 1.2
      )
      .sort((a, b) => distance(a, s.player) - distance(b, s.player))[0];
  }
  if (melee && target && distance(target, s.player) > 5) {
    s.shotRejection = { id: ++s.serial, reason: 'range' };
    notice(s, 'SABER RANGE · move within 5m of the target');
    return false;
  }
  const primaryCost = hero.weapon === 'lightning' ? 2 : hero.weapon === 'ichor' ? 4 : 0;
  if (activeHealth(s).energy < primaryCost) return false;
  // Giant targets retain the simulator's long aiming reach, including elevated weak points.
  activeHealth(s).energy -= primaryCost;
  s.primaryActions++;
  if (currentHero(s) === 'commandos' && target)
    for (const hp of s.commandos)
      if (hp > 0) hitKaijuTarget(s, target.id, 14 * kaijuHeroDamageScale(s, target));
  if (melee) {
    s.player.saberChain =
      s.time - (s.player.lastSaberAt ?? -99) > 1.1 ? 1 : ((s.player.saberChain || 0) % 3) + 1;
    s.player.lastSaberAt = s.time;
    s.player.shot = Math.max(
      hero.swing || 0,
      saberRhythm(currentHero(s), s.player.saberChain).duration + 0.03
    );
  } else
    s.player.shot = currentHero(s) === 'vizsla' && s.player.blasterMode ? 0.23 : hero.swing || 0.35;
  s.player.primaryDuration = s.player.shot;
  s.player.yaw = direction ?? s.player.yaw;
  const damage =
    (currentHero(s) === 'vizsla' && s.player.blasterMode ? 26 : hero.damage || 40) *
    kaijuHeroDamageScale(s, target);
  if (target && !hitKaijuTarget(s, target.id, damage)) {
    s.shotRejection = {
      id: ++s.serial,
      reason:
        target.id === 'cover'
          ? 'cover'
          : target.id === 'armour' || target.id === 'weak'
            ? 'armour'
            : 'locked',
    };
    s.effects.push({
      x: target.x,
      y: target.y,
      z: target.z,
      type: 'deflect',
      life: 0.24,
      total: 0.24,
    });
    if (target.id === 'armour') notice(s, 'ARMOURED · use the marked phase counter');
    if (target.id === 'cover') notice(s, 'SCENERY HIT · FIND A CLEAR ANGLE');
  }
  if (currentHero(s) === 'commandos')
    s.commandos.forEach((hp, i) => {
      if (hp > 0)
        s.effects.push({
          x: s.player.x + [-1.6, 1.6, 0][i],
          y: s.player.y + 1.3,
          z: s.player.z + 2,
          type: 'bolt',
          to: target
            ? { x: target.x, y: target.y, z: target.z }
            : aimPoint || {
                x: s.player.x + Math.sin(s.player.yaw) * 50,
                y: s.player.y + 1.3,
                z: s.player.z + Math.cos(s.player.yaw) * 50,
              },
          life: 0.16,
          total: 0.16,
          color: '#89daff',
        });
    });
  s.effects.push({
    ...s.player,
    y: s.player.y + 1.3,
    type: hasContinuousPrimary(currentHero(s))
      ? 'channel-contact'
      : melee
        ? 'slash'
        : hero.weapon === 'lightning'
          ? 'lightning'
          : hero.weapon === 'ichor'
            ? 'ichor'
            : 'bolt',
    to: target
      ? { x: target.x, y: target.y, z: target.z }
      : aimPoint && [aimPoint.x, aimPoint.y, aimPoint.z].every(Number.isFinite)
        ? { x: aimPoint.x, y: aimPoint.y, z: aimPoint.z }
        : {
            x: s.player.x + Math.sin(s.player.yaw) * 50,
            y: s.player.y + 1.3,
            z: s.player.z + Math.cos(s.player.yaw) * 50,
          },
    life: 0.16,
    total: 0.16,
    color: hero.color || '#ffb66d',
  });
  return true;
}

export function nextKaijuObjective(s) {
  if (s.finalObjective) return s.finalObjective;
  if (vulnerable(s)) return weakPoint(s);
  let remaining = s.targets.filter((t) => !t.done);
  const mechanic = currentPhase(s).mechanic;
  if (['rune', 'bell'].includes(mechanic)) return remaining[0] || null;
  if (mechanic === 'circuit' && s.powerLink)
    remaining = remaining.filter((t) => !t.armed && expansionInteractionReady(s, t));
  const ready = remaining.filter((t) => stationReady(s, t) || targetReady(s, t));
  const candidates = ready.length ? ready : remaining;
  return [...candidates].sort((a, b) => distance(a, s.player) - distance(b, s.player))[0] || null;
}
