// One scroll surface and a real footer row: actions never paint over a preview or loadout.
export function arrangeStationPanel(content) {
  const dialog = content.closest('dialog');
  if (!dialog) return;
  const form = content.querySelector('form');
  const previous = dialog.querySelector('.station-action-dock');
  if (previous && form && previous.dataset.form === form.id) return;
  previous?.remove();
  dialog.classList.remove('station-dialog');
  if (form?.classList.contains('player-form')) return;
  if (!form || !form.querySelector('button[type=submit],button.primary')) return;
  dialog.classList.add('station-dialog');
  form.classList.add('station-form');
  if (!form.id) form.id = 'station-setup-form';
  const dock = document.createElement('footer');
  dock.className = 'station-action-dock';
  dock.dataset.form = form.id;
  const actions = form.querySelector('.boss-actions');
  if (actions) dock.append(actions);
  else
    for (const button of form.querySelectorAll('button[type=submit],button.primary'))
      dock.append(button);
  for (const button of dock.querySelectorAll('button')) {
    button.setAttribute('form', form.id);
    if (button.type === 'submit' && !button.id) button.id = 'station-launch';
  }
  const status = form.querySelector('.qol-status');
  if (status) dock.prepend(status);
  dialog.append(dock);
}
