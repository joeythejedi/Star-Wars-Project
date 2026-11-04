import { vaderProfile } from './vader-content.js';
const bulwark = {
  id: 'bulwark',
  name: 'Team bulwark',
  cost: 45,
  cooldown: 12,
  description: 'E grants 2.5 seconds of protection. Costs 45 energy; 12-second cooldown.',
};
const overcharge = {
  id: 'overcharge',
  name: 'Overcharged blaster',
  cost: 45,
  cooldown: 12,
  description: 'E boosts blaster damage for four seconds. Costs 45 energy; 12-second cooldown.',
};
const choke = {
  id: 'choke',
  name: vaderProfile.ability,
  cost: vaderProfile.cost,
  cooldown: vaderProfile.cooldown,
  description:
    'E grips an exposed weak point within 18m in front of Vader for 100 base damage. Giant creatures resist lifting and interruption. Complete the phase counter first. Costs 45 energy; 16-second cooldown.',
};
export function kaijuAbility(hero, role) {
  return hero === 'vader' && role === 'saber' ? choke : role === 'saber' ? bulwark : overcharge;
}
