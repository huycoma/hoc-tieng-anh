// Tủ quà của Mia: chọn một món hoặc mở hộp bất ngờ, mẹ duyệt trong "Góc của mẹ".
import { h, confetti, sfx } from './dom.js';
import * as S from '../core/state.js';
import { catalogue, TIERS } from '../core/gifts.js';

const STATUS = { pending: '⏳ Chờ mẹ duyệt', approved: '✅ Mẹ đã duyệt', rejected: '↩️ Chưa được, sao đã trả lại' };

export function giftsView(ctx) {
  const { state } = ctx.store;
  const have = S.starsAvailable(state);
  const gifts = catalogue(state);
  const costs = [...new Set(gifts.map((x) => x.cost))].sort((a, b) => a - b);
  const spent = state.requests.filter((r) => r.status !== 'rejected').reduce((sum, r) => sum + r.cost, 0);

  const redeem = (gift, surprise) => {
    const question = surprise
      ? `Con muốn dùng ${gift.cost} sao mở hộp bất ngờ?`
      : `Con muốn đổi ${gift.cost} sao lấy "${gift.name}"?`;
    if (!confirm(question)) return;
    let ok = false;
    ctx.store.update((s) => { ok = S.requestGift(s, gift.id); });
    if (!ok) return;
    sfx('win');
    confetti(90);
    reveal(ctx, gift, surprise);
  };

  const box = (cost) => {
    const items = gifts.filter((x) => x.cost === cost);
    const open = have >= cost;
    const button = (cls, icon, name, onclick) => h('button', { class: `prize ${cls}`, type: 'button', disabled: !open, onclick },
      h('span', { class: 'prize-icon', 'aria-hidden': 'true' }, icon), h('b', {}, name));
    return h('section', { class: `chest chest${TIERS[cost] ? cost : 5} ${open ? 'ready' : ''}` },
      h('h3', {}, `${open ? '🎉' : '🔒'} ${TIERS[cost] || 'Quà thêm'} · ${cost} ⭐`),
      h('span', { class: 'meter' }, h('i', { style: `width:${Math.min(1, have / cost) * 100}%` })),
      h('p', {}, open ? 'Con đủ sao rồi, chọn một món nhé!' : `Còn ${cost - have} sao nữa là mở được.`),
      h('div', { class: 'prizes' },
        button('surprise', '🎁', 'Hộp bất ngờ', () => redeem(items[Math.floor(Math.random() * items.length)], true)),
        items.map((gift) => button('', gift.icon, gift.name, () => redeem(gift, false)))));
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

function reveal(ctx, gift, surprise) {
  ctx.root.replaceChildren(h('section', { class: 'card center pop' },
    h('p', { class: 'emoji bob' }, gift.icon),
    h('h2', {}, surprise ? 'Bất ngờ chưa!' : 'Con chọn hay quá!'),
    h('p', { class: 'meaning' }, gift.name),
    h('p', {}, `Đã dùng ${gift.cost} sao. Con đưa mẹ xem để mẹ duyệt nhé.`),
    h('button', { class: 'btn primary wide', type: 'button', onclick: () => giftsView(ctx) }, 'Về tủ quà')));
}
