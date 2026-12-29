// Export screen: Excel file or printable PDF.
import { h, download } from './util.js';
import { openSheet } from './ui.js';
import { getAll } from './db.js';
import { buildReport } from './report.js';
import { makeXlsx } from './xlsxWrite.js';
import { printReport } from './printView.js';
import { tagOf } from './list.js';

export function reportRows(report, events) {
  const head = ['Date', 'Account name', 'Student ID', 'ACI ID', 'Contact No', 'Email', 'In', 'Out', 'Trx ID', 'Method', 'Status', 'Book'];
  const amount = (r, d) => r.direction === d ? r.amount : '';
  return [head,
    ...report.rows.map(r => [r.date, r.accountName, r.studentId, r.aciId, r.contactNo, r.email,
      amount(r, 'In'), amount(r, 'Out'), r.trxId, r.method, r.status, tagOf(r, events)]),
    ['', 'Total (approved only)', '', '', '', '', report.in / 100, report.out / 100],
    ['', 'Net', '', '', '', '', report.net / 100]];
}

export async function openExport(scope = 'all') {
  const [records, events] = await Promise.all([getAll('records'), getAll('events')]);
  const book = h('select', { name: 'scope' },
    h('option', { value: 'all' }, 'All records'), h('option', { value: 'general' }, 'General only'),
    events.filter(e => !e.deleted).map(e => h('option', { value: e.id }, e.name)));
  book.value = scope;
  const from = h('input', { type: 'date', name: 'from' }), to = h('input', { type: 'date', name: 'to' });
  const count = h('p', { class: 'note' });
  const report = () => buildReport(records, events, book.value, from.value, to.value);
  const update = () => { count.textContent = `${report().rows.length} records`; };
  [book, from, to].forEach(el => el.addEventListener('input', update));
  update();

  const sheet = openSheet('Export',
    h('label', {}, 'What', book), h('label', {}, 'From (optional)', from), h('label', {}, 'To (optional)', to), count,
    h('button', {
      class: 'primary', onclick: () => {
        const data = report(), rows = reportRows(data, events);
        const name = data.name.replace(/[^\p{L}\p{M}\p{N} _-]+/gu, '').trim() || 'records';
        download(makeXlsx(rows, [12, 28, 12, 12, 16, 30, 11, 11, 16, 9, 10, 20],
          [0, rows.length - 2, rows.length - 1]), `ACI ${name}.xlsx`);
      }
    }, 'Download Excel'),
    h('button', {
      class: 'chip wide', onclick: () => { const data = report(); sheet.close(); printReport(data, events); }
    }, 'Print or save as PDF'));
}
