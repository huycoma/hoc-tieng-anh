// Mở nhanh: dùng ngay bản đã lưu trong máy, không chờ mạng.
// MỖI LẦN SỬA BẤT KỲ TỆP NÀO thì tăng VERSION, điện thoại mới tải bản mới (hiện ra ở lần mở thứ hai).
const VERSION = '2027-01-01.9';
const PREFIX = 'mia-';
const CACHE = PREFIX + VERSION;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/config.js',
  'js/core/util.js', 'js/core/levels.js', 'js/core/quiz.js', 'js/core/state.js', 'js/core/codec.js', 'js/core/sync.js', 'js/core/play.js', 'js/core/progress.js', 'js/core/arcade.js', 'js/core/worlds.js', 'js/core/gifts.js', 'js/core/profiles.js', 'js/core/reading.js', 'js/core/wish.js', 'js/core/classroom.js', 'js/ui/classroom.js',
  'js/data/index.js', 'js/data/words-1.js', 'js/data/words-2.js', 'js/data/words-3.js', 'js/data/words-4.js', 'js/data/words-5.js', 'js/data/cambridge.js',
  'js/ui/app.js', 'js/ui/dom.js', 'js/ui/runner.js', 'js/ui/views.js', 'js/ui/parent.js', 'js/ui/play.js', 'js/ui/game3d.js', 'js/ui/arcade.js', 'js/ui/gifts.js', 'js/ui/worlds3d.js', 'js/ui/settings.js', 'js/ui/listen.js', 'js/ui/slow.js', 'js/ui/clips.js', 'js/ui/wheel.js', 'js/ui/pet.js', 'js/ui/catart.js', 'js/ui/rooms.js', 'js/ui/pals.js', 'js/ui/kitchen.js', 'js/ui/fashion.js', 'js/ui/doll3d.js', 'js/core/pet.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX.slice(0, -1)) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || e.request.headers.has('range')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: true });
    if (saved) return saved;
    try {
      const res = await fetch(e.request);
      if (res.status === 200) cache.put(e.request, res.clone()).catch(() => {});
      return res;
    } catch {
      return (await cache.match('index.html')) || Response.error();
    }
  })());
});