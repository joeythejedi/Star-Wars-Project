import { mapPreviewURL } from './map-previews.js';
import { heroes } from '../characters/definitions/hero-catalog.js';
import { sideFor } from '../characters/definitions/hero-factions.js';

const pick = (items) => items[Math.floor(Math.random() * items.length)];

// Keep the preview read-only. Recheck the slot when confirming in case another tab started a run.
function protectSlot(read, launch) {
  if (read(localStorage).run?.stage < 3) return;
  return () => {
    if (read(localStorage).run?.stage < 3)
      throw Error('A mission is already in progress. Roll again to keep your saved run.');
    return launch();
  };
}

const previews = {
  async arena(config) {
    const { readArenaSuspension } = await import('../modes/arena/arena-suspend.js');
    if (readArenaSuspension(localStorage)) return;
    const { arenaMaps } = await import('../modes/arena/arena-content.js');
    const { arenaModifiers } = await import('../modes/arena/arena-modifiers.js');
    const [planet, map] = pick(arenaMaps);
    const modifier = pick(arenaModifiers);
    return {
      mode: 'Arenas',
      map,
      overview: mapPreviewURL('arena', planet),
      detail: modifier.name,
      ...config,
      launch() {
        if (readArenaSuspension(localStorage))
          throw Error('You have a suspended Arena run. Roll again.');
        return (
          'geonosis.html?' +
          new URLSearchParams({
            ...config,
            arena: 1,
            autodeploy: 1,
            planet,
            combatDifficulty: 'medium',
            modifier: modifier.id,
          })
        );
      },
    };
  },
  async boss(config) {
    const { resolveBossBattle, bossBattleURL } = await import(
      '../modes/boss-battle/boss-battle-rules.js'
    );
    const { battleMaps } = await import('../world/catalog/battle-map-catalog.js');
    const match = resolveBossBattle(
      { ...config, enemy: 'random', planet: 'random', arena: 'random', difficulty: 'medium' },
      battleMaps
    );
    return {
      mode: 'Boss Battle',
      hero: match.hero,
      overview: mapPreviewURL('world', match.planet),
      map: battleMaps.find((m) => m.id === match.planet).name,
      detail: 'Against ' + heroes[match.enemy].name,
      launch: () => bossBattleURL(match, true),
    };
  },
  async kaiju() {
    const { kaijus } = await import('../modes/kaiju/kaiju-content.js');
    const { kaijuConfig } = await import('../modes/kaiju/kaiju-simulation.js');
    const beast = pick(kaijus);
    const setup = kaijuConfig({ beast: beast.id, saber: 'random', blaster: 'random' });
    const role = beast.phases[0].role;
    return {
      mode: 'Kaiju Clash',
      hero: setup[role],
      map: beast.world,
      overview: mapPreviewURL('kaiju', beast.id),
      detail: `With ${heroes[setup[role === 'saber' ? 'blaster' : 'saber']].name} against ${beast.name}`,
      launch: () => 'kaiju.html?' + new URLSearchParams({ ...setup, autodeploy: 1 }),
    };
  },
  async frontline(config) {
    const { beginFrontline, readFrontlines, frontlineURL } = await import(
      '../modes/frontline/frontline-records.js'
    );
    const { frontlineOperations } = await import('../modes/frontline/frontline-content.js');
    const operation = pick(frontlineOperations);
    const launch = protectSlot(readFrontlines, () =>
      frontlineURL(
        beginFrontline(localStorage, { ...config, operation: operation.id, difficulty: 'medium' }),
        true
      )
    );
    if (launch)
      return {
        mode: 'Frontline Assault',
        ...config,
        overview: mapPreviewURL('world', operation.world),
        map: operation.name,
        detail: 'Capture the post and escort the carrier.',
        launch,
      };
  },
  async space(config) {
    const { beginSpaceOperation, readSpaceOperations, spaceURL } = await import(
      '../modes/starfighter/space-records.js'
    );
    const { spaceCraft, spaceOperations } = await import('../modes/starfighter/space-content.js');
    const craft = pick(Object.keys(spaceCraft));
    const operation = pick(spaceOperations);
    const launch = protectSlot(readSpaceOperations, () =>
      spaceURL(
        beginSpaceOperation(localStorage, {
          ...config,
          craft,
          operation: operation.id,
          difficulty: 'medium',
        }),
        true
      )
    );
    if (launch)
      return {
        mode: 'Starfighters',
        ...config,
        map: operation.name,
        overview: mapPreviewURL('space', operation.id),
        detail: 'Flying the ' + spaceCraft[craft].name,
        launch,
      };
  },
};

export async function randomMatch(previousMode) {
  const hero = pick(Object.keys(heroes));
  const options = Object.values(previews);
  let previous;
  while (options.length) {
    const [preview] = options.splice(Math.floor(Math.random() * options.length), 1);
    try {
      const match = await preview({ hero, hub: sideFor(hero) });
      if (!match) continue;
      if (match.mode === previousMode) {
        previous = match;
        continue;
      }
      return { ...match, character: heroes[match.hero] };
    } catch (error) {
      console.warn('Match unavailable', error);
    }
  }
  if (previous) return { ...previous, character: heroes[previous.hero] };
  throw Error('Could not find an available match.');
}
