// First sync on a device: if the opening balances differ, the person picks which to keep.
import { get, put } from './db.js';
import { METHODS } from './model.js';
import { money, toPaisa, stamp } from './util.js';

export async function chooseOpening(remotes, source = 'Google Drive') {
  const theirs = remotes.map(r => r?.settings).filter(Boolean)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const mine = await get('settings', 'main');
  if (!theirs || !mine || METHODS.every(m => theirs.opening[m] === mine.opening[m])) return;
  const show = s => METHODS.map(m => `${m} ${money(toPaisa(s.opening[m]))}`).join(', ');
  const useDrive = confirm(`Opening balances are different.\n\n${source}: ` + show(theirs)
    + '\n\nThis device: ' + show(mine)
    + `\n\nOK = use ${source}\nCancel = keep this device`);
  const newer = theirs.updatedAt > mine.updatedAt ? theirs.updatedAt : mine.updatedAt;
  await put('settings', { opening: (useDrive ? theirs : mine).opening, updatedAt: stamp(newer) }, 'main');
}
