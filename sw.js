// Offline support and automatic updates.
// The game page itself is always asked from the network first (so a new version is used as soon as it is published),
// and the saved copy is used only when there is no connection. The other files come from the saved copy and are refreshed in the background.
const VERSION = 'shesh-besh-v28';
const FILES = ['./', 'index.html', 'vendor/three.min.js', 'manifest.webmanifest', 'icons/app-192.png', 'icons/app-512.png', 'icons/app-maskable-512.png', 'icons/app-apple-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.endsWith('version.json') || url.pathname.endsWith('.webmanifest')) return;   // always from the network (a new icon is noticed at once)
  const page = e.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html');
  e.respondWith(caches.open(VERSION).then(async c => {
    if (page) {
      try {
        const r = await fetch(e.request, { cache: 'no-store' });
        if (r && r.ok) { c.put('index.html', r.clone()); return r; }
      } catch (_) {}
      return (await c.match('index.html')) || (await c.match('./')) || fetch(e.request);
    }
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
