// Printable report. Choose "Save as PDF" in the print window.
import { h, money, toPaisa, showDate } from './util.js';
import { tagOf } from './list.js';

export function printReport(report, events) {
  document.getElementById('print')?.remove();
  const line = r => h('tr', {},
    h('td', {}, showDate(r.date)),
    h('td', {}, r.accountName, r.status === 'Pending' && ' (pending)'),
    h('td', {}, tagOf(r, events)), h('td', {}, r.trxId), h('td', {}, r.method),
    h('td', { class: 'num' }, r.direction === 'In' ? money(toPaisa(r.amount)) : ''),
    h('td', { class: 'num' }, r.direction === 'Out' ? money(toPaisa(r.amount)) : ''));
  // The page stays (hidden on screen) because Android prints after window.print() returns.
  document.body.append(h('div', { id: 'print' },
    h('h1', {}, 'ACI Treasury: ' + report.name),
    h('p', {}, `${report.period} · ${report.rows.length} records · Printed ${new Date().toLocaleDateString('en-GB')}`),
    h('table', {},
      h('thead', {}, h('tr', {}, ['Date', 'Account name', 'Book', 'Trx ID', 'Method', 'In', 'Out'].map(t => h('th', {}, t)))),
      h('tbody', {}, report.rows.map(line))),
    h('p', { class: 'sum' }, `Total in ${money(report.in)} · Total out ${money(report.out)} · Net ${money(report.net)}`),
    h('p', {}, 'Pending records are not counted in the totals.')));
  window.print();
}
