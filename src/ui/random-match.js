import { heroes } from '../characters/definitions/hero-catalog.js';
import { sideFor } from '../characters/definitions/hero-factions.js';
const pick = (items) => items[Math.floor(Math.random() * items.length)];

// Skip modes with unfinished runs. Starting a new operation would replace their checkpoints.
const launches = {
  async arena(config) {
    const { readArenaSuspension } = await import('../modes/arena/arena-suspend.js');
    if (readArenaSuspension(localStorage)) return;
    const { arenaMaps } = await import('../modes/arena/survival-arena-rules.js');
    const { arenaModifiers } = await import('../modes/arena/arena-modifiers.js');
    return (
      'geonosis.html?' +
      new URLSearchParams({
        ...config,
        arena: 1,
        autodeploy: 1,
        planet: pick(arenaMaps)[0],
        combatDifficulty: 'medium',
        modifier: pick(arenaModifiers).id,
      })
    );
  },
  async boss() {
    const { resolveBossBattle, bossBattleURL } = await import(
      '../modes/boss-battle/boss-battle-rules.js'
    );
    const { battleMaps } = await import('../world/catalog/battle-map-catalog.js');
    return bossBattleURL(
      resolveBossBattle(
        {
          hero: 'random',
          enemy: 'random',
          planet: 'random',
          arena: 'random',
          difficulty: 'medium',
        },
        battleMaps
      ),
      true
    );
  },
  async kaiju() {
    const { kaijus } = await import('../modes/kaiju/kaiju-content.js');
    const { kaijuConfig } = await import('../modes/kaiju/kaiju-simulation.js');
    const setup = kaijuConfig({ beast: pick(kaijus).id, saber: 'random', blaster: 'random' });
    return 'kaiju.html?' + new URLSearchParams({ ...setup, autodeploy: 1 });
  },
  async frontline(config) {
    const { beginFrontline, readFrontlines, frontlineURL } = await import(
      '../modes/frontline/frontline-records.js'
    );
    if (readFrontlines(localStorage).run?.stage < 3) return;
    const { frontlineOperations } = await import('../modes/frontline/frontline-content.js');
    return frontlineURL(
      beginFrontline(localStorage, {
        ...config,
        operation: pick(frontlineOperations).id,
        difficulty: 'medium',
      }),
      true
    );
  },
  async space(config) {
    const { beginSpaceOperation, readSpaceOperations, spaceURL } = await import(
      '../modes/starfighter/space-records.js'
    );
    if (readSpaceOperations(localStorage).run?.stage < 3) return;
    const { spaceCraft, spaceOperations } = await import('../modes/starfighter/space-content.js');
    return spaceURL(
      beginSpaceOperation(localStorage, {
        ...config,
        craft: pick(Object.keys(spaceCraft)),
        operation: pick(spaceOperations).id,
        difficulty: 'medium',
      }),
      true
    );
  },
};
export async function randomMatch() {
  const hero = pick(Object.keys(heroes));
  const options = Object.values(launches);
  while (options.length) {
    const launch = pick(options);
    options.splice(options.indexOf(launch), 1);
    try {
      const url = await launch({ hero, hub: sideFor(hero) });
      if (url) return url;
    } catch (error) {
      if (!options.length) throw error;
      console.warn('Match unavailable', error);
    }
  }
  throw Error('Could not find an available match.');
}
