import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import {
  beaconMove,
  autoplayBeacon,
  deployBeacon,
  beaconOrder,
  beaconStatus,
  updateBeacons,
} from '../src/modes/hunger-games/arena-beacons.js';
import {
  allianceChance,
  sectionOf,
  distanceBetween,
} from '../src/modes/hunger-games/arena-tactics.js';
import {
  createHungerGames,
  resolveHungerGamesEvent,
  triggerHungerGamesEnvironment,
  parseHungerGamesCommand,
  resolveHungerGamesDuel,
  finishHungerGamesDuel,
  settleHungerGames,
} from '../src/modes/hunger-games/hunger-games-rules.js';
const roster = Object.entries(heroes).map(([id, hero]) => ({ id, ...hero }));
function arena(reward = 'rescue') {
  const state = createHungerGames(roster, { picks: ['anakin', 'rex', 'sidious', 'ahsoka'] });
  if (reward) {
    deployBeacon(state, beaconOrder(reward, 5));
    state.round++;
  }
  return state;
}

test('beacon orders require several local steps and cannot collect through hazards', () => {
  const state = arena('shield');
  const actor = state.tributes[0];
  const [order] = parseHungerGamesCommand(state, 'Send Anakin to the beacon');
  assert.equal(order.kind, 'advance');
  assert.ok(distanceBetween(actor, order.destination) <= 18);
  Object.assign(actor, order.destination);
  state.round++;
  assert.deepEqual(updateBeacons(state), []);
  const next = beaconMove(state, actor);
  Object.assign(actor, next.destination);
  state.environmentEvents = [{ sections: [5], expiresAtRound: 3 }];
  assert.equal(beaconMove(state, state.tributes[1]), null);
  assert.match(beaconStatus(state), /Offline/);
  assert.deepEqual(updateBeacons(state), []);
  state.round = 5;
  assert.equal(updateBeacons(state)[0].kind, 'capture');
  assert.equal(actor.shield, true);
  const hp = actor.hp;
  triggerHungerGamesEnvironment(state, { kind: 'acid', sections: [5] });
  assert.equal(actor.shield, false);
  assert.equal(actor.hp, hp);
  triggerHungerGamesEnvironment(state, { kind: 'acid', sections: [5] });
  assert.ok(actor.hp < hp);
  assert.equal(updateBeacons(state)[0].kind, 'beacon');
  assert.equal(state.beacon, null);
});

test('enemy presence contests the site, allies share medical aid and cannot reclaim it', () => {
  const state = arena();
  const [a, b, c, d] = state.tributes;
  for (const t of [a, b, c, d]) {
    t.hp = 30;
    t.alliance = 'home';
  }
  Object.assign(a, { x: 0, z: 0 });
  Object.assign(b, { x: 5, z: 0 });
  Object.assign(c, { x: 2, z: 0, alliance: null });
  assert.match(beaconStatus(state), /Contested/);
  assert.deepEqual(updateBeacons(state), []);
  c.x = 12;
  const [capture] = updateBeacons(state);
  assert.deepEqual(capture.participants, [1, 2]);
  assert.equal(a.hp, 30 + Math.round(0.35 * a.maxHp));
  assert.equal(b.hp, 30 + Math.round(0.2 * b.maxHp));
  assert.equal(c.hp, 30);
  assert.equal(d.hp, 30);
  assert.deepEqual(updateBeacons(JSON.parse(JSON.stringify(state))), []);
});

test('a healthy rescuer keeps a single medkit until critically wounded', () => {
  const state = arena();
  const actor = state.tributes[0];
  actor.x = actor.z = 0;
  updateBeacons(state);
  assert.ok(actor.medkit);
  actor.hp = 20;
  assert.equal(updateBeacons(state)[0].kind, 'recovery');
  assert.ok(actor.hp > 20);
  assert.equal(actor.medkit, false);
});

test('armory boosts one battle and rematches start without earned equipment', () => {
  const state = arena('armory');
  const actor = state.tributes[0];
  actor.x = actor.z = 0;
  const fight = { participants: [1, 3], forcedWinner: 1, forcedElimination: true };
  const before = resolveHungerGamesDuel(state, fight);
  updateBeacons(state);
  const after = resolveHungerGamesDuel(state, fight);
  assert.ok(after.probability > before.probability);
  finishHungerGamesDuel(state, fight, after);
  assert.equal(actor.overcharge, false);
  assert.equal(state.tributes[2].fallenAt, 3);
  assert.equal(state.tributes[2].damageDealt, actor.damageTaken);
  assert.ok(!arena('armory').tributes[0].overcharge);
  state.tributes[2].alive = true;
  settleHungerGames(state);
  assert.equal(state.tributes[2].fallenAt, undefined);
});

test('partners favor teaming until a betrayal, classic arenas do not offer beacons', () => {
  const state = arena(null);
  const [a, b] = state.tributes;
  Object.assign(b, { x: 24, z: 0 });
  assert.ok(allianceChance(a, b) > 0.8);
  assert.equal(resolveHungerGamesEvent(state, { random: () => 0 }).actions[0].kind, 'proposal');
  a.betrayedBy = [2];
  assert.equal(resolveHungerGamesEvent(state, { random: () => 0 }).actions[0].kind, 'fight');
  assert.throws(() => parseHungerGamesCommand(state, 'Send Rex to the beacon'), /No beacon/);
  assert.deepEqual(updateBeacons(state), []);
});

test('each additional director hazard targets only the requested section', () => {
  for (const [label, kind] of [
    ['meteor strike', 'meteor'],
    ['poison gas', 'gas'],
    ['Tusken raiders', 'raiders'],
    ['wildfire', 'fire'],
  ]) {
    const [event] = parseHungerGamesCommand(arena(), label + ' in section 6');
    assert.equal(event.environmentKind, kind);
    assert.deepEqual(event.participants, [1]);
  }
});

test('manual matches wait for a director order, with no rotation after expiry', () => {
  const state = arena(null);
  for (let round = 0; round < 24; round++) {
    state.round = round;
    assert.deepEqual(updateBeacons(state), []);
    assert.equal(state.beacon, null);
  }
  for (const [text, reward] of [
    ['Spawn a shield beacon in section 9', 'shield'],
    ['Drop a weapons cache in section 9', 'armory'],
    ['Place a rescue station in section 9', 'rescue'],
  ]) {
    const [action] = parseHungerGamesCommand(state, text);
    assert.equal(action.kind, 'spawnBeacon');
    assert.equal(action.reward, reward);
    assert.equal(action.section, 9);
  }
  assert.throws(() => parseHungerGamesCommand(state, 'Spawn a beacon in section 10'), /section/);
  const [order] = parseHungerGamesCommand(state, 'spawn a becon');
  deployBeacon(state, order, () => 0);
  assert.equal(sectionOf(state.beacon), 1);
  assert.equal(state.beacon.expires, 30);
  state.round = 30;
  updateBeacons(state);
  assert.equal(state.beacon, null);
});
test('autoplay only drops into safe sections, respects active beacons and the final duel', () => {
  const state = arena(null);
  state.environmentEvents = [{ expiresAtRound: 4, sections: [1, 2, 3, 4, 5, 6, 7, 8] }];
  assert.equal(
    autoplayBeacon(state, () => 0.12),
    null
  );
  const command = autoplayBeacon(state, () => 0.11);
  assert.equal(command.actions[0].section, 9);
  assert.equal(state.beacon, null);
  deployBeacon(state, command.actions[0]);
  assert.equal(
    autoplayBeacon(state, () => 0),
    null
  );
  state.beacon = null;
  state.tributes.length = 2;
  assert.equal(
    autoplayBeacon(state, () => 0),
    null
  );
});
test('an unused medkit survives expiration of its station', () => {
  const state = arena(null);
  const actor = state.tributes[0];
  actor.medkit = true;
  actor.hp = 20;
  assert.equal(updateBeacons(state)[0].kind, 'recovery');
  assert.ok(actor.hp > 20);
});
