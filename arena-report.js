import { arenaPerks } from './survival-arena-rules.js';

// Count actual health removed, not overkill, guards or shield damage.
export function createArenaReport(saved) {
  let damage = saved?.damage || 0;
  const defeated = { troops: 0, rivals: 0, giants: 0, ...saved?.defeated };
  return {
    hit(enemy, amount) {
      if (!(enemy.hp > 0) || !(amount > 0)) return;
      damage += Math.min(enemy.hp, amount);
      if (amount >= enemy.hp)
        defeated[enemy.arenaGiant ? 'giants' : enemy.duelHero ? 'rivals' : 'troops']++;
    },
    snapshot({ wave, cleared, stacks }) {
      return {
        wave,
        cleared,
        damage: Math.round(damage),
        defeated: { ...defeated },
        build: Object.entries(stacks)
          .filter(([, count]) => count > 0)
          .map(([id, count]) => `${arenaPerks.find((p) => p.id === id)?.name || id} ×${count}`),
      };
    },
  };
}

export function arenaReportRows(report) {
  return [
    ['Waves cleared', report.cleared],
    ['Final wave reached', report.wave],
    ['Troops defeated', report.defeated.troops],
    ['Hero rivals defeated', report.defeated.rivals],
    ['Kaiju defeated', report.defeated.giants],
    ['Team damage dealt', report.damage],
  ];
}
