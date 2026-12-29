// When to sync, and the current sync status.
import { get, put } from './db.js';
import { requestToken, loadGoogle } from './google.js';
import * as drive from './drive.js';
import { parseFile, mergeIn, snapshot, sameData } from './merge.js';
import { chooseOpening } from './chooseOpening.js';

// Saved on this device only.
let conf = { clientId: '', email: '', token: '', expiresAt: 0, lastSync: 0, linked: false, pending: false };
let state = 'idle', message = '';
let running = null, again = false, changes = 0, timer;
let onData = () => {};
const listeners = new Set();

const save = () => put('local', conf, 'sync');
const hasToken = () => Boolean(conf.token) && Date.now() < conf.expiresAt;

export function watchSync(listener) { listeners.add(listener); listener(); }
function set(next, text = '') {
  state = next;
  message = text;
  listeners.forEach(f => f());
}

export function syncStatus() {
  let shown = state;
  if (!conf.clientId) shown = 'off';
  else if (state === 'syncing' || state === 'broken' || state === 'error') shown = state;
  else if (!navigator.onLine) shown = 'offline';
  else if (!hasToken()) shown = 'signin';
  else if (conf.pending) shown = 'pending';
  else shown = conf.lastSync ? 'ok' : 'pending';
  return { state: shown, message, ...conf, signedIn: hasToken() };
}

export async function initSync(dataChanged) {
  onData = dataChanged;
  conf = { ...conf, ...await get('local', 'sync') };
  addEventListener('data-changed', () => {
    changes++;
    conf.pending = true;
    save();
    set('idle');
    clearTimeout(timer);
    timer = setTimeout(sync, 2000);
  });
  addEventListener('online', () => sync());
  addEventListener('offline', () => set('idle'));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - conf.lastSync > 60000) sync();
  });
  preload();
}

const preload = () => { if (conf.clientId && navigator.onLine) loadGoogle().catch(() => {}); };

export async function setClientId(clientId) {
  Object.assign(conf, { clientId, token: '', expiresAt: 0 });
  await save();
  set('idle');
  preload();
}

export async function disconnect() {
  Object.assign(conf, { email: '', token: '', expiresAt: 0, lastSync: 0, linked: false });
  await save();
  set('idle');
}

export async function signIn() {
  try {
    const { token, expiresAt } = await requestToken(conf.clientId, conf.email);
    const email = await drive.accountEmail(token);
    if (conf.email && email !== conf.email) {
      throw new Error(`This device is linked to ${conf.email}. Use that account, or Disconnect in Settings.`);
    }
    Object.assign(conf, { token, expiresAt, email });
    await save();
  } catch (error) {
    set('error', error.message);
    return false;
  }
  await sync();
  return true;
}

// For the "Sync now" button.
export const syncNow = () => hasToken() ? sync() : signIn();

// Only one sync runs at a time; a request made meanwhile runs right after.
export function sync() {
  if (running) { again = true; return running; }
  running = (async () => {
    do { again = false; await runOnce(); } while (again);
  })().finally(() => { running = null; });
  return running;
}

async function runOnce() {
  if (!conf.clientId || !navigator.onLine || !hasToken()) return set('idle');
  set('syncing');
  const startChanges = changes;
  try {
    let changed = 0;
    // Repeat if another device uploads while we are working.
    for (let attempt = 0; ; attempt++) {
      const files = await drive.listFiles(conf.token);
      const remotes = [];
      for (const f of files) remotes.push(parseFile(await drive.download(conf.token, f.id)));
      if (!conf.linked) await chooseOpening(remotes);
      for (const remote of remotes) if (remote) changed += await mergeIn(remote);

      const mine = await snapshot();
      if (!mine.settings && !files.length) break; // brand-new device and nothing on Drive
      if (files.length === 1 && remotes[0] && sameData(mine, remotes[0])) break;
      if (files.length) {
        const now = (await drive.listFiles(conf.token)).find(f => f.id === files[0].id);
        if (now?.version !== files[0].version && attempt < 3) continue;
        await drive.update(conf.token, files[0].id, JSON.stringify(mine));
        for (const extra of files.slice(1)) await drive.remove(conf.token, extra.id);
      } else {
        await drive.create(conf.token, JSON.stringify(mine));
      }
      break;
    }
    Object.assign(conf, { linked: true, lastSync: Date.now(), pending: changes !== startChanges });
    await save();
    set('idle');
    if (changed) onData();
  } catch (error) {
    if (error.status === 401) {
      Object.assign(conf, { token: '', expiresAt: 0 });
      await save();
      return set('idle');
    }
    if (error.broken) return set('broken', error.message);
    set('error', error instanceof TypeError ? 'Could not reach Google Drive.' : error.message);
  }
}

// Used only when the Drive file is damaged and the person agrees.
export async function replaceDriveFile() {
  if (!hasToken()) return signIn();
  try {
    const mine = await snapshot();
    if (!mine.settings) throw new Error('This device has no data to upload.');
    const [first, ...extra] = await drive.listFiles(conf.token);
    if (first) await drive.update(conf.token, first.id, JSON.stringify(mine));
    else await drive.create(conf.token, JSON.stringify(mine));
    for (const f of extra) await drive.remove(conf.token, f.id);
  } catch (error) {
    return set('error', error.message);
  }
  set('idle');
  return sync();
}
