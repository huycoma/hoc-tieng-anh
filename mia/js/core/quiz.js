import { shuffle, norm, escapeRegex } from './util.js';

export const PASS_SCORE = 8;

/** Id các từ có emoji không trùng với từ nào khác (dùng cho câu nhìn hình). */
export function uniqueEmojiIds(words) {
  const count = new Map();
  for (const w of words) count.set(w.emoji, (count.get(w.emoji) || 0) + 1);
  return new Set(words.filter((w) => w.emoji && count.get(w.emoji) === 1).map((w) => w.id));
}

export function clozeParts(word) {
  const m = new RegExp(`(^|[^A-Za-z])(${escapeRegex(word.en)})(?![A-Za-z])`, 'i').exec(word.ex || '');
  if (!m) return null;
  const start = m.index + m[1].length;
  return { before: word.ex.slice(0, start), answer: m[2], after: word.ex.slice(start + m[2].length) };
}

/** love -> l_ve. Không bỏ chữ đầu; ưu tiên nguyên âm. Từ quá ngắn trả về null. */
export function maskWord(en, rng = Math.random) {
  const idx = [...en].map((c, i) => [c, i]).filter(([c, i]) => i > 0 && /[a-z]/i.test(c));
  if (idx.length < 2) return null;
  const vowels = idx.filter(([c]) => /[aeiou]/i.test(c));
  const pool = vowels.length ? vowels : idx;
  const [letter, index] = pool[Math.floor(rng() * pool.length)];
  return { masked: en.slice(0, index) + '_' + en.slice(index + 1), letter: letter.toLowerCase(), index };
}

function options(word, pool, key, rng) {
  const used = new Set([norm(word[key])]);
  const wrong = [];
  for (const w of shuffle(pool, rng)) {
    const v = norm(w[key]);
    if (w.id === word.id || used.has(v) || norm(w.vi) === norm(word.vi)) continue;
    used.add(v);
    wrong.push(w[key]);
    if (wrong.length === 3) break;
  }
  return shuffle([word[key], ...wrong], rng);
}

export function choiceQuestion(word, pool, kind, rng = Math.random) {
  const key = kind === 'en2vi' ? 'vi' : 'en';
  return { type: 'choice', kind, word, answer: word[key], options: options(word, pool, key, rng) };
}

export function clozeQuestion(word, pool, rng = Math.random) {
  const parts = clozeParts(word);
  if (!parts) return null;
  const others = options(word, pool, 'en', rng).map((o) => (o === word.en ? parts.answer : o));
  return { type: 'cloze', word, ...parts, options: others };
}

export function missingQuestion(word, rng = Math.random) {
  const m = maskWord(word.en, rng);
  return m ? { type: 'missing', word, masked: m.masked, answer: m.letter } : null;
}

export const typingQuestion = (word) => ({ type: 'typing', word, answer: word.en });

export function checkAnswer(q, value) {
  if (q.type === 'missing') {
    const v = norm(value);
    // Chấp nhận bé gõ riêng chữ thiếu hoặc gõ cả từ.
    return v === q.answer || v === norm(q.word.en);
  }
  return (q.accept || [q.answer]).some((a) => norm(value) === norm(a));
}

/** 10 câu: 2 điền từ, 2 thiếu chữ cái, 6 chọn đáp án. */
export function makeChallenge(levelWords, pool, unique, rng = Math.random) {
  let queue = shuffle(levelWords, rng);
  const take = (test) => {
    let i = queue.findIndex(test);
    if (i < 0) {
      queue = queue.concat(shuffle(levelWords, rng));
      i = queue.findIndex(test);
    }
    return i < 0 ? null : queue.splice(i, 1)[0];
  };
  const out = [];
  for (let i = 0; i < 2; i++) {
    const w = take((x) => clozeParts(x));
    if (w) out.push(clozeQuestion(w, pool, rng));
  }
  for (let i = 0; i < 2; i++) {
    const w = take((x) => maskWord(x.en));
    if (w) out.push(missingQuestion(w, rng));
  }
  const kinds = ['en2vi', 'vi2en', 'listen', 'picture', 'en2vi', 'vi2en'];
  let k = 0;
  while (out.length < 10) {
    let kind = kinds[k++ % kinds.length];
    let w = kind === 'picture' ? take((x) => unique.has(x.id)) : null;
    if (!w) {
      if (kind === 'picture') kind = 'listen';
      w = take(() => true);
    }
    out.push(choiceQuestion(w, pool, kind, rng));
  }
  return shuffle(out, rng);
}

/** Ôn tập: đục lỗ câu, thiếu chữ cái, gõ từ. Giữ thứ tự ưu tiên của words. */
export function makeReview(words, pool, mode = 'mix', rng = Math.random) {
  const modes = ['cloze', 'missing', 'typing'];
  return words.map((w, i) => {
    const m = mode === 'mix' ? modes[i % 3] : mode;
    if (m === 'cloze') return clozeQuestion(w, pool, rng) || typingQuestion(w);
    if (m === 'missing') return missingQuestion(w, rng) || typingQuestion(w);
    return typingQuestion(w);
  });
}
