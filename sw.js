// Keeps a copy of the app on the phone and ALWAYS opens that saved copy, online or not.
// New versions are only downloaded when you press "Check for updates" (under More).
// Your data is not stored here: it lives in the browser's own storage.
//
// The list of app files and the version number live in version.json, so this file rarely needs to change.
// (Browsers check this one small file for changes by themselves now and then. If it ever does change,
// the phone downloads the latest app once, the same as pressing "Check for updates".)
const PREFIX = 'my-tracker-app-';

// Fetch something fresh from the internet, skipping any copies held along the way.
const fresh = (path, version) => fetch(new URL(path, self.location).href + (path.includes('?') ? '&' : '?') + 'fresh=' + (version || Date.now()), { cache: 'no-store' });

async function latestInfo() {
  const res = await fresh('./version.json');
  if (!res.ok) throw new Error('version.json ' + res.status);
  return res.json();
}

// The saved copy (there's normally exactly one).
async function savedCache() {
  const names = (await caches.keys()).filter((k) => k.startsWith(PREFIX));
  return names.length ? caches.open(names[names.length - 1]) : null;
}

async function savedCacheExcept(name) {
  const names = (await caches.keys()).filter((k) => k !== name && (k.startsWith(PREFIX) || k.startsWith('my-tracker-v')));
  return names.length ? caches.open(names[names.length - 1]) : null;
}

// Download every app file into a brand new saved copy, and only switch over once all of them arrived.
async function download(info) {
  const name = PREFIX + info.version;
  await caches.delete(name);
  const c = await caches.open(name);
  const files = [...new Set(['./version.json', ...info.files])];
  try {
    for (const path of files) {
      const res = await fresh(path, info.version);
      if (!res.ok) throw new Error(path + ' ' + res.status);
      await c.put(new URL(path, self.location).href, res);
    }
  } catch (err) {
    await caches.delete(name);   // keep using the old copy
    throw err;
  }
  // Carry over saved fonts, so they still work offline.
  const old = await savedCacheExcept(name);
  if (old) for (const r of await old.keys()) if (new URL(r.url).origin !== self.location.origin) { const hit = await old.match(r); if (hit) await c.put(r, hit); }
  // Remove older copies (including ones from before "Check for updates" existed).
  for (const k of await caches.keys()) if (k !== name && (k.startsWith(PREFIX) || k.startsWith('my-tracker-v'))) await caches.delete(k);
  return info.version;
}

self.addEventListener('install', (e) => {
  e.waitUntil(latestInfo().then(download).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// "Check for updates" button.
self.addEventListener('message', (e) => {
  if (!e.data || e.data.type !== 'check-update') return;
  const reply = (msg) => e.ports[0] && e.ports[0].postMessage(msg);
  e.waitUntil((async () => {
    try {
      const latest = await latestInfo();
      const c = await savedCache();
      const hit = c && await c.match(new URL('./version.json', self.location).href);
      const current = hit ? (await hit.json()).version : null;
      if (current === latest.version) return reply({ status: 'current', version: current });
      await download(latest);
      reply({ status: 'updated', from: current, version: latest.version });
    } catch (err) {
      reply({ status: 'failed', error: String(err && err.message || err) });
    }
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Online food search always goes to the internet (only when you press Search online).
  if (url.hostname.endsWith('openfoodfacts.org')) return;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !isFont) return;
  e.respondWith((async () => {
    const c = await savedCache();
    const isPage = req.mode === 'navigate';
    if (c) {
      const hit = isPage ? (await c.match(req, { ignoreSearch: true }) || await c.match(new URL('./index.html', self.location).href)) : await c.match(req);
      if (hit) return hit;
    }
    // Optional font files that aren't part of the app (see fonts/README.txt): don't go online for them.
    if (url.origin === location.origin && url.pathname.includes('/fonts/') && !url.pathname.endsWith('.txt')) return new Response('', { status: 404 });
    // Not saved yet (e.g. Google fonts the first time): fetch it once and keep it.
    try {
      const res = await fetch(req);
      if (c && res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
      return res;
    } catch (err) {
      return (c && await c.match(new URL('./index.html', self.location).href)) || Response.error();
    }
  })());
});
