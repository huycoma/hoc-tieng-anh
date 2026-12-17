// Trò chơi kiếm sao và tủ quà do Mia tặng, dành cho người lớn.
import { TOPICS } from '../data/lessons.js';
import { itemsOf } from '../core/library.js';
import { shuffle } from '../core/course.js';
import * as P from '../core/progress.js';
import { say, beep, stopSpeaking } from './speech.js';
import { esc } from './screens.js';

export const PLAYS_PER_DAY = 5;
export const WIN_STARS = 50;
const QUESTIONS = 10;
const TO_WIN = 8;

const GAMES = [
  { key: 'listen', icon: '🎧', title: 'Nghe và chọn', how: 'Nghe một câu, chọn đúng câu vừa nghe.', kind: 'phrases' },
  { key: 'meaning', icon: '🧠', title: 'Đoán nghĩa', how: 'Nhìn từ tiếng Anh, chọn nghĩa tiếng Việt.', kind: 'words' },
  { key: 'say', icon: '💬', title: 'Nói sao đây?', how: 'Nhìn câu tiếng Việt, chọn cách nói tiếng Anh.', kind: 'phrases' },
];

const BOXES = [
  { cost: 1000, name: 'Hộp Hồng của Mia', tone: 'pink', gifts: [['☕', 'Mia pha cho một ly nước mát'], ['💆', 'Mia đấm lưng 10 phút'], ['🎨', 'Mia vẽ tặng một bức tranh'], ['🤗', 'Một cái ôm thật chặt và 3 cái thơm']] },
  { cost: 2000, name: 'Hộp Tím của Mia', tone: 'violet', gifts: [['💌', 'Mia viết thiệp tay bằng tiếng Anh'], ['🎤', 'Mia hát tặng một bài tiếng Anh'], ['🍳', 'Mia phụ nấu một bữa cơm'], ['🧹', 'Mia tự dọn phòng một tuần']] },
  { cost: 3000, name: 'Hộp Cam Siêu Xịn của Mia', tone: 'orange', gifts: [['🎭', 'Mia diễn một show riêng'], ['📖', 'Mia đọc truyện tiếng Anh cho nghe cả tuần'], ['🐷', 'Mia đập heo đất mua một món quà nhỏ'], ['🏕️', 'Một ngày hẹn hò do Mia lên kế hoạch']] },
];

export const spent = s => (s.gifts || []).reduce((n, g) => n + g.cost, 0);
export const starsLeft = s => Math.max(0, s.xp - spent(s));

export function playsLeft(s, key, day) {
  const used = s.plays?.day === day ? s.plays.counts[key] || 0 : 0;
  return Math.max(0, PLAYS_PER_DAY - used);
}

export function usePlay(s, key, day) {
  if (!playsLeft(s, key, day)) return false;
  if (s.plays?.day !== day) s.plays = { day, counts: {} };
  s.plays.counts[key] = (s.plays.counts[key] || 0) + 1;
  return true;
}

export function redeem(s, cost, index, now = Date.now()) {
  const box = BOXES.find(b => b.cost === cost);
  const gift = box?.gifts[index];
  if (!gift || starsLeft(s) < cost) return null;
  const entry = { id: `${now}-${(s.gifts || []).length}`, icon: gift[0], name: gift[1], cost, done: false };
  s.gifts = [entry, ...(s.gifts || [])];
  return entry;
}

const top = (title, sub) => `<header class="top"><div><h1>${title}</h1><p>${sub}</p></div></header>`;

export function game(s, day) {
  const cards = GAMES.map(g => {
    const left = playsLeft(s, g.key, day);
    return `<button class="card gcard" data-act="startgame" data-id="${g.key}" ${left ? '' : 'disabled'}>
      <span class="gicon">${g.icon}</span><b>${g.title}</b><small>${g.how}</small>
      <small class="left">${left ? `Hôm nay còn ${left}/${PLAYS_PER_DAY} lượt` : 'Hết lượt hôm nay, mai chơi tiếp nhé'}</small></button>`;
  }).join('');
  return `${top('Game 🎮', `Đúng từ ${TO_WIN}/${QUESTIONS} câu là thắng và được ${WIN_STARS} ⭐. Bạn đang có ${starsLeft(s)} ⭐.`)}
    <div class="grid">${cards}</div>`;
}

export function gift(s) {
  const have = starsLeft(s);
  const boxes = BOXES.map(b => {
    const open = have >= b.cost;
    const items = b.gifts.map(([icon, name], i) => `<button class="gift" data-act="redeem" data-cost="${b.cost}" data-i="${i}" ${open ? '' : 'disabled'}><span>${icon}</span><b>${name}</b></button>`).join('');
    return `<section class="card chest ${b.tone}">
      <h3>${open ? '🎉' : '🔒'} ${b.name} · ${b.cost} ⭐</h3>
      <div class="bar"><i style="width:${Math.min(100, have / b.cost * 100)}%"></i></div>
      <p class="muted">${open ? 'Đủ sao rồi, chọn một món nhé!' : `Còn ${b.cost - have} sao nữa là mở được.`}</p>
      <div class="gifts">
        <button class="gift surprise" data-act="redeem" data-cost="${b.cost}" data-i="?" ${open ? '' : 'disabled'}><span>🎁</span><b>Hộp bất ngờ</b></button>
        ${items}
      </div></section>`;
  }).join('');
  const history = (s.gifts || []).map(g => `<li><span>${g.icon} ${esc(g.name)} (${g.cost} ⭐)</span>
    ${g.done ? '<small>✅ Mia đã tặng</small>' : `<button class="btn ghost" data-act="giftdone" data-id="${esc(g.id)}">Mia tặng rồi</button>`}</li>`).join('');
  return `${top(`Quà từ Mia 🎁`, `Bạn đang có ${have} ⭐. Học và chơi game để gom sao, rồi đổi quà. Người tặng là Mia.`)}
    <div class="chests">${boxes}</div>
    ${history ? `<section class="card"><h3>Quà đã đổi</h3><ul class="history">${history}</ul></section>` : ''}`;
}

function questions(g) {
  const pool = shuffle(TOPICS.flatMap(t => itemsOf(t.id, g.kind)));
  return pool.slice(0, QUESTIONS).map(item => {
    const field = g.key === 'meaning' ? 'vi' : 'en';
    const wrong = [];
    for (const other of shuffle(pool)) {
      if (wrong.length === 3) break;
      if (other[field] !== item[field] && !wrong.includes(other[field])) wrong.push(other[field]);
    }
    return { item, answer: item[field], options: shuffle([item[field], ...wrong]) };
  });
}

export function startGame(root, { key, state, day, onExit, onChange }) {
  const g = GAMES.find(x => x.key === key);
  if (!g || !usePlay(state, key, day)) return onExit();
  onChange();
  const list = questions(g);
  let at = 0;
  let right = 0;
  let locked = false;
  let timer = 0;

  const show = () => {
    locked = false;
    const q = list[at];
    const prompt = key === 'listen'
      ? '<button class="btn big" data-again>🔊 Nghe lại</button>'
      : `<p class="prompt">${esc(key === 'meaning' ? q.item.en : q.item.vi)}</p>`;
    root.innerHTML = `
      <div class="play">
        <div class="playbar"><button class="close" data-quit aria-label="Thoát">✕</button>
          <div class="bar"><i style="width:${at / QUESTIONS * 100}%"></i></div><span>${at + 1}/${QUESTIONS}</span></div>
        <section class="card stage in"><h2>${g.icon} ${g.title}</h2>${prompt}
          <div class="choices">${q.options.map(o => `<button class="choice" data-ok="${o === q.answer ? 1 : 0}">${esc(o)}</button>`).join('')}</div>
        </section>
      </div>`;
    if (key === 'listen') say(q.item.en, state.rate);
  };

  const finish = () => {
    const won = right >= TO_WIN;
    if (won) { P.finishSession(state, day, WIN_STARS); onChange(); }
    root.innerHTML = `
      <section class="card party">
        <div class="trophy">${won ? '🏆' : '💪'}</div>
        <h1>${won ? 'Bạn thắng rồi!' : 'Suýt nữa thôi'}</h1>
        <p>Đúng ${right}/${QUESTIONS} câu. ${won ? `+${WIN_STARS} ⭐` : `Cần đúng ${TO_WIN} câu mới được sao.`}</p>
        <p class="muted">Trò này hôm nay còn ${playsLeft(state, key, day)} lượt.</p>
        <button class="btn big" data-quit>Chọn trò khác</button>
      </section>`;
  };

  root.onclick = e => {
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    if ('quit' in el.dataset) { clearTimeout(timer); stopSpeaking(); return onExit(); }
    if ('again' in el.dataset) return say(list[at].item.en, state.rate);
    if (!el.classList.contains('choice') || locked) return;
    locked = true;
    const ok = el.dataset.ok === '1';
    if (ok) right++;
    if (state.sound) beep(ok);
    el.classList.add(ok ? 'right' : 'wrong');
    root.querySelector('.choice[data-ok="1"]').classList.add('right');
    timer = setTimeout(() => { at++; if (at < QUESTIONS) show(); else finish(); }, 900);
  };

  show();
}
