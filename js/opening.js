// Opening balance inputs, used at first run and in Settings.
import { h, stamp } from './util.js';
import { put, get } from './db.js';
import { METHODS } from './model.js';

export const getSettings = () => get('settings', 'main');

export function openingForm(current, buttonText, onSaved) {
  const inputs = Object.fromEntries(METHODS.map(m => [m, h('input', {
    type: 'number', step: '0.01', inputMode: 'decimal', placeholder: '0',
    name: 'open-' + m, value: current?.opening[m] || ''
  })]));
  return h('form', {
    onsubmit: async e => {
      e.preventDefault();
      const opening = Object.fromEntries(METHODS.map(m => [m, Number(inputs[m].value || 0)]));
      const before = await getSettings();
      await put('settings', { opening, updatedAt: stamp(before?.updatedAt) }, 'main');
      onSaved();
    }
  },
    METHODS.map(m => h('label', {}, m === 'Cash' ? 'Cash in hand (counted inside bKash)' : m, inputs[m])),
    h('button', { class: 'primary' }, buttonText));
}
