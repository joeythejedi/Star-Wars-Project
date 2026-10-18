export const worlds = [
  { id: 'tatooine', name: 'Tatooine', sector: 'Arkanis sector', terrain: 'Desert world', population: '200,000', x: 71, y: 70, color: '#d6a66b', type: 'desert', mission: 'A signal in the sand', description: 'An old Rebel relay has resurfaced beneath the Dune Sea. Reach it before the Imperial salvage teams do.', skill: 'tech', risk: 2, reward: 180, approach: ['Slice the relay remotely', 'Negotiate with the Jawas'], best: 0 },
  { id: 'hoth', name: 'Hoth', sector: 'Anoat sector', terrain: 'Ice world', population: 'Uninhabited', x: 25, y: 63, color: '#a5d8e5', type: 'ice', mission: 'Echoes of the rebellion', description: 'A stranded scout is transmitting from the ruins of Echo Base. The next blizzard will bury the signal.', skill: 'pilot', risk: 3, reward: 240, approach: ['Fly beneath the storm', 'Cross the exposed ice field'], best: 0 },
  { id: 'endor', name: 'Endor', sector: 'Moddell sector', terrain: 'Forest moon', population: '30,000,000', x: 20, y: 34, color: '#91ba7e', type: 'forest', mission: 'Under the canopy', description: 'An Imperial remnant has hidden a listening post in the forest. Local scouts know a quiet way inside.', skill: 'diplomacy', risk: 2, reward: 200, approach: ['Ask the Ewoks for guidance', 'Approach on a speeder bike'], best: 0 },
  { id: 'coruscant', name: 'Coruscant', sector: 'Coruscant sector', terrain: 'City world', population: '1 trillion', x: 47, y: 29, color: '#c4a2d8', type: 'city', mission: 'The invisible courier', description: 'A courier carrying an encrypted manifest has vanished in the lower levels. Find the data without attracting attention.', skill: 'tech', risk: 4, reward: 320, approach: ['Trace the surveillance network', 'Question the district enforcers'], best: 0 },
  { id: 'naboo', name: 'Naboo', sector: 'Chommell sector', terrain: 'Temperate world', population: '4.5 billion', x: 55, y: 60, color: '#6ca7b7', type: 'ocean', mission: 'A fragile alliance', description: 'A medical convoy needs safe passage through contested space. Bring the local factions to the same table.', skill: 'diplomacy', risk: 1, reward: 150, approach: ['Meet with both delegations', 'Escort the convoy unannounced'], best: 0 },
  { id: 'dagobah', name: 'Dagobah', sector: 'Sluis sector', terrain: 'Swamp world', population: 'Unknown', x: 37, y: 79, color: '#9ba374', type: 'swamp', mission: 'Through the mist', description: 'A lost survey vessel holds charts of forgotten hyperspace lanes. Its beacon flickers deep in the wetlands.', skill: 'pilot', risk: 2, reward: 190, approach: ['Follow the beacon through the fog', 'Land beyond the sensor range'], best: 0 },
];
export const crew = [
  { id: 'leia', name: 'Leia Organa', role: 'Diplomat', skill: 'diplomacy', symbol: '✧' },
  { id: 'han', name: 'Han Solo', role: 'Pilot', skill: 'pilot', symbol: '↗' },
  { id: 'r2', name: 'R2-D2', role: 'Astromech', skill: 'tech', symbol: '▥' },
  { id: 'chewie', name: 'Chewbacca', role: 'Co-pilot', skill: 'pilot', symbol: '≋' },
];
export function resolveMission(world, selectedCrew, approach) {
  if (!world || selectedCrew.length !== 2 || new Set(selectedCrew).size !== 2 || selectedCrew.some(id => !crew.some(c => c.id === id)) || ![0, 1].includes(approach)) throw new Error('Choose a destination, two crew members, and an approach.');
  const specialist = selectedCrew.some(id => crew.find(c => c.id === id).skill === world.skill);
  const success = specialist || approach === world.best;
  return { success, credits: success ? world.reward + (specialist && approach === world.best ? 50 : 0) : 40, specialist, perfect: specialist && approach === world.best };
}
