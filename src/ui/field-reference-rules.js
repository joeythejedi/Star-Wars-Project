import { heroes } from '../characters/definitions/hero-catalog.js';
import { enemyVariants } from '../combat/enemy-catalog.js';
import { arenaMaps, arenaContains, arenaProfile } from '../modes/arena/arena-content.js';
import { createSurvivalArenaLayout } from '../modes/arena/survival-arena-layouts.js';
import { hazardFloorAt } from '../modes/arena/hazard-arena-content.js';
import { kaijus } from '../modes/kaiju/kaiju-content.js';
import { heroLoadout } from './heroes/hero-loadout.js';
import { hazardHelp } from './qol-preferences.js';
export const referenceCategories = {
  heroes: 'Hero tactics',
  enemies: 'Enemy counters',
  maps: 'Arena plans',
  kaiju: 'Kaiju phases',
  basics: 'Mode reminders',
};
export function referenceDetails(entry) {
  if (entry.category === 'heroes') {
    const h = heroes[entry.subject];
    if (!h) return null;
    return {
      name: h.name,
      lines: [entry.tip, ...heroLoadout(entry.subject)],
      link: 'hero-guide.html#hero-' + entry.subject,
      linkText: 'Controls and safe practice',
    };
  }
  if (entry.category === 'enemies') {
    const e = enemyVariants[entry.subject];
    if (!e) return null;
    return { name: e.name, lines: [e.tip, entry.tip].filter(Boolean) };
  }
  if (entry.category === 'maps') {
    const name = arenaMaps.find(([id]) => id === entry.subject)?.[1];
    if (!name) return null;
    return {
      name,
      lines: [
        hazardHelp[entry.subject] ||
          entry.tip ||
          (arenaProfile(entry.subject).story
            ? 'Location: ' + arenaProfile(entry.subject).story
            : '') ||
          'Use the plan to compare cover and the open fighting space. The blue point marks the standard arrival; this is a static reference, not enemy intelligence.',
      ],
      plan: true,
    };
  }
  if (entry.category === 'kaiju') {
    const k = kaijus.find((k) => k.id === entry.subject);
    if (!k) return null;
    return {
      name: k.name,
      lines: [entry.tip, ...k.phases.map((p, i) => `Stage ${i + 1} · ${p.name}: ${p.instruction}`)],
    };
  }
  return entry.category === 'basics' ? { name: entry.title, lines: [entry.tip] } : null;
}
export function referenceMatches(entries, category = '', query = '') {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return entries
    .filter((e) => !category || e.category === category)
    .map((entry) => ({ entry, details: referenceDetails(entry) }))
    .filter(
      ({ details }) =>
        details &&
        words.every((w) =>
          `${details.name} ${details.lines.join(' ')}`.toLocaleLowerCase().includes(w)
        )
    )
    .sort((a, b) => a.details.name.localeCompare(b.details.name));
}
const planCache = new Map();
export function arenaPlan(id) {
  if (planCache.has(id)) return planCache.get(id);
  const layout = createSurvivalArenaLayout(id);
  let floor = '';
  for (let z = -52; z <= 44; z += 2)
    for (let x = -48; x <= 48; x += 2)
      if (
        arenaContains(id, x + 1, z + 1, 0.1) &&
        (!layout.decks.length || hazardFloorAt(layout, x + 1, z + 1) !== null)
      )
        floor += `M${x} ${z}h2v2h-2z`;
  const plan = { floor, cover: layout.covers, obstacles: layout.walls, spawn: layout.spawn };
  planCache.set(id, plan);
  return plan;
}
