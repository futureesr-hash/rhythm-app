const CACHE_VERSION = 'rhythm-v5.4.3';
const CORE_ASSETS = ['./', './index.html', './manifest.json', './vendor/leaflet/leaflet.js', './vendor/leaflet/leaflet.css'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_VERSION).then(c => Promise.allSettled(CORE_ASSETS.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const HOTELS_PATH = new URL('./hotels/', self.location).pathname;
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  /* نسخة الفنادق لها Service Worker مستقل — لا نتدخل في صفحاتها أو كاشها */
  if (url.pathname.startsWith(HOTELS_PATH)) return;
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).then(r => { const clone = r.clone(); caches.open(CACHE_VERSION).then(c => c.put(request, clone)); return r; }).catch(() => caches.match(request).then(r => r || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(request).then(cached => cached || fetch(request).then(r => { if (r && r.status === 200) { const clone = r.clone(); caches.open(CACHE_VERSION).then(c => c.put(request, clone)); } return r; }).catch(() => cached)));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });