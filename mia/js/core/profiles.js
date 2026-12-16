// Danh sách các bé cùng học trên một máy. Mỗi bé có tiến độ lưu riêng.
import { KEY, BACKUP_KEY } from './state.js';

export const PROFILES_KEY = 'mia-profiles';
const FIRST = { id: 'mia', name: 'Mia' };

export function readProfiles(storage = localStorage) {
  let raw = null;
  try { raw = JSON.parse(storage.getItem(PROFILES_KEY)); } catch { /* dùng mặc định */ }
  const list = Array.isArray(raw?.list) ? raw.list.filter((p) => p && p.id && p.name) : [];
  if (!list.some((p) => p.id === FIRST.id)) list.unshift({ ...FIRST });
  const active = list.some((p) => p.id === raw?.active) ? raw.active : FIRST.id;
  return { list, active };
}

const write = (data, storage) => storage.setItem(PROFILES_KEY, JSON.stringify(data));

// Bé Mia giữ nguyên khóa cũ để không mất tiến độ đã có.
export const keysFor = (id) => (id === FIRST.id
  ? { key: KEY, backupKey: BACKUP_KEY }
  : { key: `${KEY}:${id}`, backupKey: `${BACKUP_KEY}:${id}` });

export function addProfile(name, storage = localStorage) {
  const data = readProfiles(storage);
  const id = `be${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  data.list.push({ id, name });
  write({ ...data, active: id }, storage);
  return id;
}

export function selectProfile(id, storage = localStorage) {
  write({ ...readProfiles(storage), active: id }, storage);
}

export function renameProfile(id, name, storage = localStorage) {
  const data = readProfiles(storage);
  data.list = data.list.map((p) => (p.id === id ? { ...p, name } : p));
  write(data, storage);
}

export function removeProfile(id, storage = localStorage) {
  if (id === FIRST.id) return;
  const data = readProfiles(storage);
  const { key, backupKey } = keysFor(id);
  storage.removeItem(key);
  storage.removeItem(backupKey);
  const list = data.list.filter((p) => p.id !== id);
  write({ list, active: data.active === id ? FIRST.id : data.active }, storage);
}

const start = typeof localStorage === 'undefined' ? { list: [FIRST], active: FIRST.id } : readProfiles();
/** Bé đang học. Đổi bé thì trang tải lại, nên giá trị này cố định trong một lần mở. */
export const ACTIVE = start.list.find((p) => p.id === start.active);
export const KID = ACTIVE.name;
