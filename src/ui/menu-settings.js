import { readQol, writeQol } from './qol-preferences.js';
const $ = (id) => document.getElementById(id);
document.body.insertAdjacentHTML(
  'beforeend',
  `<dialog id="controls" aria-labelledby="settings-title">
      <form method="dialog"><button>Close ×</button></form>
      <h2 id="settings-title">Settings</h2><h3>Controls</h3>
      <p>
        Move with WASD. Use the mouse to aim, F to interact and E for your ability. Press Escape to
        pause or go back.
      </p>
      <label class="light-setting"
        ><input type="checkbox" id="cinematic-light" checked /> Cinematic lighting</label
      >
      <p class="light-note" id="light-note">
        Adds glow and contact shadows on supported devices. Turn off for faster rendering.
      </p>

    </dialog>`
);
$('help').onclick = async () => {
  const effects = $('cinematic-light');
  effects.checked = readQol().cinematicLight !== false;
  effects.onchange = () => {
    if (!writeQol({ cinematicLight: effects.checked }))
      $('light-note').textContent =
        'Could not save this setting. Enable browser storage and try again.';
  };
  $('controls').showModal();
  if (!$('controls').dataset.ready) {
    const { installQolDisplay } = await import('./qol-display.js');
    installQolDisplay($('controls'));
    $('controls').dataset.ready = '1';
  }
};
