// Hiển thị điểm đọc: vòng điểm và từng từ được tô màu. Dùng chung cho bài học và phòng luyện đọc.
import { esc } from './screens.js';

const clean = text => text.replace(/[^A-Za-z0-9'’-]/g, '');

// Chạm vào từ để nghe riêng từ đó.
export const tokensHtml = tokens =>
  tokens.map(t => `<button class="tok ${t.status}" data-say="${esc(clean(t.text))}">${esc(t.text)}</button>`).join(' ');

export function ringHtml(r) {
  const weak = r.tokens.filter(t => t.status !== 'ok').map(t => clean(t.text)).filter(Boolean);
  return `
    <div class="score ${r.level.tone}">
      <div class="ring" style="--p:${r.score}"><b>${r.score}</b></div>
      <div>
        <h3>${r.level.text}</h3>
        <p class="muted">${r.heard ? `Máy nghe được: “${esc(r.heard)}”` : 'Máy chưa nghe thấy gì. Thử nói to và rõ hơn.'}</p>
        ${weak.length && r.heard ? `<p class="muted">Cần luyện: <b>${esc([...new Set(weak)].join(', '))}</b>. Chạm vào từ để nghe lại.</p>` : ''}
      </div>
    </div>`;
}
