import { renderArenaSetup } from './arena-form.js';
import { installGamepad } from './gamepad-controls.js';
renderArenaSetup(document.getElementById('arena-setup'));
installGamepad(document.body);
