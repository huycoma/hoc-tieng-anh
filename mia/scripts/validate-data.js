// Kiểm tra dữ liệu bài học. Chạy: node scripts/validate-data.js
import { pathToFileURL } from 'node:url';
import { CORE_WORDS, LEVEL_TITLES } from '../js/data/index.js';
import { CAMBRIDGE_SETS, GRAMMAR } from '../js/data/cambridge.js';
import { clozeParts } from '../js/core/quiz.js';

export function validate() {
  const errors = [];
  if (LEVEL_TITLES.length !== 50) errors.push(`Cần 50 chủ đề, đang có ${LEVEL_TITLES.length}`);
  if (CORE_WORDS.length !== 1000) errors.push(`Cần 1000 từ, đang có ${CORE_WORDS.length}`);
  const perLevel = new Map();
  const seen = new Set();
  for (const w of CORE_WORDS) {
    perLevel.set(w.level, (perLevel.get(w.level) || 0) + 1);
    if (seen.has(w.id)) errors.push(`Trùng từ: ${w.en} (cấp ${w.level})`);
    seen.add(w.id);
    for (const k of ['en', 'vi', 'pos', 'ipa', 'hint', 'tip', 'ex', 'exVi', 'emoji']) if (!w[k]) errors.push(`${w.en}: thiếu ${k}`);
    if (!clozeParts(w)) errors.push(`${w.en}: câu ví dụ không chứa từ: ${w.ex}`);
  }
  for (const [level, n] of perLevel) if (n !== 20) errors.push(`Cấp ${level} có ${n} từ`);
  for (const s of CAMBRIDGE_SETS) for (const id of s.words) if (!seen.has(id)) errors.push(`${s.id}: không có từ "${id}"`);
  for (const g of GRAMMAR) {
    if (g.items.length !== 5) errors.push(`${g.id}: cần 5 câu`);
    for (const [type, text, answer, wrong] of g.items) {
      if (type !== 'o' && (!text.includes('___') || !answer)) errors.push(`${g.id}: câu lỗi ${text}`);
      if (type === 'c' && (!wrong?.length || wrong.includes(answer))) errors.push(`${g.id}: đáp án lỗi ${text}`);
    }
  }
  return errors;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const errors = validate();
  console.log(errors.length ? errors.join('\n') : 'Dữ liệu hợp lệ.');
  process.exit(errors.length ? 1 : 0);
}
