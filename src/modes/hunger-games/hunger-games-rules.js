const MAX_TRIBUTES = 24;

function randomIndex(length, random) {
  const value = Number(random());
  return Math.min(
    length - 1,
    Math.max(0, Math.floor((Number.isFinite(value) ? value : 0) * length))
  );
}

function finishIfComplete(state) {
  const living = state.tributes.filter((tribute) => tribute.alive);
  if (living.length <= 1) {
    state.finished = true;
    state.winner = living[0] || null;
  }
  return living;
}

function addEvent(state, event) {
  state.events.push({ id: state.events.length + 1, ...event });
  finishIfComplete(state);
  return event;
}

export function createHungerGames(
  roster,
  { count = 12, duplicates = true, random = Math.random } = {}
) {
  const pool = roster.filter((hero) => hero && typeof hero.id === 'string' && hero.name);
  if (!pool.length) throw new Error('The Hunger Games roster is empty.');

  const requested = Number.isFinite(Number(count)) ? Math.floor(Number(count)) : 12;
  const tributeCount = Math.min(
    MAX_TRIBUTES,
    Math.max(2, requested),
    duplicates ? MAX_TRIBUTES : pool.length
  );
  const remaining = [...pool];
  const nameCounts = new Map();
  const tributes = Array.from({ length: tributeCount }, (_, index) => {
    const heroIndex = randomIndex(duplicates ? pool.length : remaining.length, random);
    const hero = duplicates ? pool[heroIndex] : remaining.splice(heroIndex, 1)[0];
    const copy = (nameCounts.get(hero.id) || 0) + 1;
    nameCounts.set(hero.id, copy);
    return {
      slot: index + 1,
      heroId: hero.id,
      name: hero.name,
      displayName: copy > 1 ? `${hero.name} · ${copy}` : hero.name,
      hp: 100,
      alive: true,
      injured: false,
      alliance: null,
      x: Math.cos((index / tributeCount) * Math.PI * 2) * 22,
      z: Math.sin((index / tributeCount) * Math.PI * 2) * 22,
      status: 'Waiting at the arena boundary',
      damage: Math.max(12, Math.min(60, Number(hero.damage) || 30)),
      speed: Math.max(3, Math.min(9, Number(hero.speed) || 5)),
    };
  });
  return { tributes, events: [], finished: false, winner: null, round: 0 };
}

export function hungerGamesSuggestions(state) {
  const living = state.tributes.filter((tribute) => tribute.alive);
  if (living.length < 2) return [];
  const vulnerable = [...living].sort((a, b) => a.hp - b.hp)[0];
  const likelyAlly = living.find(
    (tribute) => tribute.slot !== vulnerable.slot && (tribute.alliance || !vulnerable.alliance)
  );
  const rival =
    living.find(
      (tribute) => tribute.slot !== vulnerable.slot && tribute.alliance !== vulnerable.alliance
    ) || living.find((tribute) => tribute.slot !== vulnerable.slot);
  const suggestions = [
    `${vulnerable.displayName} tries to hide and recover.`,
    likelyAlly ? `${vulnerable.displayName} asks ${likelyAlly.displayName} to team up.` : '',
    rival ? `Let ${rival.displayName} confront ${vulnerable.displayName}.` : '',
  ];
  return suggestions.filter(Boolean);
}

export function resolveHungerGamesEvent(state, { random = Math.random } = {}) {
  if (state.finished) return null;
  const living = state.tributes.filter((tribute) => tribute.alive);
  if (living.length < 2) {
    finishIfComplete(state);
    return null;
  }

  state.round++;
  const actor = living[randomIndex(living.length, random)];
  const others = living.filter((tribute) => tribute.slot !== actor.slot);
  const target = others[randomIndex(others.length, random)];
  const chance = Number(random());

  if (actor.hp <= 40 && chance < 0.5) {
    const recovered = Math.min(12, 100 - actor.hp);
    actor.hp += recovered;
    actor.injured = actor.hp < 70;
    actor.status = 'Hiding and trying to recover';
    return addEvent(state, {
      kind: 'hide',
      participants: [actor.slot],
      text: `${actor.displayName} slips into cover and waits for the danger to pass.`,
      details: `${actor.displayName} recovers ${recovered} health.`,
    });
  }

  if (chance < 0.25 && !actor.alliance && !target.alliance) {
    const allianceId = `alliance-${actor.slot}-${target.slot}`;
    actor.alliance = target.alliance = allianceId;
    actor.status = target.status = 'Travelling together';
    return addEvent(state, {
      kind: 'alliance',
      participants: [actor.slot, target.slot],
      text: `${actor.displayName} cautiously proposes an alliance with ${target.displayName}. They agree to watch each other's backs—for now.`,
      details: 'A temporary alliance forms.',
    });
  }

  const attack = Math.round(12 + actor.damage * 0.25 + Number(random()) * 20);
  target.hp = Math.max(0, target.hp - attack);
  target.injured = target.hp < 65;
  actor.status = `Closing in on ${target.displayName}`;
  target.status = target.hp ? 'Wounded and looking for cover' : 'Eliminated';
  const eliminated = target.hp === 0;
  if (eliminated) target.alive = false;
  return addEvent(state, {
    kind: eliminated ? 'elimination' : 'fight',
    participants: [actor.slot, target.slot],
    text: eliminated
      ? `${actor.displayName} catches ${target.displayName} in the open. After a desperate struggle, ${target.displayName} is eliminated.`
      : `${actor.displayName} attacks ${target.displayName}. ${target.displayName} is hurt, breaks away, and searches for cover.`,
    details: `${target.displayName}: ${target.hp} health remaining.`,
  });
}

function matchingTributes(state, text) {
  const lower = text.toLowerCase();
  return state.tributes
    .filter(
      (tribute) =>
        lower.includes(tribute.displayName.toLowerCase()) ||
        lower.includes(tribute.name.toLowerCase())
    )
    .sort((a, b) => b.name.length - a.name.length);
}

export function applyHungerGamesEvent(
  state,
  text,
  { outcome = 'narrate', tributeSlot = null } = {}
) {
  const instruction = String(text || '').trim();
  if (!instruction) throw new Error('Describe what happens before applying the event.');
  if (state.finished) throw new Error('The Hunger Games have already ended.');

  const living = state.tributes.filter((tribute) => tribute.alive);
  const selected = living.find((tribute) => tribute.slot === Number(tributeSlot));
  const named = matchingTributes(state, instruction).filter((tribute) => tribute.alive);

  if (outcome === 'winner') {
    if (!selected) throw new Error('Choose a living tribute to declare the winner.');
    for (const tribute of living) {
      if (tribute.slot === selected.slot) continue;
      tribute.alive = false;
      tribute.hp = 0;
      tribute.status = 'Eliminated';
    }
    selected.hp = Math.max(1, selected.hp);
    selected.status = 'Victor';
    return addEvent(state, {
      kind: 'victory',
      participants: [selected.slot],
      text: instruction,
      details: `${selected.displayName} is the victor.`,
    });
  }

  if (outcome === 'eliminate' || outcome === 'injure') {
    if (!selected)
      throw new Error(
        `Choose a living tribute to ${outcome === 'eliminate' ? 'eliminate' : 'injure'}.`
      );
    if (outcome === 'eliminate') {
      selected.alive = false;
      selected.hp = 0;
      selected.status = 'Eliminated';
    } else {
      selected.hp = Math.max(1, selected.hp - 35);
      selected.injured = true;
      selected.status = 'Wounded';
    }
    return addEvent(state, {
      kind: outcome,
      participants: [selected.slot],
      text: instruction,
      details: `${selected.displayName}: ${selected.hp} health remaining.`,
    });
  }

  const lower = instruction.toLowerCase();
  let kind = 'narration';
  if (/\b(team up|ally|alliance|join forces)\b/.test(lower) && named.length >= 2) {
    const [first, second] = named;
    first.alliance = second.alliance = `alliance-${first.slot}-${second.slot}`;
    first.status = second.status = 'Travelling together';
    kind = 'alliance';
  } else if (
    /\b(kill|kills|eliminate|eliminates|defeat|defeats|take out)\b/.test(lower) &&
    named.length
  ) {
    const victim = named.at(-1);
    victim.alive = false;
    victim.hp = 0;
    victim.status = 'Eliminated';
    kind = 'elimination';
  } else if (/\b(injure|injures|hurt|wound|wounds)\b/.test(lower) && named.length) {
    const victim = named.at(-1);
    victim.hp = Math.max(1, victim.hp - 35);
    victim.injured = true;
    victim.status = 'Wounded';
    kind = 'injure';
  }

  return addEvent(state, {
    kind,
    participants: named.map((tribute) => tribute.slot),
    text: instruction,
    details: named.length
      ? named.map((tribute) => `${tribute.displayName}: ${tribute.hp} health.`).join(' ')
      : '',
  });
}
