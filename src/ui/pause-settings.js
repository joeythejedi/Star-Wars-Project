import { installQolDisplay } from './qol-display.js';
const installed = new WeakSet();
export function updatePauseSettings(panel, paused, playing) {
  if (!panel) return;
  if (!installed.has(panel)) {
    const group = document.createElement('section');
    group.className = 'pause-settings';
    const title = document.createElement('h3');
    title.textContent = 'Audio and display';
    group.append(title);
    for (const selector of ['.quality-label', '#detail', '#sound', '.voice-settings']) {
      const control = document.querySelector(selector);
      if (control) group.append(control);
    }
    installQolDisplay(group);
    panel.append(group);
    const style = document.createElement('style');
    style.textContent = `.pause-settings{display:flex;flex-wrap:wrap;gap:12px;align-items:start;margin-top:20px}.pause-settings h3{width:100%}.pause-settings .voice-settings{position:static;z-index:auto;text-align:left}.pause-settings .quality-label{position:static}.gameplay-active>header,.gameplay-active #kaiju-hud>header,.gameplay-active footer .controls{display:none!important}`;
    document.head.append(style);
    installed.add(panel);
  }
  const group = panel.querySelector('.pause-settings');
  for (const selector of ['.quality-label', '#detail', '#sound', '.voice-settings']) {
    const control = document.querySelector(selector);
    if (control && !group.contains(control)) group.append(control);
  }
  document.body.classList.toggle('gameplay-active', playing && !paused);
  document.body.classList.toggle('game-paused', paused);
}
