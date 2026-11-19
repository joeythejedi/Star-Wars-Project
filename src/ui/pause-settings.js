import { installQolDisplay } from './qol-display.js';
const installed = new WeakSet();
const settings = new WeakMap();
export function updatePauseSettings(panel, paused, playing) {
  if (!panel) return;
  if (!installed.has(panel)) {
    const group = document.createElement('section');
    group.className = 'pause-settings';
    const title = document.createElement('h3');
    title.textContent = 'Audio and display';
    group.append(title);
    if (panel.id === 'pause-panel') {
      const cameraMode = document.createElement('label');
      cameraMode.className = 'camera-mode-setting';
      const cameraModeInput = document.createElement('input');
      cameraModeInput.type = 'checkbox';
      cameraModeInput.checked = false;
      cameraMode.append(cameraModeInput, 'Camera mode · hide interface during gameplay');
      settings.set(panel, { enabled: false, input: cameraModeInput, paused: false, playing: false });
      cameraModeInput.onchange = () => {
        const state = settings.get(panel);
        state.enabled = cameraModeInput.checked;
        updateCameraMode(panel);
      };
      group.append(cameraMode);
    }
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
  const state = settings.get(panel);
  if (state) {
    state.paused = paused;
    state.playing = playing;
  }
  updateCameraMode(panel);
}

function updateCameraMode(panel) {
  const state = settings.get(panel);
  if (!state) return;
  document.body.classList.toggle('camera-mode', state.enabled && (state.playing || state.paused));
}
