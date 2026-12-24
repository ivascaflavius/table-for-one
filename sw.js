// sw.js
// Makes the app installable and playable offline. One build is saved as a
// whole and used as a whole, so files of two versions never mix. A new build
// is saved in the background and waits; the page says when to switch
// (js/updates.js), which it only does from the menu.
//
// Publishing replaces BUILD, which is what makes the browser see an update.
// tests/release.test.js checks that FILES is complete.

const BUILD = 'dev';
const PREFIX = 'table-for-one-'; // other apps share this github.io address, and so the same cache storage
const CACHE = PREFIX + BUILD;

const FILES = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'fonts/yeseva-latin-ext.woff2',
  'fonts/yeseva-latin.woff2',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/games/index.js',
  'js/games/memory/index.js',
  'js/games/memory/motifs.js',
  'js/games/memory/rules.js',
  'js/games/memory/view.js',
  'js/games/steam-pipes/index.js',
  'js/games/steam-pipes/make.js',
  'js/games/steam-pipes/rules.js',
  'js/games/steam-pipes/view.js',
  'js/main.js',
  'js/screens/dialogs.js',
  'js/screens/play.js',
  'js/screens/screens.js',
  'js/shell/audio.js',
  'js/shell/backup.js',
  'js/shell/cafe.js',
  'js/shell/daily.js',
  'js/shell/dom.js',
  'js/shell/errors.js',
  'js/shell/icons.js',
  'js/shell/marble.js',
  'js/shell/motion.js',
  'js/shell/navigation.js',
  'js/shell/phone.js',
  'js/shell/profile.js',
  'js/shell/records.js',
  'js/shell/rng.js',
  'js/shell/round.js',
  'js/shell/save.js',
  'js/shell/settings.js',
  'js/shell/share.js',
  'js/shell/updates.js',
  'js/text.js',
  'js/text/en.js',
  'js/text/ro.js',
  'js/version.js',
  'pictures/alps-small.webp',
  'pictures/canal-small.webp',
  'pictures/clockmaker-small.webp',
  'pictures/forest-small.webp',
  'pictures/harbour-small.webp',
  'pictures/lavender-small.webp',
  'pictures/library-small.webp',
  'pictures/pastry-small.webp',
  'pictures/reef-small.webp',
  'pictures/spices-small.webp',
  'pictures/tram-small.webp',
  'pictures/village-small.webp',
];

self.addEventListener('install', (event) => {
  // 'reload' goes past the browser's own cache, which may hold older files.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))))
    .then(() => self.clients.claim()));
});

// Another open tab may be in the middle of something, still using the old files.
self.addEventListener('message', (event) => {
  if (event.data !== 'switch') return;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((tabs) => {
    const alone = tabs.filter((tab) => tab.url.startsWith(self.registration.scope)).length <= 1;
    event.ports[0]?.postMessage(alone);
    return alone && self.skipWaiting();
  }));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return; // other sites are never saved
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true }))
    .then((saved) => saved || fetch(request)));
});
