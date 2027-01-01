// Lớp học siêu quậy: Mia ra lệnh, cả lớp làm theo, thỉnh thoảng có bạn nghịch làm khác. Càng lên lớp càng quậy.
export const ACTIONS = [
  { key: 'jump', en: 'Jump!', icon: '🦘' }, { key: 'spin', en: 'Spin!', icon: '🌀' }, { key: 'dance', en: 'Dance!', icon: '💃' },
  { key: 'sleep', en: 'Sleep!', icon: '😴' }, { key: 'sit', en: 'Sit down!', icon: '🪑' }, { key: 'shake', en: 'Shake!', icon: '🫨' },
  { key: 'clap', en: 'Clap!', icon: '👏' }, { key: 'fly', en: 'Fly!', icon: '🕊️' }, { key: 'cry', en: 'Cry!', icon: '😭' },
  { key: 'laugh', en: 'Laugh!', icon: '😆' }, { key: 'run', en: 'Run!', icon: '🏃' }, { key: 'hide', en: 'Hide!', icon: '🙈' },
];

// pupils: số bạn; words: số lệnh đã học; rounds: số lệnh một tiết; bad: tối đa bạn nghịch một lần; seconds: giờ để bắt (0 = không đếm).
export const LEVELS = [
  ['Lớp Mầm', 3, 4, 6, 1, 0], ['Lớp Chồi', 3, 6, 6, 1, 0], ['Lớp Lá', 4, 7, 8, 1, 0], ['Lớp Ong Vàng', 4, 8, 8, 1, 10],
  ['Lớp Đông Vui', 6, 8, 8, 2, 0], ['Lớp Cầu Vồng', 6, 9, 8, 2, 12], ['Lớp Siêu Sao', 6, 10, 10, 2, 10], ['Lớp Tia Chớp', 6, 11, 10, 2, 9],
  ['Lớp Siêu Quậy', 6, 12, 10, 3, 10], ['Lớp Huyền Thoại', 6, 12, 12, 3, 8],
].map(([name, pupils, words, rounds, bad, seconds], i) => ({ n: i + 1, name, pupils, words, rounds, bad, seconds }));

export const PASS_MISTAKES = 2; // sai hoặc hết giờ không quá 2 lần thì được lên lớp

const pick = (list, rand) => list[Math.floor(rand() * list.length)];
const shuffled = (list, rand) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Kế hoạch một tiết: lệnh không lặp liền nhau; naughty là danh sách số thứ tự các bạn làm sai (rỗng = cả lớp ngoan). */
export function planClass(level = LEVELS[0], rand = Math.random) {
  const pool = ACTIONS.slice(0, level.words);
  const badRounds = Math.round(level.rounds * 0.65);
  const order = shuffled(Array.from({ length: level.rounds }, (_, i) => i < badRounds), rand);
  let last = null;
  return order.map((bad) => {
    const action = pick(pool.filter((a) => a !== last), rand);
    last = action;
    const count = bad ? 1 + Math.floor(rand() * level.bad) : 0;
    const naughty = shuffled([...Array(level.pupils).keys()], rand).slice(0, count);
    return { action, naughty, wrong: naughty.map(() => pick(pool.filter((a) => a !== action), rand)) };
  });
}
