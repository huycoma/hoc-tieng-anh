// Màn "Mèo con": cho ăn, thay đồ, nhiệm vụ mỗi ngày.
import { h, speak, sfx, confetti, toast } from './dom.js';
import * as P from '../core/pet.js';

const HELLO = ['Hello! I love you!', 'Let us play today!', 'You are so smart!', 'I am happy!', 'Good morning, friend!'];
const YUM = ['Yummy! Thank you!', 'Delicious!', 'Meow! I love fish!'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Mèo cùng đồ đang mặc, xếp chồng bằng CSS. */
export function catFigure(state, extra = '') {
  const pet = P.ensurePet(state);
  const mood = P.mood(state);
  const size = Math.min(1.25, 0.85 + (P.level(state) - 1) * 0.06);
  const worn = Object.values(pet.wear).map((id) => P.ITEMS.find((x) => x.id === id)).filter(Boolean);
  return h('div', { class: `cat ${mood.tone} ${extra}`, style: `--size:${size}` },
    h('span', { class: 'cat-body', 'aria-hidden': 'true' }, mood.face),
    worn.map((item) => h('span', { class: `cat-wear on-${item.slot}`, 'aria-hidden': 'true' }, item.icon)));
}

export function petView(ctx) {
  const { state } = ctx.store;
  const pet = P.ensurePet(state);
  const redraw = () => petView(ctx);
  const change = (fn) => ctx.store.update(fn);
  const mood = P.mood(state);
  const lv = P.level(state);
  const fullPct = P.fullness(state);
  const intoLevel = pet.fed % P.FED_PER_LEVEL;

  const figure = catFigure(state, 'big');
  figure.addEventListener('click', () => {
    figure.classList.remove('wiggle');
    void figure.offsetWidth;
    figure.classList.add('wiggle');
    sfx('tap');
    speak(pick(HELLO));
  });

  const nameBox = h('input', { value: pet.name, maxlength: '14', 'aria-label': 'Tên mèo', class: 'pet-name' });
  nameBox.addEventListener('change', () => change((s) => P.rename(s, nameBox.value)));

  const eat = () => {
    let result;
    change((s) => { result = P.feed(s); });
    if (result === 'full') { toast(`${pet.name} no rồi, lát nữa cho ăn nhé!`); return; }
    if (result === 'none') { toast('Hết cá rồi. Làm nhiệm vụ hoặc học để kiếm cá nhé!'); return; }
    sfx('good');
    confetti(24);
    speak(pick(YUM));
    redraw();
  };

  const missions = P.missionStatus(state).map((m) => h('div', { class: `mission ${m.done ? 'done' : ''}` },
    h('span', { class: 'm-icon', 'aria-hidden': 'true' }, m.icon),
    h('span', { class: 'm-body' }, h('b', {}, m.text),
      h('span', { class: 'meter' }, h('i', { style: `width:${(m.have / m.goal) * 100}%` })),
      h('small', {}, `${m.have}/${m.goal}`)),
    m.claimed ? h('span', { class: 'm-got' }, '✅')
      : h('button', { class: 'btn primary', type: 'button', disabled: !m.done, onclick: () => {
        change((s) => P.claimMission(s, m.id));
        sfx('win');
        toast(`+${m.fish} 🐟`);
        redraw();
      } }, m.done ? `Nhận ${m.fish} 🐟` : `${m.fish} 🐟`)));

  const daily = state.daily;
  const allClaimed = daily.claimed.length === P.MISSIONS.length;
  const bonus = h('button', { class: 'btn game wide', type: 'button', disabled: !allClaimed || daily.bonus, onclick: () => {
    change((s) => P.claimBonus(s));
    sfx('win');
    confetti(80);
    toast(`Làm đủ 3 nhiệm vụ! +${P.ALL_DONE_BONUS} 🐟`);
    redraw();
  } }, daily.bonus ? '🎁 Đã nhận thưởng hôm nay' : allClaimed ? `🎁 Nhận thưởng đủ 3 nhiệm vụ: +${P.ALL_DONE_BONUS} 🐟` : '🎁 Làm đủ 3 nhiệm vụ để nhận thưởng thêm');

  const shop = P.ITEMS.map((item) => {
    const owned = pet.owned.includes(item.id);
    const wearing = pet.wear[item.slot] === item.id;
    const poor = !owned && pet.fish < item.cost;
    return h('button', { class: `shop-item ${wearing ? 'wearing' : ''}`, type: 'button', disabled: poor, onclick: () => {
      if (owned) change((s) => P.toggleWear(s, item.id));
      else {
        let result;
        change((s) => { result = P.buy(s, item.id); });
        if (result === 'ok') { sfx('win'); confetti(40); speak('I love it!'); }
      }
      redraw();
    } },
    h('span', { class: 'prize-icon', 'aria-hidden': 'true' }, item.icon),
    h('b', {}, item.name),
    h('small', {}, owned ? (wearing ? '✔ Đang mặc, bấm để cởi' : 'Bấm để mặc') : `${item.cost} 🐟`));
  });

  ctx.root.replaceChildren(
    h('section', { class: 'hero pet-hero' },
      figure,
      h('p', { class: 'pet-say' }, `${pet.name} ${mood.text}`),
      h('p', {}, `${P.levelTitle(lv)} · cấp ${lv} · 🔥 ${P.liveStreak(state)} ngày học liền`)),
    h('section', { class: 'card' },
      h('label', { class: 'row' }, 'Tên mèo: ', nameBox),
      h('div', { class: 'stat-row' },
        h('span', {}, `🐟 ${pet.fish} cá`),
        h('span', {}, `Bụng: ${fullPct}%`),
        h('span', {}, `Lớn thêm: ${intoLevel}/${P.FED_PER_LEVEL}`)),
      h('span', { class: 'meter' }, h('i', { style: `width:${fullPct}%` })),
      h('button', { class: 'btn primary wide', type: 'button', onclick: eat }, `🐟 Cho ${pet.name} ăn (1 cá)`),
      h('p', { class: 'muted' }, `Bấm vào ${pet.name} để nghe mèo nói tiếng Anh. Cứ ${P.CORRECT_PER_FISH} câu đúng được 1 🐟.`)),
    h('h2', {}, '📋 Nhiệm vụ hôm nay'),
    h('section', { class: 'card' }, missions, bonus),
    h('h2', {}, '🛍️ Cửa hàng đồ cho mèo'),
    h('div', { class: 'shop' }, shop));
}
