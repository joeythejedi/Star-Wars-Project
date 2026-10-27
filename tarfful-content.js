export const tarffulProfile = {
  name: 'Tarfful',
  short: 'Tarfful',
  portrait: 'assets/tarfful.svg',
  force: false,
  health: 165,
  speed: 6.2,
  swing: 0.6,
  fireInterval: 0.6,
  damage: 52,
  color: '#d9a565',
  ability: 'Chieftain’s roar',
  cost: 45,
  cooldown: 18,
  abilityDescription:
    'Heavy bowcaster; right click aims and R reloads. E rallies for six seconds: 40% less incoming weapon damage, 50% stronger personal shots and 35% stronger squad fire within 12 metres. Visible ordinary enemies within 8 metres flinch; bosses resist. No Force powers or double jump. Holding F locks attacks and abilities.',
  style: 'HEAVY BOWCASTER / CHIEFTAIN’S ROAR',
};
export const tarffulHero = {
  id: 'tarfful',
  name: tarffulProfile.name,
  title: tarffulProfile.style,
  faction: 'Wookiee chieftain · Republic ally',
  color: tarffulProfile.color,
  health: tarffulProfile.health,
  attack: tarffulProfile.damage,
  combatStyle: 'blaster',
  special: tarffulProfile.ability,
  specialText: tarffulProfile.abilityDescription,
  specialDamage: 0,
  lore: 'Tarfful leads Wookiee warriors on Kashyyyk and helps Yoda escape after Order 66. These original wartime relief and supply missions do not replace the film’s events or kill Tarfful. His strength and leadership are Wookiee skills, not Force powers.',
};
export const tarffulArc = {
  maps: ['kashyyyk', 'felucia', 'venator'],
  operations: [
    ['defence', 'Protect the Wookiee evacuation signal', 'splice'],
    ['recovery', 'Recover the intercepted relief manifests', 'maze'],
    ['sabotage', 'Isolate the boarding droids’ command links', 'precision'],
  ],
  titles: ['Roots worth defending', 'The stolen relief route', 'Boarders on the relief carrier'],
  boss: ['anaxes', 'boss-tactical', 'The raiders’ command signal'],
  ending:
    'Tarfful defeats an original tactical droid directing raids on the relief route. These invented dispatches occur during the war; he survives, returns to Kashyyyk and later helps Yoda escape after Order 66 as established.',
};
