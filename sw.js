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
const PICTURES = PREFIX + 'pictures'; // the large ones, kept from one build to the next
const isPicture = (url) => /\/pictures\/[a-z]+\.webp$/.test(new URL(url).pathname);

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
  'images/blocks-down.webp',
  'images/blocks.webp',
  'images/brass.webp',
  'images/cafe-day.webp',
  'images/cafe-evening.webp',
  'images/card-back.webp',
  'images/cards.webp',
  'images/cat.webp',
  'images/chalk-grid.webp',
  'images/chalk.webp',
  'images/clocks.webp',
  'images/cloth.webp',
  'images/coins.webp',
  'images/cup.webp',
  'images/discs.webp',
  'images/emblem-blocks.webp',
  'images/emblem-change.webp',
  'images/emblem-four.webp',
  'images/emblem-jigsaw.webp',
  'images/emblem-memory.webp',
  'images/emblem-noughts.webp',
  'images/emblem-pipes.webp',
  'images/emblem-spill.webp',
  'images/felt.webp',
  'images/fittings.webp',
  'images/frame-brass.webp',
  'images/frame-gilded.webp',
  'images/frame-leather.webp',
  'images/frame-mahogany.webp',
  'images/frame-silver.webp',
  'images/frame-walnut.webp',
  'images/gramophone.webp',
  'images/handle.webp',
  'images/hands.webp',
  'images/ink-card.webp',
  'images/ink-label.webp',
  'images/ink-ring.webp',
  'images/ink-sign.webp',
  'images/jar.webp',
  'images/key.webp',
  'images/lamp.webp',
  'images/leather.webp',
  'images/lights.webp',
  'images/linen.webp',
  'images/machine.webp',
  'images/paper.webp',
  'images/pipes.webp',
  'images/plant.webp',
  'images/saucers.webp',
  'images/slate.webp',
  'images/table.webp',
  'images/waiter-face.webp',
  'images/waiter.webp',
  'images/walnut.webp',
  'js/games/dont-spill/demo.js',
  'js/games/dont-spill/index.js',
  'js/games/dont-spill/make.js',
  'js/games/dont-spill/reason.js',
  'js/games/dont-spill/rules.js',
  'js/games/dont-spill/view.js',
  'js/games/four-in-a-row/ai.js',
  'js/games/four-in-a-row/demo.js',
  'js/games/four-in-a-row/index.js',
  'js/games/four-in-a-row/rules.js',
  'js/games/four-in-a-row/view.js',
  'js/games/index.js',
  'js/games/jigsaw/album.js',
  'js/games/jigsaw/cut.js',
  'js/games/jigsaw/demo.js',
  'js/games/jigsaw/index.js',
  'js/games/jigsaw/photos.js',
  'js/games/jigsaw/rules.js',
  'js/games/jigsaw/view.js',
  'js/games/memory/demo.js',
  'js/games/memory/index.js',
  'js/games/memory/rules.js',
  'js/games/memory/view.js',
  'js/games/sliding-blocks/demo.js',
  'js/games/sliding-blocks/drawers.js',
  'js/games/sliding-blocks/index.js',
  'js/games/sliding-blocks/rules.js',
  'js/games/sliding-blocks/view.js',
  'js/games/small-change/demo.js',
  'js/games/small-change/index.js',
  'js/games/small-change/rules.js',
  'js/games/small-change/view.js',
  'js/games/steam-pipes/demo.js',
  'js/games/steam-pipes/index.js',
  'js/games/steam-pipes/make.js',
  'js/games/steam-pipes/rules.js',
  'js/games/steam-pipes/view.js',
  'js/games/tic-tac-toe/ai.js',
  'js/games/tic-tac-toe/demo.js',
  'js/games/tic-tac-toe/index.js',
  'js/games/tic-tac-toe/rules.js',
  'js/games/tic-tac-toe/view.js',
  'js/main.js',
  'js/screens/dialogs.js',
  'js/screens/play.js',
  'js/screens/screens.js',
  'js/shell/audio.js',
  'js/shell/backup.js',
  'js/shell/cafe.js',
  'js/shell/daily.js',
  'js/shell/demo.js',
  'js/shell/dom.js',
  'js/shell/errors.js',
  'js/shell/icons.js',
  'js/shell/motion.js',
  'js/shell/navigation.js',
  'js/shell/phone.js',
  'js/shell/pictures.js',
  'js/shell/profile.js',
  'js/shell/records.js',
  'js/shell/rng.js',
  'js/shell/round.js',
  'js/shell/save.js',
  'js/shell/settings.js',
  'js/shell/share.js',
  'js/shell/throw-view.js',
  'js/shell/throw.js',
  'js/shell/updates.js',
  'js/shell/versus.js',
  'js/shell/waiter.js',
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
    .then((names) => Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE && name !== PICTURES).map((name) => caches.delete(name))))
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
  if (isPicture(request.url)) {
    event.respondWith(caches.open(PICTURES).then(async (cache) => {
      const saved = await cache.match(request);
      if (saved) return saved;
      const fresh = await fetch(request);
      if (fresh.ok) await cache.put(request, fresh.clone()).catch(() => {}); // no room left: it still shows
      return fresh;
    }));
    return;
  }
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true }))
    .then((saved) => saved || fetch(request)));
});
