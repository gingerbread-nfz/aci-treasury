// Sync status bar and the Google Drive part of Settings.
import { h, toast } from './util.js';
import { watchSync, syncStatus, syncNow, signIn, setClientId, disconnect, replaceDriveFile } from './sync.js';

const time = ms => new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function describe(s) {
  const last = s.lastSync ? ` Last sync ${time(s.lastSync)}.` : '';
  return {
    off: ['Google Drive sync is not set up.'],
    syncing: ['Syncing…'],
    offline: ['Offline. Saved on this device.' + last, 'Sync now'],
    signin: ['Google needs you to sign in again.' + last, 'Sign in'],
    pending: ['Saved here, waiting to sync.', 'Sync now'],
    ok: ['Synced ' + time(s.lastSync), 'Sync now'],
    error: [s.message, 'Try again'],
    broken: [s.message, 'Replace Drive file']
  }[s.state];
}

function act(state, openSettings) {
  if (state === 'off') return openSettings();
  if (state === 'broken') {
    if (confirm('Replace the damaged Drive file with the data on this device?')) replaceDriveFile();
  } else if (state === 'offline') {
    toast('No internet connection');
  } else if (state === 'signin') {
    signIn();
  } else {
    syncNow();
  }
}

export function syncBar(element, openSettings) {
  watchSync(() => {
    const s = syncStatus();
    let [text, button] = describe(s);
    if (s.state === 'signin' && !s.email) text = 'Sign in to Google to start syncing.';
    element.className = 'sync-bar ' + s.state;
    element.replaceChildren(h('span', { role: 'status' }, text),
      s.state !== 'syncing' && h('button', { class: 'link', onclick: () => act(s.state, openSettings) }, button || 'Set up'));
  });
}

export function syncSettings() {
  const s = syncStatus();
  const id = h('input', { name: 'clientId', autocomplete: 'off', value: s.clientId, placeholder: '….apps.googleusercontent.com' });
  const message = h('p', { class: 'error', role: 'alert' });
  const account = h('p', { class: 'note' }, s.email ? 'Linked to ' + s.email : 'No Google account linked yet.');
  const form = h('form', {
    onsubmit: async e => {
      e.preventDefault();
      const value = id.value.trim();
      if (value && !value.endsWith('.apps.googleusercontent.com')) {
        message.textContent = 'A client ID ends with .apps.googleusercontent.com';
        return;
      }
      message.textContent = '';
      await setClientId(value);
      toast('Saved. Now tap Sign in at the top of the home screen.');
    }
  }, h('label', {}, 'Google OAuth client ID', id), message, h('button', { class: 'primary' }, 'Save client ID'));
  return [
    h('h3', {}, 'Google Drive sync'),
    h('p', { class: 'note' }, 'Authorised JavaScript origin for Google: ', h('b', {}, location.origin)),
    form, account,
    s.email && h('button', {
      class: 'link', type: 'button', onclick: async () => {
        await disconnect();
        account.textContent = 'Disconnected. Records stay on this device and on Drive.';
      }
    }, 'Disconnect Google account')
  ].filter(Boolean);
}
