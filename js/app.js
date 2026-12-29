// Start-up, tabs and drawing the home screen.
import { h } from './util.js';
import { openDB, getAll } from './db.js';
import { balances, matches, newestFirst } from './model.js';
import { getSettings } from './opening.js';
import { startLock } from './lock.js';
import { balanceView, hideTotal } from './balanceView.js';
import { buildFilters, filter } from './filters.js';
import { row } from './list.js';
import { recordForm } from './recordForm.js';
import { showDetail } from './detail.js';
import { showTrash } from './trash.js';
import { showSettings } from './settings.js';
import { eventList, eventHeader } from './eventViews.js';
import { isLocked, eventRecords } from './books.js';
import { initSync, sync } from './sync.js';
import { syncBar } from './syncView.js';

const PAGE = 100;
const $ = id => document.getElementById(id);
let records = [], events = [], settings, tab = 'all', limit = PAGE;
let openId = ''; // the event book being viewed

const openEvent = () => tab === 'events' ? events.find(e => e.id === openId && !e.deleted) : undefined;

async function reload() {
  [records, events, settings] = await Promise.all([getAll('records'), getAll('events'), getSettings()]);
  if (settings) render();
}

function render() {
  const event = openEvent();
  let top = [];
  if (tab === 'all') top = balanceView(balances(records, settings));
  else if (event) top = [eventHeader(event, events, records, { onBack: () => history.back(), onChange: reload })];
  else if (tab === 'events') top = [eventList(events, records, { onOpen: openBook, onChange: reload })];
  $('balances').replaceChildren(...top);

  const listHidden = tab === 'events' && !event;
  $('filters').hidden = $('list').hidden = listHidden;
  $('addBtn').hidden = listHidden || event?.status === 'Closed';
  if (!listHidden) drawList();
}

async function openBook(id) {
  openId = id;
  limit = PAGE;
  // Keep only one history step for books, so Back always returns to the list.
  history[history.state?.book ? 'replaceState' : 'pushState']({ book: id }, '');
  await reload();
  scrollTo(0, 0);
}

function drawList() {
  const event = openEvent();
  const source = event ? eventRecords(event.id, records)
    : records.filter(r => !r.deleted && (tab === 'all' || r.type === 'General'));
  const shown = source.filter(r => matches(r, filter)).sort(newestFirst);
  const filtering = Object.values(filter).some(Boolean);
  const onOpen = r => showDetail(r, records, events, reload);
  const emptyText = filtering ? 'No matching records.'
    : event && isLocked({ type: 'Event', eventId: event.id }, events) ? 'No records in this book.'
      : 'No records yet. Tap “+ Add”.';
  $('list').replaceChildren(
    ...shown.slice(0, limit).map(r => row(r, events, { showTag: tab === 'all', onOpen })),
    ...(shown.length === 0 ? [h('p', { class: 'empty' }, emptyText)] : []),
    ...(shown.length > limit ? [h('button', {
      class: 'chip more', onclick: () => { limit += PAGE; drawList(); }
    }, 'Show more')] : []));
}

// The phone's Back button leaves an event book.
history.replaceState(null, '');
addEventListener('popstate', e => {
  openId = e.state?.book || '';
  if (settings) render();
});

document.querySelectorAll('.tab').forEach(button => button.addEventListener('click', () => {
  tab = button.dataset.tab;
  openId = '';
  if (history.state?.book) history.back();
  limit = PAGE;
  hideTotal();
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b === button));
  render();
}));
$('addBtn').addEventListener('click', () => recordForm(null, records, events, reload, openEvent()?.id));
$('trashBtn').addEventListener('click', () => showTrash(records, events, reload));
$('settingsBtn').addEventListener('click', () => showSettings(reload));
$('filters').append(...buildFilters(() => { limit = PAGE; drawList(); }));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && settings) { hideTotal(); render(); }
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
navigator.storage?.persist?.();

openDB()
  .then(async () => {
    await initSync(reload);
    syncBar($('sync'), () => showSettings(reload));
    // After unlocking: show saved data at once, then sync with Drive.
    await startLock(async () => { await reload(); sync(); });
  })
  .catch(() => {
    document.body.textContent = 'Could not open storage. Do not use a private window, then reload.';
  });
