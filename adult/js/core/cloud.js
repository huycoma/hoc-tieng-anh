// Đồng bộ phần Người lớn giữa các máy qua Firestore REST. Cùng "mã gia đình" với phần Mia; bản sửa sau cùng thắng.
export const FAMILY_KEY = 'family-code';
export const LINK_KEY = 'adult-sync'; // nhớ mã đã đồng bộ lần đầu trên máy này
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const cleanCode = (text) => String(text).toUpperCase().replace(/[^A-Z0-9]/g, '');
export const validCode = (code) => /^(?:[A-HJ-NP-Z2-9]{12}){1,2}$/.test(code);
export const prettyCode = (code) => (code.match(/.{1,4}/g) || []).join('-');
export const randomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => ALPHABET[b % 32]).join('');

export const docUrl = ({ projectId, apiKey, code }) =>
  `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/miaSync/${code}_adult?key=${encodeURIComponent(apiKey)}`;

export const hasProgress = (s) =>
  s.xp > 0 || s.done.length > 0 || Object.keys(s.reads || {}).length > 0 || (s.gifts || []).length > 0;

async function pull(cfg, fetcher) {
  const res = await fetcher(docUrl(cfg), { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Máy chủ trả lỗi ${res.status}`);
  const { fields } = await res.json();
  return { updatedAt: Number(fields.updatedAt.integerValue), data: fields.data.stringValue };
}

async function push(cfg, state, fetcher) {
  const { voice, ...shared } = state; // giọng đọc là riêng của từng máy
  const body = {
    fields: {
      updatedAt: { integerValue: String(state.updatedAt) },
      data: { stringValue: JSON.stringify(shared) },
    },
  };
  const res = await fetcher(docUrl(cfg), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`Máy chủ trả lỗi ${res.status}`);
}

/** joining = máy này vừa nhập mã: ưu tiên bản đang có trên mạng. */
export function decide(local, remote, joining = false) {
  if (!remote) return hasProgress(local) ? 'push' : 'none';
  if (joining || remote.updatedAt > (local.updatedAt || 0)) return 'pull';
  return (local.updatedAt || 0) > remote.updatedAt ? 'push' : 'none';
}

/** Trả về { action: 'push' | 'pull' | 'none' | 'later', data? }. data là chuỗi JSON tải về. */
export async function syncAdult(state, cfg, { joining = false, canApply = () => true, fetcher = fetch, now = Date.now } = {}) {
  const remote = await pull(cfg, fetcher);
  const action = decide(state, remote, joining);
  if (action === 'push') {
    state.updatedAt ||= now();
    await push(cfg, state, fetcher);
  }
  if (action !== 'pull') return { action };
  return canApply() ? { action, data: remote.data } : { action: 'later' };
}
