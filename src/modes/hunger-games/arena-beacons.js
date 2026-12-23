import { danger, distanceBetween, localStep, safeRoute, sectionOf } from './arena-tactics.js';

// Keep sites inside the terrain ring. Each window lasts six actual stages, including travel.
const sites = [
  [0, 0],
  [0, -26],
  [26, 0],
  [0, 26],
  [-26, 0],
];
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
const opening = {
  ice: 'shield',
  forest: 'rescue',
  forge: 'armory',
  port: 'armory',
  ruins: 'shield',
  canyon: 'rescue',
};
const windowLength = 6;
const captureRadius = 6;

export function createBeacon(location, round = 0) {
  const index = Math.floor(round / windowLength);
  const keys = Object.keys(beaconRewards);
  const kind = keys[(keys.indexOf(opening[location] || 'shield') + index) % keys.length];
  const [x, z] = sites[index % sites.length];
  return { kind, x, z, expires: (index + 1) * windowLength, claimedBy: null };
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

export function updateBeacons(state, location) {
  const b = state.beacon;
  if (!b || state.finished) return [];
  const events = [];
  if (!b.claimedBy && !danger(state, b)) {
    const [leader, ...others] = entrants(state);
    if (leader && others.every((t) => leader.alliance && leader.alliance === t.alliance))
      events.push(grantReward(state, leader));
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
  if (state.round >= b.expires) {
    state.beacon = createBeacon(location, state.round);
    events.push({
      kind: 'beacon',
      participants: [],
      text:
        beaconRewards[state.beacon.kind].title +
        ' online in section ' +
        sectionOf(state.beacon) +
        ' for six stages.',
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
