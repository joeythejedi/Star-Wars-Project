import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHungerGamesEvent,
  createHungerGames,
  hungerGamesSuggestions,
  resolveHungerGamesEvent,
} from '../src/modes/hunger-games/hunger-games-rules.js';

const roster = [
  { id: 'ahsoka', name: 'Ahsoka Tano', damage: 48, speed: 7 },
  { id: 'maul', name: 'Darth Maul', damage: 55, speed: 7 },
  { id: 'rex', name: 'Captain Rex', damage: 26, speed: 6 },
];

test('draws the configured number with optional duplicate characters', () => {
  const repeated = createHungerGames(roster, { count: 12, duplicates: true, random: () => 0 });
  assert.equal(repeated.tributes.length, 12);
  assert.equal(new Set(repeated.tributes.map((tribute) => tribute.heroId)).size, 1);
  assert.equal(repeated.tributes[1].displayName, 'Ahsoka Tano · 2');

  const unique = createHungerGames(roster, { count: 12, duplicates: false, random: () => 0 });
  assert.equal(unique.tributes.length, roster.length);
  assert.equal(new Set(unique.tributes.map((tribute) => tribute.heroId)).size, roster.length);
});

test('local events update alliances, injuries, eliminations, and final winner', () => {
  const state = createHungerGames(roster, { count: 3, duplicates: false, random: () => 0 });
  const [ahsoka, maul, rex] = state.tributes;
  applyHungerGamesEvent(state, 'Ahsoka Tano teams up with Darth Maul.');
  assert.equal(ahsoka.alliance, maul.alliance);

  applyHungerGamesEvent(state, 'Rex is injured.', { outcome: 'injure', tributeSlot: rex.slot });
  assert.equal(rex.hp, 65);
  applyHungerGamesEvent(state, 'The fight ends.', { outcome: 'eliminate', tributeSlot: maul.slot });
  applyHungerGamesEvent(state, 'The fight ends.', { outcome: 'winner', tributeSlot: ahsoka.slot });
  assert.equal(state.finished, true);
  assert.equal(state.winner.slot, ahsoka.slot);
});

test('generated events and suggestions stop when there is no contest left', () => {
  const state = createHungerGames(roster, { count: 2, duplicates: false, random: () => 0.99 });
  const suggestions = hungerGamesSuggestions(state);
  assert.ok(suggestions.length > 0);

  const event = resolveHungerGamesEvent(state, { random: () => 0 });
  assert.ok(event);
  assert.equal(state.round, 1);
});
