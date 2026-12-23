// Xếp khối: chơi thoải mái, tiếng Anh chỉ hỏi khi cần cứu ván hoặc xin thêm bom. Ván đang chơi được lưu lại.
import * as B from '../core/blocks.js';
import * as P from '../core/progress.js';
import { makeQuestion, questionHtml, speakQuestion, markAnswer } from './ask.js';
import { say, beep, stopSpeaking } from './speech.js';

const CHEERS = ['', 'Good!', 'Great!', 'Excellent!', 'Amazing!', 'Unbelievable!'];

export function startBlocks(root, { state, day, onExit, onChange }) {
  const store = state.blocks ||= { best: 0, day: 0, today: 0, game: null };
  if (store.day !== day) { store.day = day; store.today = 0; }
  const g = store.game ||= B.newGame();
  let picked = null;   // khối đang chọn
  let aiming = false;  // đang ngắm bom
  let drag = null;
  let quiz = null;
  let timer = 0;

  root.innerHTML = `
    <div class="blocks">
      <div class="playbar"><button class="close" data-quit aria-label="Thoát">✕</button>
        <div class="scorebox"><b class="pts"></b><small class="best"></small></div><span class="chip stars"></span></div>
      <div class="bar"><i></i></div><p class="muted center goal"></p>
      <div class="board-wrap"><div class="board">${'<i></i>'.repeat(B.N * B.N)}</div><p class="cheer" aria-live="polite"></p></div>
      <div class="hand"></div>
      <div class="row center"><button class="btn ghost" data-bomb></button><button class="btn ghost" data-earn>➕ Kiếm bom</button></div>
      <div class="sheet" hidden></div>
    </div>`;
  window.scrollTo(0, 0);
  const $ = s => root.querySelector(s);
  const board = $('.board');
  const cells = [...board.children];

  const mini = piece => {
    const shape = B.SHAPES[piece.s];
    const w = Math.max(...shape.map(c => c[0])) + 1;
    const h = Math.max(...shape.map(c => c[1])) + 1;
    return `<span class="piece" style="--w:${w};--h:${h}">${shape.map(([x, y]) => `<i class="c${piece.c}" style="grid-area:${y + 1}/${x + 1}"></i>`).join('')}</span>`;
  };

  function draw() {
    g.board.forEach((c, i) => { cells[i].className = c ? `c${c}` : ''; });
    $('.hand').innerHTML = g.hand.map((p, i) => p
      ? `<button class="slotp ${picked === i ? 'on' : ''} ${B.anyFit(g.board, B.SHAPES[p.s]) ? '' : 'dead'}" data-piece="${i}" aria-label="Khối ${i + 1}">${mini(p)}</button>`
      : '<span class="slotp"></span>').join('');
    $('.pts').textContent = g.score;
    $('.best').textContent = g.score > store.best ? '🔥 Kỷ lục mới!' : `Kỷ lục ${store.best}`;
    $('.stars').textContent = `⭐ ${P.starsLeft(state)}`;
    $('.bar i').style.width = `${(g.score % B.STEP) / B.STEP * 100}%`;
    $('.goal').textContent = store.today >= B.DAY_CAP ? 'Đã nhận đủ sao hôm nay, giờ đua kỷ lục thôi!'
      : `Còn ${B.STEP - (g.score % B.STEP)} điểm nữa được ${B.STAR} ⭐`;
    $('[data-bomb]').textContent = `💣 Bom (${g.bombs})`;
    $('[data-bomb]').classList.toggle('armed', aiming);
  }

  function cheer(text) {
    const el = $('.cheer');
    el.textContent = text;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  function finishMove() {
    const stars = B.starsDue(g, store.today);
    if (stars) { store.today += stars; P.finishSession(state, day, stars); cheer(`+${stars} ⭐`); }
    onChange();
    draw();
    if (B.stuck(g)) timer = setTimeout(over, 600);
  }

  function put(x, y) {
    const before = store.best;
    const result = B.place(g, picked, x, y);
    if (!result) return false;
    picked = null;
    if (state.sound) beep(true);
    if (result.lines) {
      const word = CHEERS[Math.min(CHEERS.length - 1, result.lines + g.combo - 1)];
      cheer(`${word} +${result.gain}${g.combo > 1 ? ` · x${g.combo}` : ''}`);
      if (state.sound) say(word, state.rate);
    }
    finishMove();
    for (const i of result.cleared) { cells[i].classList.add('boom'); setTimeout(() => cells[i].classList.remove('boom'), 450); }
    if (before && g.score > before && g.score - result.gain <= before) cheer('🏆 New record!');
    return true;
  }

  function over() {
    store.best = Math.max(store.best, g.score);
    onChange();
    const left = B.REVIVES - g.revives;
    sheet(`<h2>Hết chỗ rồi!</h2><p class="score10">${g.score}</p><p class="muted">Kỷ lục của bạn: ${store.best}</p>
      ${left ? `<button class="btn big" data-revive>🛟 Trả lời 3 câu để cứu ván (còn ${left})</button>` : ''}
      ${g.bombs ? '<button class="btn ghost" data-bomb>💣 Dùng bom</button>' : ''}
      <button class="btn ${left ? 'ghost' : 'big'}" data-new>Ván mới</button>`);
  }

  const sheet = html => { const el = $('.sheet'); el.innerHTML = `<section class="card">${html}</section>`; el.hidden = false; };
  const closeSheet = () => { $('.sheet').hidden = true; quiz = null; };

  // Làm đủ `need` câu đúng thì nhận thưởng.
  function ask(need, title, done) {
    quiz = { need, right: 0, title, done, q: makeQuestion() };
    showQuestion();
  }
  function showQuestion() {
    sheet(`<div id="quiz" class="stage"><h2>${quiz.title} ${quiz.right}/${quiz.need}</h2>${questionHtml(quiz.q)}
      <button class="btn ghost" data-close>Đóng</button></div>`);
    speakQuestion(quiz.q, state.rate);
  }

  // Ô trên bảng mà góc trái trên của khối sẽ rơi vào, theo vị trí ngón tay.
  function cellAt(px, py, shape) {
    const box = board.getBoundingClientRect();
    const size = box.width / B.N;
    const w = shape ? Math.max(...shape.map(c => c[0])) + 1 : 1;
    const h = shape ? Math.max(...shape.map(c => c[1])) + 1 : 1;
    return [Math.round((px - box.left) / size - w / 2), Math.round((py - box.top) / size - h / 2)];
  }
  const clearGhost = () => cells.forEach(c => c.classList.remove('ghost'));
  function ghost(x, y, shape) {
    clearGhost();
    if (B.fits(g.board, shape, x, y)) for (const [dx, dy] of shape) cells[(y + dy) * B.N + x + dx].classList.add('ghost');
  }

  function move(e) {
    if (!drag) return;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.moved = true;
    if (!drag.moved) return;
    const lift = e.pointerType === 'touch' ? 80 : 30; // nhấc khối lên trên ngón tay cho dễ nhìn
    drag.el.style.transform = `translate(${e.clientX}px, ${e.clientY - lift}px) translate(-50%, -50%)`;
    drag.el.hidden = false;
    drag.at = cellAt(e.clientX, e.clientY - lift, drag.shape);
    ghost(...drag.at, drag.shape);
  }
  function drop() {
    if (!drag) return;
    const { el, moved, at, index } = drag;
    drag = null;
    el.remove();
    clearGhost();
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', drop);
    window.removeEventListener('pointercancel', drop);
    if (moved) { picked = index; if (!at || !put(...at)) { picked = null; draw(); } return; }
    picked = picked === index ? null : index; // chạm: chọn khối, rồi chạm ô trên bảng
    draw();
  }

  root.onpointerdown = e => {
    const slot = e.target.closest('[data-piece]');
    if (!slot || drag) return;
    e.preventDefault();
    const index = Number(slot.dataset.piece);
    const el = document.createElement('div');
    el.className = 'flying';
    el.hidden = true;
    el.style.setProperty('--cell', `${board.clientWidth / B.N - 3}px`);
    el.innerHTML = mini(g.hand[index]);
    document.body.append(el);
    aiming = false;
    drag = { index, el, shape: B.SHAPES[g.hand[index].s], sx: e.clientX, sy: e.clientY, moved: false };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);
  };

  root.onclick = e => {
    const cell = e.target.closest('.board > i');
    if (cell) {
      const i = cells.indexOf(cell);
      const [x, y] = [i % B.N, Math.floor(i / B.N)];
      if (aiming && B.bomb(g, x, y)) { aiming = false; cheer('💥 Boom!'); return finishMove(); }
      if (picked !== null) put(x, y);
      return;
    }
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    const d = el.dataset;
    if ('quit' in d) {
      clearTimeout(timer);
      stopSpeaking();
      store.best = Math.max(store.best, g.score);
      onChange();
      root.onpointerdown = null;
      return onExit();
    }
    if ('bomb' in d) {
      closeSheet();
      if (!g.bombs) return cheer('Hết bom, kiếm thêm nhé');
      aiming = !aiming;
      picked = null;
      if (aiming) cheer('Chạm vào bảng để nổ 3×3');
      return draw();
    }
    if ('earn' in d) return ask(2, '💣 Đúng 2 câu được 1 bom', () => { g.bombs += 1; closeSheet(); cheer('+1 💣'); finishMove(); });
    if ('revive' in d) return ask(3, '🛟 Cứu ván', () => { B.revive(g); closeSheet(); cheer('Saved!'); finishMove(); });
    if ('new' in d) { store.game = null; onChange(); return startBlocks(root, { state, day, onExit, onChange }); }
    if ('close' in d) { closeSheet(); if (B.stuck(g)) over(); return; }
    if ('again' in d) return say(quiz.q.item.en, state.rate);
    if (el.classList.contains('choice') && quiz) {
      const current = quiz;
      const ok = markAnswer($('#quiz'), el);
      if (state.sound) beep(ok);
      if (ok) current.right++;
      timer = setTimeout(() => {
        if (quiz !== current) return;
        if (current.right >= current.need) return current.done();
        current.q = makeQuestion();
        showQuestion();
      }, ok ? 600 : 1700);
    }
  };

  draw();
  if (B.stuck(g)) over();
}
