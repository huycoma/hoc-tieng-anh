export const PER_LEVEL = 20;
export const CORE_LEVELS = 50;
export const BASE_LEVELS = 100;
export const MIN_CUSTOM = 5;

export const wordId = (en) => String(en).trim().toLowerCase();

/** Dựng toàn bộ cấp: 1-50 học mới, 51-100 ôn tập, từ 101 là từ mẹ nhập. */
export function buildLevels(levelTitles, coreWords, customWords = []) {
  const levels = [];
  for (let i = 0; i < CORE_LEVELS; i++) {
    levels.push({ n: i + 1, type: 'new', title: levelTitles[i], words: coreWords.slice(i * PER_LEVEL, (i + 1) * PER_LEVEL) });
  }
  // Cấp ôn tập k lấy 20 từ, mỗi từ từ một nhóm 50 từ khác nhau.
  for (let k = 0; k < CORE_LEVELS; k++) {
    const words = [];
    for (let j = 0; j < PER_LEVEL; j++) words.push(coreWords[k + CORE_LEVELS * j]);
    levels.push({ n: CORE_LEVELS + k + 1, type: 'review', title: `Ôn tổng hợp ${k + 1}`, words: words.filter(Boolean) });
  }
  for (let i = 0; i * PER_LEVEL < customWords.length; i++) {
    const words = customWords.slice(i * PER_LEVEL, (i + 1) * PER_LEVEL);
    if (words.length < MIN_CUSTOM) break;
    levels.push({ n: BASE_LEVELS + i + 1, type: 'custom', title: `Từ của mẹ ${i + 1}`, words });
  }
  return levels;
}

export const stages = (words, size = 5) => {
  const out = [];
  for (let i = 0; i < words.length; i += size) out.push(words.slice(i, i + size));
  return out;
};
