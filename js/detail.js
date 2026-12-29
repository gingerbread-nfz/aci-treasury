// All details of one record, with Edit and Delete.
import { h, money, toPaisa, showDate, toast } from './util.js';
import { openSheet } from './ui.js';
import { isLocked, saveRecord } from './books.js';
import { duplicatesOf, validate } from './model.js';
import { tagOf } from './list.js';
import { recordForm } from './recordForm.js';

export function showDetail(r, records, events, onChange) {
  const lines = [
    ['Date', showDate(r.date)], ['Account name', r.accountName], ['Direction', r.direction],
    ['Amount', money(toPaisa(r.amount))], ['Method', r.method], ['Trx ID', r.trxId],
    ['Status', r.status], ['Book', tagOf(r, events)], ['Contact number', r.contactNo],
    ['Student ID', r.studentId], ['ACI ID', r.aciId], ['Email', r.email],
    ['Created', new Date(r.createdAt).toLocaleString('en-GB')],
    ['Updated', new Date(r.updatedAt).toLocaleString('en-GB')]
  ];
  let armed = false;
  const del = h('button', {
    class: 'danger', onclick: async () => {
      if (!armed) { armed = true; del.textContent = 'Tap again to delete'; return; }
      try {
        await saveRecord({ ...r, deleted: true });
      } catch (problem) {
        toast(problem.message);
        return;
      }
      sheet.close();
      toast('Moved to trash');
      onChange();
    }
  }, 'Delete');
  const sheet = openSheet('Details',
    duplicatesOf(r, records).length > 0 && h('p', { class: 'warning' }, 'This Trx ID is used on another record too.'),
    h('dl', {}, lines.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v || '—')])),
    isLocked(r, events)
      ? h('p', { class: 'locked-note' }, 'This event book is closed. Reopen it to edit or delete.')
      : h('div', { class: 'actions' },
        r.status === 'Pending' && h('button', {
          class: 'primary', onclick: async () => {
            const problem = validate(r);
            if (problem) { toast(problem + ' Tap Edit.'); return; }
            try {
              await saveRecord({ ...r, status: 'Approved' });
            } catch (failure) {
              toast(failure.message);
              return;
            }
            sheet.close();
            toast('Approved');
            onChange();
          }
        }, 'Approve'),
        h('button', { class: 'primary', onclick: () => { sheet.close(); recordForm(r, records, events, onChange); } }, 'Edit'),
        del));
}
