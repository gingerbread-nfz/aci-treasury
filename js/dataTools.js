// Import, export and backup buttons in Settings.
import { h } from './util.js';
import { openImport } from './importView.js';
import { openExport } from './exportView.js';
import { downloadBackup, restoreBackup } from './backup.js';

export function dataTools(close, onChange) {
  const message = h('p', { class: 'error', role: 'alert' });
  const file = h('input', { type: 'file', name: 'backup', accept: '.json,application/json' });
  file.addEventListener('change', async () => {
    message.textContent = '';
    if (!file.files[0]) return;
    try {
      await restoreBackup(file.files[0], () => { close(); onChange(); });
    } catch (problem) {
      message.textContent = problem.broken ? 'This is not a readable ACI Treasury backup.' : problem.message;
    }
    file.value = '';
  });
  const chip = (text, onclick) => h('button', { class: 'chip wide', type: 'button', onclick }, text);
  return [
    h('h3', {}, 'Import and export'),
    chip('Import form responses', () => { close(); openImport('', onChange); }),
    chip('Export to Excel or PDF', () => { close(); openExport(); }),
    h('h3', {}, 'Backup'),
    h('p', { class: 'note' }, 'The backup holds all records, including personal details. Keep it private.'),
    chip('Download full backup', downloadBackup),
    h('label', {}, 'Restore from a backup file', file), message
  ];
}
