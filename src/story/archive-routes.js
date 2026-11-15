import { cloneWarsById } from '../characters/definitions/clone-wars-roster.js';
// Revisit the same theatre from a different approach; never mirror authored scenery.
export function archiveRoute(source, planet, chapter = '') {
  const match = /^story-([a-z0-9]+)-([23])$/.exec(chapter);
  const character = match && cloneWarsById[match[1]];
  if (!character || character.world !== planet) return source;
  if (match[2] === '2')
    return {
      ...source,
      name: source.name + ' · rear-entry operation',
      spawn: source.exit,
      exit: source.nodes[1],
      heading: Math.atan2(source.exit[0] - source.nodes[2][0], source.exit[1] - source.nodes[2][1]),
      nodes: [source.nodes[2], source.spawn, source.nodes[0]],
      sites: [source.sites[2], 'Evacuated landing zone', source.sites[0]],
    };
  return {
    ...source,
    name: source.name + ' · forward uplink defence',
    spawn: source.exit,
    exit: source.spawn,
    uplink: source.nodes[2],
    heading: Math.atan2(source.exit[0] - source.nodes[2][0], source.exit[1] - source.nodes[2][1]),
  };
}
