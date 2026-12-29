// Deleted records, with Restore.
import { h, toast } from './util.js';
import { openSheet } from './ui.js';
import { isLocked, saveRecord } from './books.js';
import { newestFirst, duplicatesOf } from './model.js';
import { row } from './list.js';

export function showTrash(records, events, onChange) {
  const deleted = records.filter(r => r.deleted).sort(newestFirst);
  const sheet = openSheet('Trash',
    deleted.length === 0 && h('p', { class: 'empty' }, 'Trash is empty.'),
    deleted.map(r => h('div', { class: 'trash-item' },
      row(r, events, { showTag: true, onOpen: () => {} }),
      isLocked(r, events) ? h('small', { class: 'note' }, 'Event closed. Reopen it to restore.') : h('button', {
        class: 'chip', onclick: async () => {
          try {
            await saveRecord({ ...r, deleted: false });
          } catch (problem) {
            toast(problem.message);
            return;
          }
          sheet.close();
          toast(duplicatesOf(r, records).length ? 'Restored. Warning: duplicate Trx ID.' : 'Restored');
          onChange();
        }
      }, 'Restore'))));
}
