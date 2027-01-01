// Màn chơi: chạy lần lượt từng bước của một buổi học.
import { options, shuffle } from '../core/course.js';
import { scoreReading } from '../core/reading.js';
import { say, beep, listen, stopListening, finishListening, canListen, micMessage } from './speech.js';
import { esc } from './screens.js';
import { ringHtml, tokensHtml } from './scorecard.js';

const PASS = 70;

export function startPlay(root, { steps, state, onAnswer, onFinish, onQuit }) {
  const queue = [...steps];
  let at = 0;
  let right = 0;
  let asked = 0;
  let step = null;
  let locked = false;
  let built = [];
  let bank = [];
  let token = 0; // đổi mỗi khi sang bước khác, để bỏ kết quả nghe đến trễ

  // Khung màn chơi chỉ dựng một lần, mỗi bước chỉ đổi phần ruột nên không bị nháy.
  root.innerHTML = `
    <div class="play">
      <div class="playbar">
        <button class="close" data-quit aria-label="Thoát">✕</button>
        <div class="bar"><i id="fill"></i></div>
        <span id="count"></span>
      </div>
      <section class="card stage" id="stage"></section>
      <div id="result" role="status"></div>
    </div>`;
  const $ = sel => root.querySelector(sel);
  const stage = $('#stage');

  const speakIt = text => say(text, state.rate);
  const speaker = text => `
    <div class="listen">
      <button class="btn ghost" data-say="${esc(text)}" data-speed="normal">🔊 Nghe vừa</button>
      <button class="btn ghost" data-say="${esc(text)}" data-speed="slow">🐢 Nghe chậm</button>
    </div>`;
  const choices = list =>
    `<div class="choices">${list.map(([text, ok]) => `<button class="choice" data-ok="${ok ? 1 : 0}">${esc(text)}</button>`).join('')}</div>`;

  const views = {
    learn: ({ phrase }) => ({
      title: 'Câu mới: chạm thẻ để xem nghĩa',
      html: `
        <button class="flip" data-flip>
          <span class="face front"><b>${esc(phrase.en)}</b><small>Chạm để lật</small></span>
          <span class="face back"><b>${esc(phrase.vi)}</b><small>${esc(phrase.tip)}</small></span>
        </button>
        ${speaker(phrase.en)}
        ${canListen
          ? `<button class="btn mic" data-mic>🎤 Thử đọc câu này</button>
             <div id="heard" class="heard"></div>`
          : ''}
        <button class="btn big" data-next>Nhớ rồi, tiếp →</button>`,
      auto: phrase.en,
    }),
    meaning: ({ phrase }) => ({
      title: 'Câu này nghĩa là gì?',
      html: `<p class="prompt">${esc(phrase.en)}</p>${speaker(phrase.en)}
        ${choices(options(phrase).map(p => [p.vi, p.id === phrase.id]))}`,
      auto: phrase.en,
    }),
    english: ({ phrase }) => ({
      title: 'Nói câu này bằng tiếng Anh',
      html: `<p class="prompt">${esc(phrase.vi)}</p>
        ${choices(options(phrase).map(p => [p.en, p.id === phrase.id]))}`,
    }),
    listen: ({ phrase }) => ({
      title: 'Nghe rồi chọn câu đúng',
      html: `${speaker(phrase.en, 'huge')}
        ${choices(options(phrase).map(p => [p.en, p.id === phrase.id]))}`,
      auto: phrase.en,
    }),
    build: ({ phrase }) => {
      const parts = phrase.en.split(' ');
      bank = shuffle(parts.map((word, i) => ({ word, i })));
      if (bank.every((b, i) => b.word === parts[i])) bank.reverse();
      built = [];
      return {
        title: 'Xếp các từ thành câu',
        html: `<p class="prompt">${esc(phrase.vi)}</p>
          <div class="slot" id="slot" aria-label="Câu bạn xếp"></div>
          <div class="bank" id="bank"></div>
          <button class="btn big" data-check disabled>Kiểm tra</button>`,
      };
    },
    speak: ({ phrase }) => ({
      title: 'Đọc to câu này',
      html: `<p class="prompt" id="line">${esc(phrase.en)}</p><p class="muted">${esc(phrase.vi)}</p>${speaker(phrase.en)}
        ${canListen
          ? `<button class="btn big mic" data-mic>🎤 Bấm rồi đọc</button>
             <div id="heard" class="heard"></div>
             <button class="btn ghost" data-skip>Bỏ qua câu này</button>`
          : `<p class="muted">Máy này chưa có nhận giọng nói. Bạn đọc to rồi bấm nút bên dưới.</p>
             <button class="btn big" data-self>✓ Tôi đã đọc to rồi</button>`}`,
      auto: phrase.en,
    }),
    talk: ({ turn: [line, vi, good, ...bad] }) => ({
      title: 'Hội thoại: bạn đáp thế nào?',
      html: `<div class="bubble"><span class="who">🧑</span><div><b>${esc(line)}</b><small>${esc(vi)}</small></div></div>
        ${speaker(line)}
        ${choices(shuffle([[good, true], ...bad.map(b => [b, false])]))}`,
      auto: line,
    }),
  };

  function show() {
    token++;
    stopListening();
    step = queue[at];
    if (!step) return onFinish({ right, asked });
    locked = false;
    const view = views[step.type](step);
    $('#fill').style.width = `${at / queue.length * 100}%`;
    $('#count').textContent = `${at + 1}/${queue.length}`;
    $('#result').innerHTML = '';
    stage.innerHTML = `
      ${step.review ? '<p class="tag">🔁 Ôn lại</p>' : step.retry ? '<p class="tag">Thử lại nhé</p>' : ''}
      <h2>${view.title}</h2>
      ${view.html}`;
    stage.classList.remove('in');
    void stage.offsetWidth;
    stage.classList.add('in');
    if (step.type === 'build') drawWords();
    if (view.auto) speakIt(view.auto);
    window.scrollTo(0, 0);
  }

  function drawWords() {
    const chip = (b, from) => `<button class="word" data-from="${from}" data-i="${b.i}">${esc(b.word)}</button>`;
    $('#slot').innerHTML = built.map(b => chip(b, 'slot')).join('');
    $('#bank').innerHTML = bank.map(b => chip(b, 'bank')).join('');
    $('[data-check]').disabled = bank.length > 0;
  }

  function judge(ok, detail, html) {
    if (locked) return;
    locked = true;
    token++;
    stopListening();
    asked++;
    if (ok) right++;
    if (state.sound) beep(ok);
    if (step.phrase) onAnswer(step.phrase.id, ok);
    // Câu sai được hỏi lại một lần ở cuối buổi.
    if (!ok && !step.retry) queue.push({ ...step, retry: true, review: false });
    const answerText = step.phrase ? step.phrase.en : step.turn[2];
    $('#result').innerHTML = `
      <div class="result ${ok ? 'good' : 'bad'}">
        <b>${ok ? ['Chuẩn luôn! 🎉', 'Quá đỉnh! ✨', 'Đúng rồi! 👏'][right % 3] : 'Chưa đúng, không sao 💪'}</b>
        ${html || `<p>${esc(detail || answerText)}</p>`}
        <button class="btn big white" data-next>Tiếp tục →</button>
      </div>`;
    root.querySelectorAll('.choice').forEach(c => {
      c.disabled = true;
      if (c.dataset.ok === '1') c.classList.add('right');
    });
    $('#result [data-next]').focus({ preventScroll: true });
  }

  async function record() {
    const button = $('[data-mic]');
    const note = $('#heard');
    // Đang nghe mà bấm lần nữa: chấm luôn.
    if (button.dataset.busy) return finishListening();
    const mine = token;
    button.dataset.busy = '1';
    button.textContent = '⏳ Chuẩn bị...';
    try {
      const heard = await listen(() => {
        if (mine !== token) return;
        button.textContent = '👂 Đang nghe (bấm khi đọc xong)';
        button.classList.add('live');
      }, list => scoreReading(step.phrase.en, list).score >= 90);
      if (mine !== token) return;
      const result = scoreReading(step.phrase.en, heard);
      if (!heard.length) {
        note.textContent = 'Máy chưa nghe thấy. Đọc lại, hoặc bấm đi tiếp nhé.';
      } else if (step.type === 'learn') {
        // Học câu mới: chỉ luyện đọc thử, có điểm nhưng không tính đúng/sai.
        note.innerHTML = `${ringHtml(result)}<div class="tokens">${tokensHtml(result.tokens)}</div>`;
      } else if (result.score >= PASS) {
        button.disabled = true;
        button.classList.remove('live');
        button.textContent = '✓ Đã đọc';
        return judge(true, null, `<div class="onlight">${ringHtml(result)}<div class="tokens">${tokensHtml(result.tokens)}</div></div>`);
      } else {
        $('#line').innerHTML = tokensHtml(result.tokens);
        note.innerHTML = ringHtml(result);
      }
    } catch (err) {
      if (mine !== token) return;
      note.textContent = micMessage(err);
    }
    delete button.dataset.busy;
    button.classList.remove('live');
    button.textContent = '🎤 Đọc lại';
  }

  root.onclick = e => {
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    const data = el.dataset;
    if ('quit' in data) { token++; stopListening(); return onQuit(); }
    if ('say' in data) {
      if (data.speed === 'slow') return say(data.say, 0.55);
      if (data.speed === 'normal') return say(data.say, 1);
      return speakIt(data.say);
    }
    if ('flip' in data) return el.classList.toggle('turned');
    if ('next' in data || 'skip' in data) { stopListening(); at++; return show(); }
    if ('mic' in data) return record();
    if ('self' in data) return judge(true, step.phrase.vi);
    if ('check' in data) {
      const made = built.map(b => b.word).join(' ');
      return judge(made === step.phrase.en, step.phrase.en);
    }
    if (el.classList.contains('choice')) {
      const ok = data.ok === '1';
      if (!ok) el.classList.add('wrong');
      return judge(ok);
    }
    if (el.classList.contains('word') && !locked) {
      const [from, to] = data.from === 'bank' ? [bank, built] : [built, bank];
      const i = from.findIndex(b => b.i === Number(data.i));
      to.push(...from.splice(i, 1));
      drawWords();
    }
  };

  show();
}
