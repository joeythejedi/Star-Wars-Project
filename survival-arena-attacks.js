// Giant attacks take turns; lingering footprints must clear before the next wind-up.
export function createArenaAttackSchedule() {
  let last = new WeakMap(),
    sequence = 0,
    gap = 0,
    wasBusy = false;
  return {
    reset() {
      last = new WeakMap();
      sequence = 0;
      gap = 0;
      wasBusy = false;
    },
    update(enemies, dt) {
      const giants = enemies.filter((e) => e.arenaGiant && !e.dead);
      const busy = giants.some((e) => {
        const s = e.arenaGiant.state;
        return s.attack || s.hazards.length > 0;
      });
      if (wasBusy && !busy) gap = 0.65;
      wasBusy = busy;
      gap = Math.max(0, gap - dt);
      for (const e of giants) e.arenaGiant.allowAttack = false;
      if (busy || gap > 0) return;
      const ready = giants.filter(
        (e) => e.arenaGiant.state.nextAttack <= dt && e.arenaGiant.state.recovery <= dt
      );
      ready.sort((a, b) => (last.get(a) || 0) - (last.get(b) || 0));
      if (ready[0]) {
        ready[0].arenaGiant.allowAttack = true;
        last.set(ready[0], ++sequence);
      }
    },
  };
}
