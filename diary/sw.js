/* 只快取 App 本身的檔案，讓沒網路時也能打開。日記不在這裡，日記在 IndexedDB 裡加密保存。 */
const C = 'vd-20261226p';
const FILES = ['./', 'index.html', 'style.css?v=20261226p', 'art.js?v=20261226p', 'scenes.js?v=20261226p', 'app.js?v=20261226p', 'leaflet.js', 'leaflet.css', 'manifest.json', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('version.json') || u.pathname.endsWith('notice.json')) return;
  e.respondWith(fetch(u.href, {cache: 'no-cache', credentials: 'same-origin'}).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request, {ignoreSearch: false}).then(r => r || caches.match('index.html'))));
});
