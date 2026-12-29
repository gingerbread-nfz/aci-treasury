// Search box and date / method / direction filters.
import { h } from './util.js';
import { METHODS } from './model.js';

export const filter = { text: '', from: '', to: '', method: '', direction: '' };

export function buildFilters(onChange) {
  const bind = (key, el) => {
    el.name = 'f-' + key;
    el.addEventListener('input', () => { filter[key] = el.value; onChange(); });
    return el;
  };
  const choose = (key, first, options) => bind(key, h('select', {},
    h('option', { value: '' }, first), options.map(o => h('option', { value: o }, o))));

  const search = bind('text', h('input', { type: 'search', placeholder: 'Search Trx ID, name or number', 'aria-label': 'Search' }));
  const controls = [
    h('label', {}, 'From', bind('from', h('input', { type: 'date' }))),
    h('label', {}, 'To', bind('to', h('input', { type: 'date' }))),
    h('label', {}, 'Method', choose('method', 'All methods', METHODS)),
    h('label', {}, 'Direction', choose('direction', 'In and Out', ['In', 'Out']))
  ];
  const panel = h('div', { class: 'filter-panel', hidden: true }, controls,
    h('button', {
      class: 'link', type: 'button', onclick: () => {
        for (const key in filter) filter[key] = '';
        panel.querySelectorAll('input,select').forEach(el => { el.value = ''; });
        search.value = '';
        onChange();
      }
    }, 'Clear'));
  const toggle = h('button', { class: 'chip', type: 'button', onclick: () => { panel.hidden = !panel.hidden; } }, 'Filter');
  return [h('div', { class: 'search-row' }, search, toggle), panel];
}
