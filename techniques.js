export const techniques = {
  piercing: {
    name: 'Piercing capacitor',
    heroes: ['rex', 'padme'],
    description: 'Primary shots penetrate one additional opponent.',
  },
  medic: {
    name: 'Squad medic',
    heroes: ['rex'],
    description: 'Your field medkit also heals nearby supporting troopers.',
  },
  silencer: {
    name: 'Covert discharge',
    heroes: ['padme'],
    description:
      'Blaster fire creates a short noise search instead of immediately raising a stealth alarm.',
  },
  afterimage: {
    name: 'Evasive afterimage',
    heroes: ['ahsoka', 'ventress'],
    description: 'Your Q ability leaves a three-second decoy behind you.',
  },
  predator: {
    name: 'Predator’s reprieve',
    heroes: ['ventress'],
    description: 'A heavy attack that defeats an opponent restores 15 vitality.',
  },
  counterpulse: {
    name: 'Guardian pulse',
    heroes: ['obiwan', 'anakin', 'plo'],
    description: 'A timed parry staggers close attackers and restores stamina.',
  },
  recall: {
    name: 'Command the return',
    heroes: ['maul'],
    description: 'Press E while your saber is out to recall it immediately.',
  },
  shockwave: {
    name: 'Rupturing strike',
    heroes: ['maul', 'plagueis'],
    description: 'Heavy attacks also break guards in a circular shockwave.',
  },
  chain: {
    name: 'Forked current',
    heroes: ['dooku', 'plagueis'],
    description: 'Lightning hits briefly stun a second nearby opponent.',
  },
  precision: {
    name: 'Measured finish',
    heroes: ['dooku', 'obiwan', 'ahsoka', 'anakin', 'plo'],
    description: 'Heavy attacks during a stagger window restore half their stamina cost.',
  },
};
export function techniqueFor(hero, id) {
  const t = techniques[id];
  return t?.heroes.includes(hero) ? { ...t, id } : null;
}
