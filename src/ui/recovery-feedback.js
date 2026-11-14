// Observe real HP deltas only. This never heals or changes encounter state.
export function createRecoveryObserver() {
  let previous = null,
    pending = 0,
    clock = 0,
    remaining = 0,
    text = '';
  return {
    reset() {
      previous = null;
      pending = clock = remaining = 0;
      text = '';
    },
    update(snapshot, dt) {
      if (
        !previous ||
        snapshot.hero !== previous.hero ||
        snapshot.maxHp !== previous.maxHp ||
        snapshot.time < previous.time
      ) {
        previous = { ...snapshot };
        pending = clock = remaining = 0;
        return '';
      }
      const gained = Math.max(0, snapshot.hp - previous.hp);
      previous = { ...snapshot };
      if (!snapshot.running) return '';
      clock += Math.max(0, Math.min(0.1, dt));
      remaining = Math.max(0, remaining - dt);
      pending += gained;
      if (pending >= 1 && (clock >= 0.65 || gained >= 3)) {
        const whole = Math.floor(pending + 1e-6);
        text = `✚ +${whole} HP`;
        pending -= whole;
        remaining = 1.4;
        clock = 0;
      }
      return remaining > 0 ? text : '';
    },
  };
}
export function createRecoveryHUD(anchor) {
  const observer = createRecoveryObserver(),
    label = document.createElement('small');
  label.className = 'recovery-readout';
  label.style.cssText = 'display:block;color:#86ffb4;font-size:11px;margin:4px 0';
  label.hidden = true;
  label.setAttribute('role', 'status');
  anchor.after(label);
  return {
    reset: () => observer.reset(),
    update(snapshot, dt) {
      const text = observer.update(snapshot, dt);
      label.textContent = text;
      label.hidden = !text;
    },
  };
}

export function passiveRecoveryVisual(hero, position, time, active) {
  return active
    ? {
        hero,
        passive: true,
        origin: { x: position.x, y: position.y, z: position.z },
        elapsed: time % 1,
        duration: 2,
        healing: true,
        radius: 1.2,
      }
    : null;
}
