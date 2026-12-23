import { personality, remember, trust } from './arena-stories.js';
import { danger, distanceBetween, localStep, safeRoute, sectionOf } from './arena-tactics.js';

export const beaconRewards = {
  shield: {
    title: 'Shield relay',
    description: 'Block the next environmental hit',
    color: '#72daff',
  },
  armory: {
    title: 'Weapons cache',
    description: 'Gain 12 power for the next fight',
    color: '#ffae66',
  },
  rescue: {
    title: 'Rescue station',
    description: 'Heal 35% and treat nearby allies',
    color: '#6dffc0',
  },
};
const windowLength = 6;
const captureRadius = 6;
const sections = Array.from({ length: 9 }, (_, i) => i + 1);
const pick = (options, random) => options[Math.floor(random() * options.length)];

function site(section) {
  // Keep all nine sites inside the terrain ring.
  return { x: (((section - 1) % 3) - 1) * 24, z: (Math.floor((section - 1) / 3) - 1) * 24 };
}

export function beaconOrder(reward, section, source) {
  if (section != null && !sections.includes(section))
    throw new Error('Choose one section from 1 to 9.');
  if (reward && !Object.hasOwn(beaconRewards, reward)) throw new Error('Unknown beacon reward.');
  return { kind: 'spawnBeacon', reward, section, source, participants: [] };
}

export function autoplayBeacon(state, random = Math.random) {
  if (
    state.finished ||
    (state.beacon && !state.beacon.claimedBy) ||
    state.tributes.filter((t) => t.alive).length <= 2 ||
    random() >= 0.12
  )
    return null;
  const safe = sections.filter((n) => !danger(state, site(n)));
  if (!safe.length) return null;
  const section = pick(safe, random);
  const reward = pick(Object.keys(beaconRewards), random);
  const text = beaconRewards[reward].title + ' appears in section ' + section + '.';
  return { text, actions: [beaconOrder(reward, section, text)] };
}

export function deployBeacon(state, action, random = Math.random) {
  const kind = action.reward || pick(Object.keys(beaconRewards), random);
  const section = action.section ?? pick(sections, random);
  state.round++;
  state.beacon = {
    kind,
    ...site(section),
    expires: state.round + windowLength,
    claimedBy: null,
    placed: state.round,
  };
  return {
    kind: 'beacon',
    participants: [],
    text: beaconRewards[kind].title + ' deployed in section ' + section + ' for six stages.',
  };
}

function entrants(state) {
  const b = state.beacon;
  return state.tributes
    .filter(
      (t) =>
        t.alive && !t.hidden && distanceBetween(t, b) <= captureRadius && safeRoute(state, t, b)
    )
    .sort((a, c) => distanceBetween(a, b) - distanceBetween(c, b) || a.slot - c.slot);
}

export function beaconStatus(state) {
  const b = state.beacon;
  if (!b) return '';
  if (b.claimedBy)
    return 'Claimed by ' + state.tributes.find((t) => t.slot === b.claimedBy)?.displayName;
  if (danger(state, b)) return 'Offline during hazard';
  const [leader, ...others] = entrants(state);
  if (others.some((t) => !leader.alliance || t.alliance !== leader.alliance))
    return 'Contested · clear the ring';
  return beaconRewards[b.kind].description;
}

export function beaconMove(state, actor) {
  const b = state.beacon;
  if (!actor?.alive || !b || b.claimedBy || danger(state, b) || danger(state, actor)) return null;
  if (distanceBetween(actor, b) <= captureRadius && !actor.hidden) return null;
  const destination = localStep(state, actor, b);
  if (distanceBetween(destination, b) >= distanceBetween(actor, b) && !actor.hidden) return null;
  const source =
    actor.displayName +
    ' heads for the ' +
    beaconRewards[b.kind].title.toLowerCase() +
    ' in section ' +
    sectionOf(b) +
    '.';
  return {
    kind: 'advance',
    participants: [actor.slot],
    local: true,
    beacon: true,
    destination,
    source,
  };
}

function heal(tribute, ratio) {
  const amount = Math.min(tribute.maxHp - tribute.hp, Math.round(tribute.maxHp * ratio));
  tribute.hp += amount;
  tribute.injured = tribute.hp < tribute.maxHp * 0.65;
  return amount;
}

function grantReward(state, actor) {
  const b = state.beacon;
  actor.captures = (actor.captures || 0) + 1;
  const recipients = [actor];
  let details;
  if (b.kind === 'shield') {
    actor.shield = true;
    details = 'The next environmental hit is blocked.';
  } else if (b.kind === 'armory') {
    actor.overcharge = true;
    details = '+12 power in the next battle.';
  } else {
    const allies = state.tributes.filter(
      (t) =>
        t !== actor &&
        t.alive &&
        actor.alliance &&
        t.alliance === actor.alliance &&
        distanceBetween(t, actor) <= 18 &&
        safeRoute(state, actor, t)
    );
    recipients.push(...allies);
    details = recipients
      .map((t) => {
        const restored = heal(t, t === actor ? 0.35 : 0.2);
        if (!restored && t === actor) {
          t.medkit = true;
          return t.displayName + ' stores an emergency medkit.';
        }
        return t.displayName + ' recovers ' + restored + ' HP.';
      })
      .join(' ');
  }
  b.claimedBy = actor.slot;
  return {
    kind: 'capture',
    participants: recipients.map((t) => t.slot),
    text: actor.displayName + ' secures the ' + beaconRewards[b.kind].title.toLowerCase() + '.',
    details,
  };
}

function interceptRunner(state, runner, random) {
  const site = state.beacon;
  if (!state.survival || site.intercepted) return null;
  const ambusher = state.tributes.find(
    (t) =>
      t !== runner &&
      t.alive &&
      (t.hidden || t.coverBonus) &&
      (!runner.alliance || t.alliance !== runner.alliance) &&
      distanceBetween(t, runner) <= 11 &&
      safeRoute(state, t, runner) &&
      trust(t, runner) < 0.6 &&
      ['hunter', 'schemer', 'scout'].includes(personality(t))
  );
  if (!ambusher || random() > 0.58) return null;
  site.intercepted = true;
  const participants = [ambusher.slot, runner.slot];
  if (personality(runner) === 'scout' || random() < 0.22) {
    remember(runner, ambusher, state.round, -18, 'Spotted their ambush');
    return {
      kind: 'scouting',
      participants,
      text: runner.displayName + ' spots ' + ambusher.displayName + ' in cover and slips past.',
    };
  }
  const damage = Math.min(runner.hp - 1, Math.max(1, Math.round(ambusher.damage * 0.45)));
  if (!(damage > 0)) return null;
  ambusher.hidden = false;
  ambusher.damageDealt += damage;
  runner.damageTaken += damage;
  runner.hp -= damage;
  runner.injured = runner.hp < runner.maxHp * 0.65;
  remember(runner, ambusher, state.round, -40, 'Ambushed me at a beacon');
  return {
    kind: 'ambush',
    participants,
    text:
      ambusher.displayName +
      ' ambushes ' +
      runner.displayName +
      ' at the beacon for ' +
      damage +
      ' HP. Capture delayed one stage.',
  };
}
export function updateBeacons(state, random = Math.random) {
  const b = state.beacon;
  if (state.finished) return [];
  const events = [];
  if (b && b.placed !== state.round && !b.claimedBy && !danger(state, b)) {
    const [leader, ...others] = entrants(state);
    if (leader && others.every((t) => leader.alliance && leader.alliance === t.alliance)) {
      const encounter = interceptRunner(state, leader, random);
      if (encounter) events.push(encounter);
      if (encounter?.kind !== 'ambush') events.push(grantReward(state, leader));
    }
  }
  for (const t of state.tributes) {
    if (t.alive && t.medkit && t.hp <= t.maxHp * 0.5) {
      t.medkit = false;
      events.push({
        kind: 'recovery',
        participants: [t.slot],
        text: t.displayName + ' uses an emergency medkit for ' + heal(t, 0.35) + ' HP.',
      });
    }
  }
  if (b && state.round >= b.expires) {
    state.beacon = null;
    events.push({
      kind: 'beacon',
      participants: [],
      text: beaconRewards[b.kind].title + ' in section ' + sectionOf(b) + ' has closed.',
    });
  }
  return events;
}

export function beaconSuggestion(state, random) {
  const b = state.beacon;
  if (!b || b.claimedBy || danger(state, b)) return null;
  const candidates = state.tributes.filter(
    (t) => t.alive && !t.hidden && distanceBetween(t, b) > captureRadius && !danger(state, t)
  );
  const priority = (t) => distanceBetween(t, b) + (b.kind === 'rescue' ? (20 * t.hp) / t.maxHp : 0);
  for (const actor of candidates.sort((a, c) => priority(a) - priority(c))) {
    const action = beaconMove(state, actor);
    if (!action) continue;
    if (random() > 0.38) return null;
    return { kind: 'suggested', text: action.source, actions: [action] };
  }
  return null;
}
