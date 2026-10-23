// Timers follow changes in the objective, not its per-frame countdown or counters.
export function createMissionHUD() {
  const records = new Map();
  let wasPlaying = false;
  const transient = (element, key, seconds, dt) => {
    if (!element) return;
    let record = records.get(element);
    if (!record || record.key !== key) {
      record = { key, left: seconds };
      records.set(element, record);
    }
    record.left = Math.max(0, record.left - dt);
    element.classList.add('transient-hud');
    element.classList.toggle('transient-visible', record.left > 0);
  };
  return {
    update(dt, playing, objectiveKey = '') {
      document.body.classList.toggle('battle-playing', playing);
      if (playing && !wasPlaying) records.clear();
      wasPlaying = playing;
      if (!playing) return;
      const progress = document.querySelector('.operation-progress');
      const stage = progress
        ? [...progress.children].map((e) => `${e.textContent}:${e.dataset.state}`).join('|')
        : '';
      transient(progress, stage, 3, dt);
      const objective = document.getElementById('objective')?.textContent || '';
      transient(
        document.querySelector('#hud .mission'),
        objective.replace(/\d+(\.\d+)?/g, '#') + stage + objectiveKey,
        5,
        dt
      );
      transient(document.querySelector('body > header'), 'header', 5, dt);
      for (const selector of [
        '#squad-panel',
        '#sortie-status',
        '.saber-state',
        '#action-readout',
        '#boss-status',
        '#target-readout',
      ]) {
        const element = document.querySelector(selector);
        const key = (element?.textContent || '').replace(/\d+(\.\d+)?/g, '#');
        transient(element, key, selector === '#sortie-status' ? 3 : 5, dt);
      }
    },
  };
}
