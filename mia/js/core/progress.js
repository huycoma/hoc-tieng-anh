// Tiến độ từng cấp: đã học phần nào, học tiếp phần nào.
import { isUnlocked } from './state.js';
import { stages } from './levels.js';

export const PARTS = { cards: 'Xem thẻ từ', say: 'Đọc to', spell: 'Viết từ', game: 'Trò chơi' };

export function levelProgress(state, level) {
  const total = stages(level.words).length;
  const saved = state.levels[level.n] || {};
  const passed = !!saved.passed;
  const done = Math.min(saved.stage || 0, total);
  const part = saved.part && saved.part.s < total ? saved.part : null;
  // Mỗi chặng là một phần, thử thách là phần cuối.
  const inside = part && part.s >= done ? { cards: (part.i || 0) / 15, say: 0.3 + (part.i || 0) / 25, spell: 0.52 + (part.i || 0) / 25, game: 0.75 }[part.p] : 0;
  const percent = passed ? 100 : Math.round(((done + inside) / (total + 1)) * 100);
  const stage = part ? part.s : done < total ? done : null; // null = chỉ còn thử thách
  let label = 'Chưa học';
  if (passed) label = 'Đã qua cấp';
  else if (part) label = `Đang học chặng ${part.s + 1}: ${PARTS[part.p]}`;
  else if (done >= total) label = 'Còn thử thách';
  else if (done > 0) label = `Tiếp theo: chặng ${done + 1}`;
  return { total, done, passed, part, stage, percent, label };
}

/** Cấp bé nên học tiếp: cấp đang học dở gần nhất, không thì cấp mở đầu tiên chưa qua. */
export function currentLevel(state, levels) {
  const open = (l) => isUnlocked(state, l.n) && !state.levels[l.n]?.passed;
  return levels.find((l) => l.n === state.last && open(l)) || levels.find(open) || null;
}

export const learnedCount = (state) => Object.keys(state.words).length;
