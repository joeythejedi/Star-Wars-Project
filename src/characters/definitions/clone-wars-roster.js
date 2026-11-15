import { eraCharacters } from './old-republic-content.js';
import wrecker from './cw-wrecker.js';
import tech from './cw-tech.js';
import barriss from './cw-barriss.js';
import hunter from './cw-hunter.js';
import fives from './cw-fives.js';
import { heroDescription } from './hero-copy.js';
import { specialistCharacters } from '../models/specialist-characters.js';
import quinlan from './cw-quinlan.js';
import gallia from './cw-gallia.js';
import saesee from './cw-saesee.js';
import wolffe from './cw-wolffe.js';
import echo from './cw-echo.js';
import krell from './cw-krell.js';
import hondo from './cw-hondo.js';
import bossk from './cw-bossk.js';
import tambor from './cw-tambor.js';
import poggle from './cw-poggle.js';
import { portraitFor } from '../../ui/portraits.js';
import mace from './cw-mace.js';
import aayla from './cw-aayla.js';
import kit from './cw-kit.js';
import kiadi from './cw-kiadi.js';
import luminara from './cw-luminara.js';
import shaakti from './cw-shaakti.js';
import cody from './cw-cody.js';
import aurra from './cw-aurra.js';
import vizsla from './cw-vizsla.js';
import trench from './cw-trench.js';

export const cloneWarsCharacters = [
  mace,
  aayla,
  kit,
  kiadi,
  luminara,
  shaakti,
  cody,
  aurra,
  vizsla,
  trench,
  quinlan,
  gallia,
  saesee,
  wolffe,
  echo,
  krell,
  hondo,
  bossk,
  tambor,
  poggle,
  ...specialistCharacters,
  fives,
  hunter,
  barriss,
  tech,
  wrecker,
  ...eraCharacters,
];
export const cloneWarsById = Object.fromEntries(cloneWarsCharacters.map((c) => [c.id, c]));
export const cloneWarsLightIds = cloneWarsCharacters
  .filter((c) => c.side === 'light')
  .map((c) => c.id);
export const cloneWarsProfiles = Object.fromEntries(
  cloneWarsCharacters.map((c) => [
    c.id,
    {
      ...c,
      portrait: portraitFor(c.id),
      style: `${c.weapon.toUpperCase()} / ${c.ability.toUpperCase()}`,
    },
  ])
);
export const cloneWarsHeroes = cloneWarsCharacters.map((c) => ({
  id: c.id,
  name: c.name,
  title: c.ability.toUpperCase(),
  faction:
    c.faction ||
    (c.side === 'light' ? 'Galactic Republic' : 'Shadow archive · independent perspective'),
  color: c.color,
  health: c.health,
  attack: c.damage,
  combatStyle: c.force || c.melee ? 'saber' : 'blaster',
  special: c.ability,
  specialText: heroDescription(c.id, c.abilityDescription),
  specialDamage: 90,
  lore: c.lore,
}));
export const cloneWarsWorlds = cloneWarsCharacters.map((c) => ({
  id: c.world,
  name: c.planet,
  biome: c.biome,
  sky: c.sky,
  ground: c.ground,
  title: c.titles[0],
  rex: c.titles[0],
  mode: c.operations[0][0] === 'capture' ? 'sabotage' : c.operations[0][0],
  foes:
    c.foes ||
    (c.side === 'light' ? ['droid', 'heavy', 'commando'] : ['security', 'commando', 'rocket']),
  story: c.briefings[0],
}));
export const cloneWarsLayouts = Object.fromEntries(
  cloneWarsCharacters.map((c) => [
    c.world,
    {
      name: c.planet,
      spawn: c.spawn,
      exit: c.exit,
      nodes: c.nodes,
      walls: c.walls,
      uplink: [c.spawn[0], c.spawn[1] - 7],
      sites: c.sites,
    },
  ])
);
export const cloneWarsArcs = Object.fromEntries(
  cloneWarsCharacters.map((c) => [
    c.id,
    {
      maps: c.missionWorlds || [c.world, c.world, c.world],
      titles: c.titles,
      operations: c.operations,
      briefings: c.briefings,
      enemyFaction: c.enemyFaction,
      foes:
        c.foes ||
        (c.side === 'light' ? ['droid', 'heavy', 'commando'] : ['security', 'commando', 'rocket']),
      boss: [c.world, c.boss, c.bossTitle],
      ending: c.ending,
      era: c.era,
    },
  ])
);
export const cloneWarsFleet = (side) =>
  cloneWarsCharacters
    .filter((c) => c.side === side && !c.eraArchive)
    .map((c, i, all) => ({
      chapter: `story-${c.id}-1`,
      year:
        c.id === 'durge'
          ? 'CLONE WARS · LEGENDS ARCHIVE'
          : 'CLONE WARS ARCHIVE · EARLIER RECORDING',
      title: c.titles[0],
      text: `${c.name} · ${c.planet}. ${c.briefings[0]} This recovered perspective predates the end of the war; it does not resurrect a fallen character.`,
      next: all[i + 1]
        ? `The next recovered archive follows ${all[i + 1].name}.`
        : 'All recovered perspectives are complete.',
    }));
