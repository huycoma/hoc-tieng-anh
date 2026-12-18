// Màn "Mèo con": chăm sóc (ăn, tắm, vuốt ve), chơi (bắt bóng len, mèo hỏi bài), nhiệm vụ, cửa hàng.
import { h, speak, sfx, confetti, toast } from './dom.js';
import * as P from '../core/pet.js';
import * as S from '../core/state.js';
import { shuffle } from '../core/util.js';
import { catSvg } from './catart.js';

const HELLO = ['Hello! I love you!', 'Let us play today!', 'You are so smart!', 'I am happy!', 'Good morning, friend!'];
const YUM = ['Yummy! Thank you!', 'Delicious!', 'Meow! I love it!'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const TABS = [['care', '🏠', 'Chăm sóc'], ['play', '🎮', 'Chơi'], ['task', '📋', 'Nhiệm vụ'], ['shop', '🛍️', 'Cửa hàng']];
let tab = 'care';

/** Mèo cùng đồ đang mặc, xếp chồng bằng CSS. */
export function catFigure(state, extra = '') {
  const pet = P.ensurePet(state);
  const mood = P.mood(state);
  const size = Math.min(1.25, 0.85 + (P.level(state) - 1) * 0.06);
  const worn = Object.values(pet.wear).map((id) => P.ITEMS.find((x) => x.id === id)).filter(Boolean);
  const body = h('span', { class: 'cat-body', 'aria-hidden': 'true' });
  body.innerHTML = catSvg(mood.tone);
  return h('div', { class: `cat ${mood.tone} ${mood.dirty ? 'dirty' : ''} ${extra}`, style: `--size:${size}` },
    body,
    worn.map((item) => h('span', { class: `cat-wear on-${item.slot}`, 'aria-hidden': 'true' }, item.icon)));
}

const meter = (label, value) => h('div', { class: 'pet-meter' }, h('small', {}, `${label} ${value}%`), h('span', { class: 'meter' }, h('i', { style: `width:${value}%` })));

function floatBits(host, bits, count = 8) {
  for (let k = 0; k < count; k++) {
    const bit = h('i', { class: 'float-bit', style: `left:${10 + Math.random() * 80}%;animation-delay:${k * 0.07}s` }, pick(bits));
    host.append(bit);
    setTimeout(() => bit.remove(), 1800);
  }
}

export function petView(ctx) {
  const { state } = ctx.store;
  const pet = P.ensurePet(state);
  P.ensureDaily(state);
  const redraw = () => petView(ctx);
  const change = (fn) => ctx.store.update(fn);
  const mood = P.mood(state);
  const lv = P.level(state);
  const room = P.ROOMS.find((r) => r.id === pet.room) || P.ROOMS[0];

  const figure = catFigure(state, 'big');
  const scene = h('div', { class: `room room-${room.id}` },
    h('span', { class: 'room-deco', 'aria-hidden': 'true' }, room.deco), figure);
  const loveBar = h('i', { style: `width:${P.love(state)}%` });
  figure.addEventListener('click', () => {
    figure.classList.remove('wiggle');
    void figure.offsetWidth;
    figure.classList.add('wiggle');
    let got = 0;
    change((s) => { got = P.pat(s); });
    loveBar.style.width = `${P.love(state)}%`;
    floatBits(scene, ['💖', '💗', '💕'], 3);
    sfx('tap');
    if (got) toast('Vuốt ve ngoan quá! +1 🐟');
    else if (state.daily.pats % 4 === 1) speak(pick(HELLO));
  });

  const nameBox = h('input', { value: pet.name, maxlength: '14', 'aria-label': 'Tên mèo', class: 'pet-name' });
  nameBox.addEventListener('change', () => change((s) => P.rename(s, nameBox.value)));

  const tabs = h('div', { class: 'pet-tabs' }, TABS.map(([id, icon, label]) =>
    h('button', { type: 'button', class: id === tab ? 'on' : '', onclick: () => { tab = id; redraw(); } }, h('span', {}, icon), label)));

  const panels = {
    care() {
      const feedBtn = (food) => h('button', { class: 'food', type: 'button', disabled: pet.fish < food.cost, onclick: () => {
        let result;
        change((s) => { result = P.feed(s, food.id); });
        if (result === 'full') return toast(`${pet.name} no rồi, lát nữa cho ăn nhé!`);
        if (result === 'none') return toast('Hết cá rồi. Làm nhiệm vụ hoặc học để kiếm cá nhé!');
        sfx('good');
        confetti(24);
        speak(pick(YUM));
        redraw();
      } }, h('span', { class: 'prize-icon', 'aria-hidden': 'true' }, food.icon), h('b', {}, food.name), h('small', {}, `${food.cost} 🐟`));
      return [
        h('section', { class: 'card' },
          h('label', { class: 'row' }, 'Tên mèo: ', nameBox),
          h('div', { class: 'meters' },
            meter('🍽️ Bụng', P.fullness(state)), meter('🛁 Sạch', P.cleanliness(state)),
            h('div', { class: 'pet-meter' }, h('small', {}, '💖 Yêu thương'), h('span', { class: 'meter' }, loveBar))),
          h('p', { class: 'muted' }, `Lớn thêm: ${pet.fed % P.FED_PER_LEVEL}/${P.FED_PER_LEVEL} bữa ăn nữa là ${pet.name} lớn lên. Bấm vào ${pet.name} để vuốt ve (10 cái được 1 🐟, tối đa ${P.PAT_FISH_PER_DAY} 🐟 mỗi ngày).`)),
        h('h2', {}, '🍽️ Cho ăn'),
        h('div', { class: 'foods' }, P.FOODS.map(feedBtn)),
        h('button', { class: 'btn primary wide bath', type: 'button', onclick: () => {
          let result;
          change((s) => { result = P.bathe(s); });
          if (result === 'clean') return toast(`${pet.name} đang thơm tho rồi!`);
          sfx('win');
          floatBits(scene, ['🫧', '🛁', '✨'], 14);
          speak('So clean! Thank you!');
          setTimeout(redraw, 1300);
        } }, '🛁 Tắm cho mèo (miễn phí)'),
      ];
    },
    play() {
      const yarn = P.yarnLeft(state);
      const quiz = P.quizLeft(state);
      return [
        h('section', { class: 'card play-card' },
          h('h3', {}, '🧶 Bắt bóng len'),
          h('p', {}, `Bóng len chạy nhanh lắm! Bấm thật nhanh để bắt. Cứ 4 quả bắt được là 1 🐟 (tối đa 3 🐟).`),
          h('button', { class: 'btn game wide', type: 'button', disabled: !yarn, onclick: () => yarnGame(ctx, redraw) }, yarn ? `▶ Chơi (còn ${yarn}/${P.YARN_PER_DAY} lượt hôm nay)` : 'Hết lượt hôm nay, mai chơi tiếp nhé')),
        h('section', { class: 'card play-card' },
          h('h3', {}, `📚 ${pet.name} hỏi bài`),
          h('p', {}, `${pet.name} muốn học từ tiếng Anh. Bé chọn giúp mèo nhé! Đúng được 1 🐟, mỗi ngày ${P.QUIZ_PER_DAY} câu.`),
          h('button', { class: 'btn game wide', type: 'button', disabled: !quiz, onclick: () => quizGame(ctx, redraw) }, quiz ? `▶ Trả lời (còn ${quiz}/${P.QUIZ_PER_DAY} câu hôm nay)` : 'Hết câu hỏi hôm nay, mai tiếp nhé')),
      ];
    },
    task() {
      const rows = P.missionStatus(state).map((m) => h('div', { class: `mission ${m.done ? 'done' : ''}` },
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
      const count = P.MISSIONS.length;
      return [h('section', { class: 'card' }, rows,
        h('button', { class: 'btn game wide', type: 'button', disabled: !allClaimed || daily.bonus, onclick: () => {
          change((s) => P.claimBonus(s));
          sfx('win');
          confetti(80);
          toast(`Làm đủ ${count} nhiệm vụ! +${P.ALL_DONE_BONUS} 🐟`);
          redraw();
        } }, daily.bonus ? '🎁 Đã nhận thưởng hôm nay' : allClaimed ? `🎁 Nhận thưởng đủ ${count} nhiệm vụ: +${P.ALL_DONE_BONUS} 🐟` : `🎁 Làm đủ ${count} nhiệm vụ để nhận thưởng thêm`))];
    },
    shop() {
      const rooms = P.ROOMS.map((r) => {
        const owned = pet.rooms.includes(r.id);
        return h('button', { class: `shop-item room-card ${pet.room === r.id ? 'wearing' : ''}`, type: 'button', disabled: !owned && pet.fish < r.cost, onclick: () => {
          let result;
          change((s) => { result = P.chooseRoom(s, r.id); });
          if (result === 'ok') { sfx('win'); if (!owned) confetti(40); }
          redraw();
        } }, h('span', { class: 'prize-icon', 'aria-hidden': 'true' }, r.deco), h('b', {}, r.name),
        h('small', {}, pet.room === r.id ? '✔ Đang ở đây' : owned ? 'Bấm để chuyển vào' : `${r.cost} 🐟`));
      });
      const items = P.ITEMS.map((item) => {
        const owned = pet.owned.includes(item.id);
        const wearing = pet.wear[item.slot] === item.id;
        return h('button', { class: `shop-item ${wearing ? 'wearing' : ''}`, type: 'button', disabled: !owned && pet.fish < item.cost, onclick: () => {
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
      return [h('h2', {}, '🏠 Phòng của mèo'), h('div', { class: 'shop' }, rooms), h('h2', {}, '👗 Đồ mặc cho mèo'), h('div', { class: 'shop' }, items)];
    },
  };

  ctx.root.replaceChildren(
    h('section', { class: 'hero pet-hero' },
      scene,
      h('p', { class: 'pet-say' }, `${pet.name} ${mood.text}`),
      h('p', {}, `${P.levelTitle(lv)} · cấp ${lv} · 🔥 ${P.liveStreak(state)} ngày học liền · 🐟 ${pet.fish} cá`)),
    tabs,
    ...panels[tab]());
}

/** Bắt bóng len: bóng hiện ở chỗ ngẫu nhiên khoảng 1 giây, bấm trúng là bắt được. */
function yarnGame(ctx, back) {
  let ok = false;
  ctx.store.update((s) => { ok = P.startYarn(s); });
  if (!ok) return back();
  ctx.busy(true);
  const TOTAL = 20;
  let shown = 0;
  let caught = 0;
  const score = h('strong', {}, '0 🧶');
  const field = h('div', { class: 'yarn-field' });
  const status = h('p', { class: 'muted' }, 'Bấm vào quả bóng len nhé!');
  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => { stopped = true; ctx.busy(false); back(); } }, '✕ Thoát'), h('strong', {}, '🧶 Bắt bóng len'), score),
    h('section', { class: 'card center' }, status, field));
  let stopped = false;
  const finish = () => {
    if (stopped) return;
    stopped = true;
    let fish = 0;
    ctx.store.update((s) => { fish = P.finishYarn(s, caught); });
    ctx.busy(false);
    sfx(fish ? 'win' : 'tap');
    if (fish) confetti(60);
    ctx.root.replaceChildren(h('section', { class: 'card center pop' },
      h('p', { class: 'emoji bob' }, fish ? '🎉' : '🧶'),
      h('h2', {}, `Bắt được ${caught}/${TOTAL} quả!`),
      h('p', { class: 'meaning' }, fish ? `+${fish} 🐟` : 'Chưa đủ 4 quả để được cá, lần sau cố nhé!'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: back }, 'Về với mèo')));
  };
  const next = () => {
    if (stopped || !field.isConnected) return;
    if (shown >= TOTAL) return finish();
    shown += 1;
    const ball = h('button', { class: 'yarn', type: 'button', 'aria-label': 'Bóng len', style: `left:${Math.random() * 78}%;top:${Math.random() * 74}%` }, '🧶');
    let hit = false;
    ball.addEventListener('click', () => {
      if (hit) return;
      hit = true;
      caught += 1;
      score.textContent = `${caught} 🧶`;
      sfx('good');
      ball.classList.add('caught');
      ball.textContent = '💥';
      setTimeout(() => ball.remove(), 250);
    });
    field.append(ball);
    setTimeout(() => ball.remove(), 1150);
    setTimeout(next, 1000);
  };
  setTimeout(next, 600);
}

/** Mèo hỏi bài: nhìn hình và nghĩa tiếng Việt, chọn từ tiếng Anh đúng. */
function quizGame(ctx, back) {
  const { state } = ctx.store;
  const seen = ctx.words.filter((w) => state.words[w.id]);
  const source = seen.length >= 4 ? seen : ctx.words.slice(0, 60);
  const total = Math.min(P.quizLeft(state), source.length);
  const questions = shuffle(source).slice(0, total);
  if (!questions.length) return back();
  const pet = P.ensurePet(state);
  let index = 0;
  let won = 0;
  ctx.busy(true);

  const show = () => {
    const word = questions[index];
    const wrong = shuffle(ctx.words.filter((w) => w.en !== word.en)).slice(0, 2);
    const options = shuffle([word, ...wrong]);
    const status = h('p', { class: 'feedback', 'aria-live': 'polite' });
    let locked = false;
    ctx.root.replaceChildren(
      h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => { ctx.busy(false); back(); } }, '✕ Thoát'), h('strong', {}, `📚 ${pet.name} hỏi bài`), h('span', { class: 'pill' }, `${index + 1}/${questions.length}`)),
      h('section', { class: 'card center' },
        h('p', { class: 'emoji bob' }, word.emoji || '📝'),
        h('p', { class: 'meaning' }, `"${word.vi}" tiếng Anh là gì?`),
        h('div', { class: 'quiz-options' }, options.map((o) => h('button', { class: 'btn opt', type: 'button', onclick: (e) => {
          if (locked) return;
          locked = true;
          const right = o.en === word.en;
          let fish = 0;
          ctx.store.update((s) => {
            S.recordAnswer(s, word.id, right);
            fish = P.answerQuiz(s, right);
          });
          if (right) won += fish;
          e.currentTarget.classList.add(right ? 'right' : 'wrong');
          sfx(right ? 'good' : 'bad');
          speak(word.en);
          status.textContent = right ? `Đúng rồi: ${word.en}! +1 🐟` : `Là "${word.en}" nhé. Mình nhớ lần sau!`;
          setTimeout(() => { index += 1; if (index < questions.length) show(); else end(); }, 1700);
        } }, o.en))),
        h('button', { class: 'btn soft', type: 'button', onclick: () => speak(word.en) }, '🔊 Nghe từ'),
        status));
  };
  const end = () => {
    ctx.busy(false);
    if (won) confetti(70);
    ctx.root.replaceChildren(h('section', { class: 'card center pop' },
      h('p', { class: 'emoji bob' }, won ? '🎉' : '📚'),
      h('h2', {}, `${pet.name} học được ${won} từ mới!`),
      h('p', { class: 'meaning' }, won ? `+${won} 🐟` : 'Lần sau mình thử lại nhé!'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: back }, 'Về với mèo')));
  };
  show();
}
