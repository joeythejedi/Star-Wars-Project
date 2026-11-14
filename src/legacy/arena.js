import { stepEnemies } from '../combat/enemy-ai.js';
import {
  clamp,
  distance,
  angleDiff,
  blocked,
  move,
  lineBlocked,
} from '../modes/arena/arena-geometry.js';
import { createTerrain, stepTerrain, specialistKind } from '../combat/battlefield.js';
import { stepSignature, useSignature } from '../characters/hero-abilities.js';
import { configureShowcase, stepShowcase, showcaseStatus } from './showcase.js';
import { createBossArena } from './boss-arenas.js';
import {
  createHeroCombat,
  stepHeroCombat,
  outgoingMultiplier,
  castPadmeGadget,
  heroSpecialCost,
} from '../characters/hero-combat.js';
import { updateInteraction, isInteraction } from '../input/interactions.js';
import { bufferGroundActions, segmentDistance } from '../combat/game-feel.js';
import { createLivingWorld, stepLivingWorld } from '../world/living-world.js';
import { stepDeployment, deploymentDeadline } from '../story/strategy.js';
import { techniqueFor } from '../combat/techniques.js';
import {
  createWorld,
  mapFor,
  navigate,
  damageCover,
  clearLine,
  segmentHit,
} from '../world/world.js';
import { stepField } from '../combat/field-systems.js';
import { callSquad, updateSquad } from '../combat/tactics.js';
import { bossIdentity, stepBossHazards } from './bosses.js';
import { getDiscipline } from '../story/mastery.js';
import { heroes, getMission, getDifficulty, missionDeadline } from '../story/campaign.js';
export const WIDTH = 900,
  HEIGHT = 560;
const layouts = {
  desert: [
    { x: 235, y: 130, w: 100, h: 55 },
    { x: 555, y: 365, w: 110, h: 55 },
  ],
  crystal: [
    { x: 210, y: 240, w: 75, h: 100 },
    { x: 610, y: 190, w: 75, h: 100 },
  ],
  jungle: [
    { x: 230, y: 100, w: 70, h: 110 },
    { x: 590, y: 345, w: 80, h: 100 },
  ],
  witch: [
    { x: 230, y: 135, w: 65, h: 95 },
    { x: 600, y: 335, w: 65, h: 95 },
  ],
  city: [
    { x: 230, y: 130, w: 130, h: 45 },
    { x: 535, y: 390, w: 130, h: 45 },
  ],
  prison: [
    { x: 200, y: 180, w: 80, h: 150 },
    { x: 620, y: 230, w: 80, h: 150 },
  ],
  foundry: [
    { x: 220, y: 120, w: 70, h: 125 },
    { x: 600, y: 320, w: 80, h: 125 },
  ],
  temple: [
    { x: 210, y: 150, w: 70, h: 110 },
    { x: 620, y: 300, w: 70, h: 110 },
  ],
  flagship: [
    { x: 220, y: 120, w: 70, h: 70 },
    { x: 610, y: 370, w: 70, h: 70 },
  ],
  village: [
    { x: 220, y: 140, w: 80, h: 80 },
    { x: 600, y: 340, w: 80, h: 80 },
  ],
  vault: [
    { x: 215, y: 155, w: 85, h: 120 },
    { x: 600, y: 285, w: 85, h: 120 },
  ],
  undercity: [
    { x: 190, y: 180, w: 95, h: 115 },
    { x: 610, y: 265, w: 95, h: 115 },
  ],
  frigate: [
    { x: 230, y: 160, w: 85, h: 160 },
    { x: 585, y: 160, w: 85, h: 160 },
  ],
  canyon: [
    { x: 200, y: 200, w: 130, h: 70 },
    { x: 570, y: 310, w: 130, h: 70 },
  ],
  throne: [
    { x: 140, y: 100, w: 65, h: 120 },
    { x: 695, y: 100, w: 65, h: 120 },
  ],
  venator: [
    { x: 220, y: 100, w: 70, h: 150 },
    { x: 610, y: 320, w: 70, h: 150 },
  ],
};
const relayLayouts = {
  'padme-scanners': [
    { x: 125, y: 110 },
    { x: 460, y: 260 },
    { x: 790, y: 420 },
  ],
  'plagueis-signal': [
    { x: 115, y: 410 },
    { x: 450, y: 110 },
    { x: 780, y: 405 },
  ],
  christophsis: [
    { x: 110, y: 90 },
    { x: 785, y: 270 },
    { x: 415, y: 125 },
  ],
  umbara: [
    { x: 140, y: 375 },
    { x: 760, y: 100 },
    { x: 500, y: 150 },
  ],
  zygerria: [
    { x: 110, y: 130 },
    { x: 780, y: 390 },
    { x: 440, y: 85 },
  ],
  stygeon: [
    { x: 115, y: 100 },
    { x: 785, y: 445 },
    { x: 450, y: 190 },
  ],
  venator: [
    { x: 110, y: 370 },
    { x: 790, y: 140 },
    { x: 450, y: 80 },
  ],
};
const extractionPoints = {
  christophsis: { x: 100, y: 480 },
  umbara: { x: 780, y: 475 },
  zygerria: { x: 450, y: 495 },
  stygeon: { x: 450, y: 495 },
  venator: { x: 780, y: 475 },
};
export function createArena(
  heroId,
  chapterId,
  level = 0,
  routeId,
  difficultyId = 'standard',
  disciplineId
) {
  const hero = heroes.find((h) => h.id === heroId),
    chapter = getMission(chapterId, routeId);
  if (
    !hero ||
    !chapter ||
    chapter.hero !== heroId ||
    !Number.isInteger(level) ||
    level < 0 ||
    level > 3
  )
    throw new Error('Invalid arena setup');
  const discipline = level >= 1 ? getDiscipline(heroId, disciplineId) : null;
  const maxHp =
    (discipline?.healthBonus || 0) +
    Math.round((hero.health * 1.6 + level * 20) * (chapter.vitalityScale || 1));
  const world = createWorld(chapter, layouts[chapter.backdrop] || layouts.city);
  const state = {
    ...world,
    ...createLivingWorld(chapter),
    ...createHeroCombat(heroId),
    bossArena: createBossArena(chapter),
    heroId,
    chapterId,
    level,
    disciplineId: discipline?.id || null,
    techniqueId: null,
    stamina: 100,
    heavy: 0,
    heavyHeld: false,
    specialHeld: false,
    noise: 0,
    suspicion: 0,
    crouching: false,
    holomap: false,
    mapHeld: false,
    stats: { shots: 0, hits: 0, damageTaken: 0, heavyAttacks: 0, parries: 0 },
    squad: [],
    squadOrder: 'advance',
    squadAnchor: null,
    focusPoint: null,
    damageAngle: 0,
    muzzle: 0,
    jammed: 0,
    mountedTurret: null,
    turretKills: 0,
    turretExitHeld: false,
    turrets: (chapter.turretPoints || []).map((p) => ({
      ...p,
      heat: 0,
      overheated: false,
      cooldown: 0,
    })),
    riposte: 0,
    squadTime: 0,
    squadClock: 0,
    medkitCooldown: 0,
    lightning: 0,
    texts: [],
    streak: 0,
    maxStreak: 0,
    streakClock: 0,
    difficultyId: getDifficulty(difficultyId).id,
    enemyBombs: [],
    courier:
      chapter.mode === 'pursuit' ? { x: 110, y: 100, waypoint: 0, slow: 0, captured: false } : null,
    console:
      chapter.mode === 'decrypt'
        ? { x: 450, y: 135, segments: 0, misses: 0, feedback: 0, accepted: false }
        : null,
    combo: 0,
    guardTime: 0,
    specialCooldown: 0,
    decoyCooldown: 0,
    crosscut: 0,
    crosscutHits: [],
    saber: null,
    grenades: [],
    decoys: [],
    allies:
      chapter.mode === 'escort'
        ? [0, 1, 2].map((i) => ({
            x: 100 + i * 25,
            y: 470,
            hp: 100,
            maxHp: 100,
            waypoint: 0,
            safe: false,
            id: i,
            invulnerable: 0,
          }))
        : [],
    follow: true,
    useHeld: false,
    grabHeld: false,
    repairCooldown: 0,
    beacon: chapter.protectObjective
      ? { x: 450, y: 235, hp: 240, maxHp: 240, invulnerable: 0 }
      : null,
    barrels: [
      { x: 350, y: 300, vx: 0, vy: 0, held: false, dead: false },
      { x: 745, y: 340, emp: true, vx: 0, vy: 0, held: false, dead: false },
    ],
    heldBarrel: null,
    sweepX: 0,
    sweepActive: false,
    routeId: chapter.routeId,
    manualAim: false,
    deflections: 0,
    alarm: false,
    strikes: [],
    artilleryClock: 2.5,
    breachActive: false,
    status: 'active',
    time: 0,
    hp: maxHp,
    maxHp,
    force: 100,
    x: 450,
    y: 420,
    angle: -Math.PI / 2,
    swing: 0,
    cooldown: 0,
    dash: 0,
    dashCooldown: 0,
    invulnerable: 0,
    push: 0,
    block: false,
    kills: 0,
    spawned: 0,
    spawnClock: 0,
    hit: 0,
    enemies: [],
    bullets: [],
    particles: [],
    pickups: [],
    relays: ['sabotage', 'control'].includes(chapter.mode)
      ? (world.mapRelays
          ? world.mapRelays.slice(0, chapter.relayPoints?.length || 3)
          : chapter.relayPoints || relayLayouts[chapter.id] || []
        ).map((relay) => ({ ...relay, progress: 0, contested: false, fireClock: 0 }))
      : [],
    obstacles: world.obstacles,
    extraction: { ...(chapter.exit || extractionPoints[chapter.id] || { x: 450, y: 495 }) },
    events: [],
    seed: chapterId.split('').reduce((sum, letter) => sum + letter.charCodeAt(0), 0),
  };
  state.terrain = createTerrain(chapter, state.obstacles, [...state.relays, state.extraction]);
  return configureShowcase(state, chapter);
}
function random(state) {
  state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
  return state.seed / 4294967296;
}
function hurtAlly(state, ally, damage) {
  if (state.shelterTime > 0 && Math.hypot(ally.x - state.shelterX, ally.y - state.shelterY) < 135)
    damage *= 0.2;
  damage = Math.ceil(damage * getDifficulty(state.difficultyId).incoming);
  if (ally.invulnerable > 0 || ally.safe) return;
  ally.hp = Math.max(0, ally.hp - damage);
  ally.invulnerable = 0.5;
  sparks(state, ally.x, ally.y, '#ffbd94');
  state.events.push('objective-hit');
}
function explodeBarrel(state, barrel) {
  if (barrel.dead) return;
  if (barrel.emp) {
    barrel.dead = true;
    barrel.held = false;
    if (state.heldBarrel === barrel) state.heldBarrel = null;
    for (const e of state.enemies)
      if (!e.dead && distance(e, barrel) < 170) {
        e.stun = 3;
        e.guardBroken = 3;
      }
    if (distance(state, barrel) < 65) state.force = Math.max(0, state.force - 15);
    state.events.push('force');
    sparks(state, barrel.x, barrel.y, '#94dcee', 30);
    return;
  }
  barrel.dead = true;
  barrel.held = false;
  if (state.heldBarrel === barrel) state.heldBarrel = null;
  sparks(state, barrel.x, barrel.y, '#ffc089', 30);
  for (const enemy of state.enemies)
    if (!enemy.dead && distance(enemy, barrel) < 115) hitEnemy(state, enemy, 110, true);
  if (distance(state, barrel) < 70) damagePlayer(state, 26, 0, true);
  for (const ally of [...state.allies, ...state.squad])
    if (ally.hp > 0 && !ally.safe && distance(ally, barrel) < 85) hurtAlly(state, ally, 35);
  state.fires.push({ x: barrel.x, y: barrel.y, radius: 55, life: 6 });
  state.events.push('explosion');
}
function sparks(state, x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    const a = random(state) * Math.PI * 2,
      speed = 40 + random(state) * 140;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.35 + random(state) * 0.25,
      color,
    });
  }
}
function hitEnemy(state, enemy, damage, breakGuard = false) {
  damage *= outgoingMultiplier(state, enemy) * (state.fleetDamage || 1);
  if (
    enemy.protector &&
    !enemy.protector.dead &&
    enemy.protector.guarding &&
    !enemy.protector.guardBroken &&
    distance(enemy, enemy.protector) < 145 &&
    !lineBlocked(enemy, enemy.protector, state.obstacles)
  ) {
    if (breakGuard) {
      enemy.protector.guardBroken = 2;
      enemy.protector.stun = 1;
      enemy.protector.guarding = false;
    } else damage *= 0.55;
  }
  if (enemy.kind === 'magnaguard' && enemy.counterReady && !breakGuard) {
    enemy.cooldown = 0;
    enemy.windup = 0.25;
    enemy.windupMax = 0.25;
    enemy.counterReady = false;
  }
  if (state.scanTime > 0) damage *= 1.1;
  if (enemy.boss) {
    if (!enemy.exposed && !enemy.stun) damage *= state.difficultyId === 'story' ? 0.85 : 0.72;
    const identity = bossIdentity(getMission(state.chapterId, state.routeId));
    enemy.posture = (enemy.posture || 0) + (breakGuard ? 38 : 8);
    if (identity === 'grievous') {
      enemy.plates ??= 3;
      if (breakGuard && enemy.plates > 0) {
        enemy.plates--;
        state.events.push('guard-broken');
      }
      if (enemy.plates > 0) damage *= 0.7;
    }
    if (enemy.exposed > 0 || enemy.saberOut || enemy.plates === 0) damage *= 1.35;
    if (identity === 'vizsla' && enemy.landing > 0) {
      enemy.fuel = Math.max(0, (enemy.fuel || 0) - 15);
      enemy.stun = 0.4;
    }
    if (enemy.posture >= 100 && !enemy.staggerRecovery) {
      enemy.posture = 0;
      enemy.stun = 1.5;
      enemy.staggerRecovery = 5;
      enemy.guardBroken = 3;
      enemy.exposed = 3;
      state.events.push('stagger');
    } else if (enemy.staggerRecovery) enemy.posture = Math.min(90, enemy.posture);
  }
  if (
    (enemy.boss || ['heavy', 'droideka', 'magnaguard'].includes(enemy.kind)) &&
    enemy.guarding &&
    !breakGuard
  ) {
    damage = Math.ceil(damage * 0.25);
    if (enemy.boss && bossIdentity(getMission(state.chapterId, state.routeId)) === 'dooku')
      enemy.counterClock = 0.4;
  }
  if (breakGuard && (enemy.boss || ['heavy', 'droideka', 'magnaguard'].includes(enemy.kind))) {
    enemy.guardBroken = Math.max(enemy.guardBroken || 0, 2);
    if (!enemy.boss || !enemy.breakRecovery) {
      enemy.stun = Math.max(enemy.stun || 0, enemy.boss ? 0.35 : 0.6);
      enemy.breakRecovery = enemy.boss ? 1.8 : 0;
    }
    enemy.guarding = false;
    state.events.push('guard-broken');
  }
  if (enemy.climbing) damage = Math.ceil(damage * 0.2);
  enemy.hp -= damage;
  enemy.flash = 0.15;
  state.events.push('enemy-hit');
  if (!enemy.boss) {
    const a = Math.atan2(enemy.y - state.y, enemy.x - state.x);
    move(enemy, Math.cos(a) * 5, Math.sin(a) * 5, state.obstacles, 15);
  }
  state.texts.push({
    x: enemy.x,
    y: enemy.y - 20,
    text: String(Math.round(damage)),
    color: breakGuard ? '#bce3ff' : '#f0d6a2',
    life: 0.7,
  });
  if (getMission(state.chapterId, state.routeId).staggerOnStrike && enemy.boss && !enemy.guarding)
    enemy.stun = Math.max(enemy.stun || 0, 0.22);
  sparks(state, enemy.x, enemy.y, '#f8ca80');
  if (enemy.hp <= 0 && !enemy.dead) {
    if (getMission(state.chapterId, state.routeId).survivalDuel && enemy.boss) {
      enemy.hp = enemy.maxHp;
      enemy.stun = 1.4;
      state.events.push('stagger');
      return;
    }
    enemy.dead = true;
    state.lastDefeat = { x: enemy.x, y: enemy.y };
    sparks(state, enemy.x, enemy.y, '#a5bed1', 16);
    state.kills++;
    state.streak++;
    state.maxStreak = Math.max(state.maxStreak, state.streak);
    state.streakClock = 4;
    state.force = clamp(
      state.force + (getDiscipline(state.heroId, state.disciplineId)?.killEnergy || 8),
      0,
      100
    );
    state.events.push('enemy-down');
    if (state.kills % 3 === 0) state.pickups.push({ x: enemy.x, y: enemy.y });
  }
}
function damagePlayer(state, damage, sourceAngle, unblockable = false) {
  damage = Math.ceil(
    damage *
      getDifficulty(state.difficultyId).incoming *
      (state.heroId === 'anakin' && state.aggression >= 70 ? 1.2 : 1)
  );
  if (state.invulnerable > 0) return false;
  if (
    !unblockable &&
    state.shelterTime > 0 &&
    Math.hypot(state.x - state.shelterX, state.y - state.shelterY) < 135
  )
    damage *= 0.2;
  const hero = heroes.find((h) => h.id === state.heroId),
    discipline = getDiscipline(state.heroId, state.disciplineId) || {};
  if (!unblockable && hero.combatStyle === 'blaster' && state.block)
    damage = Math.ceil(damage * 0.45);
  if (
    hero.combatStyle !== 'blaster' &&
    !unblockable &&
    state.block &&
    Math.abs(angleDiff(sourceAngle, state.angle)) < 1.8 &&
    state.force > 3
  ) {
    state.force = Math.min(
      100,
      Math.max(0, state.force - 3 + (getMission(state.chapterId, state.routeId).parryRecovery || 0))
    );
    if (hero.id === 'anakin' && state.guardTime < 0.22) {
      state.force = Math.min(
        100,
        state.force + (getDiscipline(state.heroId, state.disciplineId)?.guardBonus || 8)
      );
      state.texts.push({
        x: state.x,
        y: state.y - 27,
        text: 'PERFECT',
        color: '#bde9ff',
        life: 0.8,
      });
      state.events.push('perfect-parry');
    }
    if (hero.id === 'obiwan') state.riposte = discipline.riposteWindow || 2;
    state.stats.parries++;
    if (state.guardTime < (state.resolve > 0 ? 0.26 : 0.18)) {
      state.events.push('perfect-parry');
      state.stamina = Math.min(100, state.stamina + 20);
      for (const e of state.enemies)
        if (
          !e.dead &&
          !lineBlocked(state, e, state.obstacles) &&
          distance(e, state) < (state.techniqueId === 'counterpulse' ? 180 : 100)
        ) {
          e.stun = 0.6;
          e.posture = (e.posture || 0) + 25;
        }
    }
    state.events.push('parry');
    sparks(state, state.x, state.y, '#b2e4ff');
    return true;
  }
  state.streak = 0;
  state.texts.push({
    x: state.x,
    y: state.y - 25,
    text: '−' + damage,
    color: '#ffa38b',
    life: 0.75,
  });
  state.stats.damageTaken += damage;
  state.heavy = 0;
  state.damageAngle = sourceAngle;
  state.hp = Math.max(0, state.hp - damage);
  state.invulnerable = 0.35;
  state.hit = 0.2;
  state.events.push('hit');
  if (state.hp === 0) {
    state.status = 'lost';
    state.failureReason = 'vitality';
  }
  return false;
}
function spawnEnemy(state, chapter) {
  const boss = chapter.mode === 'duel';
  const points = [
    { x: 80, y: 75 },
    { x: 820, y: 75 },
    { x: 820, y: 475 },
    { x: 80, y: 475 },
  ];
  const spawnPoints = chapter.spawnPoints || points;
  const position = boss ? { x: 450, y: 140 } : spawnPoints[state.spawned % spawnPoints.length];
  const melee = boss || state.spawned % 3 === 2;
  const organic = [
    'florrum',
    'maul-hutta',
    'ahsoka-sundari',
    'padme-hostages',
    'siege',
    'venator',
    'ahsoka-verdict',
    'ahsoka-tribunal',
    'ahsoka-trandoshan',
    'ahsoka-lost-saber',
    'umbara',
    'rex-umbara',
    'obiwan-mandalore',
    'dooku-florrum',
    'dooku-serenno',
    'dooku-sullust',
    'dooku-obadiah',
    'ventress-ledger',
    'ventress-truth',
    'zygerria',
  ].includes(chapter.id);
  const jetpackEligible = ['maul-hutta', 'ahsoka-sundari', 'padme-hostages', 'siege'].includes(
    chapter.id
  );
  const kind =
    specialistKind(chapter, organic, state.spawned) ||
    (boss
      ? 'boss'
      : chapter.enemyPool
        ? chapter.enemyPool[state.spawned % chapter.enemyPool.length]
        : state.spawned % 14 === 9
          ? 'commander'
          : !organic && state.spawned % 12 === 1
            ? 'commando'
            : !organic && state.spawned % 12 === 4
              ? 'repair'
              : state.spawned % 12 === 7
                ? 'disruptor'
                : state.spawned % 7 === 5
                  ? 'grenadier'
                  : jetpackEligible && state.spawned % 5 === 1
                    ? 'jetpack'
                    : !organic && state.spawned % 7 === 6
                      ? 'droideka'
                      : state.spawned % 5 === 3
                        ? 'sniper'
                        : state.spawned % 5 === 4
                          ? 'heavy'
                          : melee
                            ? 'melee'
                            : 'gunner');
  const hp = Math.round(
    (state.modifier === 'elite' ? 1.25 : 1) *
      (boss
        ? (520 + chapter.difficulty * 90) * (chapter.survivalDuel ? 1 : 1.6)
        : 30 +
          chapter.difficulty * 4 +
          (['heavy', 'droideka', 'magnaguard', 'spider'].includes(kind) ? 35 : 0)) *
      getDifficulty(state.difficultyId).enemyHealth
  );
  state.enemies.push({
    ...position,
    id: state.spawned,
    hp,
    maxHp: hp,
    boss,
    melee: boss || ['melee', 'magnaguard'].includes(kind),
    kind,
    organic,
    repairClock: 1.8,
    repairTarget: null,
    jetpackCooldown: 2,
    cooldown: boss ? 1.1 : 1.3 + random(state),
    windup: 0,
    flash: 0,
    angle: chapter.stealth ? Math.PI / 2 : 0,
    anchorX: position.x,
    anchorY: position.y,
    phase: 1,
    guarding: false,
    guardBroken: 0,
    stun: 0,
  });
  state.spawned++;
}
export function stepArena(state, input, elapsed) {
  if (state.status !== 'active') return state;
  const difficulty = getDifficulty(state.difficultyId),
    discipline = getDiscipline(state.heroId, state.disciplineId) || {};
  const dt = clamp(elapsed, 0, 0.05),
    chapter = getMission(state.chapterId, state.routeId),
    hero = heroes.find((h) => h.id === state.heroId);
  input = bufferGroundActions(state, input, dt);
  updateInteraction(state, input);
  state.events = [];
  state.time += dt;
  stepDeployment(state, dt);
  stepLivingWorld(state, input, dt, chapter);
  state.streakClock = Math.max(0, state.streakClock - dt);
  if (!state.streakClock) state.streak = 0;
  for (const text of state.texts) {
    text.life -= dt;
    text.y -= dt * 28;
  }
  state.texts = state.texts.filter((t) => t.life > 0).slice(-30);
  if (
    state.time >=
    deploymentDeadline(
      missionDeadline(chapter, state.difficultyId),
      chapter,
      state.deadlineScale || 1
    )
  ) {
    state.status = 'lost';
    state.failureReason = 'deadline';
    state.events.push('deadline');
    return state;
  }
  for (const key of [
    'cooldown',
    'dash',
    'dashCooldown',
    'invulnerable',
    'swing',
    'push',
    'hit',
    'repairCooldown',
    'specialCooldown',
    'decoyCooldown',
    'crosscut',
    'lightning',
    'squadTime',
    'squadClock',
    'medkitCooldown',
    'riposte',
    'jammed',
    'muzzle',
  ])
    state[key] = Math.max(0, state[key] - dt);
  state.stamina = Math.min(100, state.stamina + dt * (state.block ? 5 : 20));
  state.noise = Math.max(0, state.noise - dt);
  state.force = Math.min(100, state.force + dt * (5 + (state.equipmentRegen || 0)));
  for (const turret of state.turrets) {
    turret.cooldown = Math.max(0, turret.cooldown - dt);
    turret.heat = Math.max(0, turret.heat - dt * 20);
    if (turret.heat < 30) turret.overheated = false;
  }
  let dismounted = false;
  if (state.mountedTurret !== null && input.dash && !state.turretExitHeld) {
    state.mountedTurret = null;
    state.dash = 0;
    state.crosscut = 0;
    dismounted = true;
    state.dashQueue = 0;
    input.dash = false;
    state.events.push('dismount');
  }
  state.turretExitHeld = !!input.dash;
  if (
    state.mountedTurret === null &&
    !dismounted &&
    input.interact &&
    !state.useHeld &&
    !state.saber &&
    !state.heldBarrel
  ) {
    const index = state.turrets.findIndex((t) => isInteraction(state, 'turret', t));
    if (index >= 0) {
      state.mountedTurret = index;
      state.x = state.turrets[index].x;
      state.y = state.turrets[index].y;
      state.dash = 0;
      state.crosscut = 0;
      state.events.push('mount');
    }
  }
  const mounted = state.mountedTurret !== null;
  state.interacting = !!input.interact;
  stepSignature(state, dt);
  stepHeroCombat(state, input, dt, chapter);
  state.crouching = !!input.crouch && !state.interacting && !mounted;
  if (input.map && !state.mapHeld) state.holomap = !state.holomap;
  state.mapHeld = !!input.map;
  let mx = state.interacting || mounted ? 0 : clamp(input.x || 0, -1, 1),
    my = state.interacting || mounted ? 0 : clamp(input.y || 0, -1, 1),
    magnitude = Math.hypot(mx, my);
  if (magnitude > 1) {
    mx /= magnitude;
    my /= magnitude;
  }
  state.manualAim = !!input.aim;
  const nearest = state.enemies
    .filter((e) => !e.dead)
    .sort((a, b) => distance(a, state) - distance(b, state))[0];
  if (input.aim) state.angle = Math.atan2(input.aim.y - state.y, input.aim.x - state.x);
  else if (nearest && !mounted && hero.combatStyle !== 'blaster')
    state.angle = Math.atan2(nearest.y - state.y, nearest.x - state.x);
  else if (magnitude) state.angle = Math.atan2(my, mx);
  state.block =
    !state.heavy &&
    state.stamina > 3 &&
    !mounted &&
    !state.interacting &&
    (!!input.block ||
      (state.signatureTime > 0 && ['obiwan', 'maul'].includes(state.signatureKind))) &&
    !state.saber &&
    (hero.combatStyle === 'blaster' || state.force > 3);
  state.guardTime = state.block ? state.guardTime + dt : 0;
  if (state.block) state.stamina = Math.max(0, state.stamina - dt * 12);
  if (state.block && hero.combatStyle !== 'blaster')
    state.force = Math.max(
      0,
      state.force -
        dt *
          (discipline.guardDrain || (hero.id === 'obiwan' ? 4 : 8)) *
          (state.resolve > 0 ? 0.55 : hero.id === 'anakin' ? 1 + state.aggression / 120 : 1)
    );
  if (
    !state.casualty?.carried &&
    !state.heavy &&
    state.stamina >= 15 &&
    !mounted &&
    !dismounted &&
    !state.interacting &&
    input.dash &&
    state.dashCooldown === 0
  )
    useSignature(state, { ...input, x: mx, y: my }, chapter, { move, hitEnemy, lineBlocked });
  stepTerrain(state, dt, damagePlayer, hitEnemy);
  const speed =
    (state.terrainSlow || 1) *
    (state.casualty?.carried ? 0.65 : 1) *
    (state.weatherActive && state.weather === 'rain' ? 0.9 : 1) *
    (state.interacting || mounted
      ? 0
      : state.heavy
        ? 60
        : state.crouching
          ? 85
          : state.dash > 0
            ? 620
            : state.block
              ? 120
              : 215);
  if (state.dash > 0 && !state.interacting) {
    mx = state.dashX ?? Math.cos(state.angle);
    my = state.dashY ?? Math.sin(state.angle);
  }
  const beforeMove = { x: state.x, y: state.y };
  move(state, mx * speed * dt, my * speed * dt, state.obstacles);
  state.motionSpeed = Math.hypot(state.x - beforeMove.x, state.y - beforeMove.y) / dt || 0;
  state.walkPhase =
    (state.walkPhase || 0) + Math.hypot(state.x - beforeMove.x, state.y - beforeMove.y) * 0.06;
  if (state.techniqueId === 'recall' && input.special && !state.specialHeld && state.saber)
    state.saber.phase = 'return';
  if (!state.jammed && !mounted && input.grab && !state.grabHeld) {
    if (hero.id === 'rex') {
      if (state.force >= 30 && !state.medkitCooldown && state.hp < state.maxHp) {
        const healed = Math.min(state.maxHp - state.hp, discipline.medkitHeal || 35);
        state.hp += healed;
        state.force -= 30;
        state.medkitCooldown = 12;
        state.texts.push({
          x: state.x,
          y: state.y - 30,
          text: '+' + healed,
          color: '#bdedc7',
          life: 0.9,
        });
        if (state.techniqueId === 'medic')
          for (const u of state.squad)
            if (u.hp > 0 && distance(u, state) < 180) u.hp = Math.min(u.maxHp, u.hp + 35);
        state.events.push('heal');
      }
    } else if (hero.combatStyle === 'blaster') {
      if (state.force >= 20 && !state.decoyCooldown) {
        state.force -= 20;
        state.decoyCooldown = discipline.decoyCooldown || 8;
        state.decoys.push({
          x: clamp(state.x + Math.cos(state.angle) * 130, 30, WIDTH - 30),
          y: clamp(state.y + Math.sin(state.angle) * 130, 30, HEIGHT - 30),
          hp: 65,
          maxHp: 65,
          invulnerable: 0,
          life: discipline.decoyDuration || 7,
        });
        state.events.push('decoy');
      }
    } else if (state.heldBarrel) {
      const b = state.heldBarrel;
      b.held = false;
      b.thrown = true;
      b.vx = Math.cos(state.angle) * 580;
      b.vy = Math.sin(state.angle) * 580;
      state.heldBarrel = null;
      state.events.push('force');
    } else if (state.force >= 10) {
      const b = state.barrels
        .filter((b) => !b.dead && !b.held && !b.thrown && distance(b, state) < 155)
        .sort((a, b) => distance(a, state) - distance(b, state))[0];
      if (b) {
        state.force -= 10;
        b.held = true;
        state.heldBarrel = b;
        if (chapter.stealth) state.alarm = true;
      }
    }
  }
  state.grabHeld = !!input.grab;
  stepShowcase(state, input, dt, { hurt: damagePlayer, move });
  stepField(state, input, dt, { hurt: damagePlayer });
  stepBossHazards(state, dt, damagePlayer);
  if (mounted && input.attack) {
    const turret = state.turrets[state.mountedTurret];
    if (!turret.overheated && !turret.cooldown) {
      state.muzzle = 0.08;
      turret.cooldown = 0.14;
      turret.heat = Math.min(100, turret.heat + 11);
      turret.overheated = turret.heat >= 100;
      state.stats.shots++;
      state.bullets.push({
        x: state.x + Math.cos(state.angle) * 40,
        y: state.y + Math.sin(state.angle) * 40,
        vx: Math.cos(state.angle) * 710,
        vy: Math.sin(state.angle) * 710,
        friendly: true,
        life: 1.4,
        damage: 32,
        playerShot: true,
        turret: true,
        color: '#ffd68f',
      });
      state.events.push('swing');
    }
  }
  if (state.heavy > 0) {
    state.heavy = Math.max(0, state.heavy - dt);
    if (!state.heavy) {
      state.swing = 0.3;
      state.events.push('swing');
      state.stats.heavyAttacks++;
      if (hero.combatStyle === 'blaster') {
        state.bullets.push({
          x: state.x,
          y: state.y,
          vx: Math.cos(state.angle) * 650,
          vy: Math.sin(state.angle) * 650,
          life: 1.5,
          friendly: true,
          damage: 55,
          pierce: 2,
          hitIds: [],
          playerShot: true,
          heavyShot: true,
        });
        state.stats.shots++;
      } else {
        for (const e of state.enemies)
          if (
            !e.dead &&
            !lineBlocked(state, e, state.obstacles) &&
            distance(e, state) < (state.techniqueId === 'shockwave' ? 170 : 140) &&
            (state.techniqueId === 'shockwave' ||
              Math.abs(angleDiff(Math.atan2(e.y - state.y, e.x - state.x), state.angle)) < 1.25)
          ) {
            state.stats.heavyHits = (state.stats.heavyHits || 0) + 1;
            const stagger = e.stun > 0;
            hitEnemy(state, e, hero.attack * 3 + state.level * 8, true);
            if (state.techniqueId === 'precision' && stagger)
              state.stamina = Math.min(100, state.stamina + 15);
            if (state.techniqueId === 'predator' && e.dead)
              state.hp = Math.min(state.maxHp, state.hp + 15);
          }
        for (const r of [...state.baseWalls])
          if (r.hp > 0 && distance(state, { x: r.x + r.w / 2, y: r.y + r.h / 2 }) < 150)
            damageCover(state, r.x + r.w / 2, r.y + r.h / 2, 80);
      }
      state.cooldown = 0.5;
    }
  }
  if (
    input.heavy &&
    state.heavyQueue > 0 &&
    state.cooldown < 0.08 &&
    !state.heavy &&
    !state.block &&
    !mounted &&
    !state.interacting &&
    state.stamina >= 30 &&
    !state.saber
  ) {
    state.heavyQueue = 0;
    state.stamina -= 30;
    state.heavy = 0.45;
    state.noise = 1.5;
  }
  state.heavyHeld = !!input.heavy;
  if (
    !state.heavy &&
    state.stamina >= 8 &&
    !mounted &&
    input.attack &&
    state.cooldown === 0 &&
    !state.block &&
    !state.saber
  ) {
    state.stamina -= hero.combatStyle === 'blaster' ? 2 : 8;
    state.noise = state.techniqueId === 'silencer' ? 0.5 : 1.5;
    state.muzzle = hero.combatStyle === 'blaster' ? 0.08 : 0;
    state.cooldown =
      hero.id === 'rex'
        ? state.tacticalMode === 'support'
          ? 0.23
          : discipline.attackSpeed || 0.15
        : hero.combatStyle === 'blaster'
          ? 0.22
          : hero.combatStyle === 'siphon'
            ? 0.4
            : discipline.attackSpeed ||
              chapter.attackSpeed ||
              (['ahsoka', 'ventress'].includes(hero.id) ? 0.22 : 0.32);
    if (hero.id === 'ahsoka' && state.resolve > 0) state.cooldown *= 0.75;
    if (hero.id === 'dooku' && state.stance === 'pressure') state.cooldown *= 0.75;
    state.swing = 0.22;
    state.combo = (state.combo + 1) % 3;
    state.events.push('swing');
    if (chapter.stealth && !state.alarm && state.techniqueId !== 'silencer') {
      state.alarm = true;
      state.events.push('alarm');
    }
    if (hero.combatStyle === 'siphon') {
      state.lightning = 0.24;
      for (const enemy of state.enemies)
        if (
          !enemy.dead &&
          distance(enemy, state) < 155 &&
          Math.abs(angleDiff(Math.atan2(enemy.y - state.y, enemy.x - state.x), state.angle)) < 0.55
        ) {
          const blocked = state.obstacles.some((r) => {
            for (let t = 0.1; t < 1; t += 0.1) {
              const x = state.x + (enemy.x - state.x) * t,
                y = state.y + (enemy.y - state.y) * t;
              if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return true;
            }
            return false;
          });
          if (!blocked) {
            hitEnemy(
              state,
              enemy,
              hero.attack + state.level * 4 + (discipline.lightningDamage || 0)
            );
            if (state.techniqueId === 'chain') {
              const next = state.enemies.find(
                (e) => !e.dead && e !== enemy && distance(e, enemy) < 100
              );
              if (next) {
                hitEnemy(state, next, 15, true);
                next.stun = 0.7;
              }
            }
          }
        }
    } else if (hero.combatStyle === 'blaster') {
      const hand = hero.id === 'rex' ? (state.combo % 2 ? 10 : -10) : 0;
      state.stats.shots++;
      state.bullets.push({
        x: state.x + Math.cos(state.angle) * 26 - Math.sin(state.angle) * hand,
        y: state.y + Math.sin(state.angle) * 26 + Math.cos(state.angle) * hand,
        vx: Math.cos(state.angle) * (discipline.boltSpeed || 580),
        vy: Math.sin(state.angle) * (discipline.boltSpeed || 580),
        friendly: true,
        life: 1.5,
        damage: hero.attack + state.level * 4 + (discipline.boltDamage || 0),
        playerShot: true,
        pierce: state.techniqueId === 'piercing' ? 1 : 0,
        hitIds: [],
        color: hero.color,
      });
    } else {
      for (const b of state.barrels)
        if (
          !b.dead &&
          !b.held &&
          distance(b, state) < 85 &&
          Math.abs(angleDiff(Math.atan2(b.y - state.y, b.x - state.x), state.angle)) < 1.2
        )
          explodeBarrel(state, b);
      const reach = chapter.forceOnly
          ? 175
          : hero.id === 'dooku'
            ? 125
            : hero.id === 'maul' && state.stance === 'precision'
              ? 120
              : 92,
        arc =
          hero.id === 'maul'
            ? state.stance === 'precision'
              ? 0.65
              : chapter.doubleBlade
                ? 2.5
                : 1.85
            : hero.id === 'dooku'
              ? 0.8
              : 1.4;
      for (const enemy of state.enemies)
        if (
          !enemy.dead &&
          !lineBlocked(state, enemy, state.obstacles) &&
          distance(enemy, state) < reach &&
          Math.abs(angleDiff(Math.atan2(enemy.y - state.y, enemy.x - state.x), state.angle)) < arc
        )
          hitEnemy(
            state,
            enemy,
            Math.round(
              hero.attack * (state.riposte > 0 ? discipline.riposteMultiplier || 2.8 : 1.75) +
                state.level * 5 +
                (state.combo === 0 ? (hero.id === 'ahsoka' ? 12 : discipline.thirdStrike || 0) : 0)
            )
          );
      state.riposte = 0;
    }
  }
  const specialCost = heroSpecialCost(state, discipline);
  if (
    !state.jammed &&
    !mounted &&
    input.special &&
    !(
      state.interacting &&
      ['dual-saber', 'assassin'].includes(hero.combatStyle) &&
      !chapter.forceOnly
    ) &&
    state.force >= specialCost &&
    !state.specialCooldown &&
    !state.saber
  ) {
    if (chapter.stealth && !state.alarm) {
      state.alarm = true;
      state.events.push('alarm');
    }
    state.force -= specialCost;
    state.events.push('force');
    if (hero.id === 'plo') {
      state.shelterTime = 6;
      state.shelterX = state.x;
      state.shelterY = state.y;
      state.specialCooldown = 14;
    } else if (hero.id === 'rex') {
      state.squadTime = discipline.squadDuration || 8;
      state.squadClock = 0;
      state.specialCooldown = 12;
      callSquad(state);
    } else if (hero.id === 'padme' && castPadmeGadget(state)) {
      // Selected gadget replaces the grenade; R remains her holodecoy.
    } else if (hero.combatStyle === 'blaster') {
      state.specialCooldown = 4;
      state.grenades.push({
        x: state.x,
        y: state.y,
        vx: Math.cos(state.angle) * 330,
        vy: Math.sin(state.angle) * 330,
        timer: 0.55,
      });
    } else if (hero.combatStyle === 'saber-throw' && !chapter.forceOnly) {
      state.saber = {
        x: state.x,
        y: state.y,
        angle: state.angle,
        phase: 'out',
        travel: 0,
        life: 3,
        hit: [],
      };
      state.specialCooldown = 0.5;
    } else if (['dual-saber', 'assassin'].includes(hero.combatStyle) && !chapter.forceOnly) {
      if (!state.interacting) {
        if (hero.id === 'ahsoka') {
          state.dashX = Math.cos(state.angle);
          state.dashY = Math.sin(state.angle);
          state.dash = 0.32;
          state.invulnerable = 0.4;
        }
        state.crosscut = 0.4;
      }
      state.crosscutHits = [];
      state.specialCooldown = 2;
    } else if (hero.id === 'dooku') {
      state.lightning = 0.5;
      state.specialCooldown = 3;
      for (const enemy of state.enemies)
        if (
          !enemy.dead &&
          distance(enemy, state) < (discipline.lightningReach || 230) &&
          Math.abs(angleDiff(Math.atan2(enemy.y - state.y, enemy.x - state.x), state.angle)) <
            0.6 &&
          !lineBlocked(state, enemy, state.obstacles)
        ) {
          hitEnemy(state, enemy, hero.specialDamage * 2 + state.level * 8, true);
          if (state.techniqueId === 'chain') {
            const second = state.enemies.find(
              (e) => !e.dead && e !== enemy && distance(e, enemy) < 100
            );
            if (second) {
              hitEnemy(state, second, 20, true);
              second.stun = 0.8;
            }
          }
          enemy.stun = discipline.lightningStun || 1.3;
        }
    } else {
      state.push = 0.45;
      let victims = 0;
      for (const enemy of state.enemies)
        if (
          !enemy.dead &&
          distance(enemy, state) < (discipline.siphonRadius || 230) &&
          (hero.combatStyle !== 'power' ||
            Math.abs(angleDiff(Math.atan2(enemy.y - state.y, enemy.x - state.x), state.angle)) <
              (discipline.pushArc || 1.1))
        ) {
          hitEnemy(
            state,
            enemy,
            (hero.specialDamage * 2 + state.level * 8) * (chapter.forceScale || 1),
            true
          );
          victims++;
          const a = Math.atan2(enemy.y - state.y, enemy.x - state.x);
          move(
            enemy,
            Math.cos(a) * (discipline.pushDistance || 100),
            Math.sin(a) * (discipline.pushDistance || 100),
            state.obstacles
          );
        }
      if (hero.combatStyle === 'siphon' && victims) {
        const healed = Math.min(state.maxHp - state.hp, discipline.siphonHeal || hero.heal || 25);
        state.hp += healed;
        if (healed)
          state.texts.push({
            x: state.x,
            y: state.y - 30,
            text: '+' + healed,
            color: '#bdedc7',
            life: 0.9,
          });
      }
      state.bullets = state.bullets.filter((b) => distance(b, state) > 230);
    }
  }
  if (state.veteranSupport && !state.supportCalled) {
    callSquad(state, state.supportNames);
    state.supportCalled = true;
  }
  state.squadDamage =
    (discipline.squadDamage || 18) *
    (state.heroId === 'rex' && state.tacticalMode === 'support' ? 1.3 : 1);
  updateSquad(state, input, dt, { move, lineBlocked });
  if (state.saber) {
    const saber = state.saber;
    saber.life -= dt;
    if (saber.phase === 'return') saber.angle = Math.atan2(state.y - saber.y, state.x - saber.x);
    saber.x += Math.cos(saber.angle) * dt * 510;
    saber.y += Math.sin(saber.angle) * dt * 510;
    saber.travel += dt * 510;
    for (const enemy of state.enemies) {
      const id = enemy.id + ':' + saber.phase;
      if (!enemy.dead && !saber.hit.includes(id) && distance(saber, enemy) < 38) {
        hitEnemy(
          state,
          enemy,
          ((discipline.throwDamage || 52) + state.level * 7) * (chapter.forceScale || 1),
          true
        );
        saber.hit.push(id);
      }
    }
    if (
      saber.phase === 'out' &&
      (saber.travel > (discipline.throwRange || 310) ||
        blocked(saber.x, saber.y, 8, state.obstacles) ||
        saber.x < 20 ||
        saber.x > WIDTH - 20 ||
        saber.y < 20 ||
        saber.y > HEIGHT - 20)
    )
      saber.phase = 'return';
    if ((saber.phase === 'return' && distance(saber, state) < 25) || saber.life <= 0) {
      state.saber = null;
      state.events.push('saber-caught');
    }
  }
  if (state.crosscut > 0)
    for (const enemy of state.enemies)
      if (!enemy.dead && !state.crosscutHits.includes(enemy.id) && distance(enemy, state) < 75) {
        hitEnemy(state, enemy, (discipline.crosscutDamage || 55) + state.level * 5, true);
        state.crosscutHits.push(enemy.id);
        if (
          hero.id === 'ventress' &&
          (state.focusTarget === null || state.focusTarget === enemy.id)
        ) {
          const heal = Math.min(state.maxHp - state.hp, discipline.dashHeal || 8);
          state.hp += heal;
          if (heal)
            state.texts.push({
              x: state.x,
              y: state.y - 27,
              text: '+' + heal,
              color: '#bdedc7',
              life: 0.8,
            });
        }
      }
  for (const grenade of state.grenades) {
    grenade.x += grenade.vx * dt;
    grenade.y += grenade.vy * dt;
    grenade.timer -= dt;
    if (blocked(grenade.x, grenade.y, 7, state.obstacles)) {
      grenade.vx = 0;
      grenade.vy = 0;
    }
    if (grenade.timer <= 0 && !grenade.dead) {
      grenade.dead = true;
      sparks(state, grenade.x, grenade.y, '#b9dcff', 25);
      for (const enemy of state.enemies)
        if (!enemy.dead && distance(enemy, grenade) < 120) {
          hitEnemy(state, enemy, 35, true);
          enemy.stun = 2.5;
        }
    }
  }
  state.grenades = state.grenades.filter((g) => !g.dead);
  for (const decoy of state.decoys) {
    decoy.life -= dt;
    decoy.invulnerable = Math.max(0, decoy.invulnerable - dt);
  }
  state.decoys = state.decoys.filter((d) => d.life > 0 && d.hp > 0);
  state.specialHeld = !!input.special;
  state.spawnClock -= dt;
  const alive = state.enemies.filter((e) => !e.dead).length;
  const limit =
    chapter.stealth && !state.alarm
      ? 2
      : ['holdout', 'control', 'escort'].includes(chapter.mode)
        ? Infinity
        : chapter.count;
  if (
    state.spawned < limit &&
    alive <
      (chapter.mode === 'duel'
        ? 1
        : difficulty.id === 'nightmare'
          ? 6
          : difficulty.id === 'story'
            ? 3
            : 4) &&
    state.spawnClock <= 0
  ) {
    spawnEnemy(state, chapter);
    state.spawnClock =
      chapter.mode === 'duel' ? 9999 : 1.7 * difficulty.pressure * (state.reinforcementScale || 1);
  }
  stepEnemies(state, chapter, dt, { damagePlayer, hurtAlly, sparks, random });
  const separate = state.enemies.filter((e) => !e.dead && !e.boss);
  for (let i = 0; i < separate.length; i++)
    for (let j = i + 1; j < separate.length; j++) {
      const a = separate[i],
        b = separate[j],
        d = distance(a, b);
      if (d < 29) {
        const angle = d ? Math.atan2(a.y - b.y, a.x - b.x) : i * 2.4;
        move(a, Math.cos(angle) * dt * 40, Math.sin(angle) * dt * 40, state.obstacles, 15);
        move(b, -Math.cos(angle) * dt * 40, -Math.sin(angle) * dt * 40, state.obstacles, 15);
      }
    }
  for (const bullet of state.bullets) {
    if (bullet.bossSaber) {
      bullet.age += dt;
      if (bullet.age > 0.7 && !bullet.friendly) {
        const owner = state.enemies.find((e) => e.id === bullet.owner);
        if (owner) {
          const a = Math.atan2(owner.y - bullet.y, owner.x - bullet.x);
          bullet.vx = Math.cos(a) * 410;
          bullet.vy = Math.sin(a) * 410;
          if (distance(owner, bullet) < 25) bullet.life = 0;
        }
      }
    }
    const previousPosition = { x: bullet.x, y: bullet.y };
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
    const collision = segmentHit(previousPosition, bullet, state.obstacles, 3);
    if (collision) {
      damageCover(state, collision.x, collision.y, bullet.damage || 12);
      if (bullet.bossSaber) {
        const owner = state.enemies.find((e) => e.id === bullet.owner);
        if (owner) {
          owner.stun = 1.8;
          owner.exposed = 2;
          owner.guardBroken = 2;
        }
      }
      bullet.life = 0;
    }
    if (bullet.life <= 0) continue;
    if (bullet.friendly)
      for (const camera of state.cameras)
        if (camera.active && distance(bullet, camera) < 15) {
          camera.hp -= bullet.damage || 20;
          bullet.life = 0;
          state.events.push('enemy-hit');
        }
    if (
      !bullet.friendly &&
      chapter.shieldZone &&
      distance(bullet, { x: 450, y: 420 }) < 85 &&
      state.force > 2
    ) {
      state.force -= 2;
      bullet.life = 0;
      sparks(state, bullet.x, bullet.y, '#a5dfff', 3);
      continue;
    }
    if (!bullet.friendly && segmentDistance(state, previousPosition, bullet) < 21) {
      const healthBefore = state.hp;
      const parry = damagePlayer(
        state,
        bullet.damage || 10 + chapter.difficulty,
        Math.atan2(-bullet.vy, -bullet.vx)
      );
      if (bullet.ion && state.hp < healthBefore) {
        state.force = Math.max(0, state.force - 25);
        state.jammed = 1.6;
        state.events.push('ion-hit');
      }
      if (parry && state.manualAim) {
        const a = state.angle;
        state.deflections++;
        bullet.vx = Math.cos(a) * 420;
        bullet.vy = Math.sin(a) * 420;
        bullet.friendly = true;
        bullet.x = state.x + Math.cos(a) * 28;
        bullet.y = state.y + Math.sin(a) * 28;
      } else bullet.life = 0;
    }
    if (!bullet.friendly && bullet.life > 0)
      for (const ally of [
        ...state.decoys,
        ...state.squad,
        ...state.allies,
        ...(state.beacon ? [state.beacon] : []),
      ])
        if (
          ally.hp > 0 &&
          !ally.safe &&
          segmentDistance(ally, previousPosition, bullet) < (ally === state.beacon ? 28 : 18)
        ) {
          hurtAlly(state, ally, bullet.damage || 12);
          bullet.life = 0;
          break;
        }
    if (bullet.friendly && bullet.life > 0)
      for (const barrel of state.barrels)
        if (!barrel.dead && !barrel.held && distance(bullet, barrel) < 20) {
          explodeBarrel(state, barrel);
          bullet.life = 0;
          break;
        }
    if (bullet.friendly && bullet.life > 0)
      for (const enemy of state.enemies)
        if (
          !enemy.dead &&
          !(bullet.hitIds || []).includes(enemy.id) &&
          segmentDistance(enemy, previousPosition, bullet) < 22
        ) {
          if (bullet.playerShot) state.stats.hits++;
          if (bullet.heavyShot) state.stats.heavyHits = (state.stats.heavyHits || 0) + 1;
          hitEnemy(
            state,
            enemy,
            bullet.damage || discipline.reflectionDamage || (hero.id === 'anakin' ? 55 : 40)
          );
          if (bullet.ion) {
            enemy.stun = 1.3;
            enemy.guardBroken = 1.3;
          }
          if (bullet.turret && enemy.dead) state.turretKills++;
          if (bullet.pierce > 0) {
            bullet.pierce--;
            bullet.hitIds ??= [];
            bullet.hitIds.push(enemy.id);
          } else bullet.life = 0;
          break;
        }
  }
  state.bullets = state.bullets.filter((b) => b.life > 0);
  for (const b of state.barrels) {
    if (b.dead) continue;
    if (b.held) {
      b.x = state.x + Math.cos(state.angle) * 38;
      b.y = state.y + Math.sin(state.angle) * 38;
    } else if (b.thrown) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (
        b.x < 20 ||
        b.x > WIDTH - 20 ||
        b.y < 20 ||
        b.y > HEIGHT - 20 ||
        blocked(b.x, b.y, 14, state.obstacles) ||
        state.enemies.some((e) => !e.dead && distance(e, b) < 30)
      )
        explodeBarrel(state, b);
    }
  }
  for (const relay of state.relays) {
    if (chapter.mode === 'control') {
      relay.contested = state.enemies.some((enemy) => !enemy.dead && distance(enemy, relay) < 90);
      if (relay.progress < 1) {
        if (input.interact && isInteraction(state, 'relay', relay) && !relay.contested)
          relay.progress = Math.min(1, relay.progress + dt / 2.4);
        else relay.progress = Math.max(0, relay.progress - dt * 0.1);
      } else {
        relay.fireClock -= dt;
        const target = state.enemies
          .filter((e) => !e.dead && distance(e, relay) < 350)
          .sort((a, b) => distance(a, relay) - distance(b, relay))[0];
        if (target && relay.fireClock <= 0) {
          const a = Math.atan2(target.y - relay.y, target.x - relay.x);
          state.bullets.push({
            x: relay.x,
            y: relay.y,
            vx: Math.cos(a) * 460,
            vy: Math.sin(a) * 460,
            friendly: true,
            damage: 28,
            life: 1.2,
          });
          relay.fireClock = 1.1;
        }
      }
    } else if (relay.progress < 1 && input.interact && isInteraction(state, 'relay', relay))
      relay.progress = Math.min(1, relay.progress + dt / 1.2);
  }
  if (state.courier) {
    const c = state.courier;
    c.slow = Math.max(0, c.slow - dt);
    if (state.events.includes('force') && distance(c, state) < 230) c.slow = 2.5;
    const path = [
        { x: 790, y: 100 },
        { x: 790, y: 450 },
        { x: 110, y: 450 },
        { x: 110, y: 100 },
      ],
      point = path[c.waypoint];
    const a = Math.atan2(point.y - c.y, point.x - c.x),
      speed = c.slow > 0 ? 55 : 165;
    c.heading = a;
    move(c, Math.cos(a) * speed * dt, Math.sin(a) * speed * dt, state.obstacles, 12);
    if (distance(c, point) < 20) c.waypoint = (c.waypoint + 1) % path.length;
    if (input.interact && !state.useHeld && isInteraction(state, 'courier', c)) c.captured = true;
  }
  if (state.console) {
    const terminal = state.console;
    terminal.feedback = Math.max(0, terminal.feedback - dt);
    if (
      input.interact &&
      !state.useHeld &&
      terminal.segments < 3 &&
      isInteraction(state, 'console', terminal)
    ) {
      const marker = (state.time * 0.45) % 1,
        center = [0.5, 0.25, 0.75][terminal.segments],
        window = difficulty.decryptWindow;
      if (Math.abs(marker - center) < window) {
        terminal.segments++;
        terminal.accepted = true;
        state.events.push('decode');
      } else {
        terminal.misses++;
        terminal.accepted = false;
        state.alarm = true;
        state.time += difficulty.decryptPenalty;
        state.events.push('alarm');
      }
      terminal.feedback = 1;
    }
  }
  if (chapter.mode === 'escort') {
    if (input.interact && !state.useHeld && isInteraction(state, 'escort'))
      state.follow = !state.follow;
    const waypoints = chapter.escortWaypoints || [
      { x: 110, y: 300 },
      { x: 450, y: 300 },
      { x: 790, y: 300 },
      { x: 790, y: 75 },
    ];
    for (const ally of state.allies) {
      ally.invulnerable = Math.max(0, ally.invulnerable - dt);
      if (ally.hp <= 0 || ally.safe) continue;
      const finalBoarding =
        state.setpiece?.type === 'evac' && ally.waypoint >= waypoints.length - 1;
      const waypoint = finalBoarding ? state.setpiece.shuttle : waypoints[ally.waypoint];
      if (
        state.follow &&
        distance(ally, state) < (state.difficultyId === 'story' ? 285 : 250) &&
        waypoint
      ) {
        const a = Math.atan2(waypoint.y - ally.y, waypoint.x - ally.x);
        navigate(ally, waypoint, state, dt, state.difficultyId === 'story' ? 90 : 80, move, 12);
        if (distance(ally, waypoint) < 25 && (!finalBoarding || state.setpiece.shuttle.open))
          ally.waypoint++;
      }
      if (ally.waypoint >= waypoints.length) ally.safe = true;
    }
  }
  state.useHeld = !!input.interact;
  for (const bomb of state.enemyBombs) {
    bomb.timer -= dt;
    if (bomb.timer <= 0 && !bomb.exploded) {
      bomb.exploded = true;
      sparks(state, bomb.x, bomb.y, '#f4a57c', 20);
      if (distance(bomb, state) < bomb.radius) damagePlayer(state, 30, 0, true);
      for (const ally of [...state.allies, ...state.squad])
        if (ally.hp > 0 && !ally.safe && distance(ally, bomb) < bomb.radius)
          hurtAlly(state, ally, 20);
    }
  }
  state.enemyBombs = state.enemyBombs.filter((b) => b.timer > -0.25);
  if (state.beacon) {
    state.beacon.invulnerable = Math.max(0, state.beacon.invulnerable - dt);
    if (
      !mounted &&
      input.interact &&
      isInteraction(state, 'beacon', state.beacon) &&
      state.force >= 25 &&
      !state.repairCooldown &&
      state.beacon.hp > 0 &&
      state.beacon.hp < state.beacon.maxHp
    ) {
      state.force -= 25;
      state.beacon.hp = Math.min(state.beacon.maxHp, state.beacon.hp + 35);
      state.repairCooldown = 4;
      state.events.push('heal');
    }
  }
  if (chapter.hazard === 'security-sweep') {
    const phase = state.time % 9;
    state.sweepActive = phase > 2 && phase < 6;
    state.sweepX = 80 + (Math.max(0, phase - 2) / 4) * 740;
    if (state.sweepActive && Math.abs(state.x - state.sweepX) < 20)
      damagePlayer(state, 20, 0, true);
  }
  if (chapter.hazard === 'artillery') {
    const silenced = chapter.mode === 'sabotage' && state.relays.every((r) => r.progress >= 1);
    state.artilleryClock -= dt;
    if (!silenced && state.artilleryClock <= 0) {
      state.strikes.push({
        x: clamp(state.x + (random(state) - 0.5) * 100, 70, WIDTH - 70),
        y: clamp(state.y + (random(state) - 0.5) * 100, 70, HEIGHT - 70),
        timer: 1.5,
        radius: 70,
      });
      state.artilleryClock = 3.0;
      state.events.push('artillery-warning');
    }
    for (const strike of state.strikes) {
      strike.timer -= dt;
      if (strike.timer <= 0 && !strike.exploded) {
        strike.exploded = true;
        sparks(state, strike.x, strike.y, '#ffc28a', 25);
        if (distance(strike, state) < strike.radius) damagePlayer(state, 34, 0, true);
      }
    }
    state.strikes = state.strikes.filter((strike) => strike.timer > -0.3);
  }
  if (chapter.hazard === 'breach') {
    const sealed = chapter.breachSealable && state.relays.some((r) => r.progress >= 1);
    state.breachActive = !sealed && state.time % 10 >= 5;
    if (state.breachActive && !input.interact) {
      move(state, dt * 125, 0, state.obstacles);
      if (state.x > WIDTH - 45) damagePlayer(state, 18, 0, true);
    }
  }
  if (chapter.shieldZone && distance(state, { x: 450, y: 420 }) < 85)
    state.force = Math.min(100, state.force + dt * 12);
  for (const pickup of state.pickups)
    if (distance(pickup, state) < 30) {
      state.hp = Math.min(state.maxHp, state.hp + (state.modifier === 'scarcity' ? 15 : 30));
      state.force = Math.min(100, state.force + (discipline.pickupEnergy || 20));
      pickup.used = true;
      state.events.push('heal');
    }
  state.pickups = state.pickups.filter((p) => !p.used);
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0).slice(-150);
  state.enemies = state.enemies.filter((e) => !e.dead);
  if (
    state.status === 'active' &&
    ((state.beacon && state.beacon.hp <= 0) ||
      (chapter.mode === 'escort' && state.allies.filter((a) => a.hp > 0).length < 2))
  ) {
    state.status = 'lost';
    state.failureReason = 'objective';
  }
  if (state.status === 'active') {
    if (chapter.mode === 'control' && state.relays.every((r) => r.progress >= 1))
      state.status = 'won';
    if (chapter.mode === 'pursuit' && state.courier.captured) state.status = 'won';
    if (
      chapter.mode === 'decrypt' &&
      state.console.segments >= 3 &&
      distance(state, state.extraction) < 45
    )
      state.status = 'won';
    if (chapter.mode === 'escort' && state.allies.filter((a) => a.safe).length >= 2)
      state.status = 'won';
    if (chapter.survivalDuel && state.time >= 45) state.status = 'won';
    if (
      !chapter.survivalDuel &&
      (chapter.mode === 'assault' || chapter.mode === 'duel') &&
      state.kills >= chapter.count
    )
      state.status = 'won';
    if (chapter.mode === 'holdout' && state.time >= 45) state.status = 'won';
    if (
      chapter.mode === 'sabotage' &&
      state.relays.every((r) => r.progress >= 1) &&
      distance(state, state.extraction) < 45
    )
      state.status = 'won';
  }
  return state;
}
export function objectiveText(state) {
  if (state.trainingHint) return state.trainingHint;
  const chapter = getMission(state.chapterId, state.routeId);
  if (state.setpiece?.type === 'evac')
    return `${showcaseStatus(state)} · Workers boarded ${state.allies.filter((a) => a.safe).length}/2`;
  if (state.setpiece?.ordered)
    return `${showcaseStatus(state)} · Controls ${state.relays.filter((r) => r.progress >= 1).length}/3 · ${state.relays.every((r) => r.progress >= 1) ? 'REACH EXTRACTION' : 'IN ORDER'}`;
  if (chapter.mode === 'control')
    return `Nodes captured: ${state.relays.filter((r) => r.progress >= 1).length}/${state.relays.length} · Clear nearby enemies, then hold USE`;
  if (chapter.mode === 'pursuit')
    return `Catch the courier · ${Math.round(distance(state, state.courier))} units away · Tap USE within 55`;
  if (chapter.mode === 'decrypt')
    return state.console.segments >= 3
      ? 'Records decoded. Reach the extraction marker.'
      : `Decryption ${state.console.segments}/3 · At the console, TAP USE when the marker is in the blue window`;
  if (chapter.mode === 'escort')
    return `Civilians safe: ${state.allies.filter((a) => a.safe).length}/2 required · ${state.follow ? 'FOLLOWING — stay close' : 'WAITING — tap USE nearby'} `;
  if (chapter.protectObjective)
    return `Protect the beacon · ${Math.max(0, Math.ceil(45 - state.time))}s · Integrity ${state.beacon.hp}/${state.beacon.maxHp} · Hold USE nearby to repair`;
  if (chapter.survivalDuel)
    return `Survive the duel · ${Math.max(0, Math.ceil(45 - state.time))}s remaining · ${chapter.survivalName || 'Ahsoka'} survives this encounter`;
  if (chapter.mode === 'holdout')
    return `Hold the line · ${Math.max(0, Math.ceil(45 - state.time))}s until extraction`;
  if (chapter.mode === 'sabotage') {
    const done = state.relays.filter((r) => r.progress >= 1).length;
    return done === state.relays.length
      ? 'Relays down. Reach the green extraction marker!'
      : `Relays disabled: ${done}/${state.relays.length} · Stand nearby and hold F / USE`;
  }
  if (chapter.mode === 'duel') return `Duel · ${chapter.enemy}`;
  return `Hostiles neutralized: ${state.kills}/${chapter.count}`;
}
