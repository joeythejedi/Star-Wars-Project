import { heroes } from '../../characters/definitions/hero-catalog.js';
import { portraitFor } from '../../ui/portraits.js';

export const gameCast = Object.entries(heroes)
  .map(([id, hero]) => ({ id, name: hero.name, portrait: portraitFor(id) }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));
const models = new Map(gameCast.map((role) => [role.id, role]));
export const gameModel = (id) => models.get(id);

export const searchKey = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
const aliases = new Map();
function link(name, id) {
  const key = searchKey(name);
  aliases.set(key, aliases.has(key) && aliases.get(key) !== id ? '' : id);
}
// Shared surnames and ranks alone are never enough to pick a model.
const generic =
  /^(?:darth|count|commander|captain|admiral|mother|general|pre|the|lesser|delta|squad|wat)$/i;
for (const { id, name } of gameCast) {
  link(name, id);
  for (const word of name.split(' ')) if (!generic.test(word)) link(word, id);
}
for (const spelling of ['Grevious', 'General Grevious']) link(spelling, 'grievous');

export function matchingModel(name) {
  const exact = aliases.get(searchKey(name));
  return (
    exact ??
    aliases.get(
      searchKey(
        name.replace(
          /^(?:master|lord|general|captain|commander|senator|padawan|knight|admiral|queen|chancellor|emperor)\s+/i,
          ''
        )
      )
    ) ??
    ''
  );
}

// Only use these as reading hints for an identified role, never for a
// custom performer who happens to wear that role's costume.
const she = new Set([
  'aayla',
  'luminara',
  'shaakti',
  'aurra',
  'gallia',
  'bokatan',
  'barriss',
  'bastila',
  'satele',
  'depa',
  'yaddle',
  'traya',
  'jocasta',
  'zannah',
  'sabine',
  'talzin',
  'ahsoka',
  'ventress',
  'padme',
]);
export function rosterPronoun(name) {
  const id = matchingModel(name);
  return !id || ['commandos', 'hk47'].includes(id) ? '' : she.has(id) ? 'she' : 'he';
}
