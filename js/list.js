// The transaction list.
import { h, money, toPaisa, showDate } from './util.js';

export const tagOf = (r, events) =>
  r.type === 'Event' ? events.find(e => e.id === r.eventId)?.name || 'Event' : 'General';

export function row(r, events, { showTag, onOpen }) {
  const isIn = r.direction === 'In';
  return h('button', { class: 'row' + (r.status === 'Pending' ? ' pending' : ''), onclick: () => onOpen(r) },
    h('span', { class: 'avatar', 'aria-hidden': 'true' }, [...r.accountName.trim()][0]?.toUpperCase() || '?'),
    h('span', { class: 'who' },
      h('b', {}, r.accountName || '(no name)'),
      h('small', {}, [r.method, r.trxId].filter(Boolean).join(' · ')),
      h('small', {}, showDate(r.date),
        showTag && h('em', { class: 'tag' }, tagOf(r, events)),
        r.status === 'Pending' && h('em', { class: 'tag warn' }, 'Pending'),
        r.status === 'Pending' && r.repeat && h('em', { class: 'tag warn' }, 'Repeat'))),
    h('span', { class: 'amount ' + (isIn ? 'in' : 'out') }, (isIn ? '+' : '−') + money(toPaisa(r.amount))),
    h('span', { class: 'arrow', 'aria-hidden': 'true' }, '›'));
}
