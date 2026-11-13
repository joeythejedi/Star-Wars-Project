// Archived authored route retained for historical records; no playable mode imports this module.
import { arenaWave } from './survival-arena-rules.js';
export const expeditionStages = [
  {
    name: 'The outer patrol',
    advice: 'Clear the patrol and choose your first reward.',
    troops: ['droid', 'security', 'droid', 'heavy', 'droid', 'security'],
  },
  {
    name: 'Repair convoy',
    advice: 'Take out the repair units before their heavy escort.',
    troops: ['repair', 'heavy', 'droid', 'repair', 'droideka', 'security', 'heavy'],
  },
  {
    name: 'The duellist',
    advice: 'Break the escort, then punish Dooku during recovery.',
    hero: 'dooku',
    troops: ['magna', 'droid', 'heavy', 'security', 'droid', 'magna'],
  },
  {
    name: 'Loose in the stadium',
    advice: 'Read the Rancor wind-up. Attack between its committed strikes.',
    giant: 'rancor',
    troops: ['droid', 'heavy', 'security', 'droid', 'heavy'],
  },
  {
    name: 'The hunter screen',
    advice: 'Remove medics and marksmen before closing on Bossk.',
    hero: 'bossk',
    troops: ['clone-medic', 'clone-marksman', 'commando', 'clone-heavy', 'clone-medic', 'commando'],
  },
  {
    name: 'Gorog: final stand',
    advice: 'Break the fire support, then survive all three Gorog stages.',
    giant: 'gorog',
    troops: ['heavy', 'droideka', 'repair', 'security', 'droid', 'heavy'],
  },
];
export function expeditionWave(wave, rosters) {
  const stage = expeditionStages[wave - 1];
  if (!stage) return null;
  const members = stage.troops
    .filter((id) => rosters.troops.includes(id))
    .map((id) => ({ type: 'troop', id }));
  if (stage.hero && rosters.heroes.includes(stage.hero))
    members.splice(3, 0, { type: 'hero', id: stage.hero });
  if (stage.giant && rosters.kaijus.includes(stage.giant))
    members.splice(3, 0, { type: 'kaiju', id: stage.giant });
  return {
    ...arenaWave(wave, rosters),
    members,
    doctrine: stage.name.toUpperCase(),
    label: stage.name,
    advice: stage.advice,
  };
}
