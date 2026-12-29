// Full-screen lock: first-run setup, unlock, forgot PIN, auto-lock.
import { h } from './util.js';
import { getPin, setPin, check, validPin } from './pin.js';
import { openingForm, getSettings } from './opening.js';
import { restoreForm } from './restore.js';

const RELOCK_AFTER_MS = 60000;
const box = () => document.getElementById('lock');
let locked = true;
let onOpen = () => {};

function show(title, ...content) {
  locked = true;
  document.body.classList.add('locked');
  box().replaceChildren(h('div', { class: 'lock-card' }, h('h2', {}, title), ...content));
  if (box().open) box().close();
  box().showModal(); // re-opening puts it above any other open panel
}

async function unlock() {
  if (!await getSettings()) return askOpening();
  locked = false;
  document.body.classList.remove('locked');
  box().close();
  onOpen();
}

const pinInput = name => h('input', {
  type: 'password', inputMode: 'numeric', autocomplete: 'off', maxLength: 8, name, required: true
});

function form(fields, buttonText, submit) {
  const error = h('p', { class: 'error', role: 'alert' });
  const button = h('button', { class: 'primary' }, buttonText);
  return h('form', {
    onsubmit: async e => {
      e.preventDefault();
      button.disabled = true;
      error.textContent = await submit() || '';
      button.disabled = false;
    }
  }, fields, error, button);
}

function newPinScreen(title) {
  const a = pinInput('pin1'), b = pinInput('pin2');
  show(title, form(
    [h('label', {}, 'New PIN (4 to 8 digits)', a), h('label', {}, 'Type it again', b)],
    'Save PIN', async () => {
      if (!validPin(a.value)) return 'Use 4 to 8 digits.';
      if (a.value !== b.value) return 'The two PINs do not match.';
      recoveryScreen(await setPin(a.value));
    }));
  a.focus();
}

function recoveryScreen(code) {
  const saved = h('input', { type: 'checkbox', name: 'saved' });
  show('Save your recovery code',
    h('p', {}, 'If you forget the PIN, this code is the only way to reset it. Write it down and keep it away from your devices.'),
    h('p', { class: 'code' }, code),
    form([h('label', { class: 'check' }, saved, 'I have saved the code')], 'Continue', () => {
      if (!saved.checked) return 'Save the code, then tick the box.';
      return unlock();
    }));
}

function askOpening() {
  show('Opening balances',
    h('p', {}, 'How much the club has right now in each place. You can change this later in Settings.'),
    openingForm(null, 'Start', unlock),
    restoreForm(unlock));
}

function enterPin() {
  const pin = pinInput('pin');
  show('Enter PIN',
    form([pin], 'Unlock', async () => {
      const error = await check('pin', pin.value);
      pin.value = '';
      return error || unlock();
    }),
    h('button', { class: 'link', type: 'button', onclick: forgot }, 'Forgot PIN?'));
  pin.focus();
}

function forgot() {
  const code = h('input', { name: 'code', autocomplete: 'off', required: true, placeholder: 'XXXX-XXXX-XXXX' });
  show('Reset PIN',
    h('p', {}, 'Enter your recovery code. Your records are not touched.'),
    form([h('label', {}, 'Recovery code', code)], 'Continue', async () => {
      const error = await check('code', code.value);
      if (error) return error;
      newPinScreen('Choose a new PIN');
    }),
    h('button', { class: 'link', type: 'button', onclick: enterPin }, 'Back'));
  code.focus();
}

export async function startLock(openApp) {
  onOpen = openApp;
  box().addEventListener('cancel', e => e.preventDefault());
  box().addEventListener('close', () => { if (locked && !box().open) box().showModal(); });

  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (!locked && hiddenAt && Date.now() - hiddenAt > RELOCK_AFTER_MS) enterPin();
  });

  if (await getPin()) enterPin();
  else newPinScreen('Welcome. Set a PIN');
}
