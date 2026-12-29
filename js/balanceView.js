// Total (hidden until tapped) and the four method balances.
import { h, money } from './util.js';
import { BALANCE_NAMES } from './model.js';

let revealed = false;
export const hideTotal = () => { revealed = false; };

export function balanceView(b) {
  const label = () => revealed ? money(b.total) : 'Tap to show';
  const value = h('strong', {}, label());
  return [
    h('button', {
      class: 'total', onclick: () => { revealed = !revealed; value.textContent = label(); }
    }, h('span', {}, 'Total balance'), value),
    h('div', { class: 'methods' }, BALANCE_NAMES.map(m =>
      h('div', { class: 'method' },
        h('span', {}, m),
        h('b', {}, money(b[m])),
        m === 'bKash' && h('small', {}, `includes ${money(b.cash)} cash`))))
  ];
}
