// Ưu tiên mạng để luôn có bản mới, mất mạng thì dùng bản đã lưu.
const CACHE = 'pho-tieng-anh';
const FILES = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icon-180.png',
  'js/main.js', 'js/data/lessons.js', 'js/data/trips.js', 'js/data/words.js',
  'js/core/course.js', 'js/core/progress.js', 'js/core/library.js', 'js/core/reading.js',
  'js/ui/speech.js', 'js/ui/screens.js', 'js/ui/play.js', 'js/ui/reader.js', 'js/ui/scorecard.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request)),
  );
});
