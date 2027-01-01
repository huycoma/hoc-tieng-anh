// Mia làm cô giáo: đọc lệnh cho các bạn thú, bắt quả tang bạn nào làm sai, khen khi cả lớp ngoan.
import { h, speak, sfx, confetti } from './dom.js';
import * as P from '../core/pet.js';
import { planClass, LEVELS, PASS_MISTAKES } from '../core/classroom.js';
import { matchCommand } from '../core/reading.js';
import { listen, recognitionApi } from './listen.js';
import { friendHtml } from './pals.js';

// Lớp chưa đủ bạn đã ấp thì mượn thêm các bạn này.
const GUESTS = ['panda-bow', 'puppy', 'chick-flower', 'frog-prince', 'moon-bunny', 'bunny-bow', 'bear-berry', 'koala-flower'];

const shuffled = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const opened = (ctx) => P.ensurePet(ctx.store.state).classLv || 1;

const screen = (ctx, title, side, onExit, ...body) => ctx.root.replaceChildren(
  h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: onExit }, '✕ Thoát'), h('strong', {}, title), h('span', {}, side)),
  h('section', { class: 'card center fashion' }, ...body));

/** Chọn lớp để dạy. Dạy tốt lớp cao nhất đang mở thì mở lớp kế. */
export function classroom(ctx, back) {
  const top = opened(ctx);
  screen(ctx, '🏫 Lớp học siêu quậy', `Lớp ${top}/${LEVELS.length}`, back,
    h('div', { class: 'fish-levels' }, LEVELS.map((lv) => h('button', { type: 'button', class: `fish-level ${lv.n > top ? 'locked' : ''}`, disabled: lv.n > top, onclick: () => lesson(ctx, back, lv) },
      h('span', { class: 'fl-icon', 'aria-hidden': 'true' }, lv.n > top ? '🔒' : lv.n < top ? '🏅' : '🏫'),
      h('b', {}, `${lv.n}. ${lv.name}`),
      h('small', {}, `${lv.pupils} bạn · ${lv.words} lệnh${lv.bad > 1 ? ` · tới ${lv.bad} bạn quậy` : ''}${lv.seconds ? ` · ⏱ ${lv.seconds}s` : ''}`)))));
}

function lesson(ctx, back, level) {
  const owned = shuffled(P.ensurePet(ctx.store.state).friends);
  const ids = [...new Set([...owned, ...shuffled(GUESTS)])].slice(0, level.pupils);
  const friends = ids.map((id) => P.FRIENDS.find((f) => f.id === id));
  const plan = planClass(level);
  let at = 0;
  let stars = 0;
  let mistakes = 0;
  let canHear = Boolean(recognitionApi());
  let deaf = 0; // số lần liền máy không nghe ra
  let hearing = null;
  let round = 0; // đổi mỗi khi sang lệnh khác, để bỏ kết quả nghe đến trễ
  let alive = true;
  let timer = 0;
  const quit = () => { alive = false; clearInterval(timer); hearing?.abort(); };
  const leave = () => { quit(); classroom(ctx, back); };
  const frame = (...body) => screen(ctx, `🏫 ${level.name}`, `⭐ ${stars}/${level.rounds}`, leave, ...body);

  function next() {
    const { action, naughty, wrong } = plan[at];
    const mine = (round += 1);
    let started = false;
    let judging = false;
    const caught = new Set();
    const info = h('p', { class: 'order' }, `Lệnh ${at + 1}/${level.rounds}: Cô giáo Mia ra lệnh nào!`);
    const after = h('div', {});
    const pupils = friends.map((f, i) => {
      const body = h('span', { class: 'pupil-body' });
      body.innerHTML = friendHtml(f);
      return h('button', { type: 'button', class: 'pupil', 'aria-label': f.name, onclick: () => tap(i) }, h('i', {}), body);
    });
    const bubble = (i, text) => { pupils[i].querySelector('i').textContent = text; };
    const BUBBLE = { sleep: '💤', cry: '💧', laugh: 'Ha ha!', clap: '👏', fly: '☁️', run: '💨' };
    const act = (i, key) => {
      pupils[i].className = `pupil do-${key}`;
      bubble(i, BUBBLE[key] || '');
    };

    const finishRound = (star) => {
      judging = false;
      clearInterval(timer);
      if (star) { stars += 1; sfx('win'); confetti(40); }
      at += 1;
      after.replaceChildren(h('button', { class: 'btn primary wide', type: 'button', onclick: () => (at < level.rounds ? next() : end()) }, at < level.rounds ? 'Lệnh tiếp ➜' : '🏆 Nhận bằng khen'));
      ctx.root.querySelector('header span').textContent = `⭐ ${stars}/${level.rounds}`;
    };

    const fix = (i) => { act(i, action.key); bubble(i, 'Sorry!'); };

    function tap(i) {
      if (!judging || caught.has(i)) return;
      if (!naughty.includes(i)) { mistakes += 1; sfx('bad'); bubble(i, 'Not me!'); speak('Not me!'); return; }
      caught.add(i);
      fix(i);
      sfx('good');
      speak('Sorry, teacher!');
      if (caught.size < naughty.length) { info.textContent = `👀 Còn ${naughty.length - caught.size} bạn quậy nữa!`; return; }
      info.textContent = '🕵️ Cô giáo bắt được hết rồi!';
      finishRound(true);
    }

    const countDown = () => {
      let left = level.seconds;
      timer = setInterval(() => {
        if (!alive || mine !== round) return clearInterval(timer);
        left -= 1;
        if (left > 0) { info.textContent = `👀 Ai làm sai? ⏱ ${left}`; return; }
        mistakes += 1;
        sfx('bad');
        naughty.filter((i) => !caught.has(i)).forEach((i) => { fix(i); bubble(i, 'Hi hi!'); });
        info.textContent = '⏰ Hết giờ, bạn quậy trốn mất rồi!';
        finishRound(false);
      }, 1000);
    };

    const obey = () => {
      if (started || mine !== round || !alive) return;
      started = true;
      controls.replaceChildren();
      document.dispatchEvent(new Event('mia-read'));
      sfx('good');
      pupils.forEach((_, i) => {
        const k = naughty.indexOf(i);
        act(i, k < 0 ? action.key : wrong[k].key);
      });
      judging = true;
      if (naughty.length) {
        info.textContent = naughty.length > 1 ? `👀 Có ${naughty.length} bạn làm sai. Bắt hết nhé!` : '👀 Ai làm sai? Bấm vào bạn đó!';
        if (level.seconds) countDown();
        return;
      }
      info.textContent = '🥰 Cả lớp làm đúng! Khen các bạn đi cô giáo';
      after.replaceChildren(h('button', { class: 'btn primary wide', type: 'button', onclick: () => {
        speak('Good job!');
        pupils.forEach((_, i) => bubble(i, 'Yay!'));
        finishRound(true);
      } }, '👏 Good job!'));
    };

    const mic = h('button', { type: 'button', class: 'btn primary wide', onclick: async () => {
      if (started) return;
      if (hearing) { hearing.finish(); return; }
      mic.textContent = '👂 Đang nghe… (bấm khi nói xong)';
      let heard = [];
      try {
        hearing = listen({ enough: (list) => Boolean(matchCommand(list, [action])) });
        heard = await hearing.promise;
      } catch { canHear = false; }
      hearing = null;
      if (!alive || mine !== round || started) return;
      mic.textContent = '🎤 Bấm rồi ra lệnh';
      if (matchCommand(heard, [action])) { deaf = 0; return obey(); }
      // Máy nghe không ra thì không để bé kẹt: hiện ngay nút đọc to rồi bấm.
      deaf += 1;
      info.textContent = '🙉 Máy chưa nghe ra. Bấm đọc lại, hoặc đọc to rồi bấm nút dưới nhé!';
      if (!canHear) mic.hidden = true;
      self.hidden = false;
    } }, '🎤 Bấm rồi ra lệnh');
    const self = h('button', { type: 'button', class: 'btn soft wide', onclick: () => { hearing?.abort(); obey(); } }, `📣 Mia đã đọc to "${action.en}"`);
    mic.hidden = !canHear;
    // Máy đã không nghe ra hai lần liền thì đưa nút đọc to ra từ đầu.
    self.hidden = canHear && deaf < 2;
    const controls = h('div', {}, mic, self);

    frame(info, h('div', { class: `class-room ${level.pupils > 4 ? 'big' : level.pupils > 3 ? 'four' : ''}` }, pupils),
      h('button', { type: 'button', class: 'class-card', onclick: () => speak(action.en) }, h('span', {}, action.icon), h('b', {}, action.en), h('small', {}, '🔊 Bấm để nghe')),
      controls, after);
  }

  function end() {
    const pass = mistakes <= PASS_MISTAKES;
    const newClass = pass && level.n === opened(ctx) && level.n < LEVELS.length;
    let fish = 0;
    ctx.store.update((s) => {
      fish = P.finishStyle(s);
      if (newClass) P.ensurePet(s).classLv = level.n + 1;
    });
    sfx('win'); confetti(newClass ? 200 : 120); speak(pass ? 'You are the best teacher!' : 'Good try, teacher!');
    frame(h('p', { class: 'emoji bob' }, pass ? '🏆' : '💪'), h('h2', {}, pass ? 'Best Teacher: Mia!' : 'Lớp này quậy quá!'),
      h('p', { class: 'serve-say' }, `${'⭐'.repeat(stars)}${fish ? ` +${fish} 🐟` : ''}`),
      h('p', { class: 'muted' }, newClass ? `🔓 Mở lớp mới: ${LEVELS[level.n].name}!` : pass ? 'Cô giáo giỏi quá!' : `Sai không quá ${PASS_MISTAKES} lần thì được lên lớp.`),
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => { quit(); lesson(ctx, back, newClass ? LEVELS[level.n] : level); } }, newClass ? '➜ Dạy lớp mới' : '🔁 Dạy lại lớp này'),
      h('button', { class: 'btn soft wide', type: 'button', onclick: leave }, 'Chọn lớp khác'));
  }

  next();
}
