const MAX_TRIBUTES = 24;
const randomIndex = (length, random) =>
  Math.min(length - 1, Math.max(0, Math.floor((Number(random()) || 0) * length)));

function powerRating(hero) {
  return (
    (Number(hero.health) || 100) * 0.35 +
    (Number(hero.damage) || 30) * 0.75 +
    (Number(hero.speed) || 5) * 2.5 +
    (hero.force ? 18 : 0) +
    (hero.melee ? 10 : 0)
  );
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
  { count = 12, duplicates = true, random = Math.random, picks = [] } = {}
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
      power: powerRating(hero),
      wins: 0,
      fights: 0,
      damageDealt: 0,
      damageTaken: 0,
      eliminations: 0,
    };
  });
  return { tributes, events: [], finished: false, winner: null, round: 0 };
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

function findMentionedTributes(state, text) {
  const mentions = [];
  const candidates = state.tributes
    .filter((tribute) => tribute.alive)
    .flatMap((tribute) => [
      { tribute, alias: tribute.displayName },
      { tribute, alias: tribute.name },
      { tribute, alias: tribute.heroId.replaceAll('-', ' ') },
    ])
    .sort((a, b) => b.alias.length - a.alias.length);
  for (const { tribute, alias } of candidates) {
    if (mentions.some((mention) => mention.slot === tribute.slot)) continue;
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'iu').exec(text);
    if (match) mentions.push({ ...tribute, mentionIndex: match.index + match[1].length });
  }
  return mentions.sort((a, b) => a.mentionIndex - b.mentionIndex);
}

export function parseHungerGamesCommand(state, text) {
  const command = String(text || '').trim();
  if (!command) return [];
  const clauses = command
    .split(/\s+(?:and\s+(?=[A-Z])|then|after that|next)\s+|[.!?;\n]+\s*/i)
    .map((clause) => clause.trim())
    .filter(Boolean);
  const actions = [];
  for (const clause of clauses) {
    const tributes = findMentionedTributes(state, clause);
    const lower = clause.toLowerCase();
    const participants = tributes.slice(0, 2);
    const allyAction = /\b(team(?:s)? up|ally|alliance|join forces|travel together)\b/.test(lower);
    const explicitWinner = tributes.find((tribute) =>
      /\b(wins?|prevails|defeats?|beats?|kills?|eliminates?|takes? out|is (?:the )?winner|is victorious|comes out on top)\b/i.test(
        clause.slice(tribute.mentionIndex)
      )
    );
    const explicitLoser = tributes.find((tribute) =>
      /\b(loses? to|is defeated by)\b/i.test(clause.slice(tribute.mentionIndex))
    );
    const explicitlyKilled = tributes.find((tribute) =>
      /\b(dies|is killed|is eliminated)\b/i.test(clause.slice(tribute.mentionIndex))
    );
    const combatAction =
      /\b(fight|fights|fighting|attack|attacks|attacking|duel|duels|battle|battles|kill|kills|eliminate|eliminates|defeat|defeats|beat|beats|take out|wins?|loses?|prevails)\b/.test(
        lower
      );
    if (participants.length >= 2 && allyAction) {
      actions.push({
        kind: 'alliance',
        participants: participants.map((tribute) => tribute.slot),
        source: clause,
      });
      continue;
    }
    if (
      participants.length >= 2 &&
      (combatAction || /\b(hurt|injure|wound|damage)\b/.test(lower))
    ) {
      const forcedWinner = explicitWinner
        ? explicitWinner.slot
        : explicitLoser
          ? participants.find((tribute) => tribute.slot !== explicitLoser.slot)?.slot
          : explicitlyKilled
            ? participants.find((tribute) => tribute.slot !== explicitlyKilled.slot)?.slot
            : /\b(kill|kills|eliminate|eliminates|defeat|defeats|beat|beats|take out)\b/.test(lower)
              ? participants[0].slot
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
      actions.push({
        kind: 'fight',
        participants: participants.map((tribute) => tribute.slot),
        forcedWinner,
        forcedElimination:
          /\b(kill|kills|eliminate|eliminates|take out)\b/.test(lower) || !!explicitlyKilled,
        damageTarget,
        source: clause,
      });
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
    if (participants.length === 1 && /\b(eliminated|is out|dies|is killed)\b/i.test(clause)) {
      actions.push({
        kind: 'eliminate',
        participants: [participants[0].slot],
        source: clause,
      });
      continue;
    }
    if (participants.length === 1 && /\b(hurt|injured|wounded|takes? damage)\b/i.test(clause)) {
      actions.push({
        kind: 'injure',
        participants: [participants[0].slot],
        source: clause,
      });
      continue;
    }
    if (participants.length === 1 && /\b(hide|hide|escape|run|retreat|recover)\b/.test(lower)) {
      actions.push({ kind: 'hide', participants: [participants[0].slot], source: clause });
    } else {
      actions.push({
        kind: 'narration',
        participants: tributes.map((tribute) => tribute.slot),
        source: clause,
      });
    }
  }
  return actions;
}

export function resolveHungerGamesDuel(state, action, { random = Math.random } = {}) {
  const [first, second] = action.participants.map((slot) =>
    state.tributes.find((tribute) => tribute.slot === slot && tribute.alive)
  );
  if (!first || !second) throw new Error('Both duelists must still be in the arena.');
  const probability = 1 / (1 + Math.exp(-(first.power - second.power) / 3.5));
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
  const damage = Math.max(
    8,
    Math.round(12 + winner.damage * 0.34 + random() * 14 - loser.power * 0.025)
  );
  const losingHealth = Math.min(loser.hp - 1, Math.round(8 + loser.damage * 0.18 + random() * 14));
  const inflictedDamage =
    action.damageTarget === first.slot
      ? { tribute: first, amount: Math.max(1, Math.min(first.hp - 1, damage)) }
      : action.damageTarget === second.slot
        ? { tribute: second, amount: Math.max(1, Math.min(second.hp - 1, damage)) }
        : { tribute: loser, amount: Math.max(1, loser.hp) };
  return {
    winner,
    loser,
    probability,
    turns,
    damage,
    losingHealth,
    inflictedDamage,
    damageTarget: action.damageTarget,
  };
}

export function finishHungerGamesDuel(state, action, result) {
  const { winner, loser, inflictedDamage } = result;
  const damageTarget = result.damageTarget
    ? state.tributes.find((tribute) => tribute.slot === result.damageTarget)
    : null;
  const actualDamage = damageTarget
    ? {
        tribute: damageTarget,
        amount: Math.max(1, Math.min(damageTarget.hp - 1, inflictedDamage.amount)),
      }
    : inflictedDamage;
  const loserDied =
    action.forcedElimination === true ||
    (!damageTarget && actualDamage.tribute.slot === loser.slot);
  winner.fights++;
  loser.fights++;
  winner.wins++;
  winner.damageDealt += actualDamage.amount;
  actualDamage.tribute.hp = Math.max(0, actualDamage.tribute.hp - actualDamage.amount);
  actualDamage.tribute.damageTaken += actualDamage.amount;
  actualDamage.tribute.injured = actualDamage.tribute.hp < actualDamage.tribute.maxHp * 0.65;

  if (loserDied) {
    loser.alive = false;
    loser.hp = 0;
    loser.status = 'Eliminated';
    winner.eliminations++;
  } else if (!damageTarget && loser.slot !== actualDamage.tribute.slot) {
    loser.hp = Math.max(1, loser.hp - result.losingHealth);
    loser.damageTaken += result.losingHealth;
    loser.injured = loser.hp < loser.maxHp * 0.65;
    loser.status = 'Wounded · recovering';
  }
  if (actualDamage.tribute.slot === loser.slot && !loserDied) {
    loser.status = 'Wounded · recovering';
    loser.injured = true;
  } else if (actualDamage.tribute.slot === winner.slot) {
    winner.status = 'Victory · injured';
    winner.injured = true;
  }
  if (!winner.injured) winner.status = 'Victory · ready for the next event';
  state.round++;
  if (state.tributes.filter((tribute) => tribute.alive).length <= 1) {
    state.finished = true;
    state.winner = state.tributes.find((tribute) => tribute.alive) || null;
    if (state.winner) state.winner.status = 'Arena victor';
  }
  return addEvent(state, {
    kind: loserDied ? 'elimination' : 'fight',
    participants: action.participants,
    winner: winner.slot,
    loser: loser.slot,
    damage: actualDamage.amount,
    text: `${winner.displayName} defeats ${loser.displayName}.${loserDied ? ` ${loser.displayName} is eliminated.` : ` ${loser.displayName} is left wounded.`}`,
    details: `${actualDamage.tribute.displayName} takes ${actualDamage.amount} damage.`,
  });
}

export function applyHungerGamesEvent(state, text) {
  const command = String(text || '').trim();
  if (!command) throw new Error('Describe what happens before applying the event.');
  if (state.finished) throw new Error('The Hunger Games have already ended.');
  const actions = parseHungerGamesCommand(state, command);
  if (!actions.length) throw new Error('Describe an action involving the living tributes.');
  return { kind: 'command', text: command, actions };
}

export function resolveHungerGamesEvent(state, { random = Math.random } = {}) {
  if (state.finished) return null;
  const living = state.tributes.filter((tribute) => tribute.alive);
  if (living.length < 2) return null;
  const actor = living[randomIndex(living.length, random)];
  const target =
    living.find(
      (tribute) =>
        tribute.slot !== actor.slot &&
        tribute.alliance !== actor.alliance &&
        !actor.alliance &&
        !tribute.alliance
    ) || living.find((tribute) => tribute.slot !== actor.slot);
  if (!target) return null;
  return {
    kind: 'suggested',
    text: `${actor.displayName} fights ${target.displayName}.`,
    actions: [
      {
        kind: 'fight',
        participants: [actor.slot, target.slot],
        forcedWinner: null,
        damageTarget: null,
        source: `${actor.displayName} fights ${target.displayName}.`,
      },
    ],
  };
}
