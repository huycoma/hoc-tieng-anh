// Đóng gói tiến độ của cả Mia và Người lớn thành một hay nhiều mã QR, không qua máy chủ nào.
export const ADULT_KEY = 'pho-tieng-anh-v1';
export const MIA_KEY = 'mia-adventure-v1';
export const PROFILES_KEY = 'mia-profiles';
export const UNDO_KEY = 'sync-undo';
export const CHUNK = 500; // số ký tự mỗi mã, đủ thưa để camera đọc trên màn hình
const HEAD = 'HTA1';

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
const miaKey = (id) => (id === 'mia' ? MIA_KEY : `${MIA_KEY}:${id}`);
const miaIds = (profiles) => ['mia', ...(profiles?.list || []).map((p) => p.id).filter((id) => id && id !== 'mia')];

/** Lấy tiến độ trên máy này. Giọng đọc và PIN là của riêng từng máy nên không gửi đi. */
export function collect(storage) {
  const data = { v: 1, mia: {} };
  const adult = parse(storage.getItem(ADULT_KEY));
  if (adult) {
    const { voice, ...rest } = adult;
    data.adult = rest;
  }
  const profiles = parse(storage.getItem(PROFILES_KEY));
  if (profiles) data.profiles = profiles;
  for (const id of miaIds(profiles)) {
    const state = parse(storage.getItem(miaKey(id)));
    if (!state) continue;
    const { pin, ...rest } = state;
    data.mia[id] = rest;
  }
  return data;
}

export const isEmpty = (data) => !data.adult && !Object.keys(data.mia || {}).length;

/** Ghi tiến độ nhận được vào máy này, giữ lại bản cũ để hoàn tác. */
export function apply(storage, data) {
  if (data?.v !== 1 || isEmpty(data)) throw new Error('Mã không có tiến độ.');
  const writes = {};
  if (data.adult) {
    const mine = parse(storage.getItem(ADULT_KEY)) || {};
    writes[ADULT_KEY] = { ...data.adult, voice: mine.voice || '' };
  }
  if (data.profiles) writes[PROFILES_KEY] = data.profiles;
  for (const [id, state] of Object.entries(data.mia || {})) {
    const mine = parse(storage.getItem(miaKey(id))) || {};
    writes[miaKey(id)] = { ...state, pin: mine.pin || '' };
  }
  const before = Object.fromEntries(Object.keys(writes).map((k) => [k, storage.getItem(k)]));
  storage.setItem(UNDO_KEY, JSON.stringify(before));
  for (const [key, value] of Object.entries(writes)) storage.setItem(key, JSON.stringify(value));
}

export function undo(storage) {
  const before = parse(storage.getItem(UNDO_KEY));
  if (!before) return false;
  for (const [key, value] of Object.entries(before)) {
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  }
  storage.removeItem(UNDO_KEY);
  return true;
}

export function summary(data) {
  const lines = [];
  if (data.adult) lines.push(`Người lớn: ${data.adult.done?.length || 0} bài xong, ${data.adult.xp || 0} ⭐`);
  const names = new Map((data.profiles?.list || []).map((p) => [p.id, p.name]));
  for (const [id, s] of Object.entries(data.mia || {})) {
    const passed = Object.values(s.levels || {}).filter((l) => l.passed).length;
    lines.push(`${names.get(id) || 'Mia'}: qua ${passed} cấp, ${s.pet?.fish || 0} 🐟`);
  }
  return lines;
}

// ---- Nén và cắt thành nhiều mã ----
const toBase64 = (bytes) => {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
};
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

/** Trả về danh sách chuỗi, mỗi chuỗi là nội dung một mã QR. */
export async function pack(data, id = Math.random().toString(36).slice(2, 8)) {
  const raw = new TextEncoder().encode(JSON.stringify(data));
  const zip = typeof CompressionStream === 'function';
  const body = toBase64(zip ? await pipe(raw, new CompressionStream('deflate-raw')) : raw);
  const total = Math.max(1, Math.ceil(body.length / CHUNK));
  return Array.from({ length: total }, (_, i) =>
    [HEAD, id, zip ? 'z' : 'p', i + 1, total, body.slice(i * CHUNK, (i + 1) * CHUNK)].join('|'));
}

/** Gom các mã đã quét, theo thứ tự bất kỳ. add() trả về null nếu không phải mã của app. */
export function collector() {
  let id = null;
  let parts = [];
  let total = 0;
  let mode = 'z';
  return {
    add(text) {
      const [head, pid, kind, index, count, body] = String(text).split('|');
      if (head !== HEAD || !body) return null;
      if (pid !== id) { id = pid; parts = []; total = Number(count); mode = kind; }
      parts[Number(index) - 1] = body;
      const got = parts.filter(Boolean).length;
      return { got, total, done: got === total };
    },
    async read() {
      const bytes = fromBase64(parts.join(''));
      const raw = mode === 'z' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : bytes;
      return JSON.parse(new TextDecoder().decode(raw));
    },
  };
}
