import { landmarkWorlds } from './landmark-content.js';
import { arenaWorlds } from '../../modes/arena/arena-content.js';
import { frontlineWorlds, frontlineById } from '../../modes/frontline/frontline-content.js';
import { huntWorlds, huntById } from '../../modes/trails/hunt-content.js';
import { cloneWarsWorlds } from '../../characters/definitions/clone-wars-roster.js';
import { fortressWorld } from '../../characters/definitions/vader-content.js';
import { huntersWitchesWorlds } from '../../characters/definitions/hunters-witches-content.js';
import { templeWorld } from '../../characters/definitions/temple-content.js';
import { foundryWorld } from '../../story/foundry-content.js';
import { frontierWorlds } from '../../characters/definitions/frontier-content.js';
import { storyBosses } from '../../combat/frontlines-bosses.js';
import { cloneVariants, cloneRosterFor } from '../../characters/models/frontlines-clones.js';
import { storyDeployment } from '../../story/frontlines-campaign.js';
// Original Clone Wars operations; mission outcomes do not rewrite named characters' fates.
export { planets } from './planet-catalog.js';
import { planets } from './planet-catalog.js';
export const currentPlanet =
  ((new URLSearchParams(location.search).get('arena') === '1' ||
    new URLSearchParams(location.search).has('bossBattle')) &&
    arenaWorlds.find((p) => p.id === new URLSearchParams(location.search).get('planet'))) ||
  planets.find(
    (p) =>
      p.id ===
      (storyDeployment?.planet ||
        huntById(new URLSearchParams(location.search).get('hunt'))?.world ||
        frontlineById(new URLSearchParams(location.search).get('frontline'))?.world ||
        (new URLSearchParams(location.search).get('planet') === 'rishi'
          ? 'rodia'
          : new URLSearchParams(location.search).get('planet')))
  ) ||
  planets.find((p) => p.id === 'geonosis');
export function operation(planet, hero) {
  const mode =
    planet.id === 'kamino' && hero === 'rex'
      ? 'defence'
      : planet.id === 'geonosis'
        ? hero === 'rex'
          ? 'defence'
          : 'assault'
        : planet.mode;
  return {
    mode,
    enemyFaction: ['dooku', 'ventress', 'plagueis', 'grievous', 'sidious'].includes(hero)
      ? 'republic'
      : 'separatist',
    foes: ['dooku', 'ventress', 'plagueis', 'grievous', 'sidious'].includes(hero)
      ? cloneRosterFor(planet.id)
      : planet.foes,
    title:
      hero === 'rex'
        ? planet.rex
        : hero === 'ahsoka'
          ? `Shadow route: ${planet.title.toLowerCase()}`
          : hero === 'obiwan'
            ? `Guardian: ${planet.title.toLowerCase()}`
            : planet.title,
    verb:
      mode === 'recovery'
        ? 'Recover data cores'
        : mode === 'sabotage'
          ? 'Sabotage control nodes'
          : 'Disable shield relays',
    seconds: mode === 'recovery' ? 1.5 : mode === 'sabotage' ? 4 : 2.5,
    waves: planet.id === 'umbara' ? 4 : 3,
    deadline: mode === 'sabotage' ? 240 : 0,
  };
}
export const enemyNames = {
  ...Object.fromEntries(Object.entries(storyBosses).map(([id, c]) => [id, c.name])),
  ...Object.fromEntries(Object.entries(cloneVariants).map(([id, config]) => [id, config.name])),
  commander: 'OOM command droid',
  repair: 'B1 field repair droid',
  assassin: 'BX infiltration assassin',
  'sniper-droideka': 'Droideka marksman',
  crab: 'LM-432 crab droid',
  geonosian: 'Geonosian sonic warrior',
  mining: 'Mustafar mining security droid',
  'fallen-anakin': 'Anakin Skywalker, fallen Jedi',
  security: 'Security droid',
  probe: 'Probe droid',
  mandalorian: 'Maul-loyal Mandalorian',
  rocket: 'B1 rocket trooper',
  stap: 'STAP rider',
  droid: 'B1 battle droid',
  heavy: 'B2 super battle droid',
  boss: 'IG-100 MagnaGuard',
  droideka: 'Droideka',
  commando: 'BX commando droid',
  sniper: 'OOM marksman',
  spider: 'DSD1 dwarf spider droid',
  umbaran: 'Umbaran militia',
};
