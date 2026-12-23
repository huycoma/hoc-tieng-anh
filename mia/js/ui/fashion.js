// Ngôi sao thời trang: trang điểm bằng ngón tay, chọn đồ, diễn trên sàn (nghe lệnh tạo dáng, bắt tim),
// ba giám khảo chấm điểm, rồi lên bìa tạp chí. Càng nhiều sao càng mở thêm đồ mới.
import { h, speak, sfx, confetti, toast } from './dom.js';
import * as P from '../core/pet.js';
import { catSvg } from './catart.js';
import { friendHtml } from './pals.js';

const THEMES = [
  { id: 'party', en: 'Party time', vi: 'Đi dự tiệc', bg: 'linear-gradient(#5a2d82,#ff8fc3)' },
  { id: 'beach', en: 'Beach day', vi: 'Đi biển', bg: 'linear-gradient(#7fd8ff,#ffe9a8)' },
  { id: 'princess', en: 'Princess ball', vi: 'Vũ hội công chúa', bg: 'linear-gradient(#ffd6ef,#c9b8ff)' },
  { id: 'school', en: 'School day', vi: 'Đi học', bg: 'linear-gradient(#d8f5c8,#fff6cf)' },
];
const SKIN = '#ffe3cb';

const star = (x, y, c, r = 7) => `<path d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y - r * 0.3} L${x + r * 0.45} ${y + r * 0.2} L${x + r * 0.7} ${y + r} L${x} ${y + r * 0.55} L${x - r * 0.7} ${y + r} L${x - r * 0.45} ${y + r * 0.2} L${x - r} ${y - r * 0.3} L${x - r * 0.3} ${y - r * 0.3}Z" fill="${c}"/>`;
const gown = (c, extra = '', hem = 92) => `<path d="M46 112 H94 L${70 + hem / 2} 196 Q70 210 ${70 - hem / 2} 196Z" fill="${c}"/>${extra}`;
const dots = (list, c, r = 5) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r / 3}" fill="#fff"/>`).join('');
const shoes = (c, ry = 8) => [56, 84].map((x) => `<ellipse cx="${x}" cy="244" rx="13" ry="${ry}" fill="${c}"/>`).join('');
const boots = (c) => [50, 76].map((x) => `<path d="M${x} 214 h14 v26 q6 2 6 10 h-20z" fill="${c}"/>`).join('');
const wing = (c, d) => `<path d="${d}" fill="${c}" opacity=".9"/><g transform="translate(140 0) scale(-1 1)"><path d="${d}" fill="${c}" opacity=".9"/></g>`;

// Mỗi món: [tên tiếng Anh, chủ đề hợp, hình SVG, số sao cần để mở (không ghi là có sẵn)].
export const WARDROBE = {
  dress: { label: '👗', view: '10 100 120 115', items: [
    ['pink dress', ['party', 'princess'], () => gown('#ff7fb5', '<path d="M42 160 H98" stroke="#fff" stroke-width="4"/>')],
    ['swimsuit', ['beach'], () => '<path d="M50 112 H90 L94 160 Q70 176 46 160Z" fill="#33c9c0"/><path d="M50 134 H92" stroke="#fff" stroke-width="5"/>'],
    ['school uniform', ['school'], () => '<path d="M46 112 H94 L96 152 H44Z" fill="#fff" stroke="#d8d8e8"/><path d="M44 150 H96 L108 184 H32Z" fill="#3d5a99"/><path d="M70 114 L62 130 L70 126 L78 130Z" fill="#e23b4e"/>'],
    ['flower dress', ['beach', 'school'], () => gown('#ffe27a', dots([[56, 140], [84, 154], [62, 176], [90, 186], [44, 184]], '#ff6fa8', 6))],
    ['star dress', ['party'], () => gown('#3f2a7a', `${star(56, 150, '#ffe27a')}${star(84, 166, '#ffe27a')}${star(66, 182, '#ffe27a')}`), 10],
    ['princess gown', ['princess'], () => gown('#b79cff', `${star(58, 160, '#fff')}${star(86, 178, '#fff')}${star(70, 142, '#ffe27a')}`, 116), 20],
    ['ballet dress', ['party', 'princess'], () => '<path d="M48 112 H92 L90 150 H50Z" fill="#ffc1dc"/><path d="M50 148 L20 172 Q70 190 120 172 L90 148Z" fill="#ffd9ec" stroke="#ff9ec9" stroke-width="2"/>', 35],
    ['rainbow gown', ['party', 'princess', 'beach'], () => `${['#ff6b6b', '#ffb84d', '#ffe66d', '#6bd47c', '#5ec8ff', '#b388ff'].map((c, k) => `<path d="M${46 - k * 5} ${112 + k * 14} H${94 + k * 5} L${99 + k * 5} ${126 + k * 14} H${41 - k * 5}Z" fill="${c}"/>`).join('')}`, 60],
  ] },
  hair: { label: '💇', view: '6 0 128 140', items: [
    ['long hair', [], (c) => `<path d="M30 70 Q24 10 70 10 Q116 10 110 70 L116 134 Q100 140 98 100 L42 100 Q40 140 24 134Z" fill="${c}"/>`],
    ['two buns', ['party', 'princess'], (c) => `<circle cx="32" cy="28" r="18" fill="${c}"/><circle cx="108" cy="28" r="18" fill="${c}"/><path d="M32 72 Q28 14 70 14 Q112 14 108 72Z" fill="${c}"/>`],
    ['short hair', ['school', 'beach'], (c) => `<path d="M28 94 Q18 12 70 12 Q122 12 112 94 Q100 98 98 70 L42 70 Q40 98 28 94Z" fill="${c}"/>`],
    ['pigtails', ['school', 'beach'], (c) => `<ellipse cx="22" cy="92" rx="14" ry="30" fill="${c}"/><ellipse cx="118" cy="92" rx="14" ry="30" fill="${c}"/><path d="M32 72 Q28 14 70 14 Q112 14 108 72Z" fill="${c}"/>`],
    ['curly hair', ['party', 'princess'], (c) => [[34, 36], [52, 20], [76, 18], [98, 30], [110, 54], [112, 80], [104, 104], [30, 58], [28, 84], [38, 106]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="18" fill="${c}"/>`).join(''), 15],
  ] },
  color: { label: '🎨', items: [
    ['brown', [], '#6b3d22'], ['black', ['school'], '#2b2230'], ['yellow', ['beach'], '#f2c14e'], ['pink', ['party'], '#ff7fb5'], ['purple', ['princess', 'party'], '#9b6bd6'], ['blue', ['beach', 'party'], '#4fa8e8'],
  ] },
  shoes: { label: '👠', view: '30 205 80 58', items: [
    ['pink shoes', ['party', 'princess'], () => shoes('#ff4f93')], ['sandals', ['beach'], () => shoes('#c98a5b', 5)], ['sneakers', ['school'], () => shoes('#4a78d6', 11)],
    ['gold shoes', ['princess', 'party'], () => shoes('#e8b21f'), 8], ['purple boots', ['party'], () => boots('#8d5bd0'), 25],
  ] },
  extra: { label: '👑', view: '24 -8 116 180', items: [
    ['nothing', [], () => ''],
    ['sunglasses', ['beach'], () => '<circle cx="56" cy="64" r="11" fill="#2b2230" opacity=".9"/><circle cx="84" cy="64" r="11" fill="#2b2230" opacity=".9"/><path d="M66 62 H74" stroke="#2b2230" stroke-width="3"/>'],
    ['backpack', ['school'], () => '<rect x="96" y="114" width="26" height="42" rx="10" fill="#ff8a3d"/><rect x="100" y="134" width="18" height="14" rx="4" fill="#ffd0a8"/>'],
    ['balloon', ['party'], () => '<path d="M112 148 Q128 100 118 62" stroke="#888" fill="none"/><ellipse cx="118" cy="44" rx="18" ry="22" fill="#ff5a70"/>'],
    ['crown', ['princess'], () => '<path d="M50 24 L52 2 L62 14 L70 -2 L78 14 L88 2 L90 24Z" fill="#ffd54f" stroke="#e0a800"/>', 12],
    ['magic wand', ['princess', 'party'], () => `<path d="M114 148 L128 100" stroke="#c98a5b" stroke-width="4" stroke-linecap="round"/>${star(129, 94, '#ffd54f', 11)}`, 30],
  ] },
  neck: { label: '📿', view: '40 92 60 46', items: [
    ['no necklace', [], () => ''],
    ['pearls', ['princess', 'party'], () => dots([[55, 112], [62, 119], [70, 121], [78, 119], [85, 112]], '#f4f4ff', 4)],
    ['flower lei', ['beach'], () => dots([[52, 112], [60, 121], [70, 124], [80, 121], [88, 112]], '#ff6fa8', 6)],
    ['red bow tie', ['school'], () => '<path d="M70 116 L56 108 V124Z M70 116 L84 108 V124Z" fill="#e23b4e"/><circle cx="70" cy="116" r="4" fill="#ff7a89"/>'],
    ['diamond', ['princess'], () => '<path d="M54 108 Q70 126 86 108" stroke="#e8b21f" stroke-width="2" fill="none"/><path d="M70 116 L78 124 L70 135 L62 124Z" fill="#8fe3ff" stroke="#3bb6e0"/>', 18],
  ] },
  wings: { label: '🦋', view: '-12 70 164 120', items: [
    ['no wings', [], () => ''],
    ['fairy wings', ['party', 'princess'], () => wing('#bff0ff', 'M50 120 Q-10 70 4 120 Q10 150 50 140Z M50 140 Q6 150 22 176 Q42 180 52 150Z'), 22],
    ['angel wings', ['princess'], () => wing('#fff', 'M50 122 Q14 70 -6 88 Q10 96 -4 108 Q14 112 2 128 Q22 128 16 146 Q38 140 52 144Z'), 45],
    ['butterfly wings', ['party', 'beach'], () => wing('#ff9ecb', 'M52 122 Q0 66 -6 110 Q-4 140 50 136 Q2 146 14 174 Q40 188 54 148Z'), 80],
  ] },
};

const LIPS = ['#c2456b', '#ff2e63', '#ff7fb5', '#ff6b35', '#9b3fb5'];
const BLUSH = ['#ff8fb5', '#ff6f61', '#ffa94d', '#d78bff'];
const SHADOW = ['#7fd8ff', '#c9a0ff', '#ffd54f', '#7ed37a', '#ff8fc3'];
const STICKERS = ['💖', '⭐', '🌸', '🦋', '💎', '🍓'];
const POSES = [['spin', '🌀', 'Spin!'], ['jump', '🦘', 'Jump!'], ['wave', '👋', 'Wave!'], ['kiss', '😘', 'Kiss!']];

export const newLook = () => ({ dress: 0, hair: 0, color: 0, shoes: 0, extra: 0, neck: 0, wings: 0, lips: '#c2456b', blush: '', blushOn: 0, shadow: '', shadowOn: 0, stickers: [] });

export function doll(look, view = '-12 -8 164 264') {
  const item = (g) => (WARDROBE[g].items[look[g]] || WARDROBE[g].items[0])[2];
  const color = item('color');
  const stickers = look.stickers.map((s) => `<text x="${s.x}" y="${s.y}" font-size="12" text-anchor="middle" dominant-baseline="central">${s.icon}</text>`).join('');
  return `<svg viewBox="${view}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${item('wings')()}${item('hair')(color)}
    <path d="M58 180 V242 M82 180 V242" stroke="#ffd9bd" stroke-width="12" stroke-linecap="round"/>
    <path d="M48 118 L26 158 M92 118 L114 148" stroke="#ffd9bd" stroke-width="10" stroke-linecap="round"/>
    <rect x="62" y="94" width="16" height="22" fill="#ffd9bd"/>
    <ellipse cx="70" cy="62" rx="36" ry="39" fill="${SKIN}"/>
    <path d="M34 56 Q40 20 70 22 Q100 20 106 56 Q84 36 74 40 Q56 52 34 56Z" fill="${color}"/>
    <ellipse class="shadow-l" cx="56" cy="60" rx="9" ry="6" fill="${look.shadow || 'none'}" opacity="${look.shadowOn}"/><ellipse class="shadow-r" cx="84" cy="60" rx="9" ry="6" fill="${look.shadow || 'none'}" opacity="${look.shadowOn}"/>
    <circle cx="56" cy="66" r="4.5" fill="#3a2540"/><circle cx="84" cy="66" r="4.5" fill="#3a2540"/><circle cx="57.5" cy="64.5" r="1.6" fill="#fff"/><circle cx="85.5" cy="64.5" r="1.6" fill="#fff"/>
    <ellipse class="blush" cx="47" cy="78" rx="8" ry="5" fill="${look.blush || '#ff8fb5'}" opacity="${look.blush ? look.blushOn : 0.35}"/><ellipse class="blush" cx="93" cy="78" rx="8" ry="5" fill="${look.blush || '#ff8fb5'}" opacity="${look.blush ? look.blushOn : 0.35}"/>
    <path d="M62 82 Q70 ${look.lips === '#c2456b' ? 90 : 93} 78 82${look.lips === '#c2456b' ? '' : 'Z'}" stroke="${look.lips}" stroke-width="3" fill="${look.lips === '#c2456b' ? 'none' : look.lips}" stroke-linecap="round" stroke-linejoin="round"/>
    ${stickers}${item('dress')()}${item('neck')()}${item('shoes')()}${item('extra')()}
  </svg>`;
}

export const themeMatch = (look, theme) => ['dress', 'hair', 'color', 'shoes', 'extra', 'neck', 'wings']
  .filter((g) => WARDROBE[g].items[look[g]][1].includes(theme)).length;

export function fashionView(ctx, back) {
  ctx.busy(true);
  let alive = 0; // tăng mỗi lần đổi màn để dừng đồng hồ của màn cũ
  const leave = () => { alive += 1; ctx.busy(false); back(); };
  const pet = () => P.ensurePet(ctx.store.state);
  const total = () => pet().styleStars || 0;
  let look = newLook();
  let catWear = {};
  let who = 'girl';
  let theme = THEMES[Math.floor(Math.random() * THEMES.length)];

  const frame = (title, ...body) => {
    alive += 1;
    ctx.root.replaceChildren(
      h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: leave }, '✕ Thoát'), h('strong', {}, title), h('span', {}, `⭐ ${total()}`)),
      h('section', { class: 'card center fashion' }, ...body));
  };
  const html = (tag, cls, markup) => { const el = h(tag, { class: cls }); el.innerHTML = markup; return el; };
  const model = () => (who === 'girl' ? html('div', 'model model-girl', doll(look)) : html('div', 'model model-cat', catSvg('happy', Object.values(catWear))));
  const pill = (text, on, fn) => h('button', { type: 'button', class: `pill ${on ? 'on' : ''}`, onclick: fn }, text);
  const themeButton = () => h('button', { class: 'step-say', type: 'button', onclick: () => speak(theme.en) }, `🔊 ${theme.en} · ${theme.vi}`);
  const main = (text, fn) => h('button', { class: 'btn primary wide', type: 'button', onclick: fn }, text);

  // ---- Màn đầu: chọn người mẫu, xem tạp chí ----
  function home() {
    const covers = pet().covers || [];
    const locked = Object.values(WARDROBE).flatMap((g) => g.items).filter((i) => i[3] > total()).sort((a, b) => a[3] - b[3]);
    frame('👗 Ngôi sao thời trang', themeButton(),
      h('p', {}, 'Ai sẽ là ngôi sao hôm nay?'),
      h('div', { class: 'who' },
        h('button', { type: 'button', class: 'card', onclick: () => { who = 'girl'; makeup(); } }, html('span', 'who-art', doll(look, '14 -8 112 130')), h('b', {}, '👧 Bé')),
        h('button', { type: 'button', class: 'card', onclick: () => { who = 'cat'; dressing(); } }, html('span', 'who-art', catSvg('happy')), h('b', {}, `🐱 ${pet().name}`))),
      h('p', { class: 'muted' }, locked.length ? `🔒 Còn ${locked.length} món bí mật. Thêm ${locked[0][3] - total()} ⭐ nữa là mở món mới!` : '🏆 Bé đã mở hết tủ đồ!'),
      covers.length ? h('h3', {}, '📚 Tạp chí của bé') : '',
      h('div', { class: 'covers' }, covers.map((c) => cover(c, true))));
    speak(theme.en);
  }

  // ---- Bước 1: trang điểm ----
  function makeup() {
    let tool = 'lips';
    const face = html('div', 'face-zoom', '');
    const paint = () => { face.innerHTML = doll(look, '26 14 88 92'); };
    const row = h('div', { class: 'pills' });
    const tools = h('div', { class: 'pills' });
    let sticker = STICKERS[0];
    const draw = () => {
      const set = tool === 'lips' ? LIPS : tool === 'blush' ? BLUSH : tool === 'shadow' ? SHADOW : STICKERS;
      const current = tool === 'sticker' ? sticker : look[tool];
      tools.replaceChildren(...[['lips', '💄 Son môi'], ['blush', '🌸 Má hồng'], ['shadow', '👁️ Phấn mắt'], ['sticker', '✨ Hình dán']]
        .map(([id, label]) => pill(label, tool === id, () => { tool = id; draw(); speak(id === 'lips' ? 'lipstick' : id === 'blush' ? 'blush' : id === 'shadow' ? 'eye shadow' : 'sticker'); })));
      row.replaceChildren(...set.map((value) => h('button', {
        type: 'button', class: `${tool === 'sticker' ? 'pill' : 'swatch'} ${current === value ? 'on' : ''}`,
        style: tool === 'sticker' ? '' : `background:${value}`, 'aria-label': value,
        onclick: () => {
          if (tool === 'sticker') sticker = value;
          else if (tool === 'lips') look.lips = value;
          else { look[tool] = value; look[`${tool}On`] = 0.25; }
          sfx('tap'); paint(); draw();
        },
      }, tool === 'sticker' ? value : '')));
    };
    let down = false;
    const touch = (e, first) => {
      const svg = face.querySelector('svg');
      const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      if (tool === 'sticker') {
        if (!first || look.stickers.length >= 8) return;
        look.stickers.push({ icon: sticker, x: Math.round(point.x), y: Math.round(point.y) });
        sfx('good'); paint();
      } else if (tool !== 'lips' && look[tool]) {
        look[`${tool}On`] = Math.min(0.85, look[`${tool}On`] + 0.03);
        paint();
      }
    };
    face.addEventListener('pointerdown', (e) => { down = true; try { face.setPointerCapture(e.pointerId); } catch { /* máy cũ */ } touch(e, true); });
    face.addEventListener('pointermove', (e) => { if (down) touch(e, false); });
    face.addEventListener('pointerup', () => { down = false; });
    face.addEventListener('pointercancel', () => { down = false; });
    frame('💄 Bước 1: Trang điểm', themeButton(),
      h('p', { class: 'muted' }, 'Chọn màu, rồi xoa ngón tay lên mặt. Hình dán thì chạm vào chỗ muốn dán.'),
      face, tools, row, main('👗 Đi chọn đồ', dressing));
    paint();
    draw();
  }

  // ---- Bước 2: chọn đồ (bấm vào hình) ----
  let group = 'dress';
  function dressing() {
    const groups = who === 'girl' ? Object.entries(WARDROBE).map(([id, g]) => [id, g.label]) : [['head', '🎀'], ['face', '🕶️'], ['neck', '🧣'], ['side', '🌸']];
    if (!groups.some(([id]) => id === group)) group = groups[0][0];
    const stage = h('div', { class: 'runway', style: `background:${theme.bg}` }, model());
    let tiles;
    if (who === 'cat') {
      tiles = P.ITEMS.filter((x) => x.slot === group).map((x) => h('button', { type: 'button', class: `tile ${catWear[group] === x.id ? 'on' : ''}`, onclick: () => {
        if (catWear[group] === x.id) delete catWear[group]; else catWear[group] = x.id;
        sfx('tap'); dressing();
      } }, h('span', { class: 'tile-emo' }, x.icon), h('small', {}, x.name)));
    } else {
      const g = WARDROBE[group];
      tiles = g.items.map(([name, , draw, need = 0], i) => {
        const locked = need > total();
        const art = group === 'color'
          ? h('span', { class: 'tile-color', style: `background:${draw}` })
          : html('span', 'tile-art', locked ? '' : `<svg viewBox="${g.view}">${draw(WARDROBE.color.items[look.color][2])}</svg>`);
        if (locked) art.textContent = '🔒';
        return h('button', { type: 'button', class: `tile ${look[group] === i ? 'on' : ''} ${locked ? 'locked' : ''}`, onclick: () => {
          if (locked) return toast(`Cần ${need} ⭐ mới mở được. Đi diễn thêm để gom sao nhé!`);
          look[group] = i; speak(name); sfx('tap'); dressing();
        } }, art, h('small', {}, locked ? `${need} ⭐` : name));
      });
    }
    const y = window.scrollY;
    frame(who === 'girl' ? '👗 Bước 2: Chọn đồ' : `👗 Chọn đồ cho ${pet().name}`, themeButton(), stage,
      h('div', { class: 'pills' }, groups.map(([id, label]) => pill(label, id === group, () => { group = id; dressing(); }))),
      h('div', { class: 'tiles' }, tiles),
      main('✨ Lên sàn diễn', runway));
    window.scrollTo(0, y);
  }

  // ---- Bước 3: diễn 20 giây, nghe lệnh tạo dáng và bắt tim ----
  function runway() {
    const star3 = model();
    const stage = h('div', { class: 'runway show', style: `background:${theme.bg}` }, h('i', { class: 'spot' }), h('i', { class: 'spot two' }), star3);
    const order = h('div', { class: 'order' }, 'Get ready!');
    const score = h('strong', {}, '💖 0');
    let hearts = 0;
    let poses = 0;
    let wanted = null;
    let left = 40; // nửa giây một nhịp
    const pose = ([id, , word]) => {
      star3.classList.remove('spin', 'jump', 'wave', 'kiss');
      void star3.offsetWidth;
      star3.classList.add(id);
      if (wanted === id) {
        wanted = null; poses += 1; hearts += 2; sfx('good'); order.textContent = '👏 Great!'; confetti(20);
        score.textContent = `💖 ${hearts}`;
      } else { sfx('tap'); speak(word); }
    };
    frame('✨ Bước 3: Sàn diễn', h('div', { class: 'row' }, order, score), stage,
      h('p', { class: 'muted' }, 'Nghe giám khảo gọi rồi bấm đúng dáng. Chạm vào tim bay lên để được cổ vũ!'),
      h('div', { class: 'poses' }, POSES.map((p) => h('button', { type: 'button', onclick: () => pose(p) }, h('span', {}, p[1]), p[2].replace('!', '')))));
    const mine = alive;
    const tick = () => {
      if (mine !== alive) return;
      left -= 1;
      if (left <= 0) return results(poses, hearts);
      if (left % 8 === 6) {
        const p = POSES[Math.floor(Math.random() * POSES.length)];
        wanted = p[0];
        order.textContent = `📣 ${p[2]}`;
        speak(p[2]);
      }
      const bit = h('button', { type: 'button', class: 'fan', style: `left:${5 + Math.random() * 80}%`, 'aria-label': 'tim' }, ['💖', '💗', '📸', '🌟'][Math.floor(Math.random() * 4)]);
      bit.addEventListener('pointerdown', () => { hearts += 1; score.textContent = `💖 ${hearts}`; sfx('tap'); bit.remove(); });
      stage.append(bit);
      setTimeout(() => bit.remove(), 2600);
      setTimeout(tick, 500);
    };
    setTimeout(tick, 500);
  }

  // ---- Bước 4: giám khảo chấm, lên bìa tạp chí ----
  function cover(data, small) {
    const t = THEMES.find((x) => x.id === data.theme) || THEMES[0];
    return h('div', { class: `magazine ${small ? 'small' : ''}`, style: `background:${t.bg}` },
      h('b', {}, 'MIA STAR'),
      data.who === 'cat' ? html('div', 'mag-cat', catSvg('happy', data.wear)) : html('div', 'mag-girl', doll(data.look)),
      h('small', {}, `${t.en} ${'⭐'.repeat(data.stars)}`));
  }

  function results(poses, hearts) {
    const match = who === 'girl' ? themeMatch(look, theme.id) : Object.keys(catWear).length;
    const { scores, stars } = P.judge({ match, poses, hearts });
    const data = { who, theme: theme.id, stars, look: structuredClone(look), wear: Object.values(catWear) };
    const before = total();
    let fish = 0;
    ctx.store.update((s) => { fish = P.finishStyle(s); P.recordShow(s, data); });
    const fresh = Object.values(WARDROBE).flatMap((g) => g.items).filter((i) => i[3] > before && i[3] <= total());
    const judges = [['panda-bow', 'Đẹp hợp chủ đề'], ['ballerina', 'Tạo dáng'], ['frog-prince', 'Khán giả']].map(([id, label], k) => {
      const board = h('b', { class: 'score-card' }, '?');
      const mine = alive;
      setTimeout(() => { if (alive !== mine + 1) return; board.textContent = scores[k]; board.classList.add('open'); sfx('good'); speak(String(scores[k])); }, 900 + k * 1100);
      return h('div', { class: 'judge' }, board, html('span', '', friendHtml({ id })), h('small', {}, label));
    });
    const reveal = h('div', { hidden: true });
    frame('🏆 Giám khảo chấm điểm', h('div', { class: 'judges' }, judges), reveal);
    const mine = alive;
    setTimeout(() => {
      if (mine !== alive) return;
      const words = stars >= 5 ? 'Amazing! You are a super star!' : stars === 4 ? 'So beautiful!' : 'Very cute!';
      reveal.hidden = false;
      reveal.append(cover(data),
        h('p', { class: 'serve-say' }, `${'⭐'.repeat(stars)} ${words}${fish ? ` +${fish} 🐟` : ''}`),
        fresh.length ? h('p', { class: 'unlock' }, `🎁 Mở món mới: ${fresh.map((i) => i[0]).join(', ')}!`) : '',
        main('🔁 Diễn chủ đề mới', () => {
          theme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
          look = newLook(); catWear = {}; group = 'dress';
          home();
        }));
      sfx('win'); confetti(stars >= 5 ? 160 : 90); speak(words);
    }, 4400);
  }

  home();
}
