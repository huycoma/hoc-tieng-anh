// Phòng luyện đọc: nghe mẫu, đọc thử, nhận điểm từng từ. Làm đi làm lại đến khi chuẩn.
import { itemsOf } from '../core/library.js';
import { scoreReading } from '../core/reading.js';
import { say, listen, stopListening, finishListening, canListen, micMessage } from './speech.js';
import { esc } from './screens.js';
import { ringHtml, tokensHtml } from './scorecard.js';

const tone = n => (n >= 90 ? 'great' : n >= 75 ? 'good' : n >= 50 ? 'fair' : 'low');

export function startReader(root, { state, topic, onScore, onExit }) {
  let kind = 'phrases';
  let at = null;
  let token = 0;

  const items = () => itemsOf(topic.id, kind);
  const best = id => state.reads[id]?.best;
  const $ = sel => root.querySelector(sel);
  const plain = item => item.en.split(/\s+/).map(text => ({ text, status: 'idle' }));

  function list() {
    const rows = items().map((item, i) => {
      const b = best(item.id);
      return `<li><button class="ritem" data-open="${i}">
        <span class="sc ${b === undefined ? 'none' : tone(b)}">${b === undefined ? '–' : b}</span>
        <span><b>${esc(item.en)}</b><small>${esc(item.vi)}</small></span></button></li>`;
    }).join('');
    root.innerHTML = `
      <div class="reader">
        <div class="playbar">
          <button class="close" data-back aria-label="Quay lại">←</button>
          <h2>${topic.icon} ${esc(topic.vi)}</h2>
        </div>
        <div class="seg" role="group" aria-label="Loại bài luyện">
          <button data-kind="phrases" aria-pressed="${kind === 'phrases'}">Câu giao tiếp</button>
          <button data-kind="words" aria-pressed="${kind === 'words'}">Từ vựng</button>
        </div>
        <p class="muted">Chạm vào một mục để nghe mẫu rồi đọc thử. Điểm cao nhất của bạn hiện bên trái.</p>
        <ul class="rlist">${rows}</ul>
      </div>`;
  }

  function detail() {
    const all = items();
    const item = all[at];
    const b = best(item.id);
    root.innerHTML = `
      <div class="reader">
        <div class="playbar">
          <button class="close" data-list aria-label="Danh sách">←</button>
          <span class="muted">${at + 1}/${all.length} · ${kind === 'words' ? 'Từ vựng' : 'Câu giao tiếp'}</span>
          <span class="sc ${b === undefined ? 'none' : tone(b)}" title="Điểm cao nhất">${b === undefined ? '–' : b}</span>
        </div>
        <section class="card stage in">
          <p class="prompt ${item.kind === 'word' ? 'bigword' : ''}" id="line">${tokensHtml(plain(item))}</p>
          <p class="muted">${esc(item.vi)}${item.tip ? ` · ${esc(item.tip)}` : ''}</p>
          <div class="row center">
            <button class="btn" data-hear>🔊 Nghe vừa</button>
            <button class="btn ghost" data-slow>🐢 Nghe chậm</button>
          </div>
          ${canListen
            ? '<button class="btn big mic" data-mic>🎤 Bấm rồi đọc</button>'
            : '<p class="muted">Máy này chưa có nhận giọng nói nên chưa chấm điểm được. Bạn vẫn nghe mẫu và đọc theo.</p>'}
          <div id="out" class="heard" role="status"></div>
        </section>
        <div class="pager">
          <button class="btn ghost" data-step="-1" ${at === 0 ? 'disabled' : ''}>← Trước</button>
          <button class="btn ghost" data-step="1" ${at === all.length - 1 ? 'disabled' : ''}>Sau →</button>
        </div>
      </div>`;
    window.scrollTo(0, 0);
  }

  function render() {
    token++;
    stopListening();
    if (at === null) list(); else detail();
  }

  async function record() {
    const item = items()[at];
    const button = $('[data-mic]');
    const out = $('#out');
    // Đang nghe mà bấm lần nữa: chấm luôn.
    if (button.dataset.busy) return finishListening();
    const mine = ++token;
    button.dataset.busy = '1';
    button.textContent = '⏳ Chuẩn bị...';
    try {
      const heard = await listen(() => {
        if (mine !== token) return;
        button.textContent = '👂 Đang nghe (bấm khi đọc xong)';
        button.classList.add('live');
      }, list => scoreReading(item.en, list).score >= 90);
      if (mine !== token) return;
      if (!heard.length) out.textContent = 'Máy chưa nghe thấy. Đưa máy gần hơn rồi đọc lại nhé.';
      else {
      const result = scoreReading(item.en, heard);
      const bonus = onScore(item.id, result.score);
      $('#line').innerHTML = tokensHtml(result.tokens);
      out.innerHTML = ringHtml(result) + (bonus ? `<p class="bonus">+${bonus} điểm vì lần đầu đạt từ 80 điểm</p>` : '');
      const chip = $('.playbar .sc');
      chip.className = `sc ${tone(state.reads[item.id].best)}`;
      chip.textContent = state.reads[item.id].best;
      }
    } catch (err) {
      if (mine !== token) return;
      out.textContent = micMessage(err);
    }
    delete button.dataset.busy;
    button.classList.remove('live');
    button.textContent = '🎤 Đọc lại';
  }

  root.onclick = e => {
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    const data = el.dataset;
    if ('say' in data) return say(data.say, 0.7);
    if ('back' in data) { token++; stopListening(); return onExit(); }
    if ('kind' in data) { kind = data.kind; return render(); }
    if ('open' in data) { at = Number(data.open); return render(); }
    if ('list' in data) { at = null; return render(); }
    if ('step' in data) { at += Number(data.step); return render(); }
    if ('hear' in data) return say(items()[at].en, 1);
    if ('slow' in data) return say(items()[at].en, 0.55);
    if ('mic' in data) return record();
  };

  render();
}
