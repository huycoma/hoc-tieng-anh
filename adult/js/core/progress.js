// Tiến độ: chuỗi ngày, điểm, lịch ôn lặp lại. Toàn hàm thuần để dễ kiểm thử.
export const KEY = 'pho-tieng-anh-v1';
// Hộp 1..5: sau bao nhiêu ngày thì hỏi lại.
export const GAPS = [0, 1, 2, 4, 7, 15];

export const fresh = () => ({
  name: '', rate: 1, sound: true, voice: '',
  reads: {},  // id câu hoặc từ -> { best, tries, last }
  xp: 0, streak: 0, best: 0, last: null, shields: 1,
  done: [],   // id các bài đã xong
  cards: {},  // id câu -> { box, due }
  days: {},   // số ngày -> điểm kiếm được
});

export function dayNumber(date = new Date()) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

export function liveStreak(s, today) {
  if (s.last === null) return 0;
  const gap = today - s.last;
  if (gap <= 1) return s.streak;
  return gap === 2 && s.shields > 0 ? s.streak : 0;
}

// Ghi nhận một buổi học xong: cộng điểm và nối chuỗi ngày.
export function finishSession(s, today, xp) {
  s.xp += xp;
  s.days[today] = (s.days[today] || 0) + xp;
  if (s.last === today) return s;
  const gap = s.last === null ? null : today - s.last;
  if (gap === 1) s.streak += 1;
  else if (gap === 2 && s.shields > 0) { s.shields -= 1; s.streak += 1; }
  else s.streak = 1;
  if (s.streak % 7 === 0) s.shields = Math.min(2, s.shields + 1);
  s.best = Math.max(s.best, s.streak);
  s.last = today;
  return s;
}

export function answer(s, id, ok, today) {
  const card = s.cards[id];
  if (!card) return;
  // Trả lời đúng trước hạn thì chưa lên hộp, tránh cày trong một ngày.
  if (ok && card.due > today) return;
  card.box = ok ? Math.min(5, card.box + 1) : 1;
  card.due = today + GAPS[card.box];
}

// Ghi điểm đọc. Lần đầu đạt 80 trở lên thì được thưởng và tính là đã học trong ngày.
export function recordRead(s, id, score, today) {
  const r = s.reads[id] ||= { best: 0, tries: 0, last: 0 };
  r.tries += 1;
  r.last = score;
  const firstGood = r.best < 80 && score >= 80;
  r.best = Math.max(r.best, score);
  if (!firstGood) return 0;
  finishSession(s, today, 5);
  return 5;
}

export function readSummary(s, ids) {
  const tried = ids.filter(id => s.reads[id]);
  const good = tried.filter(id => s.reads[id].best >= 80).length;
  const avg = tried.length ? Math.round(tried.reduce((n, id) => n + s.reads[id].best, 0) / tried.length) : null;
  return { tried: tried.length, good, avg };
}

export function completeLesson(s, lesson, today) {
  if (!s.done.includes(lesson.id)) s.done.push(lesson.id);
  for (const p of lesson.phrases) {
    if (!s.cards[p.id]) s.cards[p.id] = { box: 1, due: today + 1 };
  }
}

export function dueIds(s, today) {
  return Object.keys(s.cards)
    .filter(id => s.cards[id].due <= today)
    .sort((a, b) => s.cards[a].due - s.cards[b].due || s.cards[a].box - s.cards[b].box);
}

// Câu yếu nhất trước, dùng khi chưa có câu nào đến hạn.
export function weakestIds(s) {
  return Object.keys(s.cards).sort((a, b) => s.cards[a].box - s.cards[b].box || s.cards[a].due - s.cards[b].due);
}

export function parseBackup(text) {
  const data = JSON.parse(text);
  if (!data || !Array.isArray(data.done) || typeof data.cards !== 'object' || typeof data.xp !== 'number') {
    throw new Error('Mã sao lưu không đúng');
  }
  return { ...fresh(), ...data };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseBackup(raw) : fresh();
  } catch {
    return fresh();
  }
}

let listener = null;
export const onSave = fn => { listener = fn; };

/** touch = false: lưu mà không tính là bạn vừa học (dùng khi nhận bản đồng bộ, chuyển cài đặt cũ). */
export function save(s, touch = true) {
  if (touch) s.updatedAt = Date.now();
  if (touch && listener) listener();
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* chế độ riêng tư: bỏ qua */ }
}

/** Sao còn lại để đổi quà: tổng sao kiếm được trừ sao đã đổi quà. */
export const starsLeft = s => Math.max(0, s.xp - (s.gifts || []).reduce((n, g) => n + g.cost, 0));
