// Pop-up panels built on <dialog>.
import { h } from './util.js';

export function openSheet(title, ...content) {
  const dialog = h('dialog', { class: 'sheet' });
  const close = () => dialog.close();
  dialog.append(
    h('div', { class: 'sheet-head' },
      h('h2', {}, title),
      h('button', { type: 'button', class: 'link', onclick: close }, 'Close')),
    h('div', { class: 'sheet-body' }, ...content));
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return { dialog, close };
}
