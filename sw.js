// Network first, cache as fallback: a deploy shows up on the next load,
// and the app still opens with no connection.
const CACHE = 'huddle-v16';
const SHELL = ['./', 'index.html', 'engine.js', 'app.js', 'data.js', 'broadcast.js', 'scorebook.js', 'cards.js', 'arcade.js', 'filmroom.js', 'trivia.js', 'game.js', 'backup.js', 'settings.js', 'welcome.js', 'music.js', 'nav.js', 'update.js', 'clubhouse.js', 'wordlist.js', 'hword.js', 'wsearch.js', 'smath.js', 'coloring.js', 'helmet.js', 'sounds.js', 'sounds/airhorn.wav', 'sounds/bed.wav', 'sounds/boo.wav', 'sounds/boom.wav', 'sounds/cannon.wav', 'sounds/catch.wav', 'sounds/charge.wav', 'sounds/cheer.wav', 'sounds/clap.wav', 'sounds/drumline.wav', 'sounds/drumroll.wav', 'sounds/kick.wav', 'sounds/ooh.wav', 'sounds/pop.wav', 'sounds/roar.wav', 'sounds/sparkle.wav', 'sounds/tackle.wav', 'sounds/whistle.wav', 'sounds/whoosh.wav', 'manifest.webmanifest', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // same-origin files always ask the server (cheap 304 when unchanged), so the browser's own
  // 10-minute cache can never hold back a deploy
  const own = new URL(req.url).origin === location.origin;
  e.respondWith((own ? fetch(req.url, { cache: 'no-cache' }) : fetch(req)).then(res => {
    if (res.ok && own) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
    }
    return res;
  }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
});
