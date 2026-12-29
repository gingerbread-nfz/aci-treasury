// What goes into an export: the chosen records and their totals.
import { toPaisa } from './util.js';

// scope: "all", "general" or an event id.
export function buildReport(records, events, scope, from, to) {
  const rows = records.filter(r => !r.deleted
    && (scope === 'all' || (scope === 'general' ? r.type === 'General' : r.type === 'Event' && r.eventId === scope))
    && (!from || r.date >= from) && (!to || r.date <= to))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  let inn = 0, out = 0;
  for (const r of rows) {
    if (r.status !== 'Approved') continue;
    if (r.direction === 'In') inn += toPaisa(r.amount);
    else out += toPaisa(r.amount);
  }
  const name = scope === 'all' ? 'All records' : scope === 'general' ? 'General'
    : events.find(e => e.id === scope)?.name || 'Event';
  const period = from || to ? `${from || 'start'} to ${to || 'today'}` : 'All dates';
  return { rows, name, period, in: inn, out, net: inn - out };
}
