// 10 thế giới, mỗi thế giới một kiểu chơi. Thế giới k gom từ của cấp 10(k-1)+1..10k,
// mở khi bé qua đủ 10k cấp. Thế giới cuối gom cả 100 cấp.
import { shuffle, norm } from './util.js';
import { maskWord } from './quiz.js';

export const FAST_SECONDS = 5;

const W = (n, name, icon, game, mission, rounds, seconds, sky) => ({ n, key: `world${n}`, name, icon, game, mission, rounds, seconds, sky, lives: 3, need: n * 10 });

export const WORLDS = [
  W(1, 'Vườn Kẹo Ngọt', '🍭', 'road', 'Trượt ván 3D, chọn làn đúng', 10, 30, ['#8fd3ff', '#b9efc4']),
  W(2, 'Đảo San Hô', '🎣', 'fish', 'Nghe rồi câu đúng con cá', 8, 30, ['#6fd6f2', '#2fb0ea']),
  W(3, 'Rừng Hoa Bướm', '🦋', 'butterfly', 'Đưa bướm về đúng bông hoa', 4, 30, ['#c8f5a8', '#6fcf7a']),
  W(4, 'Xứ Tuyết Lấp Lánh', '❄️', 'ice', 'Phá băng cứu bạn nhỏ: điền chữ thiếu', 9, 20, ['#b9d4ff', '#ffffff']),
  W(5, 'Sa Mạc Lạc Đà', '🐫', 'caravan', 'Xếp đoàn lạc đà thành câu', 6, 30, ['#ffb46b', '#f2c572']),
  W(6, 'Dải Ngân Hà', '🚀', 'rocket', 'Gõ đúng chính tả để phóng tên lửa', 6, 20, ['#8b7ae6', '#6d54c9']),
  W(7, 'Thành Phố Đèn Màu', '🌃', 'lights', 'Nghe rồi bật đèn đúng thứ tự', 5, 20, ['#8f86d9', '#c65fb0']),
  W(8, 'Vương Quốc Mây', '🦄', 'cloud', 'Kỳ lân nhảy lên đám mây viết đúng', 8, 10, ['#a8c8ff', '#ffe1fb']),
  W(9, 'Núi Lửa Rồng Con', '🐉', 'dragon', 'Đọc to để phóng phép thuật', 8, 20, ['#ff8a5c', '#a8506a']),
  { ...W(10, 'Đại Chiến Vương Miện Sô Cô La', '👑', 'castle', 'Lâu đài 5 cửa, gom cả 100 cấp', 15, 30, ['#c58cff', '#ff9ecb']), lives: 5 },
];

export const CASTLE_STAGES = ['fish', 'ice', 'caravan', 'rocket', 'dragon'];
const STAGE_SECONDS = { fish: 30, ice: 20, caravan: 30, rocket: 20, dragon: 20 };

export const worldUnlocked = (world, passed) => passed >= world.need;

/** Từ của một thế giới, lấy từ các cấp tương ứng. */
export function worldWords(world, levels) {
  const from = world.n === 10 ? 0 : world.need - 10;
  const seen = new Set();
  return levels.slice(from, world.need).flatMap((l) => l.words).filter((w) => !seen.has(w.id) && seen.add(w.id));
}

/** Lấy thêm các từ khác nghĩa, khác mặt chữ với từ đang hỏi. */
function others(word, pool, count, rng) {
  const used = new Set([norm(word.en)]);
  const meanings = new Set([norm(word.vi)]);
  const out = [];
  for (const w of shuffle(pool, rng)) {
    if (out.length === count) break;
    if (used.has(norm(w.en)) || meanings.has(norm(w.vi))) continue;
    used.add(norm(w.en));
    meanings.add(norm(w.vi));
    out.push(w);
  }
  return out;
}

const englishChoices = (word, pool, count, rng) => shuffle([word.en, ...others(word, pool, count - 1, rng).map((w) => w.en)], rng);

/** Cổng của đường chạy 3D: nhìn nghĩa, chọn từ. */
export function makeGate(word, pool, rng = Math.random) {
  const lanes = englishChoices(word, pool, 3, rng);
  return { word, title: `${word.emoji} ${word.vi}`, sub: '', say: word.en, lanes, answer: lanes.indexOf(word.en) };
}

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
const VOWELS = 'aeiou';

/** Hai cách viết sai dễ nhầm của một từ. */
export function misspell(en, taken = new Set(), rng = Math.random) {
  const out = new Set();
  const pick = (n) => Math.floor(rng() * n);
  for (let i = 0; i < 200 && out.size < 2; i++) {
    const c = [...en];
    const at = pick(c.length);
    const way = pick(4);
    if (way === 0 && at < c.length - 1) [c[at], c[at + 1]] = [c[at + 1], c[at]];
    else if (way === 1) c.splice(at, 0, c[at]);
    else if (way === 2 && c.length > 3) c.splice(at, 1);
    else if (VOWELS.includes(c[at])) c[at] = VOWELS[pick(VOWELS.length)];
    const text = c.join('');
    if (text !== en && !taken.has(norm(text))) out.add(text);
  }
  return [...out];
}

/** Chọn `count` từ hợp với trò, thiếu thì lấy thêm từ kho chung. */
function pickWords(words, pool, count, fits, rng) {
  const out = shuffle(words.filter(fits), rng);
  for (const w of shuffle(pool.filter(fits), rng)) {
    if (out.length >= count) break;
    if (!out.some((x) => x.id === w.id)) out.push(w);
  }
  return out.slice(0, count);
}

const tokensOf = (w) => String(w.ex || '').trim().split(/\s+/);

const BUILDERS = {
  road: { fits: () => true, make: (word, pool, rng) => makeGate(word, pool, rng) },
  fish: { fits: () => true, make: (word, pool, rng) => ({ word, options: englishChoices(word, pool, 4, rng) }) },
  butterfly: {
    fits: () => true,
    make: (word, pool, rng) => {
      const group = [word, ...others(word, pool, 3, rng)];
      return { word, words: group, top: shuffle(group, rng), bottom: shuffle(group, rng) };
    },
  },
  ice: {
    fits: (w) => /^[a-z]{3,}$/i.test(w.en),
    make: (word, pool, rng) => {
      const { masked, letter } = maskWord(word.en, rng);
      const wrong = shuffle([...ALPHABET].filter((c) => c !== letter.toLowerCase()), rng).slice(0, 2);
      return { word, masked, letter, options: shuffle([letter, ...wrong], rng) };
    },
  },
  caravan: {
    fits: (w) => tokensOf(w).length >= 3 && tokensOf(w).length <= 7,
    make: (word, pool, rng) => {
      const tokens = tokensOf(word);
      let mixed = shuffle(tokens, rng);
      if (mixed.join(' ') === tokens.join(' ')) mixed = [...mixed.slice(1), mixed[0]];
      return { word, tokens, mixed };
    },
  },
  rocket: {
    fits: (w) => /^[a-z]{3,7}$/i.test(w.en),
    make: (word, pool, rng) => {
      const letters = [...word.en.toLowerCase()];
      const extra = shuffle([...ALPHABET].filter((c) => !letters.includes(c)), rng).slice(0, 10 - letters.length);
      return { word, keys: shuffle([...letters, ...extra], rng) };
    },
  },
  lights: {
    fits: () => true,
    make: (word, pool, rng, i) => {
      const windows = shuffle([word, ...others(word, pool, 5, rng)], rng);
      return { word, windows, sequence: shuffle(windows, rng).slice(0, i < 2 ? 2 : 3) };
    },
  },
  cloud: {
    fits: (w) => /^[a-z]{3,}$/i.test(w.en),
    make: (word, pool, rng) => {
      const taken = new Set(pool.map((w) => norm(w.en)));
      return { word, options: shuffle([word.en, ...misspell(word.en, taken, rng)], rng) };
    },
  },
  dragon: { fits: () => true, make: (word, pool, rng) => ({ word, options: englishChoices(word, pool, 3, rng) }) },
};

/** Danh sách các lượt chơi của một thế giới. */
export function makeRounds(world, words, pool, rng = Math.random) {
  const stages = world.game === 'castle' ? CASTLE_STAGES : [world.game];
  const per = world.rounds / stages.length;
  return stages.flatMap((type, stage) => {
    const { fits, make } = BUILDERS[type];
    const all = words.length >= 12 ? words : pool;
    return pickWords(words, pool, per, fits, rng).map((word, i) => ({
      ...make(word, all, rng, i),
      type,
      stage,
      step: i,
      steps: per,
      seconds: world.game === 'castle' ? STAGE_SECONDS[type] : world.seconds,
    }));
  });
}
