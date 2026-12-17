// Giọng đọc chậm thu sẵn cho từng từ. iPhone hay bỏ qua chỉnh tốc độ của giọng máy,
// nên từ đơn đọc chậm được phát từ tệp âm thanh (mỗi tệp chứa 100 từ, chỉ tải khi cần).
const base = new URL('../../audio/', import.meta.url);
let index = null;
let indexLoading = null;
const clips = new Map(); // số tệp -> { el, ready }
let playing = null;
let timer = 0;

const loadIndex = () => (indexLoading ||= fetch(new URL('slow.json', base))
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
  .then((data) => { index = data; })
  .catch(() => { indexLoading = null; }));

function clip(n) {
  if (clips.has(n)) return clips.get(n);
  const entry = { el: new Audio(), ready: false };
  clips.set(n, entry);
  fetch(new URL(`slow-${n}.m4a`, base))
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(r.status))))
    .then((blob) => {
      entry.el.addEventListener('loadedmetadata', () => { entry.ready = true; }, { once: true });
      entry.el.preload = 'auto';
      entry.el.src = URL.createObjectURL(new Blob([blob], { type: 'audio/mp4' }));
      entry.el.load();
    })
    .catch(() => clips.delete(n));
  return entry;
}

const keyOf = (text) => String(text).trim().toLowerCase();

/** Tải trước tệp chứa từ này, để lúc bé bấm là phát được ngay. */
export function prepareSlow(text) {
  loadIndex().then(() => {
    const hit = index?.[keyOf(text)];
    if (hit) clip(hit[0]);
  });
}

export function stopSlow() {
  clearTimeout(timer);
  playing?.pause();
  playing = null;
}

/** Phát từ ở tốc độ chậm. Trả về false nếu chưa có tệp, để nơi gọi dùng giọng máy. */
export function playSlow(text) {
  const hit = index?.[keyOf(text)];
  if (!hit) { prepareSlow(text); return false; }
  const [n, start, length] = hit;
  const entry = clip(n);
  if (!entry.ready) return false;
  stopSlow();
  const el = entry.el;
  playing = el;
  el.currentTime = Math.max(0, start - 0.08);
  el.play().then(() => {
    if (playing !== el) return;
    clearTimeout(timer);
    timer = setTimeout(stopSlow, (length + 0.3) * 1000);
  }).catch(() => {});
  return true;
}
