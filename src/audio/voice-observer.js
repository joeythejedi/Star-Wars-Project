// Presentation adapter for modes whose simulation exposes ordinary snapshots.
export function createVoiceObserver(voices, { abilityPool = () => 'ability' } = {}) {
  let previous = null;
  return {
    reset() {
      previous = null;
    },
    observe(s) {
      if (!previous) {
        previous = { ...s };
        return;
      }
      const old = previous;
      if (s.hero !== old.hero) {
        previous = { ...s };
        return;
      }
      if (s.hp < old.hp) voices.damage(old.hp - s.hp, s.maxHp);
      if (s.kills > old.kills) for (let i = old.kills; i < s.kills; i++) voices.emit('kill');
      if (s.completed > old.completed) voices.emit('objective');
      if (s.cooldown > old.cooldown + 0.1) voices.emit('ability', { pool: abilityPool() });
      if (s.attacks > old.attacks || s.attackCooldown > (old.attackCooldown || 0) + 0.01)
        voices.emit('attack');
      previous = { ...s };
    },
  };
}
