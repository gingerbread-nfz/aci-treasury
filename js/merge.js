// The Drive file format and the record-by-record merge. Newest updatedAt wins.
import { transaction, getAll, get } from './db.js';
import { METHODS } from './model.js';
import { stamp } from './util.js';

const isText = v => typeof v === 'string';
const goodRecord = r => r && isText(r.id) && isText(r.updatedAt) && isText(r.createdAt) && isText(r.date)
  && isText(r.accountName) && METHODS.includes(r.method) && ['In', 'Out'].includes(r.direction)
  && Number.isFinite(r.amount);
const goodEvent = e => e && isText(e.id) && isText(e.name) && isText(e.date) && isText(e.updatedAt)
  && ['Open', 'Closed'].includes(e.status);
const goodSettings = s => s === null || (s && isText(s.updatedAt) && s.opening
  && METHODS.every(m => Number.isFinite(s.opening[m])));

// Returns null for an empty file. Throws if the file is damaged.
export function parseFile(text) {
  if (!text.trim()) return null;
  let data;
  try { data = JSON.parse(text); } catch { data = null; }
  if (data?.app === 'aci-treasury' && data.version > 1) {
    throw new Error('The Drive data was saved by a newer version. Update this app first.');
  }
  if (!(data?.app === 'aci-treasury' && data.version === 1
    && Array.isArray(data.records) && data.records.every(goodRecord)
    && Array.isArray(data.events) && data.events.every(goodEvent)
    && goodSettings(data.settings))) {
    const error = new Error('The Drive file is damaged. Your data on this device is safe.');
    error.broken = true;
    throw error;
  }
  return data;
}

// Adds or replaces only what is newer. It never removes anything from this device.
export async function mergeIn(remote) {
  let changed = 0;
  await transaction(['records', 'events', 'settings'], tx => {
    const apply = (store, items) => {
      const s = tx.objectStore(store);
      s.getAll().onsuccess = e => {
        const local = new Map(e.target.result.map(x => [x.id, x]));
        for (const item of items) {
          const mine = local.get(item.id);
          if (!mine || item.updatedAt > mine.updatedAt) { s.put(item); changed++; }
        }
      };
    };
    apply('records', remote.records);
    apply('events', remote.events);
    const settings = tx.objectStore('settings');
    settings.get('main').onsuccess = e => {
      const mine = e.target.result;
      if (remote.settings && (!mine || remote.settings.updatedAt > mine.updatedAt)) {
        settings.put(remote.settings, 'main');
        changed++;
      }
    };
  });
  return changed + await reviveEvents();
}

// An event deleted on one device may have received records on another: keep it.
async function reviveEvents() {
  const [records, events] = await Promise.all([getAll('records'), getAll('events')]);
  const used = new Set(records.filter(r => !r.deleted).map(r => r.eventId));
  const lost = events.filter(e => e.deleted && used.has(e.id));
  if (lost.length) {
    await transaction(['events'], tx => {
      for (const e of lost) tx.objectStore('events').put({ ...e, deleted: false, updatedAt: stamp(e.updatedAt) });
    });
  }
  return lost.length;
}

export async function snapshot() {
  const [records, events, settings] = await Promise.all([getAll('records'), getAll('events'), get('settings', 'main')]);
  return { app: 'aci-treasury', version: 1, records, events, settings: settings || null };
}

// True if two snapshots hold the same data, whatever the order.
export function sameData(a, b) {
  const sorted = v => Array.isArray(v) ? v.map(sorted).sort((x, y) => String(x?.id).localeCompare(String(y?.id)))
    : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])]))
      : v;
  return JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
}
