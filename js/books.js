// Event books: the read-only rule for closed books, and the only way to save a record.
import { get, put, getAll, transaction } from './db.js';
import { toPaisa, stamp } from './util.js';

export function isLocked(record, events) {
  if (record.type !== 'Event') return false;
  return events.find(e => e.id === record.eventId)?.status === 'Closed';
}

// Checks stored data, so an old open panel cannot change a closed book.
export async function saveRecord(record) {
  const [events, before] = await Promise.all([getAll('events'), get('records', record.id)]);
  if (isLocked(record, events) || (before && isLocked(before, events))) {
    throw new Error('This event book is closed. Reopen it first.');
  }
  const updatedAt = stamp(before?.updatedAt || record.updatedAt);
  await put('records', { ...record, updatedAt });
}

// Saves many records together: all of them, or none.
export async function saveRecords(list) {
  const [events, records] = await Promise.all([getAll('events'), getAll('records')]);
  const before = new Map(records.map(r => [r.id, r]));
  if (list.some(r => isLocked(r, events) || (before.has(r.id) && isLocked(before.get(r.id), events)))) {
    throw new Error('This event book is closed. Reopen it first.');
  }
  await transaction(['records'], tx => {
    for (const r of list) {
      tx.objectStore('records').put({ ...r, updatedAt: stamp(before.get(r.id)?.updatedAt || r.updatedAt) });
    }
  });
  dispatchEvent(new Event('data-changed'));
}

export async function saveEvent(event) {
  const before = await get('events', event.id);
  await put('events', { ...event, updatedAt: stamp(before?.updatedAt) });
}

export function eventRecords(eventId, records) {
  return records.filter(r => !r.deleted && r.type === 'Event' && r.eventId === eventId);
}

// Totals in paisa. Pending records are not counted.
export function eventTotals(eventId, records) {
  const t = { in: 0, out: 0, net: 0, pending: 0 };
  for (const r of eventRecords(eventId, records)) {
    if (r.status !== 'Approved') t.pending++;
    else t[r.direction === 'In' ? 'in' : 'out'] += toPaisa(r.amount);
  }
  t.net = t.in - t.out;
  return t;
}
