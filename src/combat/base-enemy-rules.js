// Shared ordinary-troop rules. Variants supply explicit overrides through enemy-catalog.js.
export const baseEnemyHealth = (kind) =>
  ({
    probe: 55,
    security: 50,
    mandalorian: 85,
    rocket: 70,
    stap: 90,
    boss: 260,
    heavy: 115,
    droideka: 160,
    commando: 75,
    sniper: 45,
    spider: 150,
    umbaran: 65,
  })[kind] || 45;
export function baseEnemyCombat(kind, rolling = false) {
  const melee = ['boss', 'grievous', 'commando'].includes(kind);
  return {
    melee,
    speed:
      kind === 'stap'
        ? 5
        : kind === 'commando'
          ? 5.2
          : melee
            ? 4.3
            : kind === 'droideka'
              ? rolling
                ? 6
                : 1.2
              : 2.1,
    stopRange: melee ? 2.5 : kind === 'sniper' ? 25 : 11,
    fireRange: melee ? 3.2 : kind === 'sniper' ? 65 : 32,
    damage: melee
      ? 19
      : kind === 'sniper'
        ? 18
        : kind === 'heavy'
          ? 10
          : ['droideka', 'stap'].includes(kind)
            ? 6
            : 8,
    interval: melee
      ? 1.25
      : kind === 'droideka'
        ? 0.3
        : kind === 'heavy'
          ? 0.65
          : kind === 'sniper'
            ? 2.5
            : 1.7,
    windup: melee ? 0.5 : kind === 'sniper' ? 0.85 : 0.38,
    twin: ['droideka', 'stap'].includes(kind),
    artillery: ['spider', 'rocket'].includes(kind),
    standard: !['spider', 'rocket', 'droideka', 'stap'].includes(kind),
  };
}
