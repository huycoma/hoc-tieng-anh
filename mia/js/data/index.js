import a from './words-1.js';
import b from './words-2.js';
import c from './words-3.js';
import d from './words-4.js';
import e from './words-5.js';
import { wordId } from '../core/levels.js';

const topics = [...a, ...b, ...c, ...d, ...e];

export const LEVEL_TITLES = topics.map((t) => t.title);

export const CORE_WORDS = topics.flatMap((t, i) =>
  t.words.trim().split('\n').map((line) => {
    const [en, vi, pos, ipa, hint, tip, ex, exVi, emoji] = line.trim().split('|');
    return { id: wordId(en), en, vi, pos, ipa, hint, tip, ex, exVi, emoji, level: i + 1 };
  }));
