// On a new device: fetch existing data from Drive instead of typing opening balances.
import { h } from './util.js';
import { setClientId, signIn, syncStatus } from './sync.js';
import { getSettings } from './opening.js';

export function restoreForm(onRestored) {
  const id = h('input', { name: 'restoreId', autocomplete: 'off', value: syncStatus().clientId });
  const message = h('p', { class: 'error', role: 'alert' });
  const button = h('button', { class: 'chip', type: 'button' }, 'Get my data from Google Drive');
  const saveId = async () => {
    const value = id.value.trim();
    if (value.endsWith('.apps.googleusercontent.com')) await setClientId(value);
    return value.endsWith('.apps.googleusercontent.com');
  };
  id.addEventListener('change', saveId); // also loads Google early, so the window is not blocked
  button.addEventListener('click', async () => {
    message.textContent = '';
    if (!await saveId()) { message.textContent = 'Paste your Google client ID first.'; return; }
    button.disabled = true;
    await signIn();
    button.disabled = false;
    if (await getSettings()) return onRestored();
    const s = syncStatus();
    message.textContent = s.message || 'No app data found in this account. Enter opening balances above.';
  });
  return h('div', { class: 'restore' },
    h('h3', {}, 'Already using the app on another device?'),
    h('label', {}, 'Google OAuth client ID', id), message, button);
}
