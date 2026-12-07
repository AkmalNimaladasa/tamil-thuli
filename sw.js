/* Thuli service worker. Network-first for the shell, cache-first for fonts/data. */
const V = 'thuli-v3';
const SHELL = [
  './', './index.html?v=3', './manifest.webmanifest?v=3', './css/style.css?v=3',
  './data/alphabet.js?v=3', './data/words.js?v=3', './data/sentences.js?v=3', './data/sources.js?v=3',
  './js/core.js?v=3', './js/app.js?v=3',
  './icons/icon-192.png?v=3', './icons/icon-512.png?v=3', './icons/maskable-512.png?v=3', './icons/apple-touch.png?v=3'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    if (/fonts\.(googleapis|gstatic)\.com/.test(url.hostname)) {
      e.respondWith(caches.open(V + '-fonts').then(c => c.match(req).then(hit => hit || fetch(req).then(res => { c.put(req, res.clone()); return res; }))));
    }
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone(); caches.open(V).then(c => c.put('./index.html?v=3', copy)); return res;
    }).catch(() => caches.match('./index.html?v=3')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); }
    return res;
  })));
});
