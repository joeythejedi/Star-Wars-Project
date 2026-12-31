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
    for (const selector of ['.quality-label', '#detail', '#sound', '.voice-settings']) {
      const control = document.querySelector(selector);
      if (control) group.append(control);
    }
    installQolDisplay(group);
    (panel.querySelector('[data-pause-settings]') || panel).append(group);
    const style = document.createElement('style');
    style.textContent = `.pause-settings{display:flex;flex-wrap:wrap;gap:12px;align-items:start;margin-top:20px}.pause-settings h3{width:100%}.pause-settings .voice-settings{position:static;z-index:auto;text-align:left}.pause-settings .quality-label{position:static}.gameplay-active>header:not(.ship-header),.gameplay-active #kaiju-hud>header,.gameplay-active footer .controls{display:none!important}body.camera-mode .ship-header,body.camera-mode #hud,body.camera-mode #kaiju-hud,body.camera-mode #online-hud,body.camera-mode #space-hud,body.camera-mode .voice-subtitle,body.camera-mode .sound-captions,body.camera-mode #battle-messages,body.camera-mode #prompt,body.camera-mode #combat-notice,body.camera-mode #hazard-status,body.camera-mode #incoming-direction,body.camera-mode #reticle,body.camera-mode #target-readout,body.camera-mode #action-readout,body.camera-mode #navigation-cue,body.camera-mode #damage,body.camera-mode .world-marker,body.camera-mode #kaiju-reticle,body.camera-mode #flight-reticle,body.camera-mode #flight-hints,body.camera-mode .chapter-banner,body.camera-mode .phase-order,body.camera-mode #notice,body.camera-mode #interaction,body.camera-mode #phase-transition,body.camera-mode .boss-bar,body.camera-mode #world-labels,body.camera-mode .operation-progress,body.camera-mode .mission,body.camera-mode .telemetry,body.camera-mode #boss-status,body.camera-mode #sortie-status,body.camera-mode #squad-panel,body.camera-mode #tutorial-panel,body.camera-mode .foundry-support,body.camera-mode .duel-target,body.camera-mode .rear-threats,body.camera-mode #squad-rescue,body.camera-mode #encounter-health,body.camera-mode #interaction-timer,body.camera-mode #unstuck-hint,body.camera-mode #duel-score,body.camera-mode #duel-countdown,body.camera-mode .field-challenge,body.camera-mode .mission-ending,body.camera-mode .mission-arrival,body.camera-mode .mission-moment,body.camera-mode .moment-title,body.camera-mode .arrival-caption,body.camera-mode .blade-duel{visibility:hidden!important;pointer-events:none!important}`;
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
