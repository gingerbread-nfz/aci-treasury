// Create or rename an event.
import { h, today, toast } from './util.js';
import { openSheet } from './ui.js';
import { saveEvent } from './books.js';

export function eventForm(existing, events, onSaved) {
  const name = h('input', { name: 'eventName', autocomplete: 'off', value: existing?.name || '' });
  const date = h('input', { type: 'date', name: 'eventDate', value: existing?.date || today() });
  const error = h('p', { class: 'error', role: 'alert' });
  const button = h('button', { class: 'primary' }, 'Save');
  const form = h('form', {
    noValidate: true,
    onsubmit: async e => {
      e.preventDefault();
      const title = name.value.trim();
      if (!title || !date.value) { error.textContent = 'Enter the name and date.'; return; }
      if (events.some(x => !x.deleted && x.id !== existing?.id && x.name.toLowerCase() === title.toLowerCase())) {
        error.textContent = 'An event with this name already exists.';
        return;
      }
      button.disabled = true;
      const event = { ...(existing || { id: crypto.randomUUID(), status: 'Open', deleted: false }), name: title, date: date.value };
      await saveEvent(event);
      sheet.close();
      toast('Saved');
      onSaved(event);
    }
  }, h('label', {}, 'Event name *', name), h('label', {}, 'Date *', date), error, button);
  const sheet = openSheet(existing ? 'Edit event' : 'New event', form);
}
