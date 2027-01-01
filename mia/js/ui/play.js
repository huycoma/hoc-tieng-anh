// Đọc to và viết đúng từng từ, cùng ba trò chơi: bóng bay, lật thẻ, ghép sô cô la.
import { KID } from '../core/profiles.js';
import { h, speak, speakButton, speakPair, confetti, cheer, sfx, countdown, SLOW_RATE } from './dom.js';
import { matchSpeech, letterPuzzle, memoryDeck } from '../core/play.js';
import { listen, recognitionApi } from './listen.js';
import { scoreReading } from '../core/reading.js';
import { shuffle, norm } from '../core/util.js';


const screen = (root, { title, step, onExit, tabs }, ...body) =>
  root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: onExit }, '✕ Thoát'), h('strong', {}, title), h('span', { class: 'pill' }, step)),
    ...(tabs ? [tabs()] : []),
    ...body);

const next = (label, fn) => h('button', { class: 'btn primary wide', type: 'button', onclick: fn }, label);

/** Một lượt cho cả chặng: mode 'say' đọc to từng từ (có hiện chữ), mode 'spell' nghe rồi tự viết (giấu chữ). */
export function sayAndSpell(root, { words, mode = 'say', start = 0, tabs, onStep, onAnswer, onDone, onExit }) {
  let i = Math.min(start, words.length - 1);
  let recognition;
  const stopListening = () => { try { recognition?.abort(); } catch { /* đã dừng */ } };
  const exit = () => { stopListening(); onExit(); };

  const say = () => {
    onStep?.(i);
    const w = words[i];
    let tries = 0;
    const status = h('p', { class: 'feedback', 'aria-live': 'polite' });
    const actions = h('div');
    const goNext = () => { stopListening(); i++; if (i < words.length) say(); else onDone(); };
    const nextLabel = i + 1 < words.length ? 'Từ tiếp theo →' : 'Sang viết từ ✏️';
    // Đọc chưa được 2 lần, hoặc máy không nghe thấy gì, thì cho đi tiếp ngay để bé không bực.
    const skip = () => actions.replaceChildren(next('✅ Con đọc rồi, đi tiếp', goNext));
    const missed = () => { if (++tries >= 2) skip(); };
    const right = (target, heard) => scoreReading(target, heard).score >= 70
      || (target === w.en && matchSpeech(w.en, heard.map((x) => x.transcript)));
    const manual = (note) => {
      status.textContent = note;
      actions.replaceChildren(next('✅ Con đọc rồi', goNext));
    };
    const board = h('div', { class: 'read-score', 'aria-live': 'polite' });
    const show = (result) => board.replaceChildren(
      h('div', { class: `ring ${result.level.tone}`, style: `--p:${result.score}` }, h('b', {}, String(result.score))),
      h('p', { class: 'read-level' }, result.level.text),
      h('div', { class: 'tokens' }, result.tokens.map((t) => h('button', { class: `tok ${t.status}`, type: 'button', onclick: () => speak(t.text.replace(/[^A-Za-z'-]/g, ''), SLOW_RATE) }, t.text))),
      h('p', { class: 'muted' }, `Máy nghe là: "${result.heard}". Xanh là đúng, vàng là gần đúng, đỏ là cần đọc lại. Chạm vào từ để nghe.`));
    const buttons = [];
    const record = async (target, button, label) => {
      // Đang nghe mà bấm lần nữa: chấm luôn, không phải chờ.
      if (button.classList.contains('listening')) { recognition?.finish(); return; }
      stopListening();
      const session = listen({ enough: (heard) => (target === w.en ? right(target, heard) : scoreReading(target, heard).score >= 90) });
      recognition = session;
      buttons.forEach((b) => { b.disabled = b !== button; });
      button.classList.add('listening');
      button.textContent = '👂 Đang nghe… (bấm khi đọc xong)';
      status.textContent = `${KID} đọc đi, máy đang nghe…`;
      board.replaceChildren();
      try {
        const heard = await session.promise;
        if (!button.isConnected || recognition !== session) return;
        if (!heard.length) {
          status.textContent = `Máy chưa nghe thấy, không phải tại ${KID} đâu. Bấm đọc lại, hoặc đi tiếp nhé.`;
          skip();
        } else {
          const result = scoreReading(target, heard);
          const isWord = target === w.en;
          const ok = result.score >= 70 || (isWord && matchSpeech(w.en, heard.map((x) => x.transcript)));
          if (ok && result.score < 70) { result.score = 80; result.level = { text: 'Tốt lắm!', tone: 'good' }; result.tokens.forEach((t) => { t.status = 'ok'; }); }
          status.textContent = '';
          show(result);
          if (ok) {
            document.dispatchEvent(new CustomEvent('mia-read'));
            sfx('good');
            cheer('Đọc hay quá!');
            if (result.score >= 90) confetti();
            actions.replaceChildren(next(nextLabel, goNext));
          } else {
            missed();
          }
        }
      } catch (err) {
        if (!button.isConnected) return;
        manual(`Máy này chưa nghe được (${err?.message || 'lỗi micro'}). ${KID} đọc to cho mẹ nghe, rồi bấm nút dưới.`);
      }
      button.classList.remove('listening');
      button.textContent = label;
      buttons.forEach((b) => { b.disabled = false; });
    };
    const Api = recognitionApi();
    const micButton = (label, target, cls) => {
      const b = h('button', { class: `btn ${cls}`, type: 'button', onclick: () => record(target, b, label) }, label);
      buttons.push(b);
      return b;
    };
    const mic = micButton('🎤 Đọc từ này', w.en, 'mic');
    const micLine = micButton('🎤 Đọc cả câu', w.ex, 'soft');
    screen(root, { title: 'Đọc to lên nào', step: `${i + 1}/${words.length}`, onExit: exit, tabs },
      h('section', { class: 'card center pop' },
        h('p', { class: 'emoji bob' }, w.emoji),
        h('h2', { class: 'big' }, w.en),
        h('p', { class: 'meaning' }, w.vi),
        h('div', { class: 'row' }, speakButton(w.en), speakButton(w.en, '🐢 Nghe chậm', SLOW_RATE)),
        Api ? mic : null,
        w.ex ? h('p', { class: 'sentence' }, w.ex) : null,
        w.ex ? speakPair(w.ex) : null,
        Api && w.ex ? micLine : null,
        status, board, actions));
    if (!Api) manual(`${KID} đọc to từ này 2 lần cho mẹ nghe, rồi bấm nút dưới.`);
    speak(w.en);
  };

  const spell = () => {
    onStep?.(i);
    const w = words[i];
    let tries = 0;
    let solved = false;
    const status = h('p', { class: 'feedback', 'aria-live': 'polite' });
    const input = h('input', { class: 'answer-input', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Viết từ tiếng Anh' });
    const submit = h('button', { class: 'btn primary wide', type: 'submit' }, '📩 Nộp');
    const advance = () => { i++; if (i < words.length) spell(); else onDone(); };
    const after = h('div');
    const form = h('form', { onsubmit: (e) => {
      e.preventDefault();
      if (solved || !input.value.trim()) return;
      const ok = norm(input.value) === norm(w.en);
      if (tries === 0) onAnswer(w, ok);
      tries++;
      if (ok) {
        solved = true;
        input.disabled = submit.disabled = true;
        input.classList.add('right');
        sfx('good');
        cheer();
        confetti();
        status.textContent = 'Viết đúng chính tả rồi!';
        const btn = next(i + 1 < words.length ? 'Từ tiếp theo →' : 'Chơi trò chơi 🎮', advance);
        after.replaceChildren(btn);
        speak(w.en);
        btn.focus();
        return;
      }
      sfx('bad');
      input.classList.remove('shake');
      void input.offsetWidth; // chạy lại hiệu ứng rung
      input.classList.add('shake');
      // Tô chữ đúng vị trí để bé thấy sai chỗ nào.
      const typed = [...input.value.trim()];
      status.replaceChildren('Chưa đúng: ', ...typed.map((c, k) => h('b', { class: c.toLowerCase() === w.en[k]?.toLowerCase() ? 'good' : 'bad' }, c)));
      if (tries >= 3) after.replaceChildren(h('p', {}, 'Nhìn mẫu rồi viết lại: ', h('b', { class: 'big' }, w.en)));
      input.select();
    } }, input, submit);
    screen(root, { title: 'Nghe rồi viết', step: `${i + 1}/${words.length}`, onExit: exit, tabs },
      h('section', { class: 'card center pop' },
        h('p', { class: 'emoji bob' }, w.emoji),
        h('p', { class: 'meaning' }, w.vi),
        h('div', { class: 'row' }, speakButton(w.en), speakButton(w.en, '🐢 Nghe chậm', SLOW_RATE)),
        form, status, after));
    speak(w.en);
    setTimeout(() => input.focus(), 50);
  };

  if (mode === 'spell') spell(); else say();
}

function balloons(root, { words, pool, tabs, onAnswer, onDone, onExit }) {
  const order = shuffle(words);
  let i = 0;
  const show = () => {
    const w = order[i];
    let missed = false;
    let done = false;
    const others = shuffle(words.concat(pool).filter((x) => x.id !== w.id && norm(x.vi) !== norm(w.vi)));
    const names = new Set([w.en]);
    for (const o of others) { if (names.size === 4) break; names.add(o.en); }
    const status = h('p', { class: 'feedback', 'aria-live': 'polite' });
    const sky = h('div', { class: 'sky' }, shuffle([...names]).map((en, k) =>
      h('button', { class: `balloon c${k}`, type: 'button', onclick: (e) => {
        if (done) return;
        const el = e.currentTarget;
        if (en !== w.en) {
          if (!missed) onAnswer(w, false);
          missed = true;
          sfx('bad');
          el.classList.add('shake');
          el.disabled = true;
          status.textContent = 'Chưa phải quả này.';
          return;
        }
        done = true;
        if (!missed) onAnswer(w, true);
        el.classList.add('burst');
        sfx('good');
        cheer();
        confetti(14);
        speak(w.en);
        status.textContent = 'Bụp! Đúng rồi.';
        setTimeout(() => { if (!sky.isConnected) return; i++; if (i < order.length) show(); else onDone(); }, 1300);
      } }, h('span', {}, en))));
    screen(root, { title: '🎈 Bắn bóng chữ', step: `${i + 1}/${order.length}`, onExit, tabs },
      h('section', { class: 'card center' }, h('p', { class: 'meaning' }, `${w.emoji} ${w.vi}`), speakButton(w.en, '🔊 Nghe rồi chọn bóng'), sky, status));
    speak(w.en);
  };
  show();
}

/** Đồng hồ cho mỗi lượt: hết giờ mất 1 tim; nhanh trong 5 giây được sao nhanh. Trong bài học thì không tính giờ. */
function turnClock(clock) {
  const view = h('p', { class: 'clock' });
  let lives = clock?.lives;
  let timer;
  const restart = () => {
    if (!clock) return;
    timer?.stop();
    timer = countdown(view, clock.seconds, {
      onTick: (left) => {
        view.textContent = `⏱ ${Math.ceil(left)} giây ${'💖'.repeat(lives)}`;
        view.classList.toggle('hurry', left <= 5);
      },
      onExpire: () => {
        sfx('bad');
        if (--lives <= 0) clock.onFail();
        else restart();
      },
    });
  };
  return {
    view: clock ? view : null,
    restart,
    success() {
      if (!clock) return;
      if (timer.elapsed() <= 5) { clock.onFast(); cheer('⚡ Nhanh quá!'); }
      timer.stop();
    },
    stop: () => timer?.stop(),
  };
}

function memory(root, { words, clock, tabs, onDone, onExit }) {
  const time = turnClock(clock);
  const deck = memoryDeck(words);
  let open = [];
  let found = 0;
  const status = h('p', { class: 'feedback', 'aria-live': 'polite' }, 'Tìm từ tiếng Anh và nghĩa của nó.');
  const tiles = deck.map((card) => {
    const el = h('button', { class: 'flip', type: 'button', 'aria-label': 'Thẻ úp' },
      h('span', { class: 'flip-inner' }, h('span', { class: 'face back' }, '🍫'), h('span', { class: `face front ${card.kind}` }, card.text)));
    el.addEventListener('click', () => {
      if (open.length === 2 || el.classList.contains('show')) return;
      el.classList.add('show');
      el.setAttribute('aria-label', card.text);
      if (card.kind === 'en') speak(card.text);
      open.push({ card, el });
      if (open.length < 2) return;
      const [a, b] = open;
      if (a.card.id === b.card.id) {
        a.el.classList.add('matched');
        b.el.classList.add('matched');
        open = [];
        found++;
        sfx('good');
        cheer();
        time.success();
        if (found < words.length) time.restart();
        confetti(10);
        status.textContent = `Ghép đúng ${found}/${words.length} cặp!`;
        if (found === words.length) status.after(next('Xong rồi →', onDone));
      } else {
        setTimeout(() => {
          for (const x of [a, b]) { x.el.classList.remove('show'); x.el.setAttribute('aria-label', 'Thẻ úp'); }
          open = [];
        }, 1100);
      }
    });
    return el;
  });
  screen(root, { title: '🃏 Lật thẻ ghép đôi', step: `${words.length} cặp`, onExit, tabs },
    h('section', { class: 'card center' }, time.view, h('div', { class: 'deck' }, tiles), status));
  time.restart();
}

function chocolate(root, { words, clock, tabs, onAnswer, onDone, onExit }) {
  const time = turnClock(clock);
  const order = shuffle(words);
  let i = 0;
  const show = () => {
    const w = order[i];
    const { slots, tiles } = letterPuzzle(w.en);
    const filled = slots.map((c) => (/[a-z]/i.test(c) ? '' : c));
    let missed = false;
    const line = h('div', { class: 'slots' });
    const status = h('p', { class: 'feedback', 'aria-live': 'polite' });
    const after = h('div');
    const draw = () => line.replaceChildren(...filled.map((c) => h('span', { class: c ? 'slot full' : 'slot' }, c === ' ' ? ' ' : c)));
    const bank = h('div', { class: 'tiles' }, tiles.map((letter) =>
      h('button', { class: 'choco', type: 'button', onclick: (e) => {
        const at = filled.indexOf('');
        const el = e.currentTarget;
        if (letter.toLowerCase() !== slots[at].toLowerCase()) {
          if (!missed) onAnswer(w, false);
          missed = true;
          sfx('bad');
          el.classList.remove('shake');
          void el.offsetWidth;
          el.classList.add('shake');
          return;
        }
        filled[at] = slots[at];
        sfx('tap');
        el.disabled = true;
        el.classList.add('used');
        draw();
        if (filled.includes('')) return;
        if (!missed) onAnswer(w, true);
        sfx('good');
        cheer();
        confetti(14);
        time.success();
        speak(w.en);
        status.textContent = `${w.en}: ${w.vi}`;
        const btn = next(i + 1 < order.length ? 'Từ tiếp theo →' : 'Xong rồi →', () => { i++; if (i < order.length) show(); else onDone(); });
        after.replaceChildren(btn);
        btn.focus();
      } }, letter)));
    draw();
    screen(root, { title: '🍫 Ghép sô cô la', step: `${i + 1}/${order.length}`, onExit, tabs },
      h('section', { class: 'card center' }, h('p', { class: 'emoji bob' }, w.emoji), h('p', { class: 'meaning' }, w.vi), time.view, speakButton(w.en), line, bank, status, after));
    time.restart();
    speak(w.en);
  };
  show();
}

export const GAMES = [
  { key: 'balloons', title: '🎈 Bắn bóng chữ', run: balloons },
  { key: 'memory', title: '🃏 Lật thẻ ghép đôi', run: memory },
  { key: 'chocolate', title: '🍫 Ghép sô cô la', run: chocolate },
];
