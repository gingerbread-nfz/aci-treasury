// Opening balances and PIN change.
import { h, toast } from './util.js';
import { openSheet } from './ui.js';
import { check, setPin, validPin } from './pin.js';
import { openingForm, getSettings } from './opening.js';
import { syncSettings } from './syncView.js';
import { dataTools } from './dataTools.js';

export async function showSettings(onChange) {
  const settings = await getSettings();
  const secret = name => h('input', { type: 'password', inputMode: 'numeric', maxLength: 8, name, autocomplete: 'off' });
  const oldPin = secret('oldPin'), newPin = secret('newPin');
  const message = h('p', { class: 'error', role: 'alert' });
  const pinForm = h('form', {
    onsubmit: async e => {
      e.preventDefault();
      if (!validPin(newPin.value)) { message.textContent = 'New PIN must be 4 to 8 digits.'; return; }
      message.textContent = await check('pin', oldPin.value);
      if (message.textContent) return;
      const code = await setPin(newPin.value);
      pinForm.replaceChildren(
        h('p', {}, 'PIN changed. Save this new recovery code. The old one no longer works.'),
        h('p', { class: 'code' }, code));
    }
  },
    h('label', {}, 'Current PIN', oldPin), h('label', {}, 'New PIN', newPin),
    message, h('button', { class: 'primary' }, 'Change PIN'));

  const sheet = openSheet('Settings',
    h('h3', {}, 'Opening balances'),
    openingForm(settings, 'Save balances', () => { sheet.close(); toast('Saved'); onChange(); }),
    ...dataTools(() => sheet.close(), onChange),
    ...syncSettings(),
    h('h3', {}, 'Change PIN'),
    pinForm);
}
