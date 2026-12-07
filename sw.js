/* Thuli service worker. Network-first for the shell, cache-first for fonts/data. */
const V = 'thuli-v5';
const SHELL = [
  './', './index.html?v=5', './manifest.webmanifest?v=5', './css/style.css?v=5',
  './data/alphabet.js?v=5', './data/words.js?v=5', './data/sentences.js?v=5', './data/sources.js?v=5',
  './js/core.js?v=5', './js/app.js?v=5',
  './audio/manifest.js?v=5',
  './icons/icon-192.png?v=5', './icons/icon-512.png?v=5', './icons/maskable-512.png?v=5', './icons/apple-touch.png?v=5'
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
      const copy = res.clone(); caches.open(V).then(c => c.put('./index.html?v=5', copy)); return res;
    }).catch(() => caches.match('./index.html?v=5')));
    return;
  }
  if (url.pathname.indexOf('/audio/') >= 0) {
    const name = V + '-audio';
    e.respondWith(caches.open(name).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); c.put(req, copy); }
      return res;
    }))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); }
    return res;
  })));
});
