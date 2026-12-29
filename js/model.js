// Data rules: methods, balances, validation, duplicates, search and filters.
import { toPaisa } from './util.js';

export const METHODS = ['bKash', 'Nagad', 'Rocket', 'Bank', 'Cash'];
export const BALANCE_NAMES = ['bKash', 'Nagad', 'Rocket', 'Bank'];

export function newRecord(date) {
  return {
    id: crypto.randomUUID(), type: 'General', eventId: '', date,
    accountName: '', studentId: '', aciId: '', contactNo: '', email: '',
    direction: 'In', amount: '', trxId: '', method: 'bKash', status: 'Approved',
    createdAt: new Date().toISOString(), updatedAt: '', deleted: false
  };
}

// Returns paisa. Cash money counts inside bKash.
export function balances(records, settings) {
  const sums = {};
  for (const m of METHODS) sums[m] = toPaisa(settings.opening[m]);
  for (const r of records) {
    if (r.deleted || r.status !== 'Approved') continue;
    sums[r.method] += (r.direction === 'In' ? 1 : -1) * toPaisa(r.amount);
  }
  const cash = sums.Cash;
  const result = { bKash: sums.bKash + cash, Nagad: sums.Nagad, Rocket: sums.Rocket, Bank: sums.Bank };
  result.total = BALANCE_NAMES.reduce((t, m) => t + result[m], 0);
  result.cash = cash;
  return result;
}

export function validate(r) {
  if (!r.date) return 'Enter the date.';
  if (!r.accountName.trim()) return 'Enter the account name.';
  if (!(toPaisa(r.amount) > 0)) return 'Enter an amount above zero.';
  if (!['In', 'Out'].includes(r.direction)) return 'Choose In or Out.';
  if (!METHODS.includes(r.method)) return 'Choose a method.';
  if (r.method !== 'Cash' && !r.trxId.trim()) return 'Enter the Trx ID (needed for non-cash).';
  return '';
}

const clean = s => String(s || '').trim().toLowerCase();

export function duplicatesOf(record, records) {
  const id = clean(record.trxId);
  if (!id) return [];
  return records.filter(r => !r.deleted && r.id !== record.id && clean(r.trxId) === id);
}

export function newestFirst(a, b) {
  return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
}

export function matches(r, f) {
  const q = clean(f.text);
  if (q && ![r.trxId, r.accountName, r.contactNo, r.studentId, r.aciId]
    .some(v => clean(v).includes(q))) return false;
  if (f.from && r.date < f.from) return false;
  if (f.to && r.date > f.to) return false;
  if (f.method && r.method !== f.method) return false;
  if (f.direction && r.direction !== f.direction) return false;
  return true;
}
