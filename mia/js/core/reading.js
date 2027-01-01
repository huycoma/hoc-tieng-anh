// Chấm điểm đọc: so lời bé nói (do trình duyệt nhận ra) với từ hoặc câu mẫu.
// Đây là chấm theo việc máy nghe hiểu bé, không phân tích từng âm.
const words = (text) => String(text).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);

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

const similar = (a, b) => 1 - distance(a, b) / Math.max(a.length, b.length, 1);

function judge(target, said) {
  const texts = String(target).split(/\s+/).filter(Boolean);
  const want = texts.map((t) => words(t).join(''));
  const have = words(said);
  const status = want.map(() => 'miss');
  const used = new Set();
  // Lượt 1: từ nghe đúng hẳn. Lượt 2: từ nghe gần giống.
  want.forEach((w, i) => {
    const j = have.findIndex((x, k) => !used.has(k) && x === w);
    if (j >= 0) { status[i] = 'ok'; used.add(j); }
  });
  want.forEach((w, i) => {
    if (status[i] !== 'miss') return;
    const j = have.findIndex((x, k) => !used.has(k) && similar(w, x) >= 0.6);
    if (j >= 0) { status[i] = 'near'; used.add(j); }
  });
  let score;
  if (want.length === 1) {
    // Một từ: điểm theo độ giống nhất giữa từ mẫu và điều máy nghe được.
    const best = Math.max(0, ...[...have, have.join('')].filter(Boolean).map((x) => similar(want[0], x)));
    score = Math.round(best * 100);
    status[0] = score >= 90 ? 'ok' : score >= 50 ? 'near' : 'miss';
  } else {
    const hits = status.reduce((n, s) => n + (s === 'ok' ? 1 : s === 'near' ? 0.5 : 0), 0);
    score = Math.round((hits / (want.length || 1)) * 100);
  }
  return { score, heard: said, tokens: texts.map((text, i) => ({ text, status: status[i] })) };
}

/** Bé vừa ra lệnh nào? commands: [{ key }], key là một từ. Không giống lệnh nào thì trả về null. */
export function matchCommand(heard, commands) {
  const said = heard.flatMap((x) => words(x.transcript));
  const best = commands.map((c) => ({ c, like: Math.max(0, ...said.map((w) => similar(c.key, w))) }))
    .sort((a, b) => b.like - a.like)[0];
  return best && best.like >= 0.6 ? best.c : null;
}

export function levelOf(score) {
  if (score >= 90) return { text: 'Đọc hay quá!', tone: 'great' };
  if (score >= 70) return { text: 'Tốt lắm!', tone: 'good' };
  if (score >= 50) return { text: 'Gần đúng rồi, đọc lần nữa nhé', tone: 'fair' };
  return { text: 'Nghe mẫu rồi đọc lại nhé', tone: 'low' };
}

/** heard: [{ transcript }]; lấy cách nghe cho điểm cao nhất. */
export function scoreReading(target, heard) {
  const best = heard.map((x) => judge(target, x.transcript)).sort((a, b) => b.score - a.score)[0]
    || { score: 0, heard: '', tokens: String(target).split(/\s+/).filter(Boolean).map((text) => ({ text, status: 'miss' })) };
  return { ...best, level: levelOf(best.score) };
}
