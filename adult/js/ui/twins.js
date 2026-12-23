// Tìm hình giống nhau giữa hai bức tranh. Mỗi câu trả lời đúng cho một lượt tìm.
import * as T from '../core/twins.js';
import * as P from '../core/progress.js';
import { makeQuestion, questionHtml, speakQuestion, markAnswer } from './ask.js';
import { say, beep, stopSpeaking } from './speech.js';

export function startTwins(root, { state, day, onExit, onChange, playsLeft, usePlay }) {
  state.twins ||= { level: 1 };
  let round, found, misses, lens, combo, picked, q, timer, clock, left, over;

  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };

  // Đồng hồ chạy cả lúc đang trả lời; tạm dừng khi tắt màn hình.
  function tick() {
    if (document.hidden || over) return;
    left -= 1;
    progress();
    if (left <= 0) lose();
  }

  function stop() { clearInterval(clock); clearTimeout(timer); over = true; }

  function lose() {
    stop();
    if (state.sound) beep(false);
    root.querySelectorAll('.thing').forEach(b => { b.disabled = true; });
    root.querySelector('#panel').innerHTML = `<div class="trophy">⏰</div><h2>Hết giờ!</h2>
      <p>Bạn tìm được ${found.length}/${round.pairs} hình.${round.pairs - found.length === 1 ? ' Chỉ thiếu đúng 1 hình nữa thôi!' : ''}</p>
      <button class="btn big" data-next>Chơi lại màn ${state.twins.level}</button>`;
    root.querySelector('#panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function start() {
    stop();
    over = false;
    left = T.seconds(state.twins.level);
    clock = setInterval(tick, 1000);
    round = T.makeRound(state.twins.level);
    found = []; misses = 0; lens = 0; combo = 0; picked = null; q = makeQuestion();
    const picture = (side, label) => `
      <div class="picture scene-${round.scene.id}" data-side="${side}" aria-label="${label}">
        ${round[side].map(o => `<button class="thing" data-icon="${o.icon}" style="left:${o.x}%;top:${o.y}%;--turn:${o.turn}deg" aria-label="${T.nameOf(o.icon)[2]}"><span>${o.icon}</span></button>`).join('')}
      </div>`;
    root.innerHTML = `
      <div class="twins">
        <div class="playbar"><button class="close" data-quit aria-label="Thoát">✕</button>
          <div class="bar"><i></i></div><span class="count"></span></div>
        <p class="muted center">Màn ${state.twins.level} · ${round.scene.vi} · tìm ${round.pairs} hình · đúng +${T.BONUS}s, nhầm −${T.PENALTY}s</p>
        ${picture('top', 'Bức tranh thứ nhất')}
        ${picture('bottom', 'Bức tranh thứ hai')}
        <section class="card stage" id="panel"></section>
      </div>`;
    window.scrollTo(0, 0);
    progress();
    panel();
  }

  function progress() {
    root.querySelector('.bar i').style.width = `${found.length / round.pairs * 100}%`;
    const count = root.querySelector('.count');
    count.textContent = `⏱${Math.max(0, left)}s · ${found.length}/${round.pairs}`;
    count.classList.toggle('hurry', left <= 15);
  }

  function panel(message = '') {
    const box = root.querySelector('#panel');
    if (lens) {
      box.innerHTML = `<h2>🔍 Bạn được tìm 1 hình</h2><p class="muted">${message || 'Chạm một hình ở bức này, rồi chạm hình giống hệt ở bức kia.'}</p>
        ${combo >= 3 ? '<button class="btn ghost" data-hint>💡 Gợi ý (chuỗi 3 câu đúng)</button>' : ''}`;
    } else {
      box.innerHTML = `${message ? `<p class="bonus">${message}</p>` : ''}${questionHtml(q)}
        <p class="muted">Trả lời đúng để được tìm 1 hình${combo ? ` · chuỗi ${combo} 🔥` : ''}</p>`;
      speakQuestion(q, state.rate);
    }
  }

  const unpick = () => { picked?.classList.remove('picked'); picked = null; };

  function tap(el) {
    if (over) return;
    if (!lens) {
      const box = root.querySelector('#panel');
      box.classList.remove('nudge');
      void box.offsetWidth;
      box.classList.add('nudge');
      return box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    const side = el.parentElement.dataset.side;
    if (!picked || picked.parentElement.dataset.side === side) {
      unpick();
      picked = el;
      el.classList.add('picked');
      return;
    }
    const first = picked;
    unpick();
    lens = 0;
    q = makeQuestion();
    if (first.dataset.icon !== el.dataset.icon) {
      misses++;
      left -= T.PENALTY;
      progress();
      if (left <= 0) return lose();
      for (const b of [first, el]) { b.classList.add('miss'); setTimeout(() => b.classList.remove('miss'), 600); }
      if (state.sound) beep(false);
      return panel('Chưa giống nhau. Trả lời câu nữa để tìm tiếp.');
    }
    const [icon, en, vi] = T.nameOf(el.dataset.icon);
    found.push(icon);
    left += T.BONUS;
    for (const b of [first, el]) { b.classList.add('found'); b.disabled = true; }
    if (state.sound) say(en, state.rate);
    progress();
    if (found.length === round.pairs) { stop(); return later(win, 900); }
    panel(`${icon} ${en} · ${vi}`);
  }

  function win() {
    const level = state.twins.level;
    const stars = T.reward(misses);
    const paid = usePlay(state, 'twins', day) ? stars : 0;
    if (paid) P.finishSession(state, day, paid);
    state.twins.level = level + 1;
    onChange();
    say('Excellent! You found them all!', state.rate);
    const confetti = Array.from({ length: 30 }, (_, i) =>
      `<i style="left:${(i * 37) % 100}%;background:hsl(${(i * 47) % 360} 90% 60%);animation-delay:${(i % 8) * 0.12}s"></i>`).join('');
    root.querySelector('#panel').innerHTML = `
      <div class="confetti" aria-hidden="true">${confetti}</div>
      <div class="trophy">🏆</div><h2>Tìm đủ ${round.pairs} hình rồi!</h2>
      <p>${misses ? `Chọn nhầm ${misses} lần.` : 'Không nhầm lần nào, quá đỉnh!'}</p>
      <p class="bonus">${paid ? `+${paid} ⭐` : 'Hôm nay đã hết lượt thưởng sao.'}</p>
      <p class="muted">Còn ${playsLeft(state, 'twins', day)} màn được thưởng sao hôm nay.</p>
      <button class="btn big" data-next>Sang màn ${level + 1} ▶</button>`;
    root.querySelector('#panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  root.onclick = e => {
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    const d = el.dataset;
    if ('quit' in d) { stop(); stopSpeaking(); return onExit(); }
    if ('next' in d) return start();
    if ('again' in d) return say(q.item.en, state.rate);
    if (d.icon) return tap(el);
    if ('hint' in d) {
      const icon = round.shared.find(i => !found.includes(i));
      root.querySelectorAll(`.thing[data-icon="${icon}"]`).forEach(b => { b.classList.add('hint'); setTimeout(() => b.classList.remove('hint'), 1800); });
      combo = 0;
      return el.remove();
    }
    if (el.classList.contains('choice') && !lens && !over) {
      const ok = markAnswer(root.querySelector('#panel'), el);
      if (state.sound) beep(ok);
      combo = ok ? combo + 1 : 0;
      later(() => {
        if (over) return;
        if (ok) lens = 1; else q = makeQuestion();
        panel();
      }, ok ? 700 : 1700);
    }
  };

  start();
}
