// Network first, cache as fallback: a deploy shows up on the next load,
// and the app still opens with no connection.
const CACHE = 'huddle-v2';
const SHELL = ['./', 'index.html', 'engine.js', 'app.js', 'data.js', 'broadcast.js', 'scorebook.js', 'cards.js', 'arcade.js', 'filmroom.js', 'trivia.js', 'backup.js', 'manifest.webmanifest', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok && new URL(req.url).origin === location.origin) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
    }
    return res;
  }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
});
