import { allianceChance, distanceBetween, danger, safeRoute } from './arena-tactics.js';

const traits = {
  guardian: [
    'obiwan',
    'rex',
    'plo',
    'mace',
    'barriss',
    'shaakti',
    'cody',
    'depa',
    'quigon',
    'yoda',
    'hunter',
    'fives',
  ],
  schemer: [
    'sidious',
    'dooku',
    'traya',
    'palpatine',
    'talzin',
    'plagueis',
    'hondo',
    'tambor',
    'poggle',
  ],
  hunter: [
    'vader',
    'maul',
    'bane',
    'bossk',
    'cadbane',
    'grievous',
    'savage',
    'durge',
    'jango',
    'krell',
    'wrecker',
  ],
  scout: ['tech', 'echo', 'crosshair', 'padme', 'sabine', 'jocasta', 'embo', 'hk47', 'aurra'],
};
export function personality(t) {
  return Object.keys(traits).find((k) => traits[k].includes(t.heroId)) || 'loyalist';
}
export function objective(t) {
  const goal = t.goal || 'survive';
  const goals = {
    protect: ['Save a wounded tribute', t.rescues > 0],
    survive: ['Reach the last three', t.finalThree],
    win: ['Win two fights', t.wins >= 2],
    partner: ['Build an alliance', t.allianceHistory?.length > 0],
    supply: ['Secure a beacon', t.captures > 0],
  };
  const [name, done] = goals[goal];
  return name + (done ? ' ✓' : '');
}
export function assignGoals(state, random) {
  for (const t of state.tributes) {
    const choices = [
      'survive',
      'win',
      'partner',
      personality(t) === 'guardian' ? 'protect' : 'supply',
    ];
    t.goal = choices[Math.floor(random() * choices.length)];
  }
}
export const bond = (a, b) => a.memory?.[b.slot];
export function remember(a, b, round, change, reason) {
  if (!a || !b || a === b) return;
  a.memory ||= {};
  const entry = (a.memory[b.slot] ||= { trust: 0, meetings: 0, notes: [] });
  entry.trust = Math.max(-100, Math.min(100, entry.trust + change));
  entry.meetings++;
  entry.notes.unshift({ round, reason });
  entry.notes.length = Math.min(4, entry.notes.length);
}
export function trust(a, b) {
  const memory = bond(a, b);
  const base = allianceChance(a, b);
  return Math.min(0.98, Math.max(0, base + (memory?.trust || 0) / 100));
}
export function rememberFight(state, sides, winners) {
  for (const side of sides) {
    for (const a of side) {
      for (const b of side) remember(a, b, state.round, 14, 'Fought on my side');
      for (const other of sides) {
        if (other === side) continue;
        for (const enemy of other) {
          const lost = !winners.includes(a.slot);
          remember(
            a,
            enemy,
            state.round,
            lost ? -32 : -17,
            lost ? 'Defeated my side' : 'Fought against me'
          );
          if (lost) bond(a, enemy).losses = (bond(a, enemy).losses || 0) + 1;
          if (!enemy.alive && enemy.eliminatedBy === a.slot) {
            for (const friend of state.tributes) {
              if (
                friend.alive &&
                friend !== a &&
                (trust(friend, enemy) > 0.8 ||
                  (enemy.alliance && enemy.alliance === friend.alliance))
              ) {
                remember(friend, a, state.round, -70, 'Eliminated ' + enemy.displayName);
                bond(friend, a).avenging = enemy.displayName;
              }
            }
          }
        }
      }
    }
  }
}

export function aidDecision(state, actor, others, roll) {
  const trait = personality(actor);
  if (actor.hp / actor.maxHp < 0.35 || danger(state, actor) || actor.helpAfter > state.round)
    return null;
  const ally = others
    .filter(
      (t) =>
        t.hp < t.maxHp * 0.54 &&
        distanceBetween(actor, t) <= 14 &&
        safeRoute(state, actor, t) &&
        ((actor.alliance && actor.alliance === t.alliance) ||
          trust(actor, t) > 0.72 ||
          bond(actor, t)?.debt)
    )
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (!ally) return null;
  const debt = bond(actor, ally)?.debt;
  const probability = debt
    ? 0.94
    : trait === 'guardian' || actor.goal === 'protect'
      ? 0.8
      : trait === 'schemer'
        ? 0.13
        : 0.44;
  if (roll >= probability) return null;
  const source =
    actor.displayName + (debt ? ' repays a debt to ' : ' stops to help ') + ally.displayName + '.';
  return {
    kind: 'suggested',
    text: source,
    actions: [{ kind: 'assist', participants: [actor.slot, ally.slot], source }],
  };
}

export function assist(state, actor, ally) {
  if (
    !actor?.alive ||
    !ally?.alive ||
    actor === ally ||
    distanceBetween(actor, ally) > 14 ||
    !safeRoute(state, actor, ally)
  )
    throw Error('Choose two living tributes within 14 m on a safe route.');
  if (ally.hp >= ally.maxHp) throw Error('That tribute is already at full health.');
  if (actor.helpAfter > state.round) throw Error('The rescuer needs time to recover.');
  const kit = actor.medkit;
  const cost = kit || actor.healer ? 0 : Math.round(actor.maxHp * 0.08);
  if (actor.hp <= cost) throw Error('The rescuer is too weak.');
  const amount = Math.min(
    ally.maxHp - ally.hp,
    Math.round(ally.maxHp * (kit ? 0.4 : actor.healer ? 0.3 : 0.19))
  );
  actor.hp -= cost;
  actor.damageTaken += cost;
  actor.medkit = false;
  actor.rescues = (actor.rescues || 0) + 1;
  actor.injured = actor.hp < actor.maxHp * 0.65;
  ally.hp += amount;
  ally.injured = ally.hp < ally.maxHp * 0.65;
  state.round++;
  actor.helpAfter = state.round + 5;
  const repaid = bond(actor, ally)?.debt;
  remember(actor, ally, state.round, 18, repaid ? 'Repaid their help' : 'Helped them recover');
  remember(ally, actor, state.round, 48, kit ? 'Shared a medkit' : 'Came to my rescue');
  bond(actor, ally).debt = false;
  bond(ally, actor).debt = !repaid;
  ally.status = 'Rescued by ' + actor.displayName;
  actor.status = 'Guarding ' + ally.displayName;
  return {
    kind: 'rescue',
    participants: [actor.slot, ally.slot],
    text:
      actor.displayName + (repaid ? ' repays a debt to ' : ' rescues ') + ally.displayName + '.',
    details:
      ally.displayName +
      ' recovers ' +
      amount +
      ' HP.' +
      (cost ? ' The rescue costs ' + actor.displayName + ' ' + cost + ' HP.' : ''),
  };
}

export function decisionReason(actor, target) {
  const history = bond(actor, target);
  if (history?.avenging) return 'seeks revenge for ' + history.avenging + ' against';
  if (history?.losses) return 'returns for a rematch with';
  if (target.betrayedBy?.includes(actor.slot) || actor.betrayedBy?.includes(target.slot))
    return 'confronts a former ally,';
  return 'confronts';
}

export function relationshipNotes(t, tributes) {
  return Object.entries(t.memory || {}).flatMap(([id, entry]) => {
    const other = tributes.find((o) => o.slot === Number(id));
    if (!other) return [];
    return [
      other.displayName +
        ' · ' +
        (entry.trust > 0 ? '+' : '') +
        entry.trust +
        ' trust' +
        (entry.debt ? ' · owes them a rescue' : '') +
        ' · ' +
        entry.notes.map((n) => 'S' + n.round + ' ' + n.reason).join(' / '),
    ];
  });
}

export function battleReport(sides, scores, probabilities, winner, action) {
  const lines = sides.map((side, index) => {
    const members = side
      .map(
        (t) =>
          t.displayName +
          ' (' +
          t.power +
          ' power, ' +
          t.hp +
          '/' +
          t.maxHp +
          ' HP' +
          (t.droids ? ', +15 patrol' : '') +
          (t.overcharge ? ', +12 cache' : '') +
          (t.coverBonus ? ', +' + t.coverBonus + ' cover' : '') +
          ')'
      )
      .join(' + ');
    const chance = probabilities[index] * 100;
    return (
      members +
      ' · ' +
      scores[index].toFixed(1) +
      ' effective power · ' +
      (chance < 0.1 ? '<0.1' : chance > 99.9 ? '>99.9' : chance.toFixed(1)) +
      '%'
    );
  });
  const winningIndex = sides.findIndex((side) => side.includes(winner));
  const outcome = action.forcedWinner
    ? 'The director chose the winner.'
    : probabilities[winningIndex] < Math.max(...probabilities)
      ? 'Upset. The lower-rated side won the draw.'
      : 'The favourite won the draw.';
  return [
    ...lines,
    'Health scales power from 60% to 100%.' +
      (sides.some((s) => s.length > 1)
        ? ' Teams average effective power and gain 2.5 per extra member, up to 10.'
        : ''),
    outcome + (action.forcedElimination ? ' This fight was decisive.' : ''),
  ];
}

export function ambientAction(state, busy, random) {
  const free = state.tributes.filter(
    (t) => t.alive && !busy.includes(t.slot) && !danger(state, t) && !t.hidden
  );
  if (free.length < 2 || random() > 0.42) return null;
  const actor = free[Math.floor(random() * free.length)];
  const peer = free
    .filter((t) => t !== actor && distanceBetween(actor, t) < 13 && safeRoute(state, actor, t))
    .sort((a, b) => distanceBetween(actor, a) - distanceBetween(actor, b))[0];
  if (!peer) return null;
  const friends = actor.alliance && actor.alliance === peer.alliance;
  if (friends) {
    remember(actor, peer, state.round, 7, 'Kept watch together');
    remember(peer, actor, state.round, 7, 'Kept watch together');
    return {
      kind: 'watch',
      text: actor.displayName + ' and ' + peer.displayName + ' keep watch together.',
      participants: [actor.slot, peer.slot],
    };
  }
  if (trust(actor, peer) > 0.7) {
    remember(actor, peer, state.round, 12, 'Agreed to a truce');
    remember(peer, actor, state.round, 12, 'Agreed to a truce');
    return {
      kind: 'truce',
      text: actor.displayName + ' and ' + peer.displayName + ' agree to let each other pass.',
      participants: [actor.slot, peer.slot],
    };
  }
  const damage = Math.max(0, Math.min(peer.hp - 1, Math.round(actor.damage * 0.22)));
  if (!damage) return null;
  actor.damageDealt += damage;
  peer.hp -= damage;
  peer.damageTaken += damage;
  peer.injured = peer.hp < peer.maxHp * 0.65;
  remember(peer, actor, state.round, -22, 'Ambushed me while scouting');
  return {
    kind: 'skirmish',
    text:
      'Elsewhere, ' +
      actor.displayName +
      ' ambushes ' +
      peer.displayName +
      ' for ' +
      damage +
      ' HP.',
    participants: [actor.slot, peer.slot],
  };
}

// Once automatic alliance reinforcements have joined, a third party may
// intervene. A director's named sides and decisive duels always take priority.
export function intervene(state, action, random) {
  if (
    !state.survival ||
    !action.autonomous ||
    action.kind !== 'fight' ||
    action.explicitSides ||
    action.sides?.length !== 2
  )
    return null;
  const [attacking, defending] = action.sides;
  const target = state.tributes.find((t) => t.slot === action.protectedSlot);
  if (!target?.alive || !defending.includes(target.slot) || target.hp > target.maxHp * 0.62)
    return null;
  const opposition = state.tributes.filter((t) => attacking.includes(t.slot));
  const volunteers = state.tributes.filter(
    (t) =>
      t.alive &&
      !t.hidden &&
      !action.participants.includes(t.slot) &&
      t.hp > t.maxHp * 0.45 &&
      distanceBetween(t, target) <= 12 &&
      safeRoute(state, t, target) &&
      !opposition.some((enemy) => t.alliance && enemy.alliance === t.alliance) &&
      (bond(t, target)?.debt || (personality(t) === 'guardian' && trust(t, target) > 0.8))
  );
  const helper = volunteers.sort((a, b) => trust(b, target) - trust(a, target))[0];
  if (!helper) return null;
  const owes = bond(helper, target)?.debt;
  if (random() > (owes ? 0.88 : 0.55)) return null;
  defending.push(helper.slot);
  action.participants.push(helper.slot);
  helper.rescues = (helper.rescues || 0) + 1;
  remember(
    helper,
    target,
    state.round + 1,
    12,
    owes ? 'Repaid a rescue in battle' : 'Defended them in battle'
  );
  remember(target, helper, state.round + 1, 45, 'Risked their life to defend me');
  bond(helper, target).debt = false;
  bond(target, helper).debt = !owes;
  return {
    kind: 'rescue',
    stage: state.round + 1,
    participants: [helper.slot, target.slot],
    text:
      helper.displayName +
      (owes ? ' repays a debt and fights beside ' : ' steps in to defend ') +
      target.displayName +
      '.',
  };
}
