// Add / edit a record.
import { h, today, toast } from './util.js';
import { openSheet } from './ui.js';
import { saveRecord } from './books.js';
import { METHODS, newRecord, validate, duplicatesOf } from './model.js';

// "book" is '' for General, or an event id.
export function recordForm(existing, allRecords, events, onSaved, book = '') {
  const r = existing ? { ...existing } : newRecord(today());
  r.book = existing ? r.eventId : book;
  const openEvents = events.filter(e => !e.deleted && e.status === 'Open');
  const fields = {};
  const field = (key, label, el) => {
    el.name = key;
    el.value = r[key];
    fields[key] = el;
    return h('label', {}, label, el);
  };
  const input = (key, label, props = {}) => field(key, label, h('input', { autocomplete: 'off', ...props }));
  const select = (key, label, options) =>
    field(key, label, h('select', {}, options.map(o => h('option', { value: o }, o))));

  const warning = h('p', { class: 'warning', role: 'status' });
  const error = h('p', { class: 'error', role: 'alert' });
  const save = h('button', { class: 'primary' }, 'Save');
  const bookSelect = field('book', 'Book', h('select', {},
    h('option', { value: '' }, 'General'),
    openEvents.map(e => h('option', { value: e.id }, e.name))));
  const form = h('form', { noValidate: true },
    bookSelect,
    select('direction', 'Direction *', ['In', 'Out']),
    input('amount', 'Amount (৳) *', { type: 'number', step: '0.01', min: '0', inputMode: 'decimal' }),
    input('accountName', 'Account name *'),
    select('method', 'Method *', METHODS),
    input('trxId', 'Trx ID (required unless Cash)'),
    warning,
    input('date', 'Date *', { type: 'date' }),
    input('contactNo', 'Contact number', { type: 'tel' }),
    input('studentId', 'Student ID'),
    input('aciId', 'ACI ID'),
    input('email', 'Email', { type: 'email' }),
    select('status', 'Status (Pending is not counted)', ['Approved', 'Pending']),
    error, save);

  const read = () => {
    const next = { ...r };
    for (const [key, el] of Object.entries(fields)) next[key] = el.value.trim();
    next.amount = Number(next.amount || 0);
    next.eventId = next.book;
    next.type = next.book ? 'Event' : 'General';
    delete next.book;
    return next;
  };
  const showDuplicate = () => {
    const dup = duplicatesOf(read(), allRecords)[0];
    warning.textContent = dup ? `Warning: this Trx ID is already used (${dup.accountName}, ${dup.date}).` : '';
    return Boolean(dup);
  };
  let confirmed = false;
  fields.trxId.addEventListener('input', () => { confirmed = false; save.textContent = 'Save'; showDuplicate(); });
  showDuplicate();

  const sheet = openSheet(existing ? 'Edit record' : 'New record', form);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const next = read();
    error.textContent = validate(next);
    if (error.textContent) return;
    if (showDuplicate() && !confirmed) {
      confirmed = true;
      save.textContent = 'Save anyway';
      warning.scrollIntoView({ block: 'center' });
      return;
    }
    save.disabled = true;
    try {
      await saveRecord(next);
    } catch (problem) {
      save.disabled = false;
      error.textContent = problem?.message || 'Could not save. Check free space on this device.';
      return;
    }
    sheet.close();
    toast('Saved');
    onSaved();
  });
}
