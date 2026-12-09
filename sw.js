// Keeps a copy of the app on the phone so it opens without signal.
// It always tries the internet first (so updates arrive), and falls back to the saved copy when offline.
// Your data is not stored here: it lives in the browser's own storage.
const CACHE = 'my-tracker-v22';
const CORE = [
  './', './index.html', './style.css', './manifest.json',
  './js/util.js', './js/store.js', './js/foods.js', './js/rationbook.js', './js/food.js', './js/shopping.js',
  './js/tracker.js', './js/weight.js', './js/measure.js', './js/body.js', './js/workouts.js', './js/app.js',
  './assets/card-texture.jpg', './assets/rule-thin-h.png', './assets/rule-thick-h.png', './assets/rule-thin-v.png',
  './assets/print-ration-book.png', './assets/print-ministry.png', './assets/book-edge.png', './assets/book-mask.png',
  './assets/measure/biceps.jpg', './assets/samurai/paper.jpg', './assets/samurai/sun.svg', './assets/samurai/branch.svg', './assets/samurai/scenery.svg', './assets/samurai/stroke.svg', './assets/samurai/stroke-v.svg',
  './assets/samurai/headings/ink-breakfast.png', './assets/samurai/headings/ink-lunch.png', './assets/samurai/headings/ink-tea.png', './assets/samurai/headings/ink-snacks.png',
  './assets/samurai/headings/divider-1.png', './assets/samurai/headings/divider-2.png', './assets/samurai/headings/divider-3.png',
  './assets/samurai/headings/enso-ink.png', './assets/samurai/headings/enso-red.png', './assets/samurai/headings/enso-track.png', './assets/samurai/headings/bar-track.png',
  './icons/icon-192.png', './icons/icon-512.png'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Online food search always goes to the internet (no point saving search results).
  if (url.hostname.endsWith('openfoodfacts.org')) return;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !isFont) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
