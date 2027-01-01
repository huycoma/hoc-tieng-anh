// Mở nhanh: dùng ngay bản đã lưu trong máy, không chờ mạng.
// MỖI LẦN SỬA BẤT KỲ TỆP NÀO thì tăng VERSION, điện thoại mới tải bản mới (hiện ra ở lần mở thứ hai).
const VERSION = '2027-01-01.1';
const PREFIX = 'pho-tieng-anh-';
const CACHE = PREFIX + VERSION;
const FILES = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icon-180.png',
  'js/main.js', 'js/config.js', 'js/core/cloud.js','js/data/lessons.js', 'js/data/trips.js', 'js/data/words.js',
  'js/core/course.js', 'js/core/progress.js', 'js/core/library.js', 'js/core/reading.js',
  'js/ui/speech.js', 'js/ui/clips.js', 'js/ui/screens.js', 'js/ui/play.js', 'js/ui/reader.js', 'js/ui/scorecard.js', 'js/ui/fun.js', 'js/ui/wheel.js',
  'css/games.css', 'js/core/cafe.js', 'js/core/twins.js', 'js/core/blocks.js', 'js/ui/blocks.js', 'js/ui/cafe.js', 'js/ui/cup3d.js', 'js/ui/ask.js', 'js/ui/twins.js',
  'js/data/missions.js', 'js/core/mission.js', 'js/core/race.js', 'js/ui/mission.js',
  '../mia/js/ui/doll3d.js', // Mia 3D dùng chung với chương trình của Mia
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