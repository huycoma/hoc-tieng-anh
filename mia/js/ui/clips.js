// Giọng đọc thu sẵn (tệp âm thanh), phát bằng WebAudio.
// iPhone hay làm giọng đọc của trình duyệt bị im hoặc chậm bất thường, còn tệp âm thanh thì luôn phát đúng.
// Mỗi tệp chứa khoảng 100 câu/từ; chỉ tải tệp nào cần. Không có trong tệp thì nơi gọi dùng giọng máy.
const base = new URL('../../audio/', import.meta.url);
const keyOf = (text) => String(text).trim().toLowerCase().replace(/\s+/g, ' ');
const KEEP = 4; // số tệp giải mã giữ trong bộ nhớ

let ctx = null;
const sets = new Map(); // tên bộ -> { index, loading, chunks: Map }
let current = null;
let token = 0;

function context() {
  if (ctx) return ctx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try { ctx = new Ctx({ sampleRate: 16000 }); } catch { try { ctx = new Ctx(); } catch { ctx = null; } }
  return ctx;
}

// Câu "đánh thức" âm thanh: iPhone chỉ cho phát sau lần chạm đầu tiên, và để loa kêu cả khi gạt nút im lặng.
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let unlocked = false;
function unlock() {
  const c = context();
  c?.resume?.();
  if (unlocked) return;
  unlocked = true;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* máy không hỗ trợ */ }
  try { const a = new Audio(SILENCE); a.play().catch(() => {}); } catch { /* bỏ qua */ }
}
['pointerdown', 'touchend', 'click', 'keydown'].forEach((e) => document.addEventListener(e, unlock, { capture: true, passive: true }));

function setOf(name) {
  if (!sets.has(name)) sets.set(name, { index: null, loading: null, chunks: new Map() });
  return sets.get(name);
}

const loadIndex = (name) => {
  const set = setOf(name);
  return (set.loading ||= fetch(new URL(`${name}.json`, base))
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((data) => { set.index = data; return data; })
    .catch(() => { set.loading = null; return null; }));
};

const decode = (c, data) => new Promise((ok, fail) => {
  const p = c.decodeAudioData(data, ok, fail); // Safari cũ chỉ hiểu kiểu gọi lại
  p?.then?.(ok, fail);
});

function loadChunk(name, n) {
  const set = setOf(name);
  if (set.chunks.has(n)) return set.chunks.get(n).promise;
  const c = context();
  if (!c) return Promise.resolve(null);
  const entry = { buffer: null, promise: null };
  entry.promise = fetch(new URL(`${name}-${n}.m4a`, base))
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
    .then((data) => decode(c, data))
    .then((buffer) => { entry.buffer = buffer; return buffer; })
    .catch(() => { set.chunks.delete(n); return null; });
  set.chunks.set(n, entry);
  // Giữ vài tệp gần nhất để khỏi tốn bộ nhớ điện thoại.
  while (set.chunks.size > KEEP) {
    const oldest = set.chunks.keys().next().value;
    if (oldest === n) break;
    set.chunks.delete(oldest);
  }
  return entry.promise;
}

/** Tải trước tệp chứa câu/từ này để lúc bấm là phát ngay. */
export function prepareClip(text, name = 'v') {
  return loadIndex(name).then((index) => {
    const hit = index?.[keyOf(text)];
    return hit ? loadChunk(name, hit[0]) : null;
  });
}

export function stopClip() {
  token += 1;
  try { current?.stop(); } catch { /* đã dừng */ }
  current = null;
}

/**
 * Phát câu/từ từ tệp thu sẵn. Trả về Promise: true nếu đã phát, false nếu không có (nơi gọi dùng giọng máy).
 * Gọi ngay trong lúc bấm nút để iPhone cho phát; chờ tải tối đa waitMs.
 */
export async function playClip(text, { name = 'v', speed = 1, waitMs = 1800, onEnd } = {}) {
  const c = context();
  if (!c) return false;
  unlock();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* bỏ qua */ }
  stopClip();
  const mine = token;
  const timeout = new Promise((r) => setTimeout(() => r(null), waitMs));
  const index = await Promise.race([loadIndex(name), timeout]);
  const hit = index?.[keyOf(text)];
  if (!hit || mine !== token) return false;
  const buffer = await Promise.race([loadChunk(name, hit[0]), timeout]);
  if (!buffer || mine !== token) return false;
  const [, start, length] = hit;
  try {
    await c.resume?.();
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    source.connect(c.destination);
    source.onended = () => { if (current === source) { current = null; onEnd?.(); } };
    source.start(0, Math.max(0, start - 0.04), Math.min(length + 0.06, buffer.duration - start));
    current = source;
    return true;
  } catch {
    return false;
  }
}
