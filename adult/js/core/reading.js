// Chấm điểm đọc: so lời bạn nói (do trình duyệt nhận ra) với câu mẫu, từng từ một.
// Đây là chấm theo việc máy nghe hiểu bạn, không phân tích từng âm.
import { words } from './course.js';

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

const similar = (a, b) => 1 - distance(a, b) / Math.max(a.length, b.length);

// Ghép dãy dài nhất giống nhau theo đúng thứ tự.
function matchOrder(want, have) {
  const dp = Array.from({ length: want.length + 1 }, () => new Array(have.length + 1).fill(0));
  for (let i = want.length - 1; i >= 0; i--) {
    for (let j = have.length - 1; j >= 0; j--) {
      dp[i][j] = want[i] === have[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs = [];
  for (let i = 0, j = 0; i < want.length && j < have.length;) {
    if (want[i] === have[j]) { pairs.push([i, j]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

export function levelOf(score) {
  if (score >= 90) return { text: 'Rất chuẩn', tone: 'great' };
  if (score >= 75) return { text: 'Tốt', tone: 'good' };
  if (score >= 50) return { text: 'Khá, đọc thêm một lần nữa', tone: 'fair' };
  return { text: 'Nghe mẫu rồi đọc lại', tone: 'low' };
}

function judgeOne(target, said, confidence) {
  const tokens = target.split(/\s+/).filter(Boolean).map(text => ({ text, parts: words(text) }));
  const want = tokens.flatMap((t, index) => t.parts.map(w => ({ w, index })));
  const have = words(said);
  const status = new Array(want.length).fill('miss');
  const used = new Set();
  for (const [i, j] of matchOrder(want.map(x => x.w), have)) { status[i] = 'ok'; used.add(j); }
  // Từ nghe gần giống thì được nửa điểm.
  want.forEach((x, i) => {
    if (status[i] !== 'miss') return;
    const j = have.findIndex((h, k) => !used.has(k) && similar(x.w, h) >= 0.6);
    if (j >= 0) { status[i] = 'near'; used.add(j); }
  });
  const hits = status.filter(s => s === 'ok').length + status.filter(s => s === 'near').length * 0.5;
  const extras = have.length - used.size;
  const sure = confidence > 0 ? Math.min(1, confidence) : 0.9;
  const raw = (want.length ? hits / want.length : 0) * (0.75 + 0.25 * sure) - Math.min(0.15, extras * 0.04);
  const score = Math.max(0, Math.min(100, Math.round(raw * 100)));
  const marks = tokens.map((t, k) => {
    const mine = status.filter((_, i) => want[i].index === k);
    return { text: t.text, status: mine.includes('miss') ? 'miss' : mine.includes('near') ? 'near' : 'ok' };
  });
  return { score, tokens: marks, heard: said };
}

// heard: [{ transcript, confidence }]; lấy cách nghe cho điểm cao nhất.
export function scoreReading(target, heard) {
  const none = {
    score: 0, heard: '', tokens: target.split(/\s+/).filter(Boolean).map(text => ({ text, status: 'miss' })),
  };
  const best = heard.map(h => judgeOne(target, h.transcript, h.confidence)).sort((a, b) => b.score - a.score)[0] || none;
  return { ...best, level: levelOf(best.score) };
}
