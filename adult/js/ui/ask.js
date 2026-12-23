// Câu hỏi nhanh dùng trong quán cafe và trò tìm hình: nghe, đoán nghĩa hoặc chọn cách nói.
import { TOPICS } from '../data/lessons.js';
import { itemsOf } from '../core/library.js';
import { shuffle } from '../core/course.js';
import { say } from './speech.js';
import { esc } from './screens.js';

const KINDS = [
  { key: 'meaning', items: 'words', label: '🧠 Từ này nghĩa là gì?' },
  { key: 'say', items: 'phrases', label: '💬 Nói câu này bằng tiếng Anh thế nào?' },
  { key: 'listen', items: 'phrases', label: '🎧 Nghe rồi chọn đúng câu' },
];

export function makeQuestion() {
  const kind = KINDS[Math.floor(Math.random() * KINDS.length)];
  const pool = shuffle(TOPICS.flatMap(t => itemsOf(t.id, kind.items)));
  const item = pool[0];
  const field = kind.key === 'meaning' ? 'vi' : 'en';
  const wrong = [...new Set(pool.map(p => p[field]))].filter(v => v !== item[field]).slice(0, 3);
  return { kind, item, answer: item[field], options: shuffle([item[field], ...wrong]) };
}

export function questionHtml(q) {
  const prompt = q.kind.key === 'listen'
    ? '<button class="btn" data-again>🔊 Nghe lại</button>'
    : `<p class="prompt">${esc(q.kind.key === 'meaning' ? q.item.en : q.item.vi)}</p>`;
  return `<p class="asklabel">${q.kind.label}</p>${prompt}
    <div class="choices">${q.options.map(o => `<button class="choice" data-ok="${o === q.answer ? 1 : 0}">${esc(o)}</button>`).join('')}</div>`;
}

export const speakQuestion = (q, rate) => { if (q.kind.key === 'listen') say(q.item.en, rate); };

/** Tô đúng sai lên các nút và trả về người chơi chọn đúng hay không. */
export function markAnswer(box, button) {
  const ok = button.dataset.ok === '1';
  box.querySelectorAll('.choice').forEach(b => { b.disabled = true; });
  button.classList.add(ok ? 'right' : 'wrong');
  box.querySelector('.choice[data-ok="1"]').classList.add('right');
  return ok;
}
