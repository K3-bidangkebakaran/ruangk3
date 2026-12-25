/* Service worker aplikasi Marketing LPMI: network-first (selalu versi terbaru bila ada sinyal), cadangan cache bila sinyal putus.
   Naikkan VERSION setiap mengubah berkas di marketing/. */
const VERSION = 'marketing-v12';
const SHELL = ['./', 'index.html', 'mk.js', 'kegiatan.js?v=1', 'mk.css?v=5', 'manifest.webmanifest', 'icons/icon-192.png', 'isi/', 'isi/index.html'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => { })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('marketing-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/marketing/')) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
