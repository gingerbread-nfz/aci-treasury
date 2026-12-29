// Import screen: pick a file, match columns, preview, import as Pending.
import { h, money, toPaisa, today, toast } from './util.js';
import { openSheet } from './ui.js';
import { get, put, getAll } from './db.js';
import { METHODS } from './model.js';
import { saveRecords } from './books.js';
import { readXlsx } from './xlsxRead.js';
import { readCsv } from './csv.js';
import { FIELDS, matchColumns, uniqueHeaders, buildRecords, dateOrder } from './importRows.js';

const select = (name, options, value) => {
  const el = h('select', { name }, options.map(([v, text]) => h('option', { value: v }, text)));
  el.value = value;
  return el;
};

export async function openImport(eventId, onDone) {
  const events = (await getAll('events')).filter(e => !e.deleted && e.status === 'Open');
  const file = h('input', { type: 'file', name: 'file', accept: '.xlsx,.csv' });
  const body = h('div');
  const error = h('p', { class: 'error', role: 'alert' });
  if (!events.length) {
    openSheet('Import responses', h('p', {}, 'Create an open event first (Events tab), then import into it.'));
    return;
  }
  const sheet = openSheet('Import responses',
    h('p', { class: 'note' }, 'Choose the .xlsx or .csv downloaded from Google Forms responses.'),
    h('label', {}, 'File', file), error, body);

  file.addEventListener('change', async () => {
    error.textContent = '';
    body.replaceChildren();
    const chosen = file.files[0];
    if (!chosen) return;
    try {
      const sheets = /\.csv$/i.test(chosen.name)
        ? [{ name: 'CSV', rows: readCsv(await chosen.text()) }]
        : await readXlsx(await chosen.arrayBuffer());
      if (!sheets.some(s => s.rows.length > 1)) throw new Error('No responses found in this file.');
      await matching(sheets.filter(s => s.rows.length > 1));
    } catch (problem) {
      error.textContent = problem.message || 'Could not read this file.';
    }
  });

  async function matching(sheets) {
    const remembered = await get('local', 'import') || {};
    const existing = await getAll('records');
    const event = select('event', events.map(e => [e.id, e.name]),
      events.some(e => e.id === eventId) ? eventId : events[0].id);
    const tab = select('sheet', sheets.map((s, i) => [String(i), `${s.name} (${s.rows.length - 1} rows)`]), '0');
    const area = h('div');
    body.replaceChildren(h('label', {}, 'Event', event),
      sheets.length > 1 ? h('label', {}, 'Sheet', tab) : '', area);
    const draw = () => columns(sheets[tab.value], event, area, remembered, existing);
    tab.addEventListener('change', draw);
    draw();
  }

  function columns({ rows }, event, area, remembered, existing) {
    const headers = uniqueHeaders(rows[0]);
    const data = rows.slice(1);
    const map = matchColumns(headers, remembered.map, remembered.headers);
    const choices = Object.fromEntries(FIELDS.map(([f]) =>
      [f, select('col-' + f, [['', '(none)'], ...headers.map(x => [x, x])], map[f])]));
    const fee = h('input', { type: 'number', name: 'fee', min: '0', step: '0.01', value: remembered.fee || '' });
    const date = h('input', { type: 'date', name: 'fallbackDate', value: today() });
    const method = select('fallbackMethod', METHODS.map(m => [m, m]), remembered.method || 'bKash');
    const order = select('order', [['mdy', 'Month/Day/Year'], ['dmy', 'Day/Month/Year']], 'mdy');
    const repeats = select('repeats', [['skip', 'Skip repeats'], ['flag', 'Import repeats and flag them']], 'skip');
    const feeLabel = h('label', {}, 'Fee per response (৳)', fee);
    const orderLabel = h('label', {}, 'Dates in the file are written as', order);
    const preview = h('div');
    const button = h('button', { class: 'primary', type: 'button' });
    const dates = () => data.map(r => r[headers.indexOf(choices.date.value)] || '');
    const guessOrder = () => { order.value = dateOrder(choices.date.value ? dates() : []); };
    let items = [];

    const update = () => {
      feeLabel.hidden = Boolean(choices.amount.value);
      orderLabel.hidden = !dates().some(v => /^\s*\d{1,2}[-/.]/.test(v));
      const chosen = Object.fromEntries(FIELDS.map(([f]) => [f, choices[f].value]));
      items = buildRecords(headers, data, {
        eventId: event.value, map: chosen, fee: fee.value,
        date: date.value || today(), method: method.value, order: order.value
      }, existing);
      const repeated = items.filter(i => i.repeat);
      const picked = repeats.value === 'skip' ? items.length - repeated.length : items.length;
      const noAmount = items.filter(i => !i.record.amount).length;
      preview.replaceChildren(
        h('p', {}, h('b', {}, `${items.length} rows, ${repeated.length} repeats.`),
          noAmount ? ` ${noAmount} without an amount.` : ''),
        ...repeated.slice(0, 5).map(i => h('p', { class: 'warning' },
          `Repeat: ${i.record.accountName || '(no name)'} · ${i.record.trxId || 'no Trx ID'}`)),
        h('p', { class: 'note' }, 'First rows as they will be imported:'),
        ...items.slice(0, 3).map(({ record: r }) => h('p', { class: 'preview' },
          [r.date, r.accountName || '(no name)', money(toPaisa(r.amount)), r.method, r.trxId,
            r.contactNo, r.studentId, r.aciId, r.email].filter(Boolean).join(' · '))));
      button.textContent = `Import ${picked} as Pending`;
      button.disabled = !picked;
    };

    area.replaceChildren(
      h('h3', {}, 'Match columns'),
      ...FIELDS.map(([f, label]) => h('label', {}, label, choices[f])),
      feeLabel, orderLabel,
      h('label', {}, 'Date if the file has none', date),
      h('label', {}, 'Method if the file has none or it is not recognised', method),
      h('label', {}, 'Repeated responses', repeats),
      preview, button);
    guessOrder();
    choices.date.addEventListener('change', guessOrder);
    [event, ...Object.values(choices), fee, date, method, order, repeats]
      .forEach(el => { el.oninput = update; });
    update();

    button.addEventListener('click', async () => {
      button.disabled = true;
      const picked = items.filter(i => repeats.value === 'flag' || !i.repeat)
        .map(i => i.repeat ? { ...i.record, repeat: true } : i.record);
      try {
        await saveRecords(picked);
      } catch (problem) {
        error.textContent = problem.message;
        button.disabled = false;
        return;
      }
      await put('local', {
        map: Object.fromEntries(FIELDS.map(([f]) => [f, choices[f].value])),
        headers, fee: fee.value, method: method.value
      }, 'import');
      sheet.close();
      toast(`Imported ${picked.length} as Pending. Review and approve them.`);
      onDone();
    });
  }
}
