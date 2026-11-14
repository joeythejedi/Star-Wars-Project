// Timers follow changes in the objective, not its per-frame countdown or counters.
export function createMissionHUD() {
  const hud = document.getElementById('hud');
  if (hud) {
    const messages = document.createElement('aside');
    messages.id = 'battle-messages';
    messages.setAttribute('aria-label', 'Mission updates');
    // One layout owner keeps independently authored encounter hints from overlapping.
    for (const selector of [
      '#prompt',
      '#combat-notice',
      '#hazard-status',
      '.chapter-banner',
      '#boss-status',
      '#target-readout',
      '#sortie-status',
      '.operation-progress',
      '.mission',
      '#tutorial-panel',
      '.foundry-support',
    ]) {
      const element = hud.querySelector(selector);
      if (element) messages.append(element);
    }
    const timer = document.createElement('div');
    timer.id = 'interaction-timer';
    timer.hidden = true;
    timer.innerHTML =
      '<span></span><progress max="100" value="0" aria-label="Interaction progress"></progress>';
    const unstuck = document.createElement('div');
    unstuck.id = 'unstuck-hint';
    unstuck.hidden = true;
    unstuck.setAttribute('role', 'status');
    unstuck.textContent = 'Stuck? Press P to reset to nearby safe ground';
    hud.append(messages, timer, unstuck);
  }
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
    update(dt, playing, objectiveKey = '', interacting = false) {
      document.body.classList.toggle('battle-playing', playing);
      if (playing && !wasPlaying) records.clear();
      wasPlaying = playing;
      const timer = document.getElementById('interaction-timer');
      const countdown = document
        .getElementById('prompt')
        ?.textContent.match(/(\d+(?:\.\d+)?)s\s*·\s*(\d+)%/);
      if (timer) {
        timer.hidden = !playing || !interacting || !countdown;
        const encounterHealth = document.getElementById('encounter-health');
        timer.style.top = `${encounterHealth && !encounterHealth.hidden ? encounterHealth.getBoundingClientRect().bottom + 10 : 82}px`;
        if (countdown) {
          timer.querySelector('span').textContent = `${
            document
              .getElementById('prompt')
              .textContent.split(/ · \d+(?:\.\d+)?s/)[0]
              .replace(/^Hold [^ ]+ · /, '') || 'Interaction'
          } · ${countdown[1]}s remaining`;
          timer.querySelector('progress').value = Number(countdown[2]);
        }
      }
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
