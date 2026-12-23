import { heroAliases } from '../hero-aliases.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { sideFor } from '../../characters/definitions/hero-factions.js';
import { canSaberGuard } from '../../characters/runtime/hero-guard.js';
export function readGuideFilters(search) {
  const p = new URLSearchParams(search);
  return {
    query: (p.get('q') || '').slice(0, 120),
    style: ['saber', 'ranged', 'support'].includes(p.get('style')) ? p.get('style') : 'all',
    faction: ['light', 'dark'].includes(p.get('faction')) ? p.get('faction') : 'all',
    favourites: p.get('favourites') === '1',
  };
}
export function guideFilterURL(href, filters) {
  const url = new URL(href);
  for (const key of ['q', 'style', 'faction', 'favourites']) url.searchParams.delete(key);
  if (filters.query.trim()) url.searchParams.set('q', filters.query.trim());
  if (filters.style !== 'all') url.searchParams.set('style', filters.style);
  if (filters.faction !== 'all') url.searchParams.set('faction', filters.faction);
  if (filters.favourites) url.searchParams.set('favourites', '1');
  return url;
}
export function matchesGuideRole(id, style) {
  const h = heroes[id];
  if (!h) return false;
  if (style === 'saber') return canSaberGuard(id, false);
  if (style === 'ranged')
    return id === 'vizsla' || (!h.melee && (!h.force || ['lightning', 'ichor'].includes(h.weapon)));
  if (style === 'support') return ['echo', 'commandos'].includes(id);
  return true;
}
export function guideMatches(id, filters, loadout, favourites = []) {
  const h = heroes[id];
  if (
    !h ||
    !matchesGuideRole(id, filters.style) ||
    (filters.faction !== 'all' && sideFor(id) !== filters.faction) ||
    (filters.favourites && !favourites.includes(id))
  )
    return false;
  const text = [h.name, heroAliases(id), h.weapon, h.style, ...loadout].join(' ').toLowerCase();
  return filters.query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}
export function toggleGuideFavourite(previous, id) {
  const list = [
    ...new Set(
      (Array.isArray(previous) ? previous : []).filter(
        (v) => typeof v === 'string' && v.length < 100
      )
    ),
  ];
  if (!heroes[id]) return list;
  return (list.includes(id) ? list.filter((v) => v !== id) : [id, ...list]).slice(0, 100);
}

export function guideHeroURL(href, id) {
  const url = guideFilterURL(href, readGuideFilters(''));
  url.hash = 'hero-' + id;
  return url;
}
