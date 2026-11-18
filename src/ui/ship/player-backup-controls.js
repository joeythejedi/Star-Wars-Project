import { decodePlayerBackup, maxPlayerBackupBytes } from '../../story/player-backup-format.js';
import { exportPlayerBackup, importPlayerBackup } from '../../story/player-saves.js';
import { node, button } from './ship-dom.js';

export function renderPlayerBackupControls(content, depart) {
  const section = node('section', null, 'player-backup');
  section.append(
    node('h3', 'Keep a backup'),
    node(
      'p',
      'Download all player saves before changing browsers, devices or game websites. Keep the JSON file somewhere safe.'
    )
  );
  const status = node('p', '', 'subtle');
  status.setAttribute('role', 'status');
  const download = button('Download all saves', () => {
    let url;
    try {
      url = URL.createObjectURL(new Blob([exportPlayerBackup()], { type: 'application/json' }));
      const link = node('a');
      link.href = url;
      link.download = `outer-rim-player-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      status.textContent = 'Backup download started. Keep the file to restore your players later.';
    } catch (error) {
      status.textContent = error.message;
    } finally {
      if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  });
  const label = node('label', 'Choose a backup to restore');
  const file = node('input');
  file.type = 'file';
  file.accept = '.json,application/json';
  file.setAttribute('aria-label', 'Player backup JSON file');
  label.append(file);
  const preview = node('p');
  const restore = button('Restore this backup', () => {
    try {
      importPlayerBackup(backupText);
      depart();
      location.href = 'hub.html?player=restored';
    } catch (error) {
      status.textContent = error.message;
    }
  });
  restore.hidden = true;
  let backupText = '';
  let selection = 0;
  file.onchange = async () => {
    const revision = ++selection;
    backupText = '';
    restore.hidden = true;
    preview.textContent = '';
    status.textContent = '';
    const chosen = file.files[0];
    if (!chosen) return;
    try {
      if (chosen.size > maxPlayerBackupBytes) throw Error('Choose a backup smaller than 8 MB.');
      const text = await chosen.text();
      const backup = decodePlayerBackup(text);
      if (revision !== selection) return;
      backupText = text;
      preview.textContent = `Restore ${backup.registry.slots.length} player save(s): ${backup.registry.slots.map((slot) => slot.name).join(', ')}. This replaces the player saves in this browser. Download your current saves first if you want to keep them.`;
      restore.hidden = false;
    } catch (error) {
      if (revision === selection) status.textContent = error.message;
    }
  };
  section.append(download, label, preview, restore, status);
  content.append(section);
}
