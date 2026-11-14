import { launchStoryMode } from './story-mode-bridge.js';
import { playerSaves } from './player-saves.js';
try {
  playerSaves();
  location.replace(launchStoryMode(new URLSearchParams(location.search), localStorage));
} catch (error) {
  document.getElementById('deployment-status').textContent = error.message;
}
