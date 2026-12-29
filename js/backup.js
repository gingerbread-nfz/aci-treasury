// Full backup file, and restoring from it. Restoring only adds or updates, never removes.
import { download, today, toast } from './util.js';
import { snapshot, parseFile, mergeIn } from './merge.js';
import { chooseOpening } from './chooseOpening.js';

export async function downloadBackup() {
  const data = await snapshot();
  download(new Blob([JSON.stringify(data)], { type: 'application/json' }), `ACI backup ${today()}.json`);
}

export async function restoreBackup(file, onDone) {
  const data = parseFile(await file.text().then(t => t || ' '));
  if (!data) throw new Error('This backup file is empty.');
  await chooseOpening([data], 'Backup file');
  const changed = await mergeIn(data);
  dispatchEvent(new Event('data-changed')); // so it syncs to Drive
  toast(changed ? `Restored: ${changed} items added or updated` : 'Nothing newer in this backup');
  onDone();
}
