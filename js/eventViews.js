// The list of event books, and the header of one open book.
import { h, money, showDate, toast } from './util.js';
import { eventTotals, saveEvent } from './books.js';
import { eventForm } from './eventForm.js';
import { openImport } from './importView.js';
import { openReview } from './review.js';
import { openExport } from './exportView.js';

function totals(t) {
  const part = (label, value, cls) => h('span', {}, h('small', {}, label), h('b', { class: cls }, money(value)));
  return h('span', { class: 'totals' },
    part('Total in', t.in, 'in'), part('Total out', t.out, 'out'), part('Net', t.net, t.net < 0 ? 'out' : ''));
}

const pendingNote = t => t.pending > 0 && h('small', { class: 'note' }, `${t.pending} pending, not counted`);

export function eventList(events, records, { onOpen, onChange }) {
  const live = events.filter(e => !e.deleted).sort((a, b) => b.date.localeCompare(a.date));
  const group = status => {
    const list = live.filter(e => e.status === status);
    return [
      h('h3', {}, `${status} events (${list.length})`),
      list.length === 0 && h('p', { class: 'note' }, `No ${status.toLowerCase()} events.`),
      ...list.map(event => {
        const t = eventTotals(event.id, records);
        return h('button', { class: 'event-card', onclick: () => onOpen(event.id) },
          h('span', { class: 'event-name' }, h('b', {}, event.name), h('small', {}, showDate(event.date))),
          totals(t), pendingNote(t));
      })
    ];
  };
  return h('div', { class: 'events' },
    h('button', { class: 'primary', onclick: () => eventForm(null, events, e => onOpen(e.id)) }, '+ New event'),
    group('Open'), group('Closed'));
}

export function eventHeader(event, events, records, { onBack, onChange }) {
  const closed = event.status === 'Closed';
  const t = eventTotals(event.id, records);
  const chip = (text, onclick) => h('button', { class: 'chip', type: 'button', onclick }, text);
  let armed = false;
  const toggle = chip(closed ? 'Reopen book' : 'Close book', async () => {
    if (!closed && !armed) { armed = true; toggle.textContent = 'Tap again to close'; return; }
    await saveEvent({ ...event, status: closed ? 'Open' : 'Closed' });
    toast(closed ? 'Book reopened' : 'Book closed');
    onChange();
  });
  // Only an event that never had a record (not even in Trash) can be deleted.
  const empty = !records.some(r => r.eventId === event.id);
  let sure = false;
  const del = !closed && empty && chip('Delete event', async () => {
    if (!sure) { sure = true; del.textContent = 'Tap again to delete'; return; }
    await saveEvent({ ...event, deleted: true });
    toast('Event deleted');
    onBack();
    onChange();
  });
  return h('div', { class: 'events' },
    h('button', { class: 'link back', onclick: onBack }, '‹ All events'),
    h('h2', {}, event.name),
    h('p', { class: 'note' }, `${showDate(event.date)} · ${closed ? 'Closed (read-only)' : 'Open'}`),
    totals(t), pendingNote(t),
    !closed && t.pending > 0 && h('button', { class: 'primary review', onclick: () => openReview(event.id, onChange) },
      `Review and approve (${t.pending})`),
    h('div', { class: 'event-actions' },
      !closed && chip('Import', () => openImport(event.id, onChange)),
      chip('Export', () => openExport(event.id)),
      !closed && chip('Edit event', () => eventForm(event, events, onChange)), toggle, del));
}
