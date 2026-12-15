// Chạy một loạt câu hỏi: chọn đáp án, điền từ, thiếu chữ, gõ từ, xếp câu.
import { h, speak, speakButton, sfx, cheer } from './dom.js';
import { checkAnswer } from '../core/quiz.js';
import { norm, shuffle } from '../core/util.js';

const PROMPTS = {
  en2vi: 'Từ này nghĩa là gì?',
  vi2en: 'Tiếng Anh là từ nào?',
  listen: 'Nghe rồi chọn từ đúng',
  picture: 'Hình này là gì?',
};

export function runQuiz(root, { title, questions, onAnswer, onDone, onExit }) {
  let index = 0;
  let score = 0;

  const show = () => {
    const q = questions[index];
    let answered = false;
    const feedback = h('div', { class: 'feedback', 'aria-live': 'polite' });
    const body = h('div', { class: 'question' });

    const finish = (value) => {
      if (answered) return;
      answered = true;
      const ok = q.type === 'order' ? norm(value) === norm(q.answer) : checkAnswer(q, value);
      if (ok) { score++; cheer(); }
      sfx(ok ? 'good' : 'bad');
      onAnswer?.(q, ok);
      const full = q.word ? q.word.en : q.sentence || q.answer;
      if (q.type !== 'gchoice' && q.type !== 'order') speak(full);
      for (const el of body.querySelectorAll('button.opt, input, .submit, .tile')) el.disabled = true;
      for (const el of body.querySelectorAll('button.opt')) {
        if (norm(el.dataset.value) === norm(q.answer)) el.classList.add('right');
        else if (el.dataset.value === value) el.classList.add('wrong');
      }
      const next = h('button', { class: 'btn primary', type: 'button', onclick: advance }, index + 1 < questions.length ? 'Tiếp' : 'Xem kết quả');
      feedback.replaceChildren(
        h('p', { class: ok ? 'good' : 'bad' }, ok ? 'Đúng rồi! Giỏi quá.' : 'Chưa đúng. Đáp án:'),
        h('p', { class: 'answer' }, q.word ? `${q.word.en} : ${q.word.vi}` : q.sentence || q.answer),
        next,
      );
      next.focus();
    };

    const optionList = (list) =>
      h('div', { class: 'options' }, list.map((o) =>
        h('button', { class: 'btn opt', type: 'button', 'data-value': o, onclick: () => finish(o) }, o)));

    const inputForm = (attrs) => {
      const input = h('input', { class: 'answer-input', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Câu trả lời', ...attrs });
      const form = h('form', { onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) finish(input.value); } },
        input, h('button', { class: 'btn primary submit', type: 'submit' }, 'Trả lời'));
      setTimeout(() => input.focus(), 50);
      return form;
    };

    if (q.type === 'choice') {
      body.append(h('p', { class: 'prompt' }, PROMPTS[q.kind]));
      if (q.kind === 'en2vi') body.append(h('p', { class: 'big' }, q.word.en), speakButton(q.word.en));
      if (q.kind === 'vi2en') body.append(h('p', { class: 'big' }, q.word.vi));
      if (q.kind === 'listen') { body.append(speakButton(q.word.en, '🔊 Nghe lại')); speak(q.word.en); }
      if (q.kind === 'picture') body.append(h('p', { class: 'emoji' }, q.word.emoji));
      body.append(optionList(q.options));
    } else if (q.type === 'cloze') {
      body.append(h('p', { class: 'prompt' }, 'Điền từ vào câu'),
        h('p', { class: 'sentence' }, q.before, h('span', { class: 'blank' }, '_____'), q.after),
        h('p', { class: 'muted' }, q.word.exVi), optionList(q.options));
    } else if (q.type === 'missing') {
      body.append(h('p', { class: 'prompt' }, 'Chữ cái nào còn thiếu?'),
        h('p', { class: 'big letters' }, q.masked), h('p', { class: 'muted' }, q.word.vi), speakButton(q.word.en),
        inputForm({ maxlength: String(q.word.en.length) }));
    } else if (q.type === 'typing') {
      body.append(h('p', { class: 'prompt' }, 'Gõ từ tiếng Anh'),
        h('p', { class: 'big' }, q.word.vi), h('p', { class: 'muted' }, q.word.exVi), speakButton(q.word.en), inputForm({}));
    } else if (q.type === 'gchoice') {
      body.append(h('p', { class: 'prompt' }, 'Chọn đáp án đúng'), h('p', { class: 'sentence' }, q.text), optionList(q.options));
    } else if (q.type === 'gfill') {
      body.append(h('p', { class: 'prompt' }, 'Điền vào chỗ trống'), h('p', { class: 'sentence' }, q.text), inputForm({}));
    } else if (q.type === 'order') {
      const picked = [];
      const line = h('div', { class: 'order-line' });
      const bank = h('div', { class: 'tiles' });
      let tiles = shuffle(q.words.map((w, i) => ({ w, i })));
      if (tiles.map((t) => t.w).join(' ') === q.words.join(' ')) tiles = tiles.reverse();
      const draw = () => {
        line.replaceChildren(...picked.map((t) => h('button', { class: 'tile', type: 'button', onclick: () => { picked.splice(picked.indexOf(t), 1); draw(); } }, t.w)));
        bank.replaceChildren(...tiles.filter((t) => !picked.includes(t)).map((t) =>
          h('button', { class: 'tile', type: 'button', onclick: () => { picked.push(t); draw(); if (picked.length === tiles.length) finish(picked.map((p) => p.w).join(' ')); } }, t.w)));
      };
      draw();
      body.append(h('p', { class: 'prompt' }, 'Xếp thành câu đúng'), line, bank);
    }

    root.replaceChildren(
      h('header', { class: 'bar' },
        h('button', { class: 'btn soft', type: 'button', onclick: onExit }, '✕ Thoát'),
        h('strong', {}, title),
        h('span', {}, `${index + 1}/${questions.length}`)),
      h('div', { class: 'progress' }, h('div', { style: `width:${(index / questions.length) * 100}%` })),
      body, feedback);
  };

  const advance = () => {
    index++;
    if (index < questions.length) show();
    else onDone(score, questions.length);
  };

  show();
}
