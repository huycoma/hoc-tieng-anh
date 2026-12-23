import { h, toast, stopSpeaking } from './dom.js';
import { mapView, levelView, reviewView, cambridgeView } from './views.js';
import { parentView, lockParent } from './parent.js';
import { arcadeView } from './arcade.js';
import { giftsView } from './gifts.js';
import { petView, catFigure } from './pet.js';
import * as Pet from '../core/pet.js';
import { createStore, parseImport } from '../core/state.js';
import { ACTIVE, keysFor } from '../core/profiles.js';
import { settingsView } from './settings.js';
import { buildLevels, wordId } from '../core/levels.js';
import { decodeText } from '../core/codec.js';
import { SYNC_KEY, FAMILY_KEY, syncOnce } from '../core/sync.js';
import { LEVEL_TITLES, CORE_WORDS } from '../data/index.js';
import { FIREBASE } from '../config.js';

const { key: KEY, backupKey } = keysFor(ACTIVE.id);
const store = createStore(localStorage, undefined, KEY, backupKey);
const root = document.getElementById('app');
const views = { map: mapView, level: levelView, review: reviewView, cambridge: cambridgeView, gifts: giftsView, pet: petView, parent: parentView, race: arcadeView, settings: settingsView };
const TABS = [['map', '🗺️', 'Bản đồ'], ['review', '🔁', 'Ôn tập'], ['race', '🎮', 'Game'], ['cambridge', '🎓', 'Cambridge'], ['gifts', '🎁', 'Quà'], ['parent', '👩', 'Góc của mẹ'], ['settings', '⚙️', 'Cài đặt']];

let busy = false;
let current = ['map'];

const ctx = {
  root, store, levels: [], words: [],
  rebuild() {
    const custom = store.state.custom.map((w) => ({ ...w, id: wordId(w.en) }));
    ctx.words = CORE_WORDS.concat(custom);
    ctx.levels = buildLevels(LEVEL_TITLES, CORE_WORDS, custom);
  },
  busy(v) { busy = v; if (!v) document.body.classList.remove('gaming'); refreshFab(); },
  go(name, arg) {
    busy = false;
    document.body.classList.remove('gaming');
    stopSpeaking();
    if (name !== 'parent') lockParent();
    current = [name, arg];
    refreshFab();
    for (const b of document.querySelectorAll('nav button')) b.classList.toggle('active', b.dataset.view === name || (name === 'level' && b.dataset.view === 'map'));
    window.scrollTo(0, 0);
    views[name](ctx, arg);
  },
};

// ---- Mèo con: nút nổi ở góc, hiện dấu ! khi mèo đói hoặc có cá chờ nhận ----
const fab = h('button', { type: 'button', class: 'pet-fab', 'aria-label': 'Mèo con', onclick: () => ctx.go('pet') });
function refreshFab() {
  const hide = busy || current[0] === 'pet' || current[0] === 'parent';
  fab.hidden = hide;
  if (hide) return;
  const { state } = store;
  const alert = Pet.mood(state).tone === 'hungry' || Pet.claimable(state) > 0;
  fab.replaceChildren(catFigure(state, 'mini'), alert ? h('i', { class: 'pet-dot' }, '!') : '');
}
document.body.append(fab);
document.addEventListener('mia-read', () => store.update((s) => Pet.noteRead(s)));

// ---- Đồng bộ ----
let syncStatus = 'Chưa đồng bộ lần nào.';
let timer;
let running = false;
const readSync = () => { try { return JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; } catch { return {}; } };

ctx.sync = {
  config: () => {
    const saved = readSync();
    return {
      ...saved,
      projectId: FIREBASE.projectId || saved.projectId || '',
      apiKey: FIREBASE.apiKey || saved.apiKey || '',
      code: localStorage.getItem(FAMILY_KEY) || '',
    };
  },
  status: () => syncStatus,
  save(cfg) {
    if (cfg) {
      localStorage.setItem(FAMILY_KEY, cfg.code);
      localStorage.setItem(SYNC_KEY, JSON.stringify(cfg));
    } else for (const key of [FAMILY_KEY, SYNC_KEY, 'adult-sync']) localStorage.removeItem(key);
  },
  async run() {
    const cfg = ctx.sync.config();
    // Đồng bộ giữa các máy chỉ áp dụng cho tiến độ của bé Mia.
    if (ACTIVE.id !== 'mia' || !cfg.code || !cfg.projectId || !cfg.apiKey || running) return;
    running = true;
    try {
      // Lần đầu máy này dùng mã (kể cả mã nhập bên Người lớn) thì ưu tiên bản đang có trên mạng.
      const action = await syncOnce(store, cfg, { joining: cfg.linked !== cfg.code, canApply: () => !busy });
      if (action === 'later') return;
      ctx.sync.save({ ...cfg, joining: false, linked: cfg.code });
      syncStatus = `Đã đồng bộ lúc ${new Date().toLocaleTimeString('vi-VN')}.`;
      if (action === 'pull') {
        ctx.rebuild();
        if (current[0] !== 'parent') ctx.go(...current);
        toast('Đã nhận tiến độ mới');
      }
    } catch (e) {
      syncStatus = `Chưa đồng bộ được: ${e.message}`;
    } finally {
      running = false;
    }
  },
};

const schedule = () => { clearTimeout(timer); timer = setTimeout(() => ctx.sync.run(), 3000); };
store.onChange(schedule);
document.addEventListener('visibilitychange', () => ctx.sync.run());
window.addEventListener('online', () => ctx.sync.run());
// Tab khác cùng máy đổi dữ liệu thì tải lại để không ghi đè.
window.addEventListener('storage', (e) => { if (e.key === KEY) location.reload(); });

// ---- Liên kết nhập / ghép nối ----
async function handleLink() {
  const m = location.hash.match(/^#(import|pair)=(.+)$/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const text = await decodeText(m[2]);
    if (m[1] === 'import') {
      const next = parseImport(text, store.state.pin);
      if (confirm('Nhập tiến độ từ liên kết này? Tiến độ hiện tại được giữ trong bản dự phòng.')) {
        store.replace(next, 'before-import');
        ctx.rebuild();
        toast('Đã nhập tiến độ');
      }
    } else {
      const { p, k, c } = JSON.parse(text);
      if (confirm('Ghép nối máy này để đồng bộ? Tiến độ của máy kia sẽ được dùng ở đây.')) {
        ctx.sync.save({ projectId: p, apiKey: k, code: c, joining: true });
      }
    }
  } catch {
    toast('Liên kết không đọc được');
  }
}

document.body.append(h('nav', {}, TABS.map(([view, icon, label]) =>
  h('button', { type: 'button', 'data-view': view, onclick: () => ctx.go(view) }, h('span', {}, icon), label))));

ctx.rebuild();
setInterval(refreshFab, 60000);
await handleLink();
ctx.go('map');
ctx.sync.run();
window.addEventListener('hashchange', async () => { await handleLink(); ctx.go('map'); ctx.sync.run(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.();
