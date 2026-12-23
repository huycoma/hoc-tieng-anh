// Ngôi sao thời trang: chọn đồ cho bé (búp bê tự vẽ) hoặc cho mèo theo chủ đề rồi lên sàn diễn.
import { h, speak, sfx, confetti } from './dom.js';
import * as P from '../core/pet.js';
import { catSvg } from './catart.js';

const THEMES = [
  { id: 'party', en: 'Party time', vi: 'Đi dự tiệc', bg: 'linear-gradient(#5a2d82,#ff8fc3)' },
  { id: 'beach', en: 'Beach day', vi: 'Đi biển', bg: 'linear-gradient(#7fd8ff,#ffe9a8)' },
  { id: 'princess', en: 'Princess ball', vi: 'Vũ hội công chúa', bg: 'linear-gradient(#ffd6ef,#c9b8ff)' },
  { id: 'school', en: 'School day', vi: 'Đi học', bg: 'linear-gradient(#d8f5c8,#fff6cf)' },
];

const star = (x, y, c) => `<path d="M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y - 2} L${x + 3} ${y + 2} L${x + 5} ${y + 7} L${x} ${y + 4} L${x - 5} ${y + 7} L${x - 3} ${y + 2} L${x - 7} ${y - 2} L${x - 2} ${y - 2}Z" fill="${c}"/>`;
const DRESS = (c, extra = '', hem = 92) => `<path d="M46 112 H94 L${70 + hem / 2} 196 Q70 210 ${70 - hem / 2} 196Z" fill="${c}"/>${extra}`;

// Mỗi món: [tên tiếng Anh, chủ đề hợp, hình SVG]. Hình vẽ trên khung 140 x 260.
export const WARDROBE = {
  hair: { label: '💇 Tóc', items: [
    ['long hair', [], (c) => `<path d="M30 70 Q24 10 70 10 Q116 10 110 70 L116 134 Q100 140 98 100 L42 100 Q40 140 24 134Z" fill="${c}"/>`],
    ['two buns', ['party', 'princess'], (c) => `<circle cx="32" cy="28" r="18" fill="${c}"/><circle cx="108" cy="28" r="18" fill="${c}"/><path d="M32 72 Q28 14 70 14 Q112 14 108 72Z" fill="${c}"/>`],
    ['short hair', ['school', 'beach'], (c) => `<path d="M28 94 Q18 12 70 12 Q122 12 112 94 Q100 98 98 70 L42 70 Q40 98 28 94Z" fill="${c}"/>`],
    ['pigtails', ['school', 'beach'], (c) => `<ellipse cx="22" cy="92" rx="14" ry="30" fill="${c}"/><ellipse cx="118" cy="92" rx="14" ry="30" fill="${c}"/><path d="M32 72 Q28 14 70 14 Q112 14 108 72Z" fill="${c}"/>`],
  ] },
  color: { label: '🎨 Màu tóc', items: [
    ['brown', [], '#6b3d22'], ['black', ['school'], '#2b2230'], ['yellow', ['beach'], '#f2c14e'], ['pink', ['party'], '#ff7fb5'], ['purple', ['princess', 'party'], '#9b6bd6'],
  ] },
  dress: { label: '👗 Váy áo', items: [
    ['pink dress', ['party', 'princess'], () => DRESS('#ff7fb5', '<path d="M42 160 H98" stroke="#fff" stroke-width="4"/>')],
    ['princess gown', ['princess'], () => DRESS('#b79cff', `${star(58, 160, '#fff')}${star(86, 178, '#fff')}${star(70, 142, '#ffe27a')}`, 112)],
    ['swimsuit', ['beach'], () => `<path d="M50 112 H90 L94 160 Q70 176 46 160Z" fill="#33c9c0"/><path d="M50 134 H92" stroke="#fff" stroke-width="5"/>`],
    ['school uniform', ['school'], () => `<path d="M46 112 H94 L96 152 H44Z" fill="#fff" stroke="#d8d8e8"/><path d="M44 150 H96 L108 184 H32Z" fill="#3d5a99"/><path d="M70 114 L62 130 L70 126 L78 130Z" fill="#e23b4e"/>`],
    ['star dress', ['party'], () => DRESS('#3f2a7a', `${star(56, 150, '#ffe27a')}${star(84, 166, '#ffe27a')}${star(66, 182, '#ffe27a')}`)],
    ['flower dress', ['beach', 'school'], () => DRESS('#ffe27a', [[56, 140], [84, 154], [62, 176], [90, 186], [44, 184]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#ff6fa8"/><circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join(''))],
  ] },
  shoes: { label: '👠 Giày', items: [
    ['pink shoes', ['party', 'princess'], () => shoes('#ff4f93')], ['gold shoes', ['princess', 'party'], () => shoes('#e8b21f')],
    ['sandals', ['beach'], () => shoes('#c98a5b', 6)], ['sneakers', ['school'], () => shoes('#4a78d6', 14)],
  ] },
  extra: { label: '👑 Phụ kiện', items: [
    ['nothing', [], () => ''],
    ['crown', ['princess'], () => '<path d="M50 24 L52 2 L62 14 L70 -2 L78 14 L88 2 L90 24Z" fill="#ffd54f" stroke="#e0a800"/>'],
    ['sunglasses', ['beach'], () => '<circle cx="56" cy="64" r="11" fill="#2b2230"/><circle cx="84" cy="64" r="11" fill="#2b2230"/><path d="M66 62 H74" stroke="#2b2230" stroke-width="3"/>'],
    ['backpack', ['school'], () => '<rect x="96" y="114" width="26" height="42" rx="10" fill="#ff8a3d"/><rect x="100" y="134" width="18" height="14" rx="4" fill="#ffd0a8"/>'],
    ['balloon', ['party'], () => '<path d="M112 148 Q128 100 118 62" stroke="#888" fill="none"/><ellipse cx="118" cy="44" rx="18" ry="22" fill="#ff5a70"/>'],
  ] },
};
function shoes(c, h2 = 10) {
  return [56, 84].map((x) => `<ellipse cx="${x}" cy="244" rx="13" ry="${h2 / 2 + 3}" fill="${c}"/>`).join('');
}

export function doll(look) {
  const item = (g) => WARDROBE[g].items[look[g]][2];
  const hair = item('hair')(item('color'));
  return `<svg viewBox="0 -8 140 264" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${hair}
    <path d="M58 180 V242 M82 180 V242" stroke="#ffd9bd" stroke-width="12" stroke-linecap="round"/>
    <path d="M48 118 L26 158 M92 118 L114 148" stroke="#ffd9bd" stroke-width="10" stroke-linecap="round"/>
    <rect x="62" y="94" width="16" height="22" fill="#ffd9bd"/>
    <ellipse cx="70" cy="62" rx="36" ry="39" fill="#ffe3cb"/>
    <path d="M34 56 Q40 20 70 22 Q100 20 106 56 Q84 36 74 40 Q56 52 34 56Z" fill="${item('color')}"/>
    <circle cx="56" cy="66" r="4.5" fill="#3a2540"/><circle cx="84" cy="66" r="4.5" fill="#3a2540"/><circle cx="57.5" cy="64.5" r="1.6" fill="#fff"/><circle cx="85.5" cy="64.5" r="1.6" fill="#fff"/>
    <ellipse cx="46" cy="78" rx="7" ry="4" fill="#ff8fb5" opacity=".7"/><ellipse cx="94" cy="78" rx="7" ry="4" fill="#ff8fb5" opacity=".7"/>
    <path d="M62 82 Q70 90 78 82" stroke="#c2456b" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${item('dress')()}${item('shoes')()}${item('extra')()}
  </svg>`;
}

/** 3 sao trở lên; hợp chủ đề càng nhiều món càng nhiều sao (tối đa 5). */
export const rate = (tags, theme) => Math.min(5, 3 + Math.floor(tags.filter((t) => t.includes(theme)).length / 2));

export function fashionView(ctx, back) {
  ctx.busy(true);
  const leave = () => { ctx.busy(false); back(); };
  const look = { hair: 0, color: 0, dress: 0, shoes: 0, extra: 0 };
  const catWear = {}; // thử đồ trên sàn diễn, không đổi tủ đồ ở nhà
  let who = 'girl';
  let group = 'dress';
  let theme = THEMES[Math.floor(Math.random() * THEMES.length)];

  const picture = () => {
    const el = h('div', { class: `model model-${who}` });
    el.innerHTML = who === 'girl' ? doll(look) : catSvg('happy', Object.values(catWear));
    return el;
  };
  const frame = (...body) => ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: leave }, '✕ Thoát'), h('strong', {}, '👗 Ngôi sao thời trang'), h('span', {})),
    ...body);
  const pill = (text, on, fn) => h('button', { type: 'button', class: `pill ${on ? 'on' : ''}`, onclick: fn }, text);

  function dressing() {
    const groups = who === 'girl' ? Object.entries(WARDROBE).map(([id, g]) => [id, g.label]) : [['head', '🎀 Đầu'], ['face', '🕶️ Mặt'], ['neck', '🧣 Cổ'], ['side', '🌸 Bên tai']];
    if (!groups.some(([id]) => id === group)) group = groups[0][0];
    const stage = h('div', { class: 'runway', style: `background:${theme.bg}` }, picture());
    const choices = who === 'girl'
      ? WARDROBE[group].items.map(([name], i) => pill(name, look[group] === i, () => { look[group] = i; speak(name); sfx('tap'); dressing(); }))
      : P.ITEMS.filter((x) => x.slot === group).map((x) => pill(`${x.icon} ${x.name}`, catWear[group] === x.id, () => {
        if (catWear[group] === x.id) delete catWear[group]; else catWear[group] = x.id;
        sfx('tap');
        dressing();
      }));
    frame(h('section', { class: 'card center fashion' },
      h('button', { class: 'step-say', type: 'button', onclick: () => speak(theme.en) }, `🔊 ${theme.en} · ${theme.vi}`),
      h('div', { class: 'pills' }, pill('👧 Bé', who === 'girl', () => { who = 'girl'; dressing(); }), pill(`🐱 ${P.ensurePet(ctx.store.state).name}`, who === 'cat', () => { who = 'cat'; dressing(); })),
      stage,
      h('div', { class: 'pills' }, groups.map(([id, label]) => pill(label, id === group, () => { group = id; dressing(); }))),
      h('div', { class: 'pills choices' }, choices),
      h('button', { class: 'btn primary wide', type: 'button', onclick: show }, '✨ Lên sàn diễn')));
  }

  function show() {
    // Bé: chấm theo độ hợp chủ đề. Mèo: càng nhiều món càng lộng lẫy.
    const stars = who === 'girl'
      ? rate(Object.keys(look).map((g) => WARDROBE[g].items[look[g]][1]), theme.id)
      : Math.min(5, 3 + Math.floor(Object.keys(catWear).length / 2));
    let fish = 0;
    ctx.store.update((s) => { fish = P.finishStyle(s); });
    const words = stars >= 5 ? 'Amazing! You are a super star!' : stars === 4 ? 'So beautiful!' : 'Very cute!';
    const model = picture();
    model.classList.add('walk');
    frame(h('section', { class: 'card center fashion' },
      h('div', { class: 'runway show', style: `background:${theme.bg}` }, h('i', { class: 'spot' }), h('i', { class: 'spot two' }), model),
      h('p', { class: 'serve-say' }, `${'⭐'.repeat(stars)} ${words}${fish ? ` +${fish} 🐟` : ''}`),
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => {
        theme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
        dressing();
      } }, '🔁 Chủ đề mới')));
    sfx('win');
    confetti(100);
    speak(words);
  }

  dressing();
  speak(theme.en);
}
