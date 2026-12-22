// Đồng bộ qua Firestore REST. Mỗi mã ghép nối là một tài liệu; bản sửa sau cùng thắng.
import { publicState, parseImport, hasProgress } from './state.js';

export const SYNC_KEY = 'mia-sync';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => ALPHABET[b % 32]).join('');
}

export const validCode = (c) => /^(?:[A-HJ-NP-Z2-9]{12}){1,2}$/.test(c);
export const FAMILY_KEY = 'family-code'; // mã gia đình, dùng chung với phần Người lớn

export const docUrl = ({ projectId, apiKey, code }) =>
  `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/miaSync/${code}?key=${encodeURIComponent(apiKey)}`;

export async function pull(cfg, fetcher = fetch) {
  const res = await fetcher(docUrl(cfg), { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Máy chủ trả lỗi ${res.status}`);
  const { fields } = await res.json();
  return { updatedAt: Number(fields.updatedAt.integerValue), data: fields.data.stringValue };
}

export async function push(cfg, state, fetcher = fetch) {
  const body = {
    fields: {
      updatedAt: { integerValue: String(state.updatedAt) },
      data: { stringValue: JSON.stringify(publicState(state)) },
    },
  };
  const res = await fetcher(docUrl(cfg), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`Máy chủ trả lỗi ${res.status}`);
}

/** joining = vừa nhập mã của máy khác: ưu tiên bản trên mạng. */
export function decide(local, remote, joining = false) {
  if (!remote) return hasProgress(local) ? 'push' : 'none';
  if (joining || remote.updatedAt > local.updatedAt) return 'pull';
  return local.updatedAt > remote.updatedAt ? 'push' : 'none';
}

export async function syncOnce(store, cfg, { joining = false, canApply = () => true, fetcher = fetch } = {}) {
  const remote = await pull(cfg, fetcher);
  const action = decide(store.state, remote, joining);
  if (action === 'push') await push(cfg, store.state, fetcher);
  if (action === 'pull') {
    if (!canApply()) return 'later';
    store.replace(parseImport(remote.data, store.state.pin), 'before-sync', { touch: false });
  }
  return action;
}
