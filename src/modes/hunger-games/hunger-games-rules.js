import {
  aidDecision,
  battleReport,
  bond,
  decisionReason,
  personality,
  rememberFight,
  trust,
} from './arena-stories.js';
import { phase, seekSafety } from './arena-survival.js';
import { beaconOrder, beaconRewards, beaconMove, beaconSuggestion } from './arena-beacons.js';
import {
  eras,
  ratings,
  recordAlliances,
  distanceBetween,
  hungerGamesSectionForPosition,
  sectionOf,
  safeRoute,
  localStep,
  danger,
  supplyNames,
} from './arena-tactics.js';
export { hungerGamesSectionForPosition };
const MAX_TRIBUTES = 24;
export const HUNGER_GAMES_MAP_SEGMENTS = 9;

const SITH_IDS = new Set([
  'bane',
  'dooku',
  'malgus',
  'maul',
  'marr',
  'nihilus',
  'plagueis',
  'revan',
  'savage',
  'sidious',
  'traya',
  'vader',
  'zannah',
]);
const BAD_GUY_IDS = new Set([
  'aurra',
  'bossk',
  'cadbane',
  'crosshair',
  'dooku',
  'durge',
  'grievous',
  'hk47',
  'hondo',
  'krell',
  'maul',
  'poggle',
  'savage',
  'sidious',
  'tambor',
  'talzin',
  'trench',
  'vader',
  'ventress',
  'vizsla',
  ...SITH_IDS,
]);
const CLONE_IDS = new Set([
  'commandos',
  'cody',
  'crosshair',
  'echo',
  'fives',
  'hunter',
  'rex',
  'tech',
  'wolffe',
  'wrecker',
]);
const SPECIAL_CAPABILITIES = {
  stealth: new Set(['aurra', 'cadbane', 'durge', 'hk47', 'sidious', 'traya', 'zannah']),
  forceLightning: new Set(['dooku', 'malgus', 'plagueis', 'savage', 'sidious', 'talzin']),
  forceChoke: new Set(['dooku', 'malgus', 'savage', 'sidious', 'vader']),
  revive: new Set(['talzin']),
  heal: new Set(['barriss', 'plo', 'shaakti']),
};
const randomIndex = (length, random) =>
  Math.min(length - 1, Math.max(0, Math.floor((Number(random()) || 0) * length)));

export function hungerGamesCapabilities(hero) {
  if (!hero) return [];
  const capabilities = [];
  if (hero.force) capabilities.push('forcePush', 'forceSpeed');
  for (const [capability, ids] of Object.entries(SPECIAL_CAPABILITIES)) {
    if (ids.has(hero.id)) capabilities.push(capability);
  }
  return capabilities;
}

function damageTributeForEnvironment(tribute, ratio, status, lethal = false) {
  const resistance = Math.max(0.5, Math.min(1.45, 100 / tribute.power));
  const damage = Math.min(
    Math.max(0, tribute.hp - (lethal ? 0 : 1)),
    Math.max(1, Math.round(tribute.maxHp * ratio * resistance))
  );
  tribute.hp -= damage;
  tribute.damageTaken += damage;
  tribute.injured = true;
  tribute.alive = tribute.hp > 0;
  tribute.status = tribute.alive ? status : 'Eliminated · ' + status;
  return damage;
}

function resolveExposure(event, affected, ratio, status, ticking = false) {
  const conditions = [],
    flee = [];
  for (const section of [...event.sections]) {
    const group = affected.filter((t) => sectionOf(t) === section);
    const defender = group
      .filter((t) => effectivePower(t) >= 115)
      .sort((a, b) => effectivePower(b) - effectivePower(a))[0];
    if (defender && ['beasts', 'raiders'].includes(event.kind)) {
      const damage = defender.shield
        ? 0
        : damageTributeForEnvironment(defender, 0.05, 'Defended the section');
      defender.shield = false;
      conditions.push(
        defender.displayName +
          (event.kind === 'beasts' ? ' kills the wild pack' : ' drives off the raiders') +
          ' in section ' +
          section +
          ' and takes ' +
          damage +
          ' damage'
      );
      event.sections = event.sections.filter((n) => n !== section);
      continue;
    }
    if (event.kind === 'beasts' && group.length) {
      event.packHealth ||= {};
      const hp =
        (event.packHealth[section] ?? 100) -
        group.reduce((sum, t) => sum + Math.round(effectivePower(t) * 0.33), 0);
      event.packHealth[section] = Math.max(0, hp);
      if (hp <= 0) {
        conditions.push(group.map((t) => t.displayName).join(' and ') + ' defeat the pack.');
        event.sections = event.sections.filter((n) => n !== section);
        continue;
      }
      conditions.push('Pack in section ' + section + ' · ' + hp + ' HP');
    }
    for (const t of group) {
      if (t.shield) {
        t.shield = false;
        conditions.push(t.displayName + ' blocks the hit with a relay shield');
        flee.push(t.slot);
        continue;
      }
      const damage = damageTributeForEnvironment(
        t,
        ratio,
        status,
        event.kind === 'acid' || event.kind === 'beasts' || ticking
      );
      conditions.push(
        t.displayName +
          ' takes ' +
          damage +
          ' damage (' +
          t.hp +
          '/' +
          t.maxHp +
          ' HP)' +
          (t.alive ? '' : ' and is eliminated')
      );
      if (t.alive) flee.push(t.slot);
    }
  }
  return { conditions, flee };
}

export function triggerHungerGamesEnvironment(state, { kind, sections, source = '' }) {
  const definitions = {
    acid: { label: 'Acid rain', ratio: 0.32, duration: 3, status: 'Fleeing acid rain' },
    beasts: { label: 'Wild pack', ratio: 0.24, duration: 4, status: 'Hunted by wild animals' },
    gas: { label: 'Poison gas', ratio: 0.14, duration: 3, status: 'Evacuating poison gas' },
    meteor: {
      label: 'Meteor impact',
      ratio: 0.3,
      duration: 0,
      status: 'Caught in a meteor impact',
    },
    raiders: { label: 'Tusken raiders', ratio: 0.18, duration: 2, status: 'Under Tusken raid' },
    fire: { label: 'Arena fire', ratio: 0.2, duration: 3, status: 'Evacuating arena fire' },
  };
  const definition = definitions[kind];
  if (!definition) throw new Error('Choose a supported arena environment event.');
  const targets = [...new Set(sections.map(Number))].filter(
    (section) => Number.isInteger(section) && section >= 1 && section <= HUNGER_GAMES_MAP_SEGMENTS
  );
  if (!targets.length) throw new Error('Select at least one arena section.');
  state.environmentEvents ||= [];
  state.round++;
  const expiresAtRound = state.round + definition.duration - 1;
  const environmentEvent = {
    id: `${state.round}-${kind}-${targets.join('-')}`,
    kind,
    sections: targets,
    startedAtRound: state.round,
    expiresAtRound,
    label: definition.label,
  };
  if (kind === 'meteor') {
    state.environmentEvents.push({
      ...environmentEvent,
      id: `${environmentEvent.id}-fire`,
      kind: 'fire',
      expiresAtRound: state.round + 1,
      label: 'Meteor fire',
    });
  } else {
    state.environmentEvents.push(environmentEvent);
  }
  const affected = state.tributes.filter(
    (tribute) =>
      tribute.alive && targets.includes(hungerGamesSectionForPosition(tribute.x, tribute.z))
  );
  const { conditions, flee } = resolveExposure(
    environmentEvent,
    affected,
    definition.ratio,
    definition.status
  );
  state.environmentEvents = state.environmentEvents.filter((e) => e.sections.length);
  settleHungerGames(state);
  const event = addEvent(state, {
    kind: 'environment',
    participants: affected.map((tribute) => tribute.slot),
    text: source || `${definition.label} affects sections ${targets.join(', ')}.`,
    details: conditions.length ? conditions.join('; ') : 'No tributes were in the affected area.',
  });
  return { event, flee, affectedSlots: affected.map((tribute) => tribute.slot) };
}

export function applyHungerGamesEnvironmentTick(state) {
  const currentRound = state.round;
  const active = (state.environmentEvents || []).filter(
    (event) => event.expiresAtRound >= currentRound
  );
  state.environmentEvents = active;
  const effects = [];
  for (const event of active) {
    if (event.startedAtRound === currentRound) continue;
    if (event.kind === 'beasts' && !event.pursued) {
      for (const section of [...event.sections]) {
        if (state.tributes.some((t) => t.alive && sectionOf(t) === section)) continue;
        const neighbor = state.tributes
          .filter(
            (t) =>
              t.alive &&
              !event.sections.includes(sectionOf(t)) &&
              Math.abs(((sectionOf(t) - 1) % 3) - ((section - 1) % 3)) +
                Math.abs(Math.floor((sectionOf(t) - 1) / 3) - Math.floor((section - 1) / 3)) ===
                1
          )
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (!neighbor) continue;
        const next = sectionOf(neighbor);
        event.sections[event.sections.indexOf(section)] = next;
        event.packHealth ||= {};
        event.packHealth[next] = event.packHealth[section] ?? 100;
        event.pursued = true;
        break;
      }
    }
    const affected = state.tributes.filter(
      (tribute) =>
        tribute.alive &&
        event.sections.includes(hungerGamesSectionForPosition(tribute.x, tribute.z))
    );
    if (!affected.length) continue;
    const { conditions, flee } = resolveExposure(
      event,
      affected,
      event.kind === 'acid' ? 0.28 : event.kind === 'gas' ? 0.14 : 0.18,
      event.label + ' · flee the area',
      true
    );
    effects.push({ event, affectedSlots: flee, details: conditions.join('; ') });
  }
  state.environmentEvents = active.filter((e) => e.sections.length);
  settleHungerGames(state);
  return effects;
}

function powerRating(hero) {
  const weapon = String(hero.weapon || hero.style || hero.combatStyle || '').toLowerCase();
  const hasSaber = hero.force || /saber|lightsaber|ataru|blade/.test(weapon);
  const rangedWeapon = /rifle|sniper|blaster|bowcaster|pistol/.test(weapon);
  return (
    30 +
    Math.min(180, Number(hero.health) || 100) * 0.08 +
    Math.sqrt(Math.min(140, Number(hero.damage) || 30)) * 2.1 +
    Math.min(9, Number(hero.speed) || 5) * 1.5 +
    Math.min(60, Number(hero.cost) || 35) * 0.1 +
    (hero.force ? 18 : 0) +
    (hasSaber ? 10 : 0) +
    (hero.melee ? 6 : 0) +
    (rangedWeapon ? 4 : 0) +
    (hero.jetpack ? 3 : 0)
  );
}

const cloneFactions = new Set([
  'commandos',
  'crosshair',
  'cody',
  'echo',
  'fives',
  'hunter',
  'rex',
  'tech',
  'wolffe',
  'wrecker',
]);

function allianceGroup(hero) {
  if (hero.faction) return hero.faction.toLowerCase();
  if (cloneFactions.has(hero.id)) return 'clone troopers';
  if (SITH_IDS.has(hero.id)) return 'sith';
  if (hero.force) return hero.side === 'dark' ? 'dark side' : 'jedi';
  return hero.side === 'dark' ? 'dark side' : 'independent';
}

export function hungerGamesCategoryMatches(hero, category = 'all') {
  const profile = hero || {};
  const weapon =
    `${profile.weapon || ''} ${profile.style || ''} ${profile.combatStyle || ''}`.toLowerCase();
  const isLightsaberUser =
    /saber|lightsaber|blade/.test(weapon) ||
    (!!profile.force && !/lightning|magick|magic|sorcery|ichor/.test(profile.weapon || ''));
  const isRanged = /blaster|rifle|pistol|sniper|bowcaster|bow|ranged|gun|carbine|westar/.test(
    weapon
  );
  if (category === 'sith') return SITH_IDS.has(profile.id);
  if (category === 'darkside')
    return !!profile.force && BAD_GUY_IDS.has(profile.id) && !SITH_IDS.has(profile.id);
  if (category === 'jedi')
    return !!profile.force && !BAD_GUY_IDS.has(profile.id) && !SITH_IDS.has(profile.id);
  if (category === 'clones') return CLONE_IDS.has(profile.id);
  if (category === 'bad') return profile.side === 'dark' || BAD_GUY_IDS.has(profile.id);
  if (category === 'good') return profile.side !== 'dark' && !BAD_GUY_IDS.has(profile.id);
  if (category === 'lightsabers') return isLightsaberUser;
  if (category === 'blasters') return isRanged;
  return true;
}

export function settleHungerGames(state) {
  for (const t of state.tributes) {
    if (t.alive) delete t.fallenAt;
    else t.fallenAt ??= state.round;
  }
  recordAlliances(state);
  const living = state.tributes.filter((tribute) => tribute.alive);
  if (living.length <= 3) for (const t of living) t.finalThree = true;
  if (living.length <= 1) {
    state.finished = true;
    state.winner = living[0] || null;
    if (state.winner) state.winner.status = 'Arena victor';
  }
  return state;
}

function addEvent(state, event) {
  const record = { id: state.events.length + 1, ...event };
  state.events.push(record);
  return record;
}

export function spinHungerGamesCharacter(
  roster,
  selectedIds,
  duplicates = true,
  random = Math.random
) {
  const pool = roster.filter((hero) => hero?.id && hero.name);
  const available = duplicates ? pool : pool.filter((hero) => !selectedIds.includes(hero.id));
  if (!available.length) return null;
  return available[randomIndex(available.length, random)];
}

export function createHungerGames(
  roster,
  { count = 12, duplicates = true, random = Math.random, picks = [], eraChoices = [] } = {}
) {
  const pool = roster.filter((hero) => hero && typeof hero.id === 'string' && hero.name);
  if (!pool.length) throw new Error('The Hunger Games roster is empty.');
  const requested = Number.isFinite(Number(count)) ? Math.floor(Number(count)) : 12;
  const limit = Math.min(
    MAX_TRIBUTES,
    Math.max(2, requested),
    duplicates ? MAX_TRIBUTES : pool.length
  );
  const selected = picks.length
    ? picks
        .slice(0, limit)
        .map((id) => pool.find((hero) => hero.id === id))
        .filter(Boolean)
    : Array.from({ length: limit }, () => pool[randomIndex(pool.length, random)]);
  if (selected.length < 2) throw new Error('Choose at least two characters for the arena.');

  const nameCounts = new Map();
  const tributes = selected.map((hero, index) => {
    const era = eras[hero.id]?.find(([label]) => label === eraChoices[index]);
    const copy = (nameCounts.get(hero.id) || 0) + 1;
    nameCounts.set(hero.id, copy);
    const maxHp = Math.round(
      88 +
        (Number(hero.health) || 100) * 0.28 +
        (Number(hero.damage) || 30) * 0.25 +
        (hero.force ? 5 : 0)
    );
    return {
      slot: index + 1,
      heroId: hero.id,
      name: hero.name,
      displayName: copy > 1 ? `${hero.name} · ${copy}` : hero.name,
      hp: maxHp,
      maxHp,
      alive: true,
      injured: false,
      alliance: null,
      x: Math.cos((index / selected.length) * Math.PI * 2) * 25,
      z: Math.sin((index / selected.length) * Math.PI * 2) * 25,
      status: 'Waiting at the arena boundary',
      damage: Math.max(12, Math.min(75, Number(hero.damage) || 30)),
      speed: Math.max(3, Math.min(9, Number(hero.speed) || 5)),
      era: era?.[0] || 'Standard',
      power: era?.[1] ?? ratings[hero.id] ?? Math.round(powerRating(hero)),
      allianceHistory: [],
      droids: false,
      team: hero.id === 'dooku' && era?.[0] === 'Jedi Master' ? 'jedi' : allianceGroup(hero),
      side: hero.side || '',
      force: !!hero.force,
      capabilities: hungerGamesCapabilities(hero),
      faction: hero.faction || '',
      healer: ['barriss', 'plo', 'shaakti'].includes(hero.id),
      wins: 0,
      fights: 0,
      damageDealt: 0,
      damageTaken: 0,
      eliminations: 0,
    };
  });
  return {
    tributes,
    events: [],
    beacon: null,
    supplies: [
      { kind: 'bacta', section: 5 },
      { kind: 'droids', section: 2 },
    ],
    environmentEvents: [],
    finished: false,
    winner: null,
    round: 0,
  };
}

export function hungerGamesSuggestions(state) {
  const living = state.tributes.filter((tribute) => tribute.alive);
  if (living.length < 2) return [];
  const vulnerable = [...living].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  const ally = living.find(
    (tribute) => tribute.slot !== vulnerable.slot && (tribute.alliance || !vulnerable.alliance)
  );
  const rival =
    living.find(
      (tribute) => tribute.slot !== vulnerable.slot && tribute.alliance !== vulnerable.alliance
    ) || living.find((tribute) => tribute.slot !== vulnerable.slot);
  return [
    `${vulnerable.displayName} tries to hide and recover.`,
    ally ? `${vulnerable.displayName} asks ${ally.displayName} to team up.` : '',
    rival ? `Let ${rival.displayName} confront ${vulnerable.displayName}.` : '',
  ].filter(Boolean);
}

function findMentionedTributes(state, text, { includeEliminated = false } = {}) {
  const mentions = [];
  const candidates = state.tributes
    .filter((tribute) => includeEliminated || tribute.alive)
    .flatMap((tribute) => {
      const aliases = [
        tribute.displayName,
        tribute.name,
        tribute.short,
        tribute.heroId.replaceAll('-', ' '),
        tribute.name.split(/\s+/).at(-1),
      ];
      if (tribute.heroId === 'obiwan') aliases.push('Kenobi', 'Obi Wan');
      if (tribute.heroId === 'plo') aliases.push('Plo Koon');
      if (tribute.heroId === 'krell') aliases.push('Pong');
      if (tribute.heroId === 'luminara') aliases.push('Luminara Unduli');
      if (tribute.heroId === 'shaakti') aliases.push('Shaak Ti');
      if (tribute.heroId === 'cadbane') aliases.push('Cad Bane');
      if (tribute.heroId === 'ahsoka') aliases.push('Snips');
      return [...new Set(aliases.filter(Boolean))].map((alias) => ({ tribute, alias }));
    })
    .sort((a, b) => b.alias.length - a.alias.length);
  const normalize = (value) => value.toLocaleLowerCase().replace(/[^a-z0-9]/g, '');
  const aliasOwners = new Map();
  for (const { tribute, alias } of candidates) {
    const key = normalize(alias);
    if (!aliasOwners.has(key)) aliasOwners.set(key, new Set());
    aliasOwners.get(key).add(tribute.slot);
  }
  for (const { tribute, alias } of candidates) {
    if (mentions.some((mention) => mention.slot === tribute.slot)) continue;
    if (aliasOwners.get(normalize(alias))?.size > 1) continue;
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'iu').exec(text);
    if (match)
      mentions.push({
        ...tribute,
        mentionIndex: match.index + match[1].length,
        mentionEnd: match.index + match[1].length + match[0].length - match[1].length,
      });
  }
  const distance = (left, right) => {
    const row = Array.from({ length: right.length + 1 }, (_, index) => index);
    for (let i = 1; i <= left.length; i++) {
      let diagonal = row[0];
      row[0] = i;
      for (let j = 1; j <= right.length; j++) {
        const above = row[j];
        row[j] = Math.min(
          row[j] + 1,
          row[j - 1] + 1,
          diagonal + Number(left[i - 1] !== right[j - 1])
        );
        diagonal = above;
      }
    }
    return row[right.length];
  };
  for (const token of text.matchAll(/[\p{L}\p{N}]+/gu)) {
    if (token[0].length < 3) continue;
    if (
      mentions.some(
        (mention) =>
          token.index >= mention.mentionIndex &&
          token.index < (mention.mentionEnd || mention.mentionIndex)
      )
    )
      continue;
    const word = normalize(token[0]);
    const possible = candidates
      .filter(({ tribute, alias }) => {
        if (mentions.some((mention) => mention.slot === tribute.slot)) return false;
        return alias.split(/[\s-]+/).some((part) => {
          const value = normalize(part);
          return (
            value.length >= 3 &&
            (word === value ||
              (word.length === value.length &&
                [...word].some(
                  (_, index) =>
                    index + 1 < word.length &&
                    word[index] === value[index + 1] &&
                    word[index + 1] === value[index] &&
                    word.slice(0, index) === value.slice(0, index) &&
                    word.slice(index + 2) === value.slice(index + 2)
                )) ||
              (word.length >= 5 &&
                value.length >= 5 &&
                distance(word, value) <= (word.length >= 7 && value.length >= 7 ? 2 : 1)))
          );
        });
      })
      .map(({ tribute }) => tribute);
    const unique = [...new Map(possible.map((tribute) => [tribute.slot, tribute])).values()];
    if (unique.length === 1) {
      mentions.push({
        ...unique[0],
        mentionIndex: token.index,
        mentionEnd: token.index + token[0].length,
        correctedAlias: token[0],
      });
    }
  }
  return mentions.sort((a, b) => a.mentionIndex - b.mentionIndex);
}

function effectivePower(tribute) {
  const healthRatio = tribute.maxHp > 0 ? tribute.hp / tribute.maxHp : 0;
  return (
    (tribute.power +
      (tribute.coverBonus || 0) +
      (tribute.droids ? 15 : 0) +
      (tribute.overcharge ? 12 : 0)) *
    (0.6 + Math.max(0, Math.min(1, healthRatio)) * 0.4)
  );
}

function nearestOpponent(state, tribute) {
  const living = state.tributes.filter(
    (candidate) => candidate.alive && candidate.slot !== tribute.slot
  );
  const enemies = living.filter(
    (candidate) => !tribute.alliance || candidate.alliance !== tribute.alliance
  );
  return [...(enemies.length ? enemies : living)].sort(
    (a, b) => distanceBetween(tribute, a) - distanceBetween(tribute, b)
  )[0];
}

export function expandHungerGamesAllianceSides(state, action) {
  if (action.finalFight || action.explicitSides || action.forcedEliminationTarget) return action;
  const sides = action.sides || action.participants.map((slot) => [slot]);
  action.sides = sides.map((side) => {
    const seeds = side
      .map((slot) => state.tributes.find((tribute) => tribute.slot === slot && tribute.alive))
      .filter(Boolean);
    const allianceIds = new Set(seeds.map((tribute) => tribute.alliance).filter(Boolean));
    const members = state.tributes.filter(
      (tribute) =>
        tribute.alive &&
        (seeds.some((seed) => seed.slot === tribute.slot) ||
          (tribute.alliance &&
            allianceIds.has(tribute.alliance) &&
            (!action.local ||
              seeds.some(
                (seed) => distanceBetween(seed, tribute) <= 14 && safeRoute(state, seed, tribute)
              ))))
    );
    return [...new Set(members.map((tribute) => tribute.slot))];
  });
  action.participants = [...new Set(action.sides.flat())];
  return action;
}

function makeFightAction(participants, sides, source, extras = {}) {
  const unique = [...new Map(participants.map((tribute) => [tribute.slot, tribute])).values()];
  return {
    kind: 'fight',
    participants: unique.map((tribute) => tribute.slot),
    sides: sides.map((side) => side.map((tribute) => tribute.slot)),
    forcedWinner: null,
    forcedElimination: false,
    forcedEliminationTarget: null,
    damageTarget: null,
    source,
    ...extras,
  };
}

function finalFightAction(state, source) {
  const living = state.tributes.filter((tribute) => tribute.alive);
  if (living.length < 2) throw new Error('A final fight needs at least two living tributes.');
  if (living.length === 2)
    return makeFightAction(
      living,
      living.map((tribute) => [tribute]),
      source,
      { finalFight: true }
    );
  const existingTeams = new Map();
  for (const tribute of living) {
    if (!tribute.alliance) continue;
    if (!existingTeams.has(tribute.alliance)) existingTeams.set(tribute.alliance, []);
    existingTeams.get(tribute.alliance).push(tribute);
  }
  const teamOfTwo = [...existingTeams.values()].find((team) => team.length === 2);
  const sides =
    teamOfTwo && living.length === 3
      ? [teamOfTwo, living.filter((tribute) => !teamOfTwo.includes(tribute))]
      : living.length === 3
        ? (() => {
            let closestPair = [living[0], living[1]];
            let closestDistance = Infinity;
            for (let first = 0; first < living.length; first++) {
              for (let second = first + 1; second < living.length; second++) {
                const distance = distanceBetween(living[first], living[second]);
                if (distance < closestDistance) {
                  closestDistance = distance;
                  closestPair = [living[first], living[second]];
                }
              }
            }
            return [closestPair, living.filter((tribute) => !closestPair.includes(tribute))];
          })()
        : living.map((tribute) => [tribute]);
  return makeFightAction(living, sides, source, { finalFight: true });
}

function latestBattlePrompt(state) {
  const event = [...state.events]
    .reverse()
    .find(
      (entry) =>
        ['fight', 'elimination'].includes(entry.kind) &&
        Array.isArray(entry.participants) &&
        entry.participants.length > 1
    );
  const mentionedSlots =
    event?.participants ||
    state.lastBattle?.participants?.map((participant) => participant.slot) ||
    [];
  const fighters = mentionedSlots
    .map((slot) => state.tributes.find((tribute) => tribute.slot === slot && tribute.alive))
    .filter(Boolean);
  if (fighters.length < 2) return '';

  const statedWinners =
    Array.isArray(event?.winners) && event.winners.length
      ? event.winners
      : event?.winner
        ? [event.winner]
        : [];
  const winningSlots = statedWinners.filter((slot) =>
    fighters.some((tribute) => tribute.slot === slot)
  );
  const losingSide = fighters.filter((tribute) => !winningSlots.includes(tribute.slot));
  const sides =
    winningSlots.length && losingSide.length
      ? [fighters.filter((tribute) => winningSlots.includes(tribute.slot)), losingSide]
      : fighters.map((tribute) => [tribute]);
  const left = sides[0].map((tribute) => tribute.displayName).join(' and ');
  const right = sides
    .slice(1)
    .flat()
    .map((tribute) => tribute.displayName)
    .join(' and ');
  return `${left} ${sides[0].length === 1 ? 'fights' : 'fight'} ${right}`;
}

function parseSpecialAbility(state, clause) {
  const patterns = [
    {
      kind: 'revive',
      capability: 'revive',
      expression: /\b(revives?|resurrects?|brings?\s+back\s+to\s+life)\b/i,
      includeEliminated: true,
    },
    {
      kind: 'forcePush',
      capability: 'forcePush',
      expression:
        /\b(?:force[- ]push(?:es|ed|ing)?|force\s+to\s+push(?:es|ed|ing)?|push(?:es|ed|ing)\s+(?:them\s+)?with the force)\b/i,
      targetRequired: true,
    },
    {
      kind: 'forceSpeed',
      capability: 'forceSpeed',
      expression: /\b(?:force[- ]speed(?:s|ed|ing)?|force\s+dash(?:es|ed|ing)?)\b/i,
    },
    {
      kind: 'stealth',
      capability: 'stealth',
      expression:
        /\b(?:becomes?|turns?|goes?)\s+invisible\b|\binvisib(?:le|ility)\b|\bvanishes?\s+from\s+sight\b|\b(?:cloaks?|camouflages?|conceals?\s+(?:themself|themselves|herself|himself|itself))\b/i,
    },
    {
      kind: 'forceLightning',
      capability: 'forceLightning',
      expression: /\b(?:force\s+)?lightning\b|\bzaps?\b/i,
      targetRequired: true,
    },
    {
      kind: 'forceChoke',
      capability: 'forceChoke',
      expression: /\b(?:force\s+)?chokes?\b/i,
      targetRequired: true,
    },
    {
      kind: 'heal',
      capability: 'heal',
      expression: /\b(?:heals?|mends?)\b/i,
    },
  ];

  for (const spec of patterns) {
    const verb = spec.expression.exec(clause);
    if (!verb) continue;
    const mentions = findMentionedTributes(state, clause, {
      includeEliminated: spec.includeEliminated,
    }).sort((first, second) => first.mentionIndex - second.mentionIndex);
    const verbEnd = verb.index + verb[0].length;
    const by = /\bby\b/i.exec(clause.slice(verbEnd));
    const actor = by
      ? mentions.find((tribute) => tribute.mentionIndex > verbEnd + by.index)
      : mentions.find((tribute) => tribute.mentionIndex < verb.index);
    if (
      spec.kind === 'heal' &&
      mentions.length === 1 &&
      /\b(?:while|before|after)\s+(?:hiding|running|fighting|resting)\b/i.test(clause)
    )
      continue;
    if (!actor) throw new Error(`Name the character who attempts to ${spec.kind}.`);
    if (!actor.alive)
      throw new Error(`${actor.displayName} is eliminated and cannot use an ability.`);
    const targets = mentions.filter((tribute) => tribute.slot !== actor.slot);
    if (!actor.capabilities?.includes(spec.capability)) {
      const label = spec.capability.replace(/([A-Z])/g, ' $1').toLowerCase();
      throw new Error(`${actor.displayName} cannot use ${label}.`);
    }
    if (spec.targetRequired && !targets.length) {
      throw new Error(`Name at least one living target for ${spec.kind}.`);
    }
    if (spec.kind === 'revive') {
      const reviveTargets = targets.filter((tribute) => !tribute.alive);
      if (!targets.length) throw new Error('Name an eliminated tribute for Talzin to revive.');
      if (!reviveTargets.length)
        throw new Error('Revival only works on an eliminated tribute; the named target is alive.');
      return {
        kind: spec.kind,
        participants: [actor.slot, ...reviveTargets.map((target) => target.slot)],
        caster: actor.slot,
        targets: reviveTargets.map((target) => target.slot),
        source: clause,
      };
    }
    if (spec.kind === 'heal') {
      const livingTargets = targets.filter((tribute) => tribute.alive);
      return {
        kind: spec.kind,
        participants: [
          actor.slot,
          ...(livingTargets.length ? livingTargets.map((t) => t.slot) : [actor.slot]),
        ],
        caster: actor.slot,
        targets: livingTargets.length ? livingTargets.map((t) => t.slot) : [actor.slot],
        source: clause,
      };
    }
    if (spec.kind === 'stealth' || spec.kind === 'forceSpeed') {
      return {
        kind: spec.kind,
        participants: [actor.slot],
        caster: actor.slot,
        targets: [],
        source: clause,
      };
    }
    return {
      kind: spec.kind,
      participants: [actor.slot, ...targets.filter((t) => t.alive).map((t) => t.slot)],
      caster: actor.slot,
      targets: targets.filter((t) => t.alive).map((t) => t.slot),
      forcedEliminationTargets:
        /\b(?:kills?|eliminates?|takes?\s+out|dies|is killed|is eliminated)\b/i.test(clause)
          ? targets.filter((target) => target.alive).map((target) => target.slot)
          : [],
      source: clause,
    };
  }
  return null;
}

// Only use confirmed participants or names already introduced in this prompt.
// Give the preview a precise replacement range when a reference is ambiguous.
function clarify(prompt, token, index, count, excluded = []) {
  const message =
    count === 2 ? 'Which two tributes do you mean?' : 'Who do you mean by “' + token + '”?';
  const error = new Error(message);
  error.reference = { prompt, token, index, count, excluded };
  throw error;
}

export function resolveArenaReferences(state, prompt, slots = [], selected = null) {
  const living = state.tributes.filter((t) => t.alive);
  const bySlot = (slot) => living.find((t) => t.slot === slot);
  let recent = [...new Set(slots)].map(bySlot).filter(Boolean);
  if (!recent.length && bySlot(selected)) recent = [bySlot(selected)];
  const names = (group) => group.map((t) => t.displayName).join(' and ');
  const parts = prompt.split(/(\s*,?\s+(?:and\s+)?(?:then|after that|next)\s+|[.!?;\n]+\s*)/i);
  const original = [...parts];
  for (let i = 0; i < parts.length; i += 2) {
    let clause = parts[i];
    if (!clause.trim() || /^\s*(?:what|who|how|which)\b/i.test(clause)) continue;
    const mentions = findMentionedTributes(state, clause);
    if (
      i &&
      recent.length &&
      /^\s*(?:hides?|recovers?|retreats?|escapes?|moves?|runs?|attacks?|fights?|duels?)\b/i.test(
        clause
      ) &&
      !/\b(?:they|he|she|him|her|them|both|each other)\b/i.test(clause)
    ) {
      clause = names(recent) + ' ' + clause;
    }
    // “Both Mira and Orin” and “Mira and Orin fight each other” already name the pair.
    const ref =
      /\b(they(?: both)?|them(?: both)?|both(?: of them)?|each other|he|she|him|her(?!\s+(?:team|alliance|opponent|friends?|health|weapon|own)))\b/gi;
    clause = clause.replace(ref, (token, _, index) => {
      const plural = /^(?:they|them|both|each)/i.test(token);
      if (
        plural &&
        /^(?:both|each other)$/i.test(token) &&
        (mentions.length >= 2 || /\bthey\b/i.test(clause.slice(0, index)))
      )
        return token;
      if (!plural && mentions.filter((t) => t.mentionIndex < index).length >= 2) return token;
      const choices = recent.filter((t) => !mentions.some((m) => m.slot === t.slot));
      if (
        plural
          ? choices.length < 2 || (/both|each other/i.test(token) && choices.length !== 2)
          : choices.length !== 1
      )
        clarify(
          prompt,
          token,
          original.slice(0, i).join('').length + index,
          plural ? 2 : 1,
          mentions.map((t) => t.slot)
        );
      return names(choices);
    });
    parts[i] = clause;
    recent = clause === original[i] ? mentions : findMentionedTributes(state, clause);
  }
  return parts.join('');
}

function checkInstruction(command) {
  const action = command.replace(
    /\b(?:did not|didn['’]t|never)\s+(?:lose|take)\s+(?:any\s+)?(?:health|damage)\b/gi,
    ''
  );
  if (
    /\b(?:not|never|don['’]t|doesn['’]t|didn['’]t|won['’]t|shouldn['’]t|avoid(?:s|ed)?|without|no)\s+(?:\w+\s+){0,2}(?:kill|eliminat|fight|attack|hurt|injur|betray|duel|team|ally|join|hid|mov|spawn|send|reviv|heal|shoot|defeat|die|dying)\w*\b/i.test(
      action
    )
  )
    throw new Error(
      'That instruction rules out an action. Describe what should happen instead, such as “Yoda hides”.'
    );
}

export function normalizeHungerGamesInstruction(state, text) {
  let command = String(text || '').trim();
  checkInstruction(command);
  const continuationPhrase =
    /\b(?:(?:the|our|previous|last)\s+)?(?:fight|battle|duel)\s+(?:continues?|resumes?)\b|\b(?:continue|resume)\s+(?:(?:the|our|previous|last)\s+)?(?:fight|battle|duel)\b/i;
  if (continuationPhrase.test(command)) {
    const continuation = latestBattlePrompt(state);
    if (continuation) command = command.replace(continuationPhrase, () => continuation);
    else throw new Error('There is no recent battle with two living fighters to continue.');
  }

  const mentions = findMentionedTributes(state, command).sort(
    (first, second) => second.mentionIndex - first.mentionIndex
  );
  for (const tribute of mentions) {
    const start = tribute.mentionIndex;
    const end = tribute.mentionEnd || start;
    const currentName = command.slice(start, end);
    const canonicalName = tribute.displayName || tribute.name;
    if (
      canonicalName &&
      currentName &&
      currentName.toLocaleLowerCase() !== canonicalName.toLocaleLowerCase()
    ) {
      command = `${command.slice(0, start)}${canonicalName}${command.slice(end)}`;
    }
  }
  return command;
}

function splitHungerGamesClauses(state, command) {
  const sentences = command
    .split(/,?\s+\b(?:and\s+)?(?:then|after that|next)\b\s+|[.!?;\n]+\s*/i)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const clauses = [];
  const startsWithActionTribute = (text) => {
    const first = findMentionedTributes(state, text).find((tribute) => tribute.mentionIndex === 0);
    if (!first) return false;
    return /^\s*(?:then\s+)?(?:fights?|attacks?|duels?|battles?|kills?|eliminates?|defeats?|beats?|hides?|runs?|retreats?|escapes?|recovers?|teams? up|allies|joins? forces|joins? (?:the|an?) alliance|takes? damage|is injured|is wounded)\b/i.test(
      text.slice(first.mentionEnd)
    );
  };
  const actionBeforeAnd =
    /\b(fights?|attacks?|duels?|battles?|kills?|eliminates?|defeats?|beats?|takes? out|hides?|runs?|retreats?|escapes?|recovers?|teams? up|allies|joins? forces)\b/i;
  for (const sentence of sentences) {
    let start = 0;
    for (const match of sentence.matchAll(/\s+and\s+/gi)) {
      const end = match.index;
      const after = end + match[0].length;
      if (
        actionBeforeAnd.test(sentence.slice(start, end)) &&
        startsWithActionTribute(sentence.slice(after))
      ) {
        clauses.push(sentence.slice(start, end).trim());
        start = after;
      }
    }
    clauses.push(sentence.slice(start).trim());
  }
  return clauses.filter(Boolean);
}

function livingAffiliation(state, affiliation) {
  return state.tributes.filter((tribute) => {
    if (!tribute.alive) return false;
    const identity = `${tribute.team} ${tribute.faction}`.toLowerCase();
    if (affiliation === 'jedi')
      return (
        (tribute.force && tribute.side !== 'dark' && !SITH_IDS.has(tribute.heroId)) ||
        (/\bjedi\b/.test(identity) && !SITH_IDS.has(tribute.heroId))
      );
    if (affiliation === 'sith') return SITH_IDS.has(tribute.heroId) || /\bsith\b/.test(identity);
    return false;
  });
}

function livingGroup(state, group) {
  if (group === 'jedi' || group === 'sith') return livingAffiliation(state, group);
  if (group === 'clone' || group === 'clones')
    return state.tributes.filter(
      (tribute) =>
        tribute.alive && (CLONE_IDS.has(tribute.heroId) || /clone trooper/i.test(tribute.faction))
    );
  if (group === 'bad guys')
    return state.tributes.filter(
      (tribute) =>
        tribute.alive &&
        hungerGamesCategoryMatches(
          {
            id: tribute.heroId,
            side: tribute.side,
            force: tribute.force,
            faction: tribute.faction,
          },
          'bad'
        )
    );
  return [];
}

function allianceGroups(state) {
  const grouped = new Map();
  for (const tribute of state.tributes) {
    if (!tribute.alive || !tribute.alliance) continue;
    if (!grouped.has(tribute.alliance)) grouped.set(tribute.alliance, []);
    grouped.get(tribute.alliance).push(tribute);
  }
  return [...grouped.values()].filter((group) => group.length > 1);
}

function parseGroupCommand(state, command) {
  const allTributes = state.tributes.filter((tribute) => tribute.alive);
  const allLivingGroup =
    /\b(?:everyone|everybody|all(?:\s+the)?(?:\s+remaining)?(?:\s+living)?\s+(?:tributes|survivors|contestants))\b/i.test(
      command
    );
  const location = arenaLocationIn(command);
  const movementIntent =
    /\b(?:move|moves|go|goes|head|heads|run|runs|retreat|retreats|travel|travels|hide|hides|escape|escapes)\b/i.test(
      command
    );
  if (
    allLivingGroup &&
    movementIntent &&
    (location || /\b(?:hide|hides|escape|escapes)\b/i.test(command))
  ) {
    const destination = location || 'trees';
    return [
      {
        kind: destination === 'trees' ? 'hide' : 'move',
        participants: allTributes.map((tribute) => tribute.slot),
        group: true,
        location: destination,
        source: command,
      },
    ];
  }
  if (
    allLivingGroup &&
    /\b(?:rockslide|falling tree|snare trap|avalanche|explosion|debris|collapse|sandstorm)\b/i.test(
      command
    )
  ) {
    return [
      {
        kind: 'hazard',
        participants: allTributes.map((tribute) => tribute.slot),
        source: command,
      },
    ];
  }
  const affiliations = [...command.matchAll(/\b(?:the\s+)?(jedi|sith|clones?|bad guys)\b/gi)].map(
    (match) => ({
      name: match[1].toLowerCase(),
      index: match.index,
    })
  );
  const fighting =
    /\b(fight|fights|battle|battles|attack|attacks|clash|clashes|ambush(?:es|ed)?|sabotage(?:s|d)?)\b/i.test(
      command
    );
  const grouping = /\b(team up|join forces|form an alliance|unite|band together)\b/i.test(command);
  const namedTributes = findMentionedTributes(state, command);
  const lastCombatVerb = [
    ...command.matchAll(
      /\b(?:fight|fights|battle|battles|attack|attacks|clash|clashes|ambush(?:es|ed)?|sabotage(?:s|d)?)\b/gi
    ),
  ].at(-1);
  const namedOpponents = lastCombatVerb
    ? namedTributes.filter((tribute) => tribute.mentionIndex > lastCombatVerb.index)
    : [];
  if (allLivingGroup && fighting) {
    const targets = namedOpponents.map((tribute) => tribute.slot);
    const attackers = allTributes.filter((tribute) => !targets.includes(tribute.slot));
    const sides = targets.length
      ? [attackers.map((tribute) => tribute.slot), targets]
      : allTributes.map((tribute) => [tribute.slot]);
    if (sides.filter((side) => side.length).length < 2)
      throw new Error('A group fight needs at least two opposing sides.');
    const validSides = sides.filter((side) => side.length);
    return [
      makeFightAction(
        validSides.flatMap((side) =>
          side.map((slot) => allTributes.find((tribute) => tribute.slot === slot))
        ),
        validSides.map((side) =>
          side.map((slot) => allTributes.find((tribute) => tribute.slot === slot))
        ),
        command,
        { explicitSides: true }
      ),
    ];
  }
  if (
    affiliations.length >= 1 &&
    fighting &&
    namedOpponents.length &&
    (grouping || affiliations.length === 1)
  ) {
    const coalition = [
      ...new Map(
        affiliations
          .flatMap(({ name }) => livingGroup(state, name))
          .map((tribute) => [tribute.slot, tribute])
      ).values(),
    ];
    if (!coalition.length)
      throw new Error('There are no living characters in the groups you named.');
    const targetSlots = namedOpponents.map((tribute) => tribute.slot);
    if (coalition.some((tribute) => targetSlots.includes(tribute.slot)))
      throw new Error('A character cannot be on both sides of the same fight.');
    return [
      {
        kind: grouping ? 'allianceFight' : 'fight',
        participants: [...coalition.map((tribute) => tribute.slot), ...targetSlots],
        sides: [coalition.map((tribute) => tribute.slot), targetSlots],
        explicitSides: true,
        groupAlliance: true,
        source: command,
      },
    ];
  }

  if (affiliations.length >= 2 && fighting) {
    const sides = affiliations.map(({ name }) => livingGroup(state, name));
    if (sides.some((side) => !side.length))
      throw new Error('That faction has no living tributes in the arena.');
    const action = makeFightAction(sides.flat(), sides, command, { explicitSides: true });
    return [action];
  }
  if (affiliations.length && grouping) {
    const distinctAffiliations = [...new Set(affiliations.map(({ name }) => name))];
    if (
      distinctAffiliations.length > 1 &&
      /\b(?:and so do|and so does|as do|while the)\b/i.test(command)
    ) {
      return distinctAffiliations.map((name) => {
        const members = livingGroup(state, name);
        if (members.length < 2)
          throw new Error(`There are not enough living ${name} to form an alliance.`);
        return {
          kind: 'alliance',
          participants: members.map((tribute) => tribute.slot),
          groupAlliance: true,
          source: `${name} team up`,
        };
      });
    }
    const members = livingGroup(state, distinctAffiliations[0]);
    if (members.length < 2)
      throw new Error(
        `There are not enough living ${distinctAffiliations[0]} to form an alliance.`
      );
    return [
      {
        kind: 'alliance',
        participants: members.map((tribute) => tribute.slot),
        groupAlliance: true,
        source: command,
      },
    ];
  }
  if (/\b(?:the\s+)?(?:two|2)\s+alliances?\b/i.test(command) && fighting) {
    const groups = allianceGroups(state);
    if (groups.length !== 2)
      throw new Error(
        `There are ${groups.length} active alliances. Name the two alliances you want to fight.`
      );
    return [makeFightAction(groups.flat(), groups, command, { explicitSides: true })];
  }
  return null;
}

function arenaLocationIn(text) {
  if (/\b(?:trees?|forest|woods|cover|outskirts)\b/i.test(text)) return 'trees';
  return /\b(?:center|centre|middle)\b/i.test(text)
    ? 'center'
    : /\bnorth(?:ern)?\b/i.test(text)
      ? 'north'
      : /\bsouth(?:ern)?\b/i.test(text)
        ? 'south'
        : /\beast(?:ern)?\b/i.test(text)
          ? 'east'
          : /\bwest(?:ern)?\b/i.test(text)
            ? 'west'
            : null;
}

function checkCombatNames(command, clause, tributes) {
  // A named but unmatched target must never become the nearest opponent.
  const actor = tributes[0];
  const lead = clause.slice(0, actor.mentionIndex);
  const stranger = lead.match(
    /^([\p{L}\p{N}'’-]+(?:\s+[\p{L}\p{N}'’-]+)?)\s+(?:attacks|duels|fights|kills|eliminates|defeats|betrays|chases)\s+$/iu
  )?.[1];
  if (
    stranger &&
    !/^(?:anyone|someone|somebody|everyone|all|the|a|an|nobody|who|what|random)\b/i.test(stranger)
  )
    clarify(command, stranger, command.indexOf(clause), 1, [actor.slot]);
  const lastMention = tributes.at(-1).mentionEnd;
  const tail = clause.slice(lastMention);
  const unknown = tail.match(
    /\b(?:attacks?|duels?|fights?|kills?|eliminates?|defeats?|betrays?|teams? up with|allies with|battles?|versus|against|chases?|is killed by)\s+(?:(?:with|against)\s+)?([\p{L}\p{N}'’-]+(?:\s+[\p{L}\p{N}'’-]+)?)/iu
  )?.[1];
  if (
    unknown &&
    !/^(?:anyone|someone|somebody|nearby|each|the|a|an|whoever|in|at|to|for|on|until|again|everyone|all|random|another|back|his|her|their|nearest|closest|alone|together|by|others)\b/i.test(
      unknown
    )
  ) {
    clarify(
      command,
      unknown,
      command.indexOf(clause) + lastMention + tail.indexOf(unknown),
      1,
      tributes.map((t) => t.slot)
    );
  }
}

export function parseHungerGamesCommand(state, text) {
  const command = normalizeHungerGamesInstruction(state, text);
  if (!command) return [];
  const clauses = splitHungerGamesClauses(state, command);
  const actions = [];
  for (const clause of clauses) {
    const groupActions = parseGroupCommand(state, clause);
    if (groupActions) {
      actions.push(...groupActions);
      continue;
    }
    const abilityAction = parseSpecialAbility(state, clause);
    if (abilityAction) {
      actions.push(abilityAction);
      continue;
    }
    let tributes = findMentionedTributes(state, clause);
    const lower = clause.toLowerCase();
    if (
      /\b(?:assist|assists|give first aid to|helps? recover|shares? a medkit with)\b/.test(lower)
    ) {
      if (tributes.length !== 2) throw Error('Name a rescuer and an injured tribute.');
      actions.push({ kind: 'assist', participants: tributes.map((t) => t.slot), source: clause });
      continue;
    }
    if (/\bbetray(?:s|ed|al)?\b/.test(lower)) {
      if (
        tributes.length !== 2 ||
        !tributes[0].alliance ||
        tributes[0].alliance !== tributes[1].alliance
      )
        throw new Error('Name two current allies, with the betrayer first.');
      actions.push({ kind: 'betrayal', participants: tributes.map((t) => t.slot), source: clause });
      continue;
    }
    if (/\b(?:bea?con|shield relay|weapons cache|rescue station)\b/.test(lower)) {
      const spawning =
        /\b(?:spawn|drop|place|deploy|add|summon|create|activate|appears?|spawns?)\b/.test(lower) ||
        (!tributes.length && !/\b(?:go|move|advance|head|run|capture|reach)\b/.test(lower));
      if (spawning) {
        const match = lower.match(/\bsection\s*#?\s*(\d+)\b/);
        if (/\bsections?\b/.test(lower) && !match)
          throw new Error('Choose one section from 1 to 9.');
        const section = match ? Number(match[1]) : tributes[0] ? sectionOf(tributes[0]) : null;
        const reward = /\b(?:shield|relay)\b/.test(lower)
          ? 'shield'
          : /\b(?:weapons?|armou?ry)\b/.test(lower)
            ? 'armory'
            : /\b(?:rescue|medical|healing|medic)\b/.test(lower)
              ? 'rescue'
              : null;
        actions.push(beaconOrder(reward, section, clause));
        continue;
      }
      if (!state.beacon) throw new Error('No beacon is active. Try “Spawn a beacon in section 5”.');
      if (tributes.length !== 1) throw new Error('Name one living tribute to send to the beacon.');
      const move = beaconMove(state, tributes[0]);
      if (!move) throw new Error('The beacon is claimed, already in reach, or unsafe to approach.');
      actions.push(move);
      continue;
    }
    const supply = /\bbacta(?: spray)?\b/.test(lower)
      ? 'bacta'
      : /\bdroid (?:army|patrol|squad)\b/.test(lower)
        ? 'droids'
        : null;
    if (supply) {
      const section = Number(
        lower.match(/\bsection\s+(\d+)\b/)?.[1] || (tributes[0] && sectionOf(tributes[0]))
      );
      if (!(section >= 1 && section <= 9))
        throw new Error('Name a tribute or section 1–9 for the drop.');
      actions.push({
        kind: 'supply',
        supply,
        sections: [section],
        participants: [],
        source: clause,
      });
      continue;
    }
    const threat = /\b(poison gas|gas cloud)\b/.test(lower)
      ? 'gas'
      : /\bmeteor(?:s| strike)?\b/.test(lower)
        ? 'meteor'
        : /\btusken raiders?\b/.test(lower)
          ? 'raiders'
          : /\b(arena fire|wildfire)\b/.test(lower)
            ? 'fire'
            : /\bacid rain\b/.test(lower)
              ? 'acid'
              : /\b(wild animals?|wild beasts?|wolf pack)\b/.test(lower)
                ? 'beasts'
                : null;
    if (threat) {
      const section = lower.match(/\bsection\s+(\d+)\b/);
      const locations = tributes.map((t) => hungerGamesSectionForPosition(t.x, t.z));
      const sections = section ? [Number(section[1])] : [...new Set(locations)];
      if (!sections.length || sections.some((n) => n < 1 || n > 9))
        throw new Error('Name a tribute or section 1–9 for the threat.');
      const affected = state.tributes.filter(
        (t) => t.alive && sections.includes(hungerGamesSectionForPosition(t.x, t.z))
      );
      actions.push({
        kind: 'environment',
        environmentKind: threat,
        sections,
        participants: affected.map((t) => t.slot),
        source: clause,
      });
      continue;
    }
    const finalFight =
      /\b(?:final|last|remaining)\s*(?:fight|battle|duel|three|3|two|2)?\b|\b2\s*(?:v|vs\.?|versus)\s*1\b/i.test(
        clause
      );
    const combatIntent =
      /\b(fight|fights|fighting|attack|attacks|attacking|ambush(?:es|ed|ing)?|sabotage(?:s|d|ing)?|duel|duels|battle|battles|kill(?:s|ed|ing)?|eliminat(?:e|es|ed|ing)|defeat(?:s|ed|ing)?|beat(?:s|ing)?|takes? out|wins?|loses?|prevails|confronts?|clashes?|faces? off|challenge[sd]?|chasing|chase|pursues|pursue|protects?|defends?|tracks? down|injur(?:e|es|ed|ing))\b|\b(?:against|versus|vs\.?)\b/i.test(
        clause
      );
    if (!tributes.length && finalFight) {
      actions.push(finalFightAction(state, clause));
      continue;
    }
    if (!tributes.length) continue;

    let participants = tributes;
    checkCombatNames(command, clause, tributes);
    const destination = arenaLocationIn(clause);
    if (
      participants.length &&
      destination &&
      /\b(?:move|moves|go|goes|head|heads|run|runs|retreat|retreats|travel|travels)\b/i.test(
        clause
      ) &&
      destination !== 'trees'
    ) {
      actions.push({
        kind: 'move',
        participants: participants.map((tribute) => tribute.slot),
        location: destination,
        group: /\b(?:team|alliance|group|together)\b/i.test(clause),
        source: clause,
      });
      continue;
    }
    if (
      participants.length &&
      /\b(?:sandstorm|snare trap|falling tree|rockslide|avalanche|explosion|debris|collapses?|cave-?in)\b/i.test(
        clause
      )
    ) {
      actions.push({
        kind: 'hazard',
        participants: participants.map((tribute) => tribute.slot),
        source: clause,
      });
      continue;
    }
    if (
      participants.length &&
      /\b(?:did not|didn't|never)\s+(?:lose|take)\s+(?:any\s+)?(?:health|damage)|\b(?:takes?|suffers?)\s+no\s+(?:health\s+)?damage\b/i.test(
        clause
      )
    ) {
      actions.push({
        kind: 'healthOverride',
        participants: participants.map((tribute) => tribute.slot),
        source: clause,
      });
      continue;
    }
    if (
      participants.length >= 1 &&
      /\b(refuses?|rejects?|declines?)\b.*\b(alliance|ally|team up|join forces)\b/i.test(clause)
    ) {
      actions.push({
        kind: 'refusal',
        participants: participants.map((tribute) => tribute.slot),
        source: clause,
      });
      continue;
    }
    if (
      participants.length === 1 &&
      /\b(?:eliminated|is out|dies|is killed|was killed)\b/i.test(clause)
    ) {
      actions.push({
        kind: 'eliminate',
        participants: [participants[0].slot],
        source: clause,
      });
      continue;
    }
    if (
      participants.length &&
      /\b(?:run|runs|flee|flees|retreat|retreats|escape|escapes|hide|hides|head|heads|disappear|disappears|move|moves|go|goes|travel|travels)\b.*\b(?:trees?|forest|woods|cover|outskirts)\b|\b(?:into|through|for)\s+(?:the\s+)?(?:trees?|forest|woods|cover)\b/i.test(
        clause
      )
    ) {
      actions.push({
        kind: 'hide',
        participants: participants.map((tribute) => tribute.slot),
        group: /\b(?:team|alliance|group|together)\b/i.test(clause),
        source: clause,
      });
      continue;
    }
    const allyVerb =
      /\b(team(?:s)? up|ally|join forces|travel together|form(?:s|ed)? (?:an? )?alliance|join(?:s|ed)?\b.*\b(?:team|alliance)|join(?:s|ed)?|negotiat(?:e|es|ed|ing)|rescue(?:s|d|ing))\b/i.exec(
        clause
      );
    const allyAction = !!allyVerb;
    const fightVerb =
      /\b(fight|fights|fighting|attack|attacks|attacking|ambush(?:es|ed|ing)?|sabotage(?:s|d|ing)?|duel|duels|battle|battles|confronts?|clashes?|faces? off|challenge[sd]?|protects?|defends?|tracks? down)\b/i.exec(
        clause
      );
    const killVerb = /\b(kill(?:s|ed|ing)?|eliminat(?:e|es|ed|ing)|takes? out)\b/i.exec(clause);
    const chaseVerb = /\b(chase|chases|chasing|pursue|pursues|pursuing|tracks? down)\b/i.exec(
      clause
    );
    const surviveVerb = /\b(survive|survives|protect|protects|defend|defends)\b/i.exec(clause);
    const protectionVerb = /\b(protect|protects|defend|defends)\b/i.exec(clause);
    const explicitWinner = tributes.find((tribute) =>
      /\b(wins?|prevails|defeats?|beats?|kills?|eliminates?|takes? out|is (?:the )?winner|is victorious|comes out on top)\b/i.test(
        clause.slice(
          tribute.mentionIndex,
          tributes[tributes.indexOf(tribute) + 1]?.mentionIndex ?? clause.length
        )
      )
    );
    const explicitLoser = tributes.find((tribute) =>
      /\b(loses? to|is defeated by)\b/i.test(clause.slice(tribute.mentionIndex))
    );
    const explicitlyKilled = tributes.find((tribute) =>
      /\b(dies|is killed|is eliminated)\b/i.test(clause.slice(tribute.mentionIndex))
    );
    const attemptedAction = /\b(?:tries? to|attempts? to|tries|attempts)\b/i.test(clause);
    if (
      (allyAction || protectionVerb) &&
      combatIntent &&
      participants.length >= 2 &&
      !explicitLoser
    ) {
      let allyMembers;
      let opponents;
      if (protectionVerb && !allyAction) {
        const from = /\bfrom\b/i.exec(clause);
        allyMembers = participants.filter((tribute) => !from || tribute.mentionIndex < from.index);
        opponents = from ? participants.filter((tribute) => tribute.mentionIndex > from.index) : [];
      } else if (surviveVerb && allyVerb.index < surviveVerb.index) {
        allyMembers = participants.filter((tribute) => tribute.mentionIndex < surviveVerb.index);
        opponents = participants.filter((tribute) => tribute.mentionIndex > surviveVerb.index);
      } else if (fightVerb && allyVerb.index < fightVerb.index) {
        allyMembers = participants.filter((tribute) => tribute.mentionIndex < fightVerb.index);
        opponents = participants.filter((tribute) => tribute.mentionIndex > fightVerb.index);
      } else if (killVerb && allyVerb.index < killVerb.index) {
        allyMembers = participants.filter((tribute) => tribute.mentionIndex < killVerb.index);
        opponents = participants.filter((tribute) => tribute.mentionIndex > killVerb.index);
      } else if (surviveVerb && /protect|defend/i.test(surviveVerb[0])) {
        const from = /\bfrom\b/i.exec(clause);
        allyMembers = participants.filter((tribute) => !from || tribute.mentionIndex < from.index);
        opponents = from ? participants.filter((tribute) => tribute.mentionIndex > from.index) : [];
      } else if (fightVerb && fightVerb.index < allyVerb.index) {
        allyMembers = participants.filter((tribute) => tribute.mentionIndex > allyVerb.index);
        opponents = participants.filter((tribute) => tribute.mentionIndex < allyVerb.index);
      } else {
        allyMembers = participants.slice(0, -1);
        opponents = participants.slice(-1);
      }
      if (allyMembers.length >= 2 && opponents.length) {
        const source = clause;
        const sideSlots = [
          allyMembers.map((tribute) => tribute.slot),
          opponents.map((tribute) => tribute.slot),
        ];
        actions.push({
          kind: 'allianceFight',
          participants: [...new Set([...sideSlots[0], ...sideSlots[1]])],
          sides: sideSlots,
          source,
        });
        continue;
      }
    }
    if (participants.length >= 1 && allyAction && !combatIntent) {
      actions.push({
        kind: participants.length === 1 ? 'allianceJoin' : 'alliance',
        participants: participants.map((tribute) => tribute.slot),
        source: clause,
      });
      continue;
    }
    if (chaseVerb && participants.length >= 2) {
      const pursuer = participants.find((tribute) => tribute.mentionIndex < chaseVerb.index);
      const target = participants.find((tribute) => tribute.mentionIndex > chaseVerb.index);
      if (pursuer && target) {
        actions.push({
          kind: 'chase',
          participants: [pursuer.slot, target.slot],
          source: clause,
        });
        continue;
      }
    }
    const fleeing =
      /\b(run|runs|running|flee|flees|fleeing|escape|escapes|retreat|retreats)\b/i.exec(clause);
    if (fleeing && participants.length >= 2 && /\b(?:from|away from)\b/i.test(clause)) {
      const fleeingTribute = participants.find((tribute) => tribute.mentionIndex < fleeing.index);
      const pursuer = participants.find((tribute) => tribute.mentionIndex > fleeing.index);
      if (fleeingTribute && pursuer) {
        actions.push({
          kind: 'chase',
          participants: [pursuer.slot, fleeingTribute.slot],
          source: clause,
        });
        continue;
      }
    }
    const versus = /\b(?:versus|vs\.?|against)\b/i.exec(clause);
    let sides = null;
    if (/\b2\s*(?:v|vs\.?|versus)\s*1\b/i.test(clause) && participants.length >= 3) {
      sides = [participants.slice(0, 2), participants.slice(2)];
    } else if (participants.length >= 2 && versus) {
      sides = [
        participants.filter((tribute) => tribute.mentionIndex < versus.index),
        participants.filter((tribute) => tribute.mentionIndex > versus.index),
      ].filter((side) => side.length);
    } else if (participants.length > 2 && fightVerb) {
      const before = participants.filter((tribute) => tribute.mentionIndex < fightVerb.index);
      const after = participants.filter((tribute) => tribute.mentionIndex > fightVerb.index);
      sides =
        before.length && after.length ? [before, after] : participants.map((tribute) => [tribute]);
    } else if (participants.length === 2) {
      sides = participants.map((tribute) => [tribute]);
    }
    const inferredTarget =
      participants.length === 1 && combatIntent ? nearestOpponent(state, participants[0]) : null;
    if (inferredTarget) {
      const actor = participants[0];
      const targetIsActor = /\b(?:is killed|dies|is eliminated|loses)\b/i.test(
        clause.slice(actor.mentionIndex)
      );
      participants = targetIsActor ? [inferredTarget, actor] : [actor, inferredTarget];
      tributes = participants;
      sides = tributes.map((tribute) => [tribute]);
    }
    if (
      finalFight &&
      participants.length === 1 &&
      state.tributes.filter((tribute) => tribute.alive).length >= 2
    ) {
      actions.push(finalFightAction(state, clause));
      continue;
    }
    if (
      participants.length >= 2 &&
      (combatIntent || /\b(hurt|injure|wound|damage)\b/.test(lower))
    ) {
      const forcedWinner = explicitWinner
        ? attemptedAction
          ? null
          : explicitWinner.slot
        : explicitLoser
          ? attemptedAction
            ? null
            : participants.find((tribute) => tribute.slot !== explicitLoser.slot)?.slot
          : explicitlyKilled
            ? attemptedAction
              ? null
              : participants.find((tribute) => tribute.slot !== explicitlyKilled.slot)?.slot
            : /\b(kill|kills|eliminate|eliminates|defeat|defeats|beat|beats|take out)\b/.test(lower)
              ? attemptedAction
                ? null
                : participants[0].slot
              : null;
      const hurtMention = tributes.find((tribute, index) => {
        const nextMention = tributes[index + 1]?.mentionIndex ?? clause.length;
        return /\b(?:gets? hurt|is injured|takes? damage|is wounded)\b/i.test(
          clause.slice(tribute.mentionIndex, nextMention)
        );
      });
      const damageTarget =
        hurtMention?.slot ||
        (/\b(hurt|injure|wound|damages?)\b/.test(lower) ? participants.at(-1).slot : null);
      const forcedElimination = !attemptedAction && (!!killVerb || !!explicitlyKilled);
      const eliminationTarget =
        explicitlyKilled?.slot ||
        (forcedElimination && forcedWinner
          ? participants.find((tribute) => tribute.slot !== forcedWinner)?.slot
          : null);
      actions.push(
        makeFightAction(participants, sides || participants.map((tribute) => [tribute]), clause, {
          forcedWinner:
            forcedWinner || (inferredTarget && forcedElimination ? tributes[0].slot : null),
          forcedElimination,
          forcedEliminationTarget:
            eliminationTarget || (inferredTarget && forcedElimination ? tributes[1].slot : null),
          damageTarget,
        })
      );
      continue;
    }
    if (
      participants.length === 1 &&
      explicitWinner &&
      /\b(arena|game|contest|competition|victor|winner)\b/i.test(clause)
    ) {
      actions.push({
        kind: 'victory',
        participants: [participants[0].slot],
        source: clause,
      });
      continue;
    }
    if (
      participants.length &&
      /\b(?:run|runs|flee|flees|retreat|retreats|escape|escapes|hide|hides|head|heads|disappear|disappears|move|moves|go|goes|travel|travels)\b.*\b(?:trees?|forest|woods|cover|outskirts)\b|\b(?:into|through|for)\s+(?:the\s+)?(?:trees?|forest|woods|cover)\b/i.test(
        clause
      )
    ) {
      actions.push({
        kind: 'hide',
        participants: participants.map((tribute) => tribute.slot),
        group: /\b(?:team|alliance|group|together)\b/i.test(clause),
        source: clause,
      });
      continue;
    }
    if (
      participants.length === 1 &&
      /\b(hurt|injur(?:e|es|ed|ing)|wound(?:s|ed|ing)?|takes? damage)\b/i.test(clause)
    ) {
      actions.push({
        kind: 'injure',
        participants: [participants[0].slot],
        source: clause,
      });
      continue;
    }
    if (
      participants.length &&
      /\b(hide|hides|hiding|escape|escapes|run|runs|retreat|retreats|recover|recovers|move|moves|head|heads|go|goes|travel|travels)\b/.test(
        lower
      )
    ) {
      actions.push({ kind: 'hide', participants: participants.map((t) => t.slot), source: clause });
    } else if (participants.length) {
      actions.push({
        kind: 'narration',
        participants: tributes.map((tribute) => tribute.slot),
        source: clause,
      });
    }
  }
  if (!actions.length) {
    const allTributes = state.tributes.filter((tribute) => tribute.alive);
    const normalizeAlias = (value) => value.toLocaleLowerCase().replace(/[^a-z0-9]/g, '');
    for (const word of command.match(/[\p{L}\p{N}]{3,}/gu) || []) {
      const normalizedWord = normalizeAlias(word);
      const matches = allTributes.filter((tribute) =>
        [tribute.displayName, tribute.name, tribute.short, tribute.heroId.replaceAll('-', ' ')]
          .filter(Boolean)
          .some((alias) =>
            alias.split(/[\s-]+/).some((part) => normalizeAlias(part) === normalizedWord)
          )
      );
      if (matches.length < 2) return false;
      throw new Error(
        `“${word}” could mean ${matches.map((tribute) => tribute.displayName).join(' or ')}. Please specify which tribute.`
      );
    }
    const token = command.match(/[\p{L}\p{N}]{4,}/u)?.[0];
    const candidates = allTributes
      .map((tribute) => ({
        tribute,
        aliases: [tribute.name, tribute.heroId.replaceAll('-', ' ')],
      }))
      .flatMap(({ tribute, aliases }) =>
        aliases.map((alias) => ({
          tribute,
          alias,
          distance: Math.min(
            ...alias.split(/[\s-]+/).map((part) => {
              const left = token?.toLowerCase() || '';
              const right = part.toLowerCase();
              if (!left || !right) return Infinity;
              const row = Array.from({ length: right.length + 1 }, (_, index) => index);
              for (let i = 1; i <= left.length; i++) {
                let diagonal = row[0];
                row[0] = i;
                for (let j = 1; j <= right.length; j++) {
                  const above = row[j];
                  row[j] = Math.min(
                    row[j] + 1,
                    row[j - 1] + 1,
                    diagonal + Number(left[i - 1] !== right[j - 1])
                  );
                  diagonal = above;
                }
              }
              return row[right.length];
            })
          ),
        }))
      )
      .filter(({ distance }) => distance === 1)
      .sort((a, b) => a.distance - b.distance);
    const correction =
      candidates.length && candidates[0].tribute.slot !== candidates[1]?.tribute.slot
        ? ` Did you mean ${candidates[0].tribute.displayName}?`
        : '';
    throw new Error(
      `I couldn't match that to an action involving a living tribute. Include a character name and an action.${correction}`
    );
  }
  return actions;
}

export function unresolvedHungerGamesClauses(state, text, actions) {
  const command = normalizeHungerGamesInstruction(state, text);
  if (!command) return [];
  const clauses = splitHungerGamesClauses(state, command);
  return clauses.filter(
    (clause) => !actions.some((action) => action.source === clause || action.source === command)
  );
}

export function summarizeHungerGamesAction(state, action) {
  const names = (slots = action.participants || []) =>
    slots
      .map((slot) => state.tributes.find((tribute) => tribute.slot === slot)?.displayName)
      .filter(Boolean)
      .join(', ');
  const sides = action.sides?.map((side) => names(side)).filter(Boolean);
  const summaries = {
    spawnBeacon: () =>
      (state.beacon && !state.beacon.claimedBy ? 'Replace current beacon with ' : 'Deploy ') +
      (beaconRewards[action.reward]?.title || 'a random beacon') +
      (action.section ? ' in section ' + action.section : ' in a random section'),
    assist: () => 'Give first aid: ' + names(),
    advance: () => action.source,
    supply: () => supplyNames[action.supply] + ' · section ' + action.sections.join(', '),
    environment: () =>
      ({
        acid: 'Acid rain',
        beasts: 'Wild pack',
        gas: 'Poison gas',
        fire: 'Arena fire',
        meteor: 'Meteor strike',
        raiders: 'Tusken raiders',
      })[action.environmentKind] +
      ' · section ' +
      action.sections.join(', ') +
      ' · ' +
      (names() || 'empty'),
    betrayal: () => 'Break alliance and attack: ' + names(),
    fight: () => (sides?.length > 1 ? `Fight: ${sides.join(' vs. ')}` : `Fight: ${names()}`),
    allianceFight: () => `Team-up and fight: ${sides?.join(' vs. ') || names()}`,
    alliance: () => `Form an alliance: ${names()}`,
    allianceJoin: () => `Join an alliance: ${names()}`,
    refusal: () => `Refuse an alliance: ${names()}`,
    chase: () => `Chase: ${names()}`,
    hide: () => `Move to cover and recover: ${names()}`,
    move: () => `Move to ${action.location}: ${names()}`,
    eliminate: () => `Eliminate: ${names()}`,
    victory: () => `Declare victor: ${names()}`,
    healthOverride: () => `Restore previous health: ${names()}`,
    hazard: () => `Arena hazard: ${names()}`,
    injure: () => `Injure: ${names()}`,
    forcePush: () => `Force push: ${names()}`,
    forceSpeed: () => `Force speed: ${names()}`,
    forceLightning: () => `Force lightning: ${names()}`,
    forceChoke: () => `Force choke: ${names()}`,
    stealth: () => `Use stealth: ${names()}`,
    heal: () => `Heal: ${names()}`,
    revive: () => `Revive: ${names()}`,
    narration: () => `Narrate: ${action.source}`,
    proposal: () => 'Form an alliance: ' + names(),
  };
  return summaries[action.kind]?.() || `${action.kind}: ${names()}`;
}

export function resolveHungerGamesDuel(state, action, { random = Math.random } = {}) {
  const [first, second] = action.participants.map((slot) =>
    state.tributes.find((tribute) => tribute.slot === slot && tribute.alive)
  );
  if (!first || !second) throw new Error('Both duelists must still be in the arena.');
  const probability = 1 / (1 + Math.exp(-(effectivePower(first) - effectivePower(second)) / 8));
  const winner =
    action.forcedWinner === first.slot
      ? first
      : action.forcedWinner === second.slot
        ? second
        : random() < probability
          ? first
          : second;
  const loser = winner.slot === first.slot ? second : first;
  const turns = 4 + Math.floor(random() * 3);
  const closeness = Math.max(0, 1 - Math.abs(probability - 0.5) * 2);
  const damage = Math.max(24, Math.round(winner.damage * 0.72 + loser.maxHp * 0.1));
  const winnerDamage = action.damageTarget
    ? 0
    : Math.round(winner.maxHp * (0.07 + closeness * 0.16) * (0.75 + random() * 0.5));
  const losingHealth = Math.min(
    loser.hp,
    Math.round(loser.maxHp * (0.32 + closeness * 0.18 + random() * 0.08))
  );
  const inflictedDamage = action.forcedElimination
    ? { tribute: loser, amount: loser.hp }
    : action.damageTarget === first.slot
      ? { tribute: first, amount: Math.max(1, Math.min(first.hp - 1, damage)) }
      : action.damageTarget === second.slot
        ? { tribute: second, amount: Math.max(1, Math.min(second.hp - 1, damage)) }
        : { tribute: loser, amount: Math.max(1, Math.min(loser.hp, losingHealth)) };
  return {
    winner,
    loser,
    probability,
    upset: !action.forcedWinner && (winner === first ? probability < 0.5 : probability > 0.5),
    report: battleReport(
      [[first], [second]],
      [effectivePower(first), effectivePower(second)],
      [probability, 1 - probability],
      winner,
      action
    ),
    turns,
    damage,
    winnerDamage,
    losingHealth,
    inflictedDamage,
    damageTarget: action.damageTarget,
  };
}

export function finishHungerGamesDuel(state, action, result) {
  const { winner, loser, inflictedDamage } = result;
  const snapshots = action.participants
    .map((slot) => {
      const tribute = state.tributes.find((candidate) => candidate.slot === slot);
      return tribute
        ? {
            slot,
            hp: tribute.hp,
            damageTaken: tribute.damageTaken,
            alive: tribute.alive,
            status: tribute.status,
            injured: tribute.injured,
          }
        : null;
    })
    .filter(Boolean);
  const damageTarget = result.damageTarget
    ? state.tributes.find((tribute) => tribute.slot === result.damageTarget)
    : null;
  const actualDamage = damageTarget
    ? {
        tribute: damageTarget,
        amount: action.forcedElimination
          ? Math.max(1, Math.min(damageTarget.hp, inflictedDamage.amount))
          : Math.max(0, Math.min(damageTarget.hp, inflictedDamage.amount)),
      }
    : inflictedDamage;
  winner.droids = loser.droids = false;
  winner.overcharge = loser.overcharge = false;
  winner.fights++;
  loser.fights++;
  winner.wins++;
  const attacker = actualDamage.tribute === winner ? loser : winner;
  attacker.damageDealt += actualDamage.amount;
  actualDamage.tribute.hp = Math.max(0, actualDamage.tribute.hp - actualDamage.amount);
  actualDamage.tribute.damageTaken += actualDamage.amount;
  actualDamage.tribute.injured = actualDamage.tribute.hp < actualDamage.tribute.maxHp * 0.65;
  const winnerDamage = Math.min(Math.max(0, winner.hp - 1), result.winnerDamage || 0);
  if (winnerDamage && winner.slot !== actualDamage.tribute.slot) {
    winner.hp = Math.max(0, winner.hp - winnerDamage);
    winner.damageTaken += winnerDamage;
    loser.damageDealt += winnerDamage;
    winner.injured = winner.hp < winner.maxHp * 0.65;
  }

  const loserDied = action.forcedElimination === true || loser.hp <= 0;
  if (loserDied) {
    loser.alive = false;
    loser.hp = 0;
    loser.status = 'Eliminated';
    loser.eliminatedBy = winner.slot;
    winner.eliminations++;
  }
  if (actualDamage.tribute.slot === loser.slot && !loserDied) {
    loser.status = 'Wounded · recovering';
    loser.injured = true;
  } else if (actualDamage.tribute.slot === winner.slot) {
    winner.status = 'Victory · injured';
    winner.injured = true;
  }
  if (!winner.injured) winner.status = 'Victory · ready for the next event';
  state.lastBattle = { participants: snapshots };
  state.round++;
  rememberFight(state, [[winner], [loser]], [winner.slot]);
  settleHungerGames(state);
  return addEvent(state, {
    report: result.report,
    upset: result.upset,
    kind: loserDied ? 'elimination' : 'fight',
    participants: action.participants,
    winner: winner.slot,
    loser: loser.slot,
    damage: actualDamage.amount,
    text: `${winner.displayName} defeats ${loser.displayName}.${loserDied ? ` ${loser.displayName} is eliminated.` : ` ${loser.displayName} is left wounded.`}`,
    details: `${actualDamage.tribute.displayName} takes ${actualDamage.amount} damage.${winnerDamage ? ` ${winner.displayName} takes ${winnerDamage} in return.` : ''}`,
  });
}

export function resolveHungerGamesSkirmish(state, action, { random = Math.random } = {}) {
  const sides = (action.sides || action.participants.map((slot) => [slot]))
    .map((side) =>
      side
        .map((slot) => state.tributes.find((tribute) => tribute.slot === slot && tribute.alive))
        .filter(Boolean)
    )
    .filter((side) => side.length);
  if (sides.length < 2) throw new Error('A multi-sided fight needs at least two living sides.');
  const score = (side) =>
    side.reduce((total, tribute) => total + effectivePower(tribute), 0) / side.length +
    Math.min(side.length - 1, 4) * 2.5;
  const forcedSide = action.forcedWinner
    ? sides.find((side) => side.some((tribute) => tribute.slot === action.forcedWinner))
    : null;
  const scores = sides.map(score);
  let winnerSideIndex = forcedSide ? sides.indexOf(forcedSide) : -1;
  const weights = scores.map((value) => Math.exp((value - Math.max(...scores)) / 9));
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (winnerSideIndex < 0) {
    const draw = random() * total;
    let accumulated = 0;
    winnerSideIndex = weights.findIndex((weight) => {
      accumulated += weight;
      return draw <= accumulated;
    });
    if (winnerSideIndex < 0) winnerSideIndex = weights.length - 1;
  }
  const winnerSide = sides[winnerSideIndex];
  const advantage =
    scores[winnerSideIndex] - Math.max(...scores.filter((_, i) => i !== winnerSideIndex));
  const dominance = Math.max(0, Math.min(1, advantage / 40));
  const winner =
    winnerSide.find((tribute) => tribute.slot === action.forcedWinner) ||
    [...winnerSide].sort((a, b) => b.power - a.power)[0];
  const damageBySlot = new Map(action.participants.map((slot) => [slot, 0]));
  const damageDealt = new Map(action.participants.map((slot) => [slot, 0]));
  const turns = 5 + Math.floor(random() * 3);
  const exchanges = [];
  for (let turn = 0; turn < turns; turn++) {
    const opponentIndexes = sides
      .map((_, index) => index)
      .filter((index) => index !== winnerSideIndex);
    const attackerSideIndex =
      turn === turns - 1 || random() < 0.62 + dominance * 0.33
        ? winnerSideIndex
        : opponentIndexes[randomIndex(opponentIndexes.length, random)];
    const standing = (t) => t.hp > (damageBySlot.get(t.slot) || 0);
    const attackerSide = sides[attackerSideIndex].filter(standing);
    if (!attackerSide.length) continue;
    const opponentSides = sides
      .filter((_, index) => index !== attackerSideIndex)
      .map((side) => side.filter(standing))
      .filter((side) => side.length);
    if (!opponentSides.length) break;
    const targetSide = opponentSides[randomIndex(opponentSides.length, random)];
    const attacker = attackerSide[randomIndex(attackerSide.length, random)];
    const target = [...targetSide].sort(
      (a, b) =>
        (a.hp - (damageBySlot.get(a.slot) || 0)) / a.maxHp -
        (b.hp - (damageBySlot.get(b.slot) || 0)) / b.maxHp
    )[0];
    const amount = Math.max(
      8,
      Math.round(
        (8 + attacker.damage * 0.24 + random() * 12) *
          (attackerSideIndex === winnerSideIndex ? 1 + dominance * 1.25 : 1 - dominance * 0.55)
      )
    );
    const currentDamage = damageBySlot.get(target.slot) || 0;
    const actual = Math.min(
      Math.max(0, target.hp - currentDamage - (target === winner ? 1 : 0)),
      amount
    );
    damageBySlot.set(target.slot, currentDamage + actual);
    damageDealt.set(attacker.slot, (damageDealt.get(attacker.slot) || 0) + actual);
    exchanges.push({ attacker: attacker.slot, target: target.slot, amount: actual });
  }
  if (
    action.damageTarget &&
    !exchanges.some((exchange) => exchange.target === action.damageTarget)
  ) {
    const target = state.tributes.find((tribute) => tribute.slot === action.damageTarget);
    if (target?.alive) {
      const targetSideIndex = sides.findIndex((side) =>
        side.some((tribute) => tribute.slot === target.slot)
      );
      const attacker = sides
        .find((_, index) => index !== targetSideIndex)
        ?.find((tribute) => tribute.alive);
      if (attacker) {
        const amount = Math.min(
          Math.max(0, target.hp - (damageBySlot.get(target.slot) || 0)),
          Math.max(8, Math.round(attacker.damage * 0.25))
        );
        damageBySlot.set(target.slot, (damageBySlot.get(target.slot) || 0) + amount);
        damageDealt.set(attacker.slot, (damageDealt.get(attacker.slot) || 0) + amount);
        exchanges.push({ attacker: attacker.slot, target: target.slot, amount });
      }
    }
  }
  return {
    upset: !action.forcedWinner && scores[winnerSideIndex] < Math.max(...scores),
    report: battleReport(
      sides,
      scores,
      weights.map((w) => w / total),
      winner,
      action
    ),
    sides: sides.map((side) => side.map((tribute) => tribute.slot)),
    winnerSide: winnerSide.map((tribute) => tribute.slot),
    winner,
    winnerSideIndex,
    turns: exchanges.length,
    exchanges,
    damageBySlot,
    damageDealt,
  };
}

export function finishHungerGamesSkirmish(state, action, result) {
  const snapshots = action.participants
    .map((slot) => {
      const tribute = state.tributes.find((candidate) => candidate.slot === slot);
      return tribute
        ? {
            slot,
            hp: tribute.hp,
            damageTaken: tribute.damageTaken,
            alive: tribute.alive,
            status: tribute.status,
            injured: tribute.injured,
          }
        : null;
    })
    .filter(Boolean);
  for (const slot of action.participants) {
    const tribute = state.tributes.find((candidate) => candidate.slot === slot && candidate.alive);
    if (!tribute) continue;
    tribute.droids = false;
    tribute.overcharge = false;
    tribute.fights++;
    const damage = result.damageBySlot.get(slot) || 0;
    tribute.hp = Math.max(0, tribute.hp - damage);
    tribute.damageTaken += damage;
    tribute.damageDealt += result.damageDealt.get(slot) || 0;
    tribute.injured = tribute.hp < tribute.maxHp * 0.65;
    if (result.winnerSide.includes(slot)) {
      tribute.wins++;
      tribute.status = tribute.injured ? 'Victory · injured' : 'Victory · ready for the next event';
    } else {
      tribute.status = 'Wounded · recovering';
    }
    if (tribute.hp <= 0) {
      tribute.alive = false;
      tribute.status = 'Eliminated';
      const hit = result.exchanges.findLast((e) => e.target === slot && e.amount > 0);
      const attacker = state.tributes.find((t) => t.slot === hit?.attacker);
      if (attacker) {
        tribute.eliminatedBy = attacker.slot;
        attacker.eliminations++;
      }
    }
  }
  const eliminatedSlot = action.forcedEliminationTarget;
  if (action.forcedElimination && eliminatedSlot) {
    const victim = state.tributes.find(
      (tribute) => tribute.slot === eliminatedSlot && tribute.alive
    );
    if (victim) {
      victim.alive = false;
      victim.hp = 0;
      victim.status = 'Eliminated';
      victim.eliminatedBy = result.winner.slot;
      result.winner.eliminations++;
    }
  }
  state.lastBattle = { participants: snapshots };
  state.round++;
  rememberFight(
    state,
    result.sides.map((side) => side.map((slot) => state.tributes.find((t) => t.slot === slot))),
    result.winnerSide
  );
  settleHungerGames(state);
  const conditions = action.participants
    .map((slot) => state.tributes.find((tribute) => tribute.slot === slot))
    .filter(Boolean)
    .map(
      (tribute) =>
        `${tribute.displayName}: ${tribute.alive ? `${tribute.hp}/${tribute.maxHp} HP` : 'eliminated'}`
    )
    .join('; ');
  const eliminated = action.participants
    .map((slot) => state.tributes.find((tribute) => tribute.slot === slot))
    .filter((tribute) => tribute && !tribute.alive)
    .map((tribute) => tribute.displayName);
  return addEvent(state, {
    report: result.report,
    upset: result.upset,
    kind: eliminated.length ? 'elimination' : 'fight',
    participants: action.participants,
    winner: result.winner.slot,
    winners: result.winnerSide,
    damage: [...result.damageBySlot.values()].reduce((total, amount) => total + amount, 0),
    text: `${result.winner.displayName}'s side prevails.${eliminated.length ? ` ${eliminated.join(', ')} are eliminated.` : ''}`,
    details: `Condition after battle: ${conditions}.`,
  });
}

export function restoreHungerGamesHealth(state, slots) {
  const snapshots = state.lastBattle?.participants || [];
  const restored = snapshots.filter((snapshot) => slots.includes(snapshot.slot));
  if (!restored.length)
    throw new Error('There is no recent fight involving those tributes to undo damage from.');
  for (const snapshot of restored) {
    const tribute = state.tributes.find((candidate) => candidate.slot === snapshot.slot);
    if (tribute && !tribute.alive && snapshot.alive && tribute.eliminatedBy) {
      const attacker = state.tributes.find((t) => t.slot === tribute.eliminatedBy);
      if (attacker) attacker.eliminations = Math.max(0, attacker.eliminations - 1);
      tribute.eliminatedBy = null;
    }
    if (tribute) Object.assign(tribute, snapshot);
  }
  state.lastBattle = null;
  state.winner = null;
  state.finished = false;
  settleHungerGames(state);
  return restored.map((snapshot) => snapshot.slot);
}

export function applyHungerGamesHazard(state, action) {
  const affected = action.participants
    .map((slot) => state.tributes.find((tribute) => tribute.slot === slot && tribute.alive))
    .filter(Boolean);
  if (!affected.length) throw new Error('A hazard needs at least one living tribute.');
  const conditions = [];
  for (const tribute of affected) {
    const damage = Math.min(
      Math.max(0, tribute.hp - 1),
      Math.max(1, Math.round(tribute.maxHp * 0.18))
    );
    tribute.hp -= damage;
    tribute.damageTaken += damage;
    tribute.injured = true;
    tribute.status = 'Injured by an arena hazard';
    conditions.push(`${tribute.displayName}: ${tribute.hp}/${tribute.maxHp} HP`);
  }
  state.round++;
  return addEvent(state, {
    kind: 'hazard',
    participants: affected.map((tribute) => tribute.slot),
    text: action.source,
    details: `The arena hazard causes moderate injuries. ${conditions.join('; ')}.`,
  });
}

export function applyHungerGamesAbility(state, action) {
  const caster = state.tributes.find((tribute) => tribute.slot === action.caster && tribute.alive);
  if (
    !caster?.capabilities?.some((capability) => {
      const required = {
        forcePush: 'forcePush',
        forceSpeed: 'forceSpeed',
        forceLightning: 'forceLightning',
        forceChoke: 'forceChoke',
        stealth: 'stealth',
        heal: 'heal',
        revive: 'revive',
      }[action.kind];
      return capability === required;
    })
  ) {
    throw new Error('That character cannot perform this ability.');
  }
  const targets = (action.targets || [])
    .map((slot) => state.tributes.find((tribute) => tribute.slot === slot))
    .filter(Boolean);
  if (!targets.length && !['forceSpeed', 'stealth'].includes(action.kind))
    throw new Error('The ability has no valid target.');

  const details = [];
  if (['forcePush', 'forceLightning', 'forceChoke'].includes(action.kind)) {
    const damageRatio = {
      forcePush: 0.1,
      forceLightning: 0.22,
      forceChoke: 0.26,
    }[action.kind];
    for (const target of targets) {
      if (!target.alive) continue;
      const damage = Math.max(1, Math.round(target.maxHp * damageRatio));
      const actualDamage = Math.min(damage, Math.max(0, target.hp - 1));
      target.hp -= actualDamage;
      target.damageTaken += actualDamage;
      caster.damageDealt += actualDamage;
      target.injured = target.hp < target.maxHp * 0.65;
      target.status = target.injured ? 'Wounded · recovering' : 'Struck by the Force';
      details.push(`${target.displayName} takes ${actualDamage} damage`);
      if (
        action.forcedEliminationTarget === target.slot ||
        action.forcedEliminationTargets?.includes(target.slot)
      ) {
        target.alive = false;
        target.hp = 0;
        target.status = 'Eliminated';
        target.eliminatedBy = caster.slot;
        caster.eliminations++;
        details.push(`${target.displayName} is eliminated`);
      }
    }
  } else if (action.kind === 'heal') {
    for (const target of targets) {
      if (!target.alive) continue;
      const healed = Math.min(Math.round(target.maxHp * 0.3), target.maxHp - target.hp);
      target.hp += healed;
      target.injured = target.hp < target.maxHp * 0.65;
      target.status = target.injured ? 'Wounded · recovering' : 'Healed';
      details.push(
        healed
          ? `${target.displayName} recovers ${healed} HP`
          : `${target.displayName} is already at full health`
      );
    }
  } else if (action.kind === 'revive') {
    const fallen = targets.filter((tribute) => !tribute.alive);
    if (!fallen.length) throw new Error('There is no eliminated target to revive.');
    for (const target of fallen) {
      target.eliminatedBy = null;
      target.alive = true;
      target.hp = Math.max(1, Math.round(target.maxHp * 0.35));
      target.injured = true;
      target.hidden = false;
      target.status = 'Revived · critically wounded';
      details.push(`${target.displayName} returns with ${target.hp}/${target.maxHp} HP`);
    }
    caster.status = 'Revival performed';
    state.finished = false;
    state.winner = null;
  } else if (action.kind === 'stealth') {
    caster.hidden = true;
    caster.hiddenUntilRound = state.round + 3;
    caster.status = 'Cloaked · hidden';
    details.push(`${caster.displayName} is hidden until they act or are discovered`);
  } else if (action.kind === 'forceSpeed') {
    caster.status = 'Force-speed escape';
    details.push(`${caster.displayName} bursts away using the Force`);
  }

  state.round++;
  settleHungerGames(state);
  const condition = targets
    .map(
      (target) =>
        `${target.displayName}: ${target.alive ? `${target.hp}/${target.maxHp} HP` : 'eliminated'}`
    )
    .join('; ');
  const eventKind = action.kind === 'revive' ? 'revival' : action.kind;
  return addEvent(state, {
    kind: eventKind,
    participants: action.participants,
    winner: caster.slot,
    text: action.source,
    details: `${details.join('; ')}.${condition ? ` Condition: ${condition}.` : ''}`,
  });
}

export function recoverHungerGamesBetweenEvents(state, busySlots = []) {
  const busy = new Set(busySlots);
  const living = state.tributes.filter((tribute) => tribute.alive);
  for (const tribute of living) {
    if (busy.has(tribute.slot) || danger(state, tribute)) continue;
    const healer = living.some(
      (candidate) =>
        candidate.healer &&
        candidate.slot !== tribute.slot &&
        candidate.alliance &&
        candidate.alliance === tribute.alliance &&
        distanceBetween(candidate, tribute) <= 18 &&
        safeRoute(state, tribute, candidate)
    );
    const recovery = Math.round(tribute.maxHp * (healer ? 0.1 : tribute.alliance ? 0.045 : 0.015));
    const healed = Math.min(tribute.maxHp - tribute.hp, recovery);
    if (healed <= 0) continue;
    tribute.hp += healed;
    tribute.status = healer ? 'Recovering with allied medical support' : 'Recovering while idle';
  }
}

export function applyHungerGamesEvent(state, text) {
  const command = String(text || '').trim();
  if (!command) throw new Error('Describe what happens before applying the event.');
  const actions = parseHungerGamesCommand(state, command);
  if (!actions.length) throw new Error('Describe an action involving the living tributes.');
  if (state.finished && !actions.every((action) => action.kind === 'revive'))
    throw new Error('The Hunger Games have already ended. Only a valid revival can resume them.');
  return { kind: 'command', text: command, actions };
}

export function resolveHungerGamesEvent(
  state,
  { random = Math.random, improvise = false, showdown = false } = {}
) {
  if (state.finished) return null;
  const living = state.tributes.filter((tribute) => tribute.alive);
  if (living.length < 2) return null;
  if (!showdown && living.length > 2 && state.beacon) {
    const objective = beaconSuggestion(state, random);
    if (objective) return objective;
  }
  const actor = living[randomIndex(living.length, random)];
  const safety = seekSafety(state, actor);
  if (safety) return safety;
  const others = living.filter((t) => t !== actor);
  const trait = personality(actor);
  const visibility =
    !state.survival || trait === 'scout'
      ? 18
      : { Dusk: 15, Night: 12, Dawn: 16, Day: 18 }[phase(state.round)];
  if (!showdown && others.some((t) => t.hp < t.maxHp * 0.54)) {
    const help = aidDecision(state, actor, others, random());
    if (help) return help;
  }
  const allied = (t) => !!actor.alliance && actor.alliance === t.alliance;
  const enemies = others.filter((t) => !allied(t));
  const pool = enemies.length ? enemies : others;
  const near = (t) => distanceBetween(actor, t) <= visibility && safeRoute(state, actor, t);
  const options = pool.filter(near);
  const allies = others.filter((t) => allied(t) && near(t));
  function move(target, retreat) {
    const destination = localStep(state, actor, target, retreat);
    const text = danger(state, actor)
      ? actor.displayName + ' seeks shelter.'
      : actor.displayName +
        (retreat ? ' backs away from ' : ' closes in on ') +
        target.displayName +
        '.';
    return {
      kind: 'suggested',
      text,
      actions: [
        { kind: 'advance', participants: [actor.slot], destination, source: text, local: true },
      ],
    };
  }
  if (!options.length) {
    const closest = pool.sort((a, b) => distanceBetween(actor, a) - distanceBetween(actor, b))[0];
    return move(closest, false);
  }
  const rival = (t) =>
    bond(actor, t)?.avenging ||
    bond(actor, t)?.trust <= -30 ||
    actor.betrayedBy?.includes(t.slot) ||
    t.betrayedBy?.includes(actor.slot);
  const weights = options.map(
    (t) =>
      Math.exp(-distanceBetween(actor, t) / 6) * (rival(t) ? 2 : trust(actor, t) > 0.8 ? 1.6 : 1)
  );
  let draw = random() * weights.reduce((sum, w) => sum + w, 0);
  const target = options.find((t, i) => (draw -= weights[i]) <= 0) || options.at(-1);
  const choice = random();
  if (showdown || (living.length === 2 && state.round > 6)) {
    const text =
      actor.displayName + (allied(target) ? ' betrays ' : ' faces ') + target.displayName;
    return {
      kind: 'suggested',
      text,
      actions: [
        {
          kind: allied(target) ? 'betrayal' : 'fight',
          participants: [actor.slot, target.slot],
          source: text,
          explicitSides: true,
          showdown: true,
          forcedElimination: true,
          local: true,
        },
      ],
    };
  }
  const uneasy = allies.filter(
    (ally) => choice < (trait === 'schemer' ? 0.28 : 0.16) * (1 - trust(actor, ally))
  );
  if ((improvise || (trait === 'schemer' && state.round > 4)) && uneasy.length) {
    const ally = uneasy[randomIndex(uneasy.length, random)];
    const text = actor.displayName + ' betrays ' + ally.displayName;
    return {
      kind: 'suggested',
      text,
      actions: [
        { kind: 'betrayal', participants: [actor.slot, ally.slot], source: text, local: true },
      ],
    };
  }
  const fallenTribute = state.tributes.find((t) => !t.alive && near(t));
  const affinity =
    Math.min(trust(actor, target), trust(target, actor)) *
    (actor.goal === 'partner' && !actor.alliance ? 1.1 : 1);
  const fear = trait === 'hunter' ? 0.58 : trait === 'scout' ? 0.94 : 0.78;
  const history = bond(actor, target);
  let text;
  let kind = 'proposal';
  if (allied(target)) {
    if (choice < 0.02) {
      kind = 'betrayal';
      text = actor.displayName + ' betrays ' + target.displayName;
    } else return move(target, true);
  } else if (rival(target)) {
    if (
      !showdown &&
      effectivePower(actor) < effectivePower(target) * fear &&
      choice < (history?.losses ? 0.72 : 0.45)
    )
      return move(target, true);
    kind = 'fight';
    text = actor.displayName + ' ' + decisionReason(actor, target) + ' ' + target.displayName + '.';
  } else if (
    state.beacon &&
    !state.beacon.claimedBy &&
    distanceBetween(target, state.beacon) < 9 &&
    ['hunter', 'schemer'].includes(trait) &&
    choice < 0.58
  ) {
    kind = 'fight';
    text = actor.displayName + ' ambushes ' + target.displayName + ' at the beacon.';
  } else if (improvise && choice < 0.24) {
    kind = 'fight';
    text = actor.displayName + ' ambushes ' + target.displayName + ' before they can react.';
  } else if (choice < affinity || (improvise && affinity > 0 && choice < 0.4 && choice >= 0.24)) {
    text = history?.debt
      ? actor.displayName + ' teams up with ' + target.displayName + ' after their rescue.'
      : actor.displayName + ' and ' + target.displayName + ' agree to team up.';
  } else if (improvise && choice < 0.66) {
    kind = 'chase';
    text = actor.displayName + ' chases ' + target.displayName + ' toward cover.';
  } else if (improvise && choice < 0.84) {
    return move(target, true);
  } else if (improvise && choice < 0.94) {
    kind = 'hazard';
    text = 'Falling debris injures ' + actor.displayName + ' and ' + target.displayName + '.';
  } else if (choice < 0.5 && effectivePower(actor) < effectivePower(target) * fear) {
    return move(target, true);
  } else if (actor.capabilities?.includes('revive') && fallenTribute && choice > 0.98) {
    kind = 'revive';
    text = actor.displayName + ' revives ' + fallenTribute.displayName + '.';
  } else if (
    actor.capabilities?.includes('heal') &&
    actor.hp < actor.maxHp * 0.8 &&
    choice > 0.95
  ) {
    kind = 'heal';
    text = actor.displayName + ' heals.';
  } else if (actor.capabilities?.includes('forceLightning') && choice > 0.97) {
    kind = 'forceLightning';
    text = actor.displayName + ' uses Force lightning on ' + target.displayName + '.';
  } else if (actor.capabilities?.includes('forceChoke') && choice > 0.95) {
    kind = 'forceChoke';
    text = actor.displayName + ' force-chokes ' + target.displayName + '.';
  } else if (actor.capabilities?.includes('stealth') && choice > 0.89 && choice <= 0.91) {
    kind = 'stealth';
    text = actor.displayName + ' turns invisible and hides.';
  } else if (actor.capabilities?.includes('forceSpeed') && choice > 0.91 && choice <= 0.93) {
    kind = 'forceSpeed';
    text = actor.displayName + ' uses Force speed to escape.';
  } else if (actor.capabilities?.includes('forcePush') && choice > 0.93) {
    kind = 'forcePush';
    text = actor.displayName + ' Force-pushes ' + target.displayName + '.';
  } else {
    kind = 'fight';
    text = actor.displayName + ' confronts ' + target.displayName + '.';
  }
  const ability = actor.capabilities?.includes(kind);
  const abilityTarget =
    kind === 'revive'
      ? fallenTribute
      : ['heal', 'stealth', 'forceSpeed'].includes(kind)
        ? actor
        : target;
  return {
    kind: 'suggested',
    text,
    actions: [
      {
        kind,
        local: true,
        ...(kind === 'fight' ? { autonomous: true, protectedSlot: target.slot } : {}),
        participants: ability
          ? [...new Set([actor.slot, abilityTarget.slot])]
          : [actor.slot, target.slot],
        ...(ability ? { caster: actor.slot, targets: [abilityTarget.slot] } : {}),
        source: text,
      },
    ],
  };
}
