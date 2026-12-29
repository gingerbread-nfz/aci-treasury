// Turns sheet rows into Pending records. No screen code here.
import { newRecord } from './model.js';

export const FIELDS = [
  ['date', 'Date'], ['accountName', 'Account name'], ['amount', 'Amount'], ['trxId', 'Trx ID'],
  ['method', 'Method'], ['contactNo', 'Contact number'], ['studentId', 'Student ID'],
  ['aciId', 'ACI ID'], ['email', 'Email']
];

const GUESS = {
  date: [/timestamp/i, /date/i],
  accountName: [/leader.*name/i, /full ?name/i, /account.*name/i, /^name/i, /name/i],
  amount: [/amount/i, /fee/i, /paid|taka|\btk\b/i],
  trxId: [/tr(ans)?x|transaction|txn/i],
  method: [/method/i, /paid (via|by|through)/i],
  contactNo: [/leader.*(phone|contact|mobile)/i, /phone|contact|mobile/i],
  studentId: [/leader.*student ?id/i, /student ?id/i, /roll/i],
  aciId: [/leader.*aci/i, /aci.*(id|member)/i],
  email: [/leader.*e-?mail/i, /e-?mail/i]
};

// Uses the remembered column names where they still exist, otherwise guesses.
// "(none)" is only remembered for a file with exactly the same columns.
export function matchColumns(headers, remembered = {}, rememberedHeaders = []) {
  const sameFile = headers.join('\n') === rememberedHeaders.join('\n');
  const map = {};
  for (const [field] of FIELDS) {
    if (sameFile && remembered[field] === '') map[field] = '';
    else if (headers.includes(remembered[field])) map[field] = remembered[field];
    else map[field] = GUESS[field].map(p => headers.find(h => p.test(h))).find(Boolean) || '';
  }
  return map;
}

export function uniqueHeaders(row) {
  const seen = {};
  return row.map((h, i) => {
    const name = h.trim() || `Column ${i + 1}`;
    seen[name] = (seen[name] || 0) + 1;
    return seen[name] > 1 ? `${name} (${seen[name]})` : name;
  });
}

const blankWords = /^(n\/?a|nil|none|\.+|-+)$/i;
const clean = v => { const t = String(v ?? '').trim(); return blankWords.test(t) ? '' : t; };

export function toMethod(value) {
  const tests = [['bKash', /b[- ]?kash|বিকাশ/i], ['Nagad', /nagad|নগদ/i], ['Rocket', /rocket|রকেট/i],
    ['Cash', /cash/i], ['Bank', /bank/i]];
  return tests.find(([, p]) => p.test(value))?.[0] || '';
}

export const toAmount = value => {
  const n = Number(String(value).replace(/,|৳|tk\.?|taka|bdt|\/-|=|\s/gi, ''));
  return n > 0 ? Math.round(n * 100) / 100 : 0;
};

const iso = (y, m, d) => {
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : '';
};

// order is "dmy" or "mdy", used for dates such as 03/04/2026.
export function toDate(value, order) {
  let m = String(value).match(/^\s*(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = String(value).match(/^\s*(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (!m) return '';
  return order === 'dmy' ? iso(+m[3], +m[2], +m[1]) : iso(+m[3], +m[1], +m[2]);
}

// Looks for a day above 12 to tell which way round the dates are written.
export function dateOrder(values) {
  for (const v of values) {
    const m = String(v).match(/^\s*(\d{1,2})[-/.](\d{1,2})[-/.]\d{4}/);
    if (m && +m[1] > 12) return 'dmy';
    if (m && +m[2] > 12) return 'mdy';
  }
  return 'mdy'; // Google Forms default
}

const low = v => String(v || '').trim().toLowerCase();

/* options: { eventId, map, fee, date, method, order }
   existing: all records, including deleted ones.
   Returns [{ record, repeat }] */
export function buildRecords(headers, rows, options, existing) {
  const { map } = options;
  const trx = new Set(existing.map(r => low(r.trxId)).filter(Boolean));
  const keys = new Set(existing.filter(r => r.eventId === options.eventId).map(r => r.importKey).filter(Boolean));
  return rows.map(row => {
    const cell = field => map[field] ? clean(row[headers.indexOf(map[field])]) : '';
    const record = newRecord(toDate(cell('date'), options.order) || options.date);
    let phone = cell('contactNo');
    if (/^1\d{9}$/.test(phone)) phone = '0' + phone; // Excel drops the leading zero
    Object.assign(record, {
      type: 'Event', eventId: options.eventId, status: 'Pending', direction: 'In',
      accountName: cell('accountName'), trxId: cell('trxId'), contactNo: phone,
      studentId: cell('studentId'), aciId: cell('aciId'), email: cell('email'),
      amount: map.amount ? toAmount(cell('amount')) : toAmount(options.fee),
      method: toMethod(cell('method')) || options.method
    });
    // Recognises the same response when the sheet is imported again.
    record.importKey = [cell('date'), low(record.accountName), record.contactNo, low(record.trxId)].join('|');
    const repeat = keys.has(record.importKey) || (low(record.trxId) !== '' && trx.has(low(record.trxId)));
    keys.add(record.importKey);
    if (record.trxId) trx.add(low(record.trxId));
    return { record, repeat };
  });
}
