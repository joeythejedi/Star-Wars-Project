const MAX_TRIBUTES = 24;
const randomIndex = (length, random) =>
  Math.min(length - 1, Math.max(0, Math.floor((Number(random()) || 0) * length)));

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
  if (hero.force) return hero.side === 'dark' ? 'sith' : 'jedi';
  return hero.side === 'dark' ? 'sith' : 'independent';
}

export function settleHungerGames(state) {
  const living = state.tributes.filter((tribute) => tribute.alive);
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
      team: allianceGroup(hero),
      healer: ['barriss', 'plo', 'shaakti'].includes(hero.id),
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
    .flatMap((tribute) => {
      const aliases = [
        tribute.displayName,
        tribute.name,
        tribute.heroId.replaceAll('-', ' '),
        tribute.name.split(/\s+/).at(-1),
      ];
      if (tribute.heroId === 'obiwan') aliases.push('Kenobi', 'Obi Wan');
      if (tribute.heroId === 'plo') aliases.push('Plo Koon');
      if (tribute.heroId === 'luminara') aliases.push('Luminara Unduli');
      if (tribute.heroId === 'shaakti') aliases.push('Shaak Ti');
      if (tribute.heroId === 'cadbane') aliases.push('Cad Bane');
      return [...new Set(aliases)].map((alias) => ({ tribute, alias }));
    })
    .sort((a, b) => b.alias.length - a.alias.length);
  for (const { tribute, alias } of candidates) {
    if (mentions.some((mention) => mention.slot === tribute.slot)) continue;
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'iu').exec(text);
    if (match) mentions.push({ ...tribute, mentionIndex: match.index + match[1].length });
  }
  const normalize = (value) => value.toLocaleLowerCase().replace(/[^a-z0-9]/g, '');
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
    if (token[0].length < 5) continue;
    const word = normalize(token[0]);
    const possible = candidates
      .filter(({ tribute, alias }) => {
        if (mentions.some((mention) => mention.slot === tribute.slot)) return false;
        return alias.split(/[\s-]+/).some((part) => {
          const value = normalize(part);
          return (
            value.length >= 5 &&
            distance(word, value) <= (word.length >= 7 && value.length >= 7 ? 2 : 1)
          );
        });
      })
      .map(({ tribute }) => tribute);
    const unique = [...new Map(possible.map((tribute) => [tribute.slot, tribute])).values()];
    if (unique.length === 1)
      mentions.push({ ...unique[0], mentionIndex: token.index, correctedAlias: token[0] });
  }
  return mentions.sort((a, b) => a.mentionIndex - b.mentionIndex);
}

function splitHungerGamesClauses(state, command) {
  const sentences = command
    .split(/\s+\b(?:then|after that|next)\b\s+|[.!?;\n]+\s*/i)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const clauses = [];
  const startsWithActionTribute = (text) =>
    findMentionedTributes(state, text).some((tribute) => tribute.mentionIndex === 0) &&
    /\b(fights?|attacks?|duels?|battles?|kills?|eliminates?|defeats?|beats?|hides?|runs?|retreats?|escapes?|recovers?|teams? up|allies|joins? forces|joins? (?:the|an?) alliance|takes? damage|is injured|is wounded)\b/i.test(
      text
    );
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

export function parseHungerGamesCommand(state, text) {
  const command = String(text || '').trim();
  if (!command) return [];
  const clauses = splitHungerGamesClauses(state, command);
  const actions = [];
  for (const clause of clauses) {
    const tributes = findMentionedTributes(state, clause);
    const lower = clause.toLowerCase();
    const participants = tributes;
    const allyAction =
      /\b(team(?:s)? up|ally|join forces|travel together|form(?:s|ed)? (?:an? )?alliance|join(?:s|ed)? (?:(?:the|an?) )?(?:team|alliance))\b/.test(
        lower
      );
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
      /\b(fight|fights|fighting|attack|attacks|attacking|duel|duels|battle|battles|kill|kills|eliminate|eliminates|defeat|defeats|beat|beats|take out|wins?|loses?|prevails|confronts?|clashes?|faces? off)\b/.test(
        lower
      );
    if (participants.length >= 1 && allyAction) {
      actions.push({
        kind: participants.length === 1 ? 'allianceJoin' : 'alliance',
        participants: participants.map((tribute) => tribute.slot),
        source: clause,
      });
      continue;
    }
    const fightVerb =
      /\b(fight|fights|fighting|attack|attacks|attacking|duel|duels|battle|battles|confronts?|clashes?|faces? off)\b/i.exec(
        clause
      );
    const versus = /\b(?:versus|vs\.?|against)\b/i.exec(clause);
    let sides = null;
    if (participants.length >= 2 && versus) {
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
        sides: (sides || participants.map((tribute) => [tribute])).map((side) =>
          side.map((tribute) => tribute.slot)
        ),
        forcedWinner,
        forcedElimination:
          /\b(kill|kills|eliminate|eliminates|take out)\b/.test(lower) || !!explicitlyKilled,
        forcedEliminationTarget:
          explicitlyKilled?.slot ||
          (/\b(kill|kills|eliminate|eliminates|take out)\b/.test(lower)
            ? participants.find((tribute) => tribute.slot !== forcedWinner)?.slot
            : null),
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
    if (
      participants.length === 1 &&
      /\b(hide|escape|run|retreat|recover|move|head|go|travel)\b/.test(lower)
    ) {
      actions.push({ kind: 'hide', participants: [participants[0].slot], source: clause });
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

export function resolveHungerGamesDuel(state, action, { random = Math.random } = {}) {
  const [first, second] = action.participants.map((slot) =>
    state.tributes.find((tribute) => tribute.slot === slot && tribute.alive)
  );
  if (!first || !second) throw new Error('Both duelists must still be in the arena.');
  const probability = 1 / (1 + Math.exp(-(first.power - second.power) / 8));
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
  const closeness = Math.max(0, 1 - Math.abs(probability - 0.5) * 2);
  const winnerDamage = action.damageTarget
    ? 0
    : Math.round(winner.maxHp * (0.015 + closeness * 0.13) * (0.65 + random() * 0.7));
  const losingHealth = Math.min(loser.hp - 1, Math.round(8 + loser.damage * 0.18 + random() * 14));
  const inflictedDamage =
    action.damageTarget === first.slot
      ? { tribute: first, amount: Math.max(1, Math.min(first.hp - 1, damage)) }
      : action.damageTarget === second.slot
        ? { tribute: second, amount: Math.max(1, Math.min(second.hp - 1, damage)) }
        : { tribute: loser, amount: Math.max(1, Math.min(loser.hp, losingHealth)) };
  return {
    winner,
    loser,
    probability,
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
  winner.fights++;
  loser.fights++;
  winner.wins++;
  winner.damageDealt += actualDamage.amount;
  actualDamage.tribute.hp = Math.max(0, actualDamage.tribute.hp - actualDamage.amount);
  actualDamage.tribute.damageTaken += actualDamage.amount;
  actualDamage.tribute.injured = actualDamage.tribute.hp < actualDamage.tribute.maxHp * 0.65;
  const winnerDamage = Math.min(Math.max(0, winner.hp - 1), result.winnerDamage || 0);
  if (winnerDamage && winner.slot !== actualDamage.tribute.slot) {
    winner.hp = Math.max(0, winner.hp - winnerDamage);
    winner.damageTaken += winnerDamage;
    winner.injured = winner.hp < winner.maxHp * 0.65;
  }

  const loserDied = action.forcedElimination === true || loser.hp <= 0;
  if (loserDied) {
    loser.alive = false;
    loser.hp = 0;
    loser.status = 'Eliminated';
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
  settleHungerGames(state);
  return addEvent(state, {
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
    side.reduce((total, tribute) => total + tribute.power + (tribute.hp / tribute.maxHp) * 5, 0) /
      side.length +
    Math.min(side.length - 1, 4) * 2.5;
  const forcedSide = action.forcedWinner
    ? sides.find((side) => side.some((tribute) => tribute.slot === action.forcedWinner))
    : null;
  const scores = sides.map(score);
  let winnerSideIndex = forcedSide ? sides.indexOf(forcedSide) : -1;
  if (winnerSideIndex < 0) {
    const weights = scores.map((value) => Math.exp((value - Math.max(...scores)) / 9));
    const draw = random() * weights.reduce((sum, weight) => sum + weight, 0);
    let accumulated = 0;
    winnerSideIndex = weights.findIndex((weight) => {
      accumulated += weight;
      return draw <= accumulated;
    });
    if (winnerSideIndex < 0) winnerSideIndex = weights.length - 1;
  }
  const winnerSide = sides[winnerSideIndex];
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
      turn === turns - 1 || random() < 0.62
        ? winnerSideIndex
        : opponentIndexes[randomIndex(opponentIndexes.length, random)];
    const attackerSide = sides[attackerSideIndex];
    const opponentSides = sides.filter((_, index) => index !== attackerSideIndex);
    const targetSide = opponentSides[randomIndex(opponentSides.length, random)];
    const attacker = attackerSide[randomIndex(attackerSide.length, random)];
    const target = [...targetSide].sort(
      (a, b) =>
        (a.hp - (damageBySlot.get(a.slot) || 0)) / a.maxHp -
        (b.hp - (damageBySlot.get(b.slot) || 0)) / b.maxHp
    )[0];
    const amount = Math.max(8, Math.round(8 + attacker.damage * 0.24 + random() * 12));
    const currentDamage = damageBySlot.get(target.slot) || 0;
    const actual = Math.min(Math.max(0, target.hp - currentDamage), amount);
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
      result.winner.eliminations++;
    }
  }
  state.lastBattle = { participants: snapshots };
  state.round++;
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
    if (tribute) Object.assign(tribute, snapshot);
  }
  state.lastBattle = null;
  state.winner = null;
  state.finished = false;
  settleHungerGames(state);
  return restored.map((snapshot) => snapshot.slot);
}

export function recoverHungerGamesBetweenEvents(state, busySlots = []) {
  const busy = new Set(busySlots);
  const living = state.tributes.filter((tribute) => tribute.alive);
  for (const tribute of living) {
    if (busy.has(tribute.slot)) continue;
    const healer = living.some(
      (candidate) =>
        candidate.healer &&
        candidate.slot !== tribute.slot &&
        candidate.alliance &&
        candidate.alliance === tribute.alliance
    );
    const recovery = Math.round(tribute.maxHp * (healer ? 0.06 : 0.015));
    const healed = Math.min(tribute.maxHp - tribute.hp, recovery);
    if (healed <= 0) continue;
    tribute.hp += healed;
    tribute.status = healer ? 'Recovering with allied medical support' : 'Recovering while idle';
  }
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
  const options = living.filter((tribute) => tribute.slot !== actor.slot);
  const target = options[randomIndex(options.length, random)];
  if (!target) return null;
  const alreadyAllied = actor.alliance && actor.alliance === target.alliance;
  const compatible = alreadyAllied || (actor.team !== 'independent' && actor.team === target.team);
  const choice = random();
  let text;
  if (alreadyAllied && choice < 0.16) {
    text = `${actor.displayName} betrays ${target.displayName} and attacks them.`;
  } else if (compatible && choice < 0.62) {
    text = `${actor.displayName} and ${target.displayName} agree to team up.`;
  } else if (compatible && choice < 0.77) {
    text = `${actor.displayName} refuses ${target.displayName}'s offer to team up.`;
  } else if (!compatible && choice < 0.16) {
    text = `${actor.displayName} and ${target.displayName} unexpectedly agree to team up.`;
  } else if (choice < 0.34) {
    text = `${actor.displayName} slips into the trees to hide and recover.`;
  } else {
    text = `${actor.displayName} confronts ${target.displayName}.`;
  }
  return {
    kind: 'suggested',
    text,
    actions: [
      {
        kind: alreadyAllied && choice < 0.16 ? 'fight' : 'proposal',
        participants: [actor.slot, target.slot],
        source: text,
      },
    ],
  };
}
