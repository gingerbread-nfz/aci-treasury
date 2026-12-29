// Offline cache. Raise VERSION whenever any file changes.
const VERSION = 'aci-v4';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'css/base.css', 'css/list.css', 'css/forms.css', 'css/events.css', 'css/sync.css', 'css/tools.css',
  'js/app.js', 'js/util.js', 'js/ui.js', 'js/db.js', 'js/model.js', 'js/pin.js',
  'js/opening.js', 'js/lock.js', 'js/balanceView.js', 'js/filters.js', 'js/list.js',
  'js/recordForm.js', 'js/detail.js', 'js/trash.js', 'js/settings.js',
  'js/books.js', 'js/xlsxRead.js', 'js/csv.js', 'js/importRows.js', 'js/importView.js',
  'js/review.js', 'js/xlsxWrite.js', 'js/report.js', 'js/printView.js', 'js/exportView.js',
  'js/backup.js', 'js/dataTools.js', 'js/google.js', 'js/drive.js', 'js/merge.js', 'js/sync.js',
  'js/syncView.js', 'js/chooseOpening.js', 'js/restore.js', 'js/eventForm.js', 'js/eventViews.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('aci-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION)
    .then(c => c.match(e.request, { ignoreSearch: true }))
    .then(hit => hit || fetch(e.request)));
});
