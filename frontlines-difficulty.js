// Combat balance is independent of campaign lives and minigame timing.
export const battleDifficulties = [
  { id: 'easy', name: 'Easy', health: 4, damage: 1.5, description: '+300% health · +50% damage' },
  {
    id: 'medium',
    name: 'Medium',
    health: 1.5,
    damage: 1,
    description: '+50% health · normal damage',
  },
  { id: 'hard', name: 'Hard', health: 1, damage: 1, description: 'Normal health · normal damage' },
  {
    id: 'nightmare',
    name: 'Nightmare',
    health: 0.5,
    damage: 0.8,
    description: '−50% health · −20% damage',
  },
];
export function getBattleDifficulty(id) {
  const legacy = { story: 'easy', standard: 'medium', master: 'hard' };
  const choice =
    battleDifficulties.find((d) => d.id === (legacy[id] || id)) || battleDifficulties[2];
  return { ...choice, incoming: 1, enemyHealth: 1, enemySpeed: 1, deadline: 1 };
}
