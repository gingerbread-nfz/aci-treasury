// Approve Pending records, one by one or in bulk.
import { h, money, toPaisa, showDate, toast } from './util.js';
import { openSheet } from './ui.js';
import { getAll } from './db.js';
import { validate, newestFirst } from './model.js';
import { saveRecords } from './books.js';
import { showDetail } from './detail.js';

const low = v => String(v || '').trim().toLowerCase();

// Why a record cannot simply be approved, or ''.
export function problemWith(record, records) {
  const invalid = validate(record);
  if (invalid) return invalid;
  const id = low(record.trxId);
  const same = id && records.some(r => !r.deleted && r.id !== record.id && low(r.trxId) === id
    && (r.status === 'Approved' || record.repeat));
  if (same) return 'Trx ID already used.';
  return record.repeat ? 'Repeated response.' : '';
}

export async function openReview(eventId, onChange) {
  const [records, events] = await Promise.all([getAll('records'), getAll('events')]);
  const pending = records.filter(r => !r.deleted && r.eventId === eventId && r.status === 'Pending').sort(newestFirst);
  const boxes = pending.map(r => {
    const problem = problemWith(r, records);
    const box = h('input', { type: 'checkbox', name: 'pick', checked: !problem });
    return { r, problem, box };
  });
  const message = h('p', { class: 'error', role: 'alert' });
  const picked = () => boxes.filter(b => b.box.checked);

  async function apply(changes, text) {
    try {
      await saveRecords(changes);
    } catch (problem) {
      message.textContent = problem.message;
      return;
    }
    sheet.close();
    toast(text);
    onChange();
  }

  let armed = false;
  const approve = h('button', {
    class: 'primary', onclick: () => {
      // Records with missing details are never approved. Two picked rows may share a Trx ID.
      const good = picked().filter(b => !validate(b.r));
      if (!good.length) { message.textContent = 'Nothing picked can be approved. Open it and fill the details.'; return; }
      const ids = good.map(b => low(b.r.trxId)).filter(Boolean);
      if (new Set(ids).size !== ids.length && !armed) {
        armed = true;
        message.textContent = 'Some picked rows share a Trx ID. Tap Approve again only if both are real payments.';
        return;
      }
      const skipped = picked().length - good.length;
      apply(good.map(b => ({ ...b.r, status: 'Approved' })),
        `Approved ${good.length}` + (skipped ? `, ${skipped} need details` : ''));
    }
  }, 'Approve picked');
  let sure = false;
  const remove = h('button', {
    class: 'danger', onclick: () => {
      if (!picked().length) return;
      if (!sure) { sure = true; remove.textContent = 'Tap again to delete'; return; }
      apply(picked().map(b => ({ ...b.r, deleted: true })), 'Moved to trash');
    }
  }, 'Delete picked');
  const all = h('input', {
    type: 'checkbox', name: 'all',
    onchange: () => boxes.forEach(b => { b.box.checked = all.checked; })
  });

  const sheet = openSheet(`Pending (${pending.length})`,
    h('p', { class: 'note' }, 'Check payments against your bKash or bank history. Rows with a warning start unpicked.'),
    h('label', { class: 'check' }, all, 'Pick all'),
    ...boxes.map(({ r, problem, box }) => h('div', { class: 'review-row' },
      h('label', { class: 'check' }, box, h('span', {},
        h('b', {}, r.accountName || '(no name)'), ' · ', money(toPaisa(r.amount)), h('br'),
        h('small', {}, [showDate(r.date), r.method, r.trxId].filter(Boolean).join(' · ')),
        problem && h('small', { class: 'warning-text' }, problem))),
      h('button', {
        class: 'link', type: 'button',
        onclick: () => { sheet.close(); showDetail(r, records, events, onChange); }
      }, 'Open'))),
    message,
    h('div', { class: 'actions sticky' }, approve, remove));
}
