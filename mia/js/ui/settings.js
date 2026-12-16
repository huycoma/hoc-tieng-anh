// Cài đặt: chọn bé đang học, giọng đọc, tốc độ, tiếng báo, sao lưu, làm lại từ đầu.
import { h, toast, speak, prefs, savePrefs, englishVoices, RATE } from './dom.js';
import * as S from '../core/state.js';
import * as P from '../core/profiles.js';
import { encodeText, decodeText } from '../core/codec.js';

const card = (...children) => h('section', { class: 'card settings' }, ...children);
const btn = (label, fn, cls = 'soft') => h('button', { class: `btn ${cls}`, type: 'button', onclick: fn }, label);

/** Việc xóa dữ liệu cần PIN của mẹ nếu mẹ đã đặt PIN, để bé không bấm nhầm. */
function allowed(ctx, question) {
  if (!confirm(question)) return false;
  let pin = ctx.store.state.pin;
  if (P.ACTIVE.id !== 'mia') {
    try { pin = JSON.parse(localStorage.getItem(S.KEY))?.pin || pin; } catch { /* giữ PIN hiện tại */ }
  }
  if (!pin) return true;
  const typed = prompt('Nhập PIN 4 số của mẹ');
  if (typed === null) return false;
  if (typed !== pin) { toast('Sai PIN'); return false; }
  return true;
}

export function settingsView(ctx) {
  const redraw = () => settingsView(ctx);
  const { list } = P.readProfiles();

  const newName = h('input', { placeholder: 'Tên bé mới', 'aria-label': 'Tên bé mới', maxlength: '30' });
  const kids = card(
    h('h3', {}, 'Ai đang học?'),
    h('p', { class: 'muted' }, 'Mỗi bé có bài học, sao và quà riêng. Bấm tên bé để đổi.'),
    h('div', { class: 'kids' }, list.map((p) => btn(`${p.id === P.ACTIVE.id ? '✅' : '🧒'} ${p.name}`, () => {
      if (p.id === P.ACTIVE.id) return;
      P.selectProfile(p.id);
      location.reload();
    }, p.id === P.ACTIVE.id ? 'primary' : 'soft'))),
    h('form', { class: 'row', onsubmit: (e) => {
      e.preventDefault();
      const name = newName.value.trim();
      if (!name) return toast('Nhập tên bé trước');
      if (list.some((p) => p.name.toLowerCase() === name.toLowerCase())) return toast('Đã có bé tên này');
      P.addProfile(name);
      location.reload();
    } }, newName, h('button', { class: 'btn primary', type: 'submit' }, '➕ Thêm bé')));

  const name = h('input', { value: P.KID, 'aria-label': 'Tên của bé', maxlength: '30' });
  const voices = englishVoices();
  const select = h('select', { 'aria-label': 'Giọng đọc mẫu', onchange: (e) => savePrefs({ voice: e.target.value }) },
    h('option', { value: '' }, 'Tự chọn giọng tốt nhất'),
    voices.map((v) => h('option', { value: v.name, selected: v.name === prefs().voice }, `${v.name} (${v.lang})`)));
  if (!voices.length && 'speechSynthesis' in window) {
    speechSynthesis.addEventListener?.('voiceschanged', () => { if (select.isConnected && englishVoices().length) redraw(); }, { once: true });
  }
  const speeds = [['slow', 'Chậm'], ['normal', 'Vừa'], ['natural', 'Tự nhiên']];
  const look = card(
    h('h3', {}, 'Tên của bé'),
    h('div', { class: 'row' }, name, btn('Lưu tên', () => {
      const v = name.value.trim();
      if (!v) return toast('Nhập tên bé');
      P.renameProfile(P.ACTIVE.id, v);
      location.reload();
    }, 'primary')),
    h('h3', {}, 'Giọng đọc mẫu'),
    select,
    btn('🔊 Nghe thử', () => speak('Hello! Let us learn English together.', RATE)),
    h('p', { class: 'muted' }, 'Muốn giọng hay hơn trên iPhone: vào Cài đặt > Trợ năng > Nội dung được đọc > Giọng nói > Tiếng Anh, tải giọng có chữ Nâng cao hoặc Cao cấp, rồi mở lại trang này.'),
    h('h3', {}, 'Tốc độ đọc'),
    h('div', { class: 'row' }, speeds.map(([k, label]) => btn(label, () => {
      savePrefs({ speed: k });
      redraw();
      speak('Hello! How are you today?');
    }, prefs().speed === k ? 'primary' : 'soft'))),
    h('h3', {}, 'Tiếng báo đúng, sai'),
    btn(prefs().sound ? '🔔 Đang bật' : '🔕 Đang tắt', () => { savePrefs({ sound: !prefs().sound }); redraw(); }, prefs().sound ? 'primary' : 'soft'));

  const code = h('textarea', { rows: '4', 'aria-label': 'Mã sao lưu', placeholder: 'Mã sao lưu' });
  const backup = card(
    h('h3', {}, 'Nhắc bé học mỗi ngày'),
    h('p', {}, 'Trên iPhone: mở trang này bằng Safari, bấm nút Chia sẻ rồi chọn Thêm vào MH chính. Sau đó vào app Lời nhắc, đặt nhắc lặp lại hằng ngày vào giờ bé rảnh.'),
    h('h3', {}, `Sao lưu tiến độ của ${P.KID}`),
    h('p', { class: 'muted' }, 'Tiến độ chỉ nằm trên máy này. Chép mã dưới đây để chuyển sang máy khác.'),
    code,
    h('div', { class: 'row' },
      btn('Lấy mã', async () => {
        code.value = await encodeText(S.exportJson(ctx.store.state));
        try { await navigator.clipboard.writeText(code.value); toast('Đã chép mã'); } catch { code.select(); }
      }, 'primary'),
      btn('Khôi phục từ mã', async () => {
        try {
          const next = S.parseImport(await decodeText(code.value.trim()), ctx.store.state.pin);
          if (!confirm(`Thay tiến độ của ${P.KID} bằng bản trong mã này?`)) return;
          ctx.store.replace(next, 'before-import');
          ctx.rebuild();
          toast('Đã khôi phục');
        } catch { toast('Mã không đọc được'); }
      })));

  const reset = card(
    h('h3', {}, 'Bắt đầu lại từ đầu'),
    h('p', { class: 'muted' }, 'Xóa bài đã học, điểm, sao và quà. Tên các bé vẫn giữ nguyên.'),
    h('div', { class: 'kids' },
      btn(`🔄 Học lại từ đầu cho ${P.KID}`, () => {
        if (!allowed(ctx, `Xóa toàn bộ tiến độ của ${P.KID} và học lại từ cấp 1?`)) return;
        ctx.store.replace(S.defaultState(), 'before-reset');
        location.reload();
      }),
      btn('🧹 Reset tất cả các bé', () => {
        if (!allowed(ctx, `Xóa tiến độ của TẤT CẢ các bé (${list.map((p) => p.name).join(', ')}) để bắt đầu lại từ cấp 1?`)) return;
        for (const p of list) {
          const { key, backupKey } = P.keysFor(p.id);
          const store = p.id === P.ACTIVE.id ? ctx.store : S.createStore(localStorage, undefined, key, backupKey);
          store.replace(S.defaultState(), 'before-reset');
        }
        location.reload();
      }),
      P.ACTIVE.id !== 'mia' ? btn(`🗑️ Xóa hẳn bé ${P.KID}`, () => {
        if (!allowed(ctx, `Xóa bé ${P.KID} cùng toàn bộ tiến độ của bé? Việc này không lấy lại được.`)) return;
        P.removeProfile(P.ACTIVE.id);
        location.reload();
      }) : null));

  ctx.root.replaceChildren(h('h2', {}, 'Cài đặt'), kids, look, backup, reset);
}
