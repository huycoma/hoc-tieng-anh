// Góc của mẹ: từ mới, quà, PIN, sao lưu, đồng bộ.
import { h, toast } from './dom.js';
import * as S from '../core/state.js';
import { encodeText, decodeText } from '../core/codec.js';
import { randomCode, validCode } from '../core/sync.js';
import { wordId, PER_LEVEL, MIN_CUSTOM } from '../core/levels.js';
import { randomId } from '../core/util.js';
import { catalogue, removeGift, TIERS } from '../core/gifts.js';

let unlocked = false;
export const lockParent = () => { unlocked = false; };

const pinInput = (label) => h('input', { type: 'password', inputmode: 'numeric', maxlength: '4', pattern: '\\d{4}', placeholder: label, 'aria-label': label, autocomplete: 'off' });

const card = (title, ...children) => h('section', { class: 'card' }, h('h3', {}, title), ...children);

function gate(ctx) {
  const first = !ctx.store.state.pin;
  const a = pinInput(first ? 'Đặt PIN 4 số' : 'PIN 4 số');
  const b = first ? pinInput('Nhập lại PIN') : null;
  const form = h('form', { onsubmit: (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(a.value)) return toast('PIN gồm đúng 4 chữ số');
    if (first && a.value !== b.value) return toast('Hai lần nhập chưa giống nhau');
    if (first) { ctx.store.state.pin = a.value; ctx.store.save(false); } else if (a.value !== ctx.store.state.pin) { a.value = ''; return toast('Sai PIN'); }
    unlocked = true;
    parentView(ctx);
  } }, a, b, h('button', { class: 'btn primary', type: 'submit' }, 'Vào'));
  ctx.root.replaceChildren(h('section', { class: 'card center' }, h('h2', {}, 'Góc của mẹ'), form));
}

const act = (label, fn, cls = '') => h('button', { class: `btn ${cls}`, type: 'button', onclick: fn }, label);

async function copy(text, field) {
  field.value = text;
  field.hidden = false;
  try { await navigator.clipboard.writeText(text); toast('Đã sao chép'); } catch { field.select(); toast('Giữ vào ô chữ để sao chép'); }
}

const appUrl = () => location.origin + location.pathname;

export function parentView(ctx) {
  if (!unlocked) return gate(ctx);
  const { store } = ctx;
  const { state } = store;
  const redraw = () => parentView(ctx);
  const change = (fn) => { store.update(fn); ctx.rebuild(); redraw(); };

  const pending = state.requests.filter((r) => r.status === 'pending');
  const giftName = h('input', { placeholder: 'Tên quà', 'aria-label': 'Tên quà' });
  const giftCost = h('select', { 'aria-label': 'Số sao' }, Object.entries(TIERS).map(([cost, name]) => h('option', { value: cost }, `${name}: ${cost} sao`)));
  const gifts = card('Quà và duyệt quà',
    pending.length ? pending.map((r) => h('div', { class: 'word-row' }, h('span', {}, `${r.name} (${r.cost} sao)`),
      h('span', {}, act('Duyệt', () => change((s) => S.decideRequest(s, r.id, true)), 'primary'), act('Từ chối', () => change((s) => S.decideRequest(s, r.id, false)))))) : h('p', { class: 'muted' }, 'Chưa có yêu cầu mới.'),
    h('p', { class: 'muted' }, `Bé đang có ${S.starsAvailable(state)} Sao Vàng.`),
    h('details', {}, h('summary', {}, 'Xem và xóa món trong tủ quà'),
      catalogue(state).sort((a, b) => a.cost - b.cost).map((g) => h('div', { class: 'word-row' }, h('span', {}, `${g.icon} ${g.name}: ${g.cost} sao`), act('Xóa', () => change((s) => removeGift(s, g.id)))))),
    h('div', { class: 'row' }, giftName, giftCost, act('Thêm quà', () => {
      const cost = Number(giftCost.value);
      if (!giftName.value.trim()) return toast('Nhập tên quà');
      change((s) => s.gifts.push({ id: randomId(), name: giftName.value.trim(), cost }));
    }, 'primary')));

  const area = h('textarea', { rows: '6', 'aria-label': 'Từ mới', placeholder: 'Mỗi dòng một từ:\ndragon | con rồng\nhoặc đủ 9 mục:\nenglish | nghĩa | loại từ | IPA | gợi âm | mẹo | câu ví dụ | bản dịch | emoji' });
  const words = card(`Thêm từ vựng (đã thêm ${state.custom.length} từ)`,
    h('p', { class: 'muted' }, `Cứ ${PER_LEVEL} từ thành một cấp mới sau cấp 100. Cấp cuối cần ít nhất ${MIN_CUSTOM} từ.`),
    area,
    act('Thêm vào', () => {
      const { added, errors } = S.parseCustomLines(area.value, ctx.words.map((w) => w.id).concat(state.custom.map((w) => wordId(w.en))));
      if (added.length) change((s) => s.custom.push(...added));
      if (errors.length) alert(errors.join('\n'));
      if (added.length) toast(`Đã thêm ${added.length} từ`);
    }, 'primary'),
    state.custom.length ? h('details', {}, h('summary', {}, 'Xem và xóa từ đã thêm'),
      state.custom.map((w, i) => h('div', { class: 'word-row' }, h('span', {}, `${w.en} : ${w.vi}`),
        act('Xóa', () => { if (confirm(`Xóa từ "${w.en}"?`)) change((s) => s.custom.splice(i, 1)); })))) : '');

  const newPin = pinInput('PIN mới');
  const pin = card('Đổi PIN', h('div', { class: 'row' }, newPin, act('Đổi', () => {
    if (!/^\d{4}$/.test(newPin.value)) return toast('PIN gồm đúng 4 chữ số');
    store.state.pin = newPin.value; store.save(false); newPin.value = ''; toast('Đã đổi PIN');
  })));

  const out = h('textarea', { rows: '3', readonly: true, hidden: true, 'aria-label': 'Nội dung sao chép' });
  const input = h('textarea', { rows: '3', placeholder: 'Dán liên kết hoặc JSON vào đây', 'aria-label': 'Dán bản sao lưu' });
  const backup = card('Sao lưu và chuyển máy',
    h('div', { class: 'row' },
      act('Sao chép liên kết', async () => copy(`${appUrl()}#import=${await encodeText(S.exportJson(store.state))}`, out)),
      act('Sao chép JSON', () => copy(S.exportJson(store.state), out)),
      act('Tải tệp JSON', () => {
        const a = h('a', { href: URL.createObjectURL(new Blob([S.exportJson(store.state)], { type: 'application/json' })), download: 'mia-chocolate-sao-luu.json' });
        a.click(); URL.revokeObjectURL(a.href);
      })),
    out, input,
    act('Nhập tiến độ', async () => {
      try {
        let text = input.value.trim();
        if (text.includes('#import=')) text = await decodeText(text.split('#import=')[1]);
        const next = S.parseImport(text, store.state.pin);
        if (!confirm('Thay tiến độ trên máy này bằng bản vừa dán? Bản hiện tại được giữ trong dự phòng.')) return;
        store.replace(next, 'before-import'); ctx.rebuild(); toast('Đã nhập'); redraw();
      } catch (e) { toast(e.message || 'Không đọc được'); }
    }),
    h('h4', {}, 'Bản dự phòng trên máy này'),
    store.backups().length ? store.backups().map((b, i) => h('div', { class: 'word-row' },
      h('span', {}, `${new Date(b.at).toLocaleString('vi-VN')} (${REASONS[b.reason] || b.reason})`),
      b.reason === 'corrupt' ? '' : act('Khôi phục', () => { if (confirm('Khôi phục bản này?')) { store.restore(i); ctx.rebuild(); redraw(); } }))) : h('p', { class: 'muted' }, 'Chưa có.'));

  const redo = card('Cho bé làm lại từng phần',
    h('p', { class: 'muted' }, 'Muốn bé chơi lại hay học lại phần nào thì bấm "Làm lại" ở phần đó. Các phần khác không bị mất. Máy tự giữ một bản dự phòng ở mục Sao lưu bên dưới.'),
    S.RESET_PARTS.map((part) => h('div', { class: 'word-row' },
      h('span', {}, h('b', {}, `${part.icon} ${part.name}`), h('br'), h('small', { class: 'muted' }, part.note)),
      act('Làm lại', () => {
        if (!confirm(`Cho bé làm lại "${part.name}"?\n${part.note}`)) return;
        const next = JSON.parse(JSON.stringify(store.state));
        S.resetPart(next, part.id);
        store.replace(next, 'before-reset');
        ctx.rebuild();
        redraw();
        toast(`Đã cho bé làm lại: ${part.name}`);
      }))));

  ctx.root.replaceChildren(h('h2', {}, 'Góc của mẹ'), gifts, redo, words, syncCard(ctx, redraw), backup, pin);
}

const REASONS = { daily: 'hằng ngày', 'before-import': 'trước khi nhập', 'before-reset': 'trước khi làm lại', 'before-sync': 'trước khi đồng bộ', 'before-restore': 'trước khi khôi phục', corrupt: 'bản lỗi' };

function syncCard(ctx, redraw) {
  const cfg = ctx.sync.config();
  // Chưa gắn kho lưu thì đồng bộ bằng mã QR.
  if (!cfg.projectId || !cfg.apiKey) {
    return card('🔄 Đồng bộ điện thoại và máy tính',
      h('p', { class: 'muted' }, 'Máy vừa học tạo mã QR, máy kia quét.'),
      act('Mở đồng bộ QR', () => { location.href = '../sync/index.html'; }, 'primary'));
  }
  const project = h('input', { placeholder: 'Project ID', value: cfg.projectId || '', 'aria-label': 'Project ID' });
  const key = h('input', { placeholder: 'Web API Key', value: cfg.apiKey || '', 'aria-label': 'Web API Key' });
  const code = h('input', { placeholder: 'XXXX-XXXX-XXXX', 'aria-label': 'Mã gia đình', autocapitalize: 'characters' });
  const pretty = (c) => (c.match(/.{1,4}/g) || []).join('-');
  const out = h('textarea', { rows: '2', readonly: true, hidden: true, 'aria-label': 'Liên kết ghép nối' });

  const enable = async (pairCode, joining) => {
    const next = { projectId: project.value.trim(), apiKey: key.value.trim(), code: pairCode };
    if (!next.projectId || !next.apiKey) return toast('Cần Project ID và API Key (xem README)');
    if (!validCode(pairCode)) return toast('Mã ghép nối chưa đúng');
    ctx.sync.save({ ...next, joining });
    await ctx.sync.run();
    redraw();
  };

  if (cfg.code) {
    return card('📱💻 Dùng chung điện thoại và máy tính',
      h('p', {}, 'Mã gia đình: ', h('code', {}, pretty(cfg.code))),
      h('p', { class: 'muted' }, ctx.sync.status()),
      h('div', { class: 'row' },
        act('Đồng bộ ngay', async () => { await ctx.sync.run(); redraw(); }, 'primary'),
        act('Sao chép liên kết ghép nối', async () => copy(`${appUrl()}#pair=${await encodeText(JSON.stringify({ p: cfg.projectId, k: cfg.apiKey, c: cfg.code }))}`, out)),
        act('Tắt đồng bộ', () => { ctx.sync.save(null); redraw(); })),
      out, h('p', { class: 'muted' }, 'Ai có mã hoặc liên kết này sẽ xem và sửa được tiến độ. Chỉ gửi cho máy của nhà mình. PIN không được đồng bộ.'));
  }
  // Đã gắn sẵn kho lưu trong config.js thì không phải gõ gì ngoài mã.
  const built = cfg.projectId && cfg.apiKey;
  return card('📱💻 Dùng chung điện thoại và máy tính',
    built ? '' : project, built ? '' : key,
    act('Tạo mã trên máy này', () => enable(randomCode(), false), 'primary'),
    h('p', { class: 'muted' }, 'Hoặc nhập mã đã tạo ở máy kia. Tiến độ máy kia sẽ được dùng cho máy này.'),
    code, act('Nhập mã', () => enable(code.value.replace(/[\s-]/g, '').toUpperCase(), true)));
}
