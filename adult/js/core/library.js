// Danh sách mục để luyện đọc: câu giao tiếp và từ vựng của từng chủ đề.
import { WORDS } from '../data/words.js';
import { PHRASES } from './course.js';

export function itemsOf(topicId, kind) {
  if (kind === 'words') {
    return (WORDS[topicId] || []).map(([en, vi], i) => ({ id: `w:${topicId}:${i}`, en, vi, tip: '', kind: 'word' }));
  }
  return PHRASES.filter(p => p.topic === topicId).map(p => ({ id: p.id, en: p.en, vi: p.vi, tip: p.tip, kind: 'phrase' }));
}

export const allItems = topicId => [...itemsOf(topicId, 'phrases'), ...itemsOf(topicId, 'words')];
