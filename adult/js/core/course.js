// Lộ trình 4 tuần và cách ghép một buổi học. Không đụng tới giao diện.
import { TOPICS } from '../data/lessons.js';

export const PHRASES = TOPICS.flatMap(t =>
  t.phrases.map(([en, vi, tip], i) => ({ id: `${t.id}-${i}`, en, vi, tip: tip || '', topic: t.id })));

export const byId = new Map(PHRASES.map(p => [p.id, p]));

// Mỗi chủ đề chia 2 bài, mỗi bài 5 câu và 2 lượt hội thoại.
export const LESSONS = TOPICS.flatMap(t => [0, 1].map(part => ({
  id: `${t.id}-${part + 1}`,
  topic: t,
  part: part + 1,
  phrases: PHRASES.filter(p => p.topic === t.id).slice(part * 5, part * 5 + 5),
  talk: t.talk.slice(part * 2, part * 2 + 2),
})));

export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Ba đáp án nhiễu, ưu tiên cùng chủ đề để không đoán mò được.
export function options(phrase, rand = Math.random) {
  const same = shuffle(PHRASES.filter(p => p.topic === phrase.topic && p.id !== phrase.id), rand);
  return shuffle([phrase, ...same.slice(0, 3)], rand);
}

const QUIZ = ['meaning', 'english', 'listen'];
const quizStep = (phrase, i, review) => ({ type: QUIZ[i % QUIZ.length], phrase, review });
const talkStep = turn => ({ type: 'talk', turn });

export function lessonSession(lesson, dueIds = [], rand = Math.random) {
  const review = shuffle(dueIds, rand).slice(0, 6).map((id, i) => quizStep(byId.get(id), i, true));
  const fresh = lesson.phrases;
  const mixed = shuffle(fresh, rand);
  return [
    ...review,
    ...fresh.map(phrase => ({ type: 'learn', phrase })),
    ...mixed.map((p, i) => quizStep(p, i, false)),
    ...shuffle(fresh, rand).slice(0, 3).map(phrase => ({ type: 'build', phrase })),
    ...shuffle(fresh, rand).slice(0, 2).map(phrase => ({ type: 'speak', phrase })),
    ...lesson.talk.map(talkStep),
  ];
}

// Học nhanh khoảng 3 phút: vài câu hay sai, một hai câu mới và một lượt hội thoại. Mỗi lần trộn khác nhau.
export function quickSession({ due = [], weak = [], done = {} }, rand = Math.random) {
  const ids = [...new Set([...shuffle(due, rand), ...shuffle(weak.slice(0, 10), rand)])].filter(id => byId.has(id)).slice(0, 3);
  const types = shuffle(['meaning', 'english', 'listen', 'build'], rand);
  const review = ids.map((id, i) => ({ type: types[i], phrase: byId.get(id), review: true }));
  const fresh = LESSONS.flatMap(l => l.phrases).filter(p => !done[p.id]).slice(0, ids.length ? 2 : 3);
  const lesson = LESSONS.find(l => fresh.some(p => l.phrases.includes(p))) || LESSONS[Math.floor(rand() * LESSONS.length)];
  const steps = [
    ...review,
    ...fresh.map(phrase => ({ type: 'learn', phrase })),
    ...shuffle(fresh, rand).map(phrase => ({ type: 'meaning', phrase })),
    talkStep(lesson.talk[Math.floor(rand() * lesson.talk.length)]),
  ];
  return { steps, fresh };
}

// Ôn tập: chỉ lấy những câu đã học.
export function reviewSession(ids, size, rand = Math.random) {
  const picked = ids.slice(0, size).map(id => byId.get(id));
  const types = ['meaning', 'english', 'listen', 'build', 'speak'];
  return shuffle(picked, rand).map((phrase, i) => ({ type: types[i % types.length], phrase, review: true }));
}

// Trình nhận giọng nói hay trả về chữ số thay vì chữ.
const NUMBERS = Object.fromEntries(
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'
    .split(' ').map((w, i) => [String(i), w]));

const SHORT_FORMS = [
  [/\bcan't\b/g, 'cannot'], [/\bwon't\b/g, 'will not'], [/n't\b/g, ' not'], [/'m\b/g, ' am'],
  [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/'d\b/g, ' would'],
  [/\b(it|that|what|there|let|he|she|how|where)'s\b/g, '$1 is'],
];

export function words(text) {
  let s = text.toLowerCase().replace(/[’‘]/g, "'");
  for (const [from, to] of SHORT_FORMS) s = s.replace(from, to);
  return s.replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean).map(w => NUMBERS[w] || w);
}

// Tỉ lệ số từ của câu mẫu có xuất hiện trong lời nói.
export function matchScore(target, said) {
  const want = words(target);
  const have = words(said);
  let hit = 0;
  for (const w of want) {
    const at = have.indexOf(w);
    if (at >= 0) { hit++; have.splice(at, 1); }
  }
  return want.length ? hit / want.length : 0;
}
