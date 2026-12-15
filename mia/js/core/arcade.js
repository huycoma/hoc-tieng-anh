// Danh sách 10 trò, xếp từ chậm, dễ đến nhanh, khó; và cách dựng vòng chơi.
import { shuffle, norm } from './util.js';

// seconds: tốc độ vật thể (số càng nhỏ càng nhanh). limit: số giây để trả lời.
export const ARCADE = [
  { key: 'memory', icon: '🃏', title: 'Lật thẻ ghép đôi', speed: 'Rất chậm', how: 'Lật hai thẻ để ghép từ với nghĩa.', seconds: null },
  { key: 'chocolate', icon: '🍫', title: 'Ghép sô cô la', speed: 'Thong thả', how: 'Bấm chữ cái theo thứ tự để ghép thành từ.', seconds: null },
  { key: 'balloons', icon: '🎈', title: 'Bóng bay lên', speed: 'Rất chậm', how: 'Bắn quả bóng có từ đúng trước khi nó bay mất.', seconds: 14, choices: 3 },
  { key: 'bubbles', icon: '🫧', title: 'Bong bóng trôi', speed: 'Chậm', how: 'Chỉ nghe, rồi chạm bong bóng có từ vừa nghe.', seconds: 12, choices: 4 },
  { key: 'belt', icon: '🧁', title: 'Tiệm bánh', speed: 'Vừa', how: 'Lấy chiếc bánh có từ đúng khi nó chạy qua.', seconds: 10, choices: 4 },
  { key: 'rain', icon: '🍓', title: 'Mưa kẹo ngọt', speed: 'Vừa, hơi nhanh', how: 'Hứng viên kẹo có từ đúng trước khi rơi xuống.', seconds: 8, choices: 4 },
  { key: 'truefalse', icon: '💡', title: 'Đúng hay sai', speed: 'Hơi nhanh', how: 'Từ và nghĩa có khớp nhau không?', seconds: 6, choices: 2 },
  { key: 'road', icon: '🛹', title: 'Đường kẹo 3D', speed: 'Nhanh', how: 'Lái Mia vào làn có từ đúng.', seconds: 6, choices: 3 },
  { key: 'fairy', icon: '🧚', title: 'Cô tiên bắt chữ', speed: 'Rất nhanh', how: 'Bắt các chữ cái đang rơi, đúng thứ tự.', seconds: 3, choices: 0 },
  { key: 'popup', icon: '⚡', title: 'Chớp nhoáng', speed: 'Siêu nhanh', how: 'Từ hiện ra rồi trốn, chạm thật nhanh.', seconds: 5, choices: 4 },
].map((g, i) => ({ ...g, level: i + 1, limit: [30, 30, 30, 20, 20, 20, 10, 10, 30, 10][i] }));

export const ROUNDS = 8;

/**
 * Chỗ rơi của các ô chữ: các ô chung một cột cách đều nhau nên không bao giờ che nhau.
 * x tính theo px, phase là vị trí trong chu kỳ rơi (0..1).
 */
export function fallingSpots(count, width, tile = 54) {
  const columns = Math.max(1, Math.min(count, Math.floor(width / (tile + 6))));
  const perColumn = Math.ceil(count / columns);
  const lane = width / columns;
  return Array.from({ length: count }, (_, k) => {
    const column = k % columns;
    return { x: column * lane + (lane - tile) / 2, phase: (Math.floor(k / columns) / perColumn + column * 0.618 / perColumn) % 1 };
  });
}

/** Mỗi vòng gồm một từ cần tìm và các từ gây nhiễu. */
export function makeRounds(words, pool, choices, count = ROUNDS, rng = Math.random) {
  let queue = [];
  return Array.from({ length: count }, () => {
    if (!queue.length) queue = shuffle(words, rng);
    const word = queue.pop();
    const used = new Set([norm(word.en)]);
    const options = [word.en];
    for (const w of [...shuffle(words, rng), ...shuffle(pool, rng)]) {
      if (options.length >= choices) break;
      if (used.has(norm(w.en)) || norm(w.vi) === norm(word.vi)) continue;
      used.add(norm(w.en));
      options.push(w.en);
    }
    return { word, options: shuffle(options, rng) };
  });
}

/** Đúng hay sai: một nửa số câu ghép từ với nghĩa của từ khác. */
export function makeTrueFalse(words, pool, count = ROUNDS, rng = Math.random) {
  return makeRounds(words, pool, 1, count, rng).map(({ word }) => {
    const truth = rng() < 0.5;
    const others = words.concat(pool).filter((w) => norm(w.vi) !== norm(word.vi) && w.id !== word.id);
    const shown = truth || !others.length ? word : others[Math.floor(rng() * others.length)];
    return { word, shown, truth: shown === word };
  });
}
