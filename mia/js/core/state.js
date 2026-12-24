import { BASE_LEVELS, wordId } from './levels.js';
import { randomId } from './util.js';
import { catalogue } from './gifts.js';
import { noteAnswer, noteWin } from './pet.js';

export const KEY = 'mia-adventure-v1';
export const BACKUP_KEY = 'mia-adventure-v1-backups';
const MAX_BACKUPS = 6;
const DAY = 86400000;
const INTERVALS = [0, 1, 2, 4, 8, 16, 32];

export const defaultState = () => ({
  v: 1, base: BASE_LEVELS, worldsV: 2, cloudV: 2, updatedAt: 0, xp: 0,
  levels: {}, words: {}, cambridge: {}, custom: [], gifts: [], hiddenGifts: [], requests: [], pin: '', bonusStars: 0, winCount: 0, fastStars: 0, games: {}, last: 1,
});

/** Các phần mẹ có thể cho bé làm lại mà không ảnh hưởng phần khác. */
export const RESET_PARTS = [
  { id: 'learn', icon: '📚', name: 'Học từ vựng', note: 'Bé học lại các cấp từ cấp 1 (sao của bài học tính lại theo bài đã qua).' },
  { id: 'worlds', icon: '🌍', name: '10 thế giới trò chơi', note: 'Mở lại tất cả thế giới, đếm lại số vòng thắng. Sao đã có vẫn giữ.' },
  { id: 'games', icon: '🎮', name: 'Các trò chơi 3D', note: 'Cho bé chơi lại các trò (bóng bay, ghép chữ...). Sao đã có vẫn giữ.' },
  { id: 'petplay', icon: '🎣', name: 'Lượt chơi của mèo hôm nay', note: 'Trả lại lượt câu cá, tiệc trà, bóng len, hỏi bài và trứng miễn phí của hôm nay.' },
  { id: 'style', icon: '👗', name: 'Ngôi sao thời trang', note: 'Làm lại từ đầu: xoá sao thời trang, tạp chí và khoá lại các món đồ.' },
  { id: 'pet', icon: '🐱', name: 'Bé mèo Mimi', note: 'Mèo về như mới nhận nuôi: mất cá, đồ, phòng và bạn thú.' },
];

/** Làm lại một phần. Trả về false nếu không có phần đó. */
export function resetPart(state, id) {
  if (id === 'learn') { state.levels = {}; state.words = {}; state.cambridge = {}; state.fastStars = 0; state.last = 1; }
  else if (id === 'worlds') { state.worlds = {}; state.worldWins = 0; state.worldsV = 2; }
  else if (id === 'games') { state.games = {}; state.winCount = 0; }
  else if (id === 'petplay') { if (state.daily) Object.assign(state.daily, { yarn: 0, asked: 0, fishing: 0, party: 0, hunt: 0, cooked: 0, styled: 0, egg: false }); }
  else if (id === 'style') { if (state.pet) { state.pet.styleStars = 0; state.pet.covers = []; } if (state.daily) state.daily.styled = 0; }
  else if (id === 'pet') { delete state.pet; delete state.daily; }
  else return false;
  return true;
}

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

/** Khi số cấp dựng sẵn tăng, dời tiến độ các cấp của mẹ lên tương ứng. */
export function migrateBase(state, newBase = BASE_LEVELS) {
  const oldBase = state.base || newBase;
  if (newBase <= oldBase) return state;
  const levels = {};
  for (const [n, value] of Object.entries(state.levels)) {
    levels[Number(n) > oldBase ? Number(n) + newBase - oldBase : Number(n)] = value;
  }
  return { ...state, levels, base: newBase };
}

/** Bổ sung trường thiếu, giữ nguyên trường lạ để không mất dữ liệu. */
export function normalize(raw, newBase = BASE_LEVELS) {
  const d = defaultState();
  const s = { ...d, ...(isObj(raw) ? raw : {}) };
  for (const k of ['levels', 'words', 'cambridge', 'games']) if (!isObj(s[k])) s[k] = {};
  for (const k of ['custom', 'gifts', 'hiddenGifts', 'requests']) if (!Array.isArray(s[k])) s[k] = [];
  // Bản mới của 10 thế giới: làm lại từ đầu một lần (sao đã kiếm vẫn giữ).
  if (isObj(raw) && raw.worldsV !== 2) { s.worlds = {}; s.worldWins = 0; s.worldsV = 2; }
  // Mở lại Vương Quốc Mây một lần cho bé chơi lại (đếm lại số vòng thắng, sao đã có vẫn giữ).
  if (isObj(raw) && raw.cloudV !== 2) {
    if (s.worlds?.world8) s.worlds = { ...s.worlds, world8: { ...s.worlds.world8, wins: 0 } };
    s.cloudV = 2;
  }
  return migrateBase(s, newBase);
}

export const publicState = (state) => {
  const { pin, ...rest } = state;
  return rest;
};

export const exportJson = (state) => JSON.stringify({ app: 'mia', ...publicState(state) });

/** Đọc bản sao lưu, giữ PIN của máy này. Ném lỗi nếu không đúng định dạng. */
export function parseImport(json, currentPin = '') {
  const raw = typeof json === 'string' ? JSON.parse(json) : json;
  if (!isObj(raw) || !isObj(raw.levels) || !isObj(raw.words)) throw new Error('Đây không phải bản sao lưu của Mia Chocolate.');
  const { app, pin, ...data } = raw;
  return { ...normalize(data), pin: currentPin };
}

export const hasProgress = (s) =>
  s.xp > 0 || Object.keys(s.levels).length > 0 || Object.keys(s.words).length > 0 || s.custom.length > 0 || s.gifts.length > 0;

export function createStore(storage, now = () => Date.now(), key = KEY, backupKey = BACKUP_KEY) {
  const readBackups = () => {
    try { return JSON.parse(storage.getItem(backupKey)) || []; } catch { return []; }
  };
  const writeBackups = (list) => {
    while (list.length) {
      try { storage.setItem(backupKey, JSON.stringify(list)); return; } catch { list.pop(); }
    }
  };
  const addBackup = (data, reason) => {
    const list = readBackups();
    if (list[0]?.data === data) return;
    list.unshift({ at: now(), reason, data });
    writeBackups(list.slice(0, MAX_BACKUPS));
  };

  let state;
  const raw = storage.getItem(key);
  if (raw === null) state = defaultState();
  else {
    try {
      state = normalize(JSON.parse(raw));
      const last = readBackups().find((b) => b.reason === 'daily');
      if (hasProgress(state) && (!last || now() - last.at > DAY)) addBackup(raw, 'daily');
    } catch {
      addBackup(raw, 'corrupt');
      const good = readBackups().find((b) => { try { JSON.parse(b.data); return true; } catch { return false; } });
      state = good ? normalize(JSON.parse(good.data)) : defaultState();
    }
  }

  const listeners = [];
  const store = {
    get state() { return state; },
    onChange(fn) { listeners.push(fn); },
    save(touch = true) {
      if (touch) state.updatedAt = now();
      storage.setItem(key, JSON.stringify(state));
      if (touch) listeners.forEach((fn) => fn(state));
    },
    update(fn) { fn(state); store.save(); },
    /** Thay toàn bộ tiến độ (nhập, khôi phục, đồng bộ); luôn sao lưu bản cũ trước. */
    replace(next, reason, { touch = true } = {}) {
      if (hasProgress(state)) addBackup(JSON.stringify(state), reason);
      state = normalize({ ...next, pin: state.pin });
      store.save(touch);
    },
    backups: readBackups,
    restore(index) {
      const b = readBackups()[index];
      if (b) store.replace(JSON.parse(b.data), 'before-restore');
    },
  };
  return store;
}

export function recordAnswer(state, id, ok, now = Date.now()) {
  const w = state.words[id] || { n: 0, w: 0, box: 0, due: now };
  w.n += 1;
  if (ok) {
    w.box = Math.min(w.box + 1, INTERVALS.length - 1);
    state.xp += 10;
  } else {
    w.w += 1;
    w.box = 0;
    state.xp += 1;
  }
  noteAnswer(state, ok, now);
  w.due = now + INTERVALS[w.box] * DAY;
  state.words[id] = w;
}

export function markSeen(state, id, now = Date.now()) {
  if (!state.words[id]) state.words[id] = { n: 0, w: 0, box: 0, due: now };
}

/** Từ đã học, xếp từ đến hạn và hay sai lên trước. */
export function reviewOrder(state, words, now = Date.now()) {
  const score = (w) => {
    const s = state.words[w.id];
    return (s.due <= now ? 1000 : 0) + (s.w / (s.n + 1)) * 500 + s.w * 10 - s.box;
  };
  return words.filter((w) => state.words[w.id]).sort((a, b) => score(b) - score(a));
}

export function finishLevel(state, n, score, pass) {
  const lv = state.levels[n] || {};
  lv.best = Math.max(lv.best || 0, score);
  if (score >= pass) lv.passed = true;
  state.levels[n] = lv;
}

export const passedCount = (state) => Object.values(state.levels).filter((l) => l.passed).length;

export function isUnlocked(state, n) {
  if (n === 1 || n === BASE_LEVELS + 1) return true;
  return !!(state.levels[n]?.passed || state.levels[n - 1]?.passed);
}

export const FAST_PER_STAR = 50;

export const fastToNextStar = (state) => FAST_PER_STAR - ((state.fastStars || 0) % FAST_PER_STAR);

export const starsEarned = (state) =>
  Math.floor(passedCount(state) / 5) + (state.bonusStars || 0) + Math.floor((state.fastStars || 0) / FAST_PER_STAR);

export const WINS_PER_STAR = 5;

export const WORLD_MAX_WINS = 5; // thắng đủ 5 vòng thì thế giới đó khóa lại
export const WORLD_WINS_PER_STAR = 3;

/** Còn bao nhiêu lần thắng (ở bất kỳ thế giới nào) nữa thì được 1 sao. */
export const worldWinsToStar = (state) => WORLD_WINS_PER_STAR - ((state.worldWins || 0) % WORLD_WINS_PER_STAR);

export const worldRecord = (state, key) => ({ plays: 0, wins: 0, ...state.worlds?.[key] });

export const worldLocked = (state, key) => worldRecord(state, key).wins >= WORLD_MAX_WINS;

/** Tính một lượt chơi thế giới (không giới hạn lượt). Trả về false nếu thế giới đã khóa vì thắng đủ 5 vòng. */
export function playWorldOnce(state, key) {
  const r = worldRecord(state, key);
  if (r.wins >= WORLD_MAX_WINS) return false;
  state.worlds = { ...state.worlds, [key]: { ...r, plays: r.plays + 1 } };
  return true;
}

/** Thắng một thế giới: cứ 2 lần qua được 1 Sao Vàng. Trả về true khi vừa được sao. */
export function winWorld(state, key) {
  const r = worldRecord(state, key);
  const wins = r.wins + 1;
  // Số lần thắng cộng dồn ở mọi thế giới: cứ đủ 3 lần là được 1 sao.
  const total = (state.worldWins || 0) + 1;
  state.worldWins = total;
  state.worlds = { ...state.worlds, [key]: { ...r, wins } };
  state.games = { ...state.games, [key]: (state.games?.[key] || 0) + 1 };
  noteWin(state);
  if (total % WORLD_WINS_PER_STAR) return false;
  state.bonusStars = (state.bonusStars || 0) + 1;
  return true;
}

/** Thắng đủ 5 vòng (trò nào cũng tính) được 1 Sao Vàng. Trả về true khi vừa được sao. */
export function winGame(state, key) {
  state.games = { ...state.games, [key]: (state.games?.[key] || 0) + 1 };
  state.winCount = (state.winCount || 0) + 1;
  noteWin(state);
  if (state.winCount < WINS_PER_STAR) return false;
  state.winCount = 0;
  state.bonusStars = (state.bonusStars || 0) + 1;
  return true;
}

/** Sao nhanh khi trả lời đúng trong vài giây; đủ 50 cái thành 1 Sao Vàng. */
export function addFast(state) {
  state.fastStars = (state.fastStars || 0) + 1;
}

export const starsAvailable = (state) =>
  starsEarned(state) - state.requests.filter((r) => r.status !== 'rejected').reduce((sum, r) => sum + r.cost, 0);

export function requestGift(state, giftId, now = Date.now()) {
  const gift = catalogue(state).find((g) => g.id === giftId);
  if (!gift || starsAvailable(state) < gift.cost) return false;
  state.requests.unshift({ id: randomId(), giftId, name: gift.name, cost: gift.cost, status: 'pending', date: now });
  return true;
}

export function decideRequest(state, requestId, approve) {
  const r = state.requests.find((x) => x.id === requestId);
  if (r && r.status === 'pending') r.status = approve ? 'approved' : 'rejected';
}

/** Mỗi dòng: tiếng Anh | nghĩa | loại từ | IPA | gợi âm | mẹo | câu ví dụ | bản dịch | emoji */
export function parseCustomLines(text, existingIds) {
  const added = [];
  const errors = [];
  const seen = new Set(existingIds);
  for (const line of String(text).split('\n')) {
    if (!line.trim()) continue;
    const [en, vi, pos = '', ipa = '', hint = '', tip = '', ex = '', exVi = '', emoji = ''] = line.split('|').map((x) => x.trim());
    if (!en || !vi) errors.push(`Thiếu từ hoặc nghĩa: ${line.trim()}`);
    else if (seen.has(wordId(en))) errors.push(`Đã có từ "${en}"`);
    else if (ex && !ex.toLowerCase().includes(en.toLowerCase())) errors.push(`Câu ví dụ của "${en}" không chứa từ đó`);
    else {
      seen.add(wordId(en));
      added.push({ en, vi, pos, ipa, hint, tip, ex: ex || `I can say "${en}".`, exVi: exVi || (ex ? '' : `Con nói được từ "${en}".`), emoji: emoji || '📝' });
    }
  }
  return { added, errors };
}
