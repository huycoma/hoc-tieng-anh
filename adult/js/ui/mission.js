// Chơi một tình huống: nghe người ta nói, chọn câu đáp. Sai mất một mạng.
import { LIVES, pickRun } from '../core/mission.js';
import { shuffle } from '../core/course.js';
import { say, beep } from './speech.js';
import { esc } from './screens.js';

export function startMission(root, { mission, state, onFinish, onQuit }) {
  const run = pickRun(mission);
  let at = 0;
  let lives = LIVES;
  let right = 0;
  let locked = false;

  function show() {
    const [line, vi, good, ...bad] = run[at];
    locked = false;
    root.innerHTML = `
      <div class="play">
        <div class="playbar">
          <button class="close" data-quit aria-label="Thoát">✕</button>
          <div class="bar"><i style="width:${at / run.length * 100}%"></i></div>
          <span aria-label="Còn ${lives} mạng">${'❤️'.repeat(lives)}${'🤍'.repeat(LIVES - lives)}</span>
        </div>
        <section class="card stage in">
          <h2>${mission.icon} ${mission.vi}</h2>
          <div class="bubble"><span class="who">${mission.who}</span><div><b>${esc(line)}</b><small hidden>${esc(vi)}</small></div></div>
          <div class="listen"><button class="btn ghost" data-again>🔊 Nghe lại</button><button class="btn ghost" data-vi>Xem nghĩa</button></div>
          <div class="choices">${shuffle([[good, 1], ...bad.map(b => [b, 0])]).map(([text, ok]) => `<button class="choice" data-ok="${ok}">${esc(text)}</button>`).join('')}</div>
        </section>
        <div id="result" role="status"></div>
      </div>`;
    window.scrollTo(0, 0);
    say(line, state.rate);
  }

  function answer(el) {
    if (locked) return;
    locked = true;
    const ok = el.dataset.ok === '1';
    const [, vi, good] = run[at];
    if (ok) right++; else { lives--; el.classList.add('wrong'); }
    if (state.sound) beep(ok);
    root.querySelectorAll('.choice').forEach(c => { c.disabled = true; if (c.dataset.ok === '1') c.classList.add('right'); });
    root.querySelector('.bubble small').hidden = false;
    root.querySelector('#result').innerHTML = `
      <div class="result ${ok ? 'good' : 'bad'}">
        <b>${ok ? 'Đúng rồi! 👏' : lives ? 'Mất một mạng 💔' : 'Hết mạng rồi 💔'}</b>
        <p>${esc(good)}</p>
        <button class="btn big white" data-next>Tiếp tục →</button>
      </div>`;
    say(good, state.rate);
  }

  function end() {
    const won = lives > 0;
    const xp = onFinish({ right, won });
    root.innerHTML = `
      <section class="card party">
        <div class="trophy">${won ? '🎉' : '😅'}</div>
        <h1>${won ? mission.win : mission.lose}</h1>
        <p>Đúng ${right} câu · còn ${lives} mạng · +${xp} điểm</p>
        <button class="btn big" data-retry>${won ? 'Chơi lại' : 'Thử lại ngay'}</button>
        <button class="btn ghost" data-quit>Về trang chính</button>
      </section>`;
  }

  root.onclick = e => {
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    if ('quit' in el.dataset) return onQuit();
    if ('retry' in el.dataset) return startMission(root, { mission, state, onFinish, onQuit });
    if ('again' in el.dataset) return say(run[at][0], state.rate);
    if ('vi' in el.dataset) { root.querySelector('.bubble small').hidden = false; return; }
    if ('next' in el.dataset) { at++; return lives && at < run.length ? show() : end(); }
    if (el.classList.contains('choice')) answer(el);
  };

  show();
}
