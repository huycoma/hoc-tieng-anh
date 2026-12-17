// Tủ quà của Mia: chỉ nhận quà bằng vòng quay, không tự chọn món. Mẹ duyệt trong "Góc của mẹ".
import { h, prefs } from './dom.js';
import { openWheel, wheelButton } from './wheel.js';
import * as S from '../core/state.js';
import { catalogue, TIERS } from '../core/gifts.js';

const STATUS = { pending: '⏳ Chờ mẹ duyệt', approved: '✅ Mẹ đã duyệt', rejected: '↩️ Chưa được, sao đã trả lại' };

export function giftsView(ctx) {
  const { state } = ctx.store;
  const have = S.starsAvailable(state);
  const gifts = catalogue(state);
  const costs = [...new Set(gifts.map((x) => x.cost))].sort((a, b) => a - b);
  const spent = state.requests.filter((r) => r.status !== 'rejected').reduce((sum, r) => sum + r.cost, 0);

  const spin = (cost, items) => openWheel({
    title: `🎡 ${TIERS[cost] || 'Quà thêm'}`,
    cost,
    items,
    sound: prefs().sound !== false,
    note: 'Con đưa mẹ xem để mẹ duyệt nhé.',
    commit: (index) => {
      let ok = false;
      ctx.store.update((s) => { ok = S.requestGift(s, items[index].id); });
      return ok;
    },
    onClose: () => giftsView(ctx),
  });

  const box = (cost) => {
    const items = gifts.filter((x) => x.cost === cost);
    const open = have >= cost;
    return h('section', { class: `chest chest${TIERS[cost] ? cost : 5} ${open ? 'ready' : ''}` },
      h('h3', {}, `${open ? '🎉' : '🔒'} ${TIERS[cost] || 'Quà thêm'} · ${cost} ⭐`),
      h('span', { class: 'meter' }, h('i', { style: `width:${Math.min(1, have / cost) * 100}%` })),
      h('p', {}, open ? 'Con đủ sao rồi. Bấm vòng quay xem trúng món nào nhé!' : `Còn ${cost - have} sao nữa là mở được.`),
      wheelButton(open, () => spin(cost, items)),
      h('div', { class: 'prizes' },
        items.map((gift) => h('div', { class: 'prize', style: 'cursor:default' },
          h('span', { class: 'prize-icon', 'aria-hidden': 'true' }, gift.icon), h('b', {}, gift.name)))));
  };

  ctx.root.replaceChildren(
    h('section', { class: 'hero' },
      h('div', { class: 'hero-icon', 'aria-hidden': 'true' }, '🎁'),
      h('h1', {}, `⭐ ${have} Sao Vàng`),
      h('p', {}, `⚡ Còn ${S.fastToNextStar(state)} sao nhanh nữa được 1 Sao Vàng`),
      spent ? h('p', {}, `Con đã đổi ${spent} sao lấy quà`) : null),
    ...costs.map(box),
    h('p', { class: 'muted' }, `Cách kiếm sao: qua 5 cấp, hoặc thắng ${S.WINS_PER_STAR} vòng game, hoặc gom ${S.FAST_PER_STAR} sao nhanh. Mỗi cách được 1 Sao Vàng.`),
    state.requests.length ? h('section', { class: 'card' }, h('h3', {}, 'Quà con đã đổi'),
      state.requests.slice(0, 20).map((r) => h('div', { class: 'word-row' }, h('span', {}, `${r.name} (${r.cost} ⭐)`), h('small', {}, STATUS[r.status])))) : '');
}
