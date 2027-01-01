// Thi đua số ngày học trong tuần (thứ Hai đến Chủ nhật) giữa người lớn và Mia.
export const MIA_KEY = 'mia-adventure-v1';

// Ngày số 0 (1/1/1970) là thứ Năm, nên cộng 3 để tuần bắt đầu từ thứ Hai.
export const weekStart = day => day - ((day + 3) % 7);

const toDay = text => Math.floor(Date.parse(`${text}T00:00:00Z`) / 86400000);

// Những ngày Mia học trên máy này, đọc từ tiến độ của phần Mia.
export function miaDaysHere(storage = globalThis.localStorage) {
  try {
    const pet = JSON.parse(storage.getItem(MIA_KEY))?.pet;
    return [...(pet?.days || []), pet?.lastDay].filter(Boolean).map(toDay);
  } catch {
    return [];
  }
}

/** Số ngày mỗi người học trong tuần chứa ngày `day`. s.miaDays là các ngày đánh dấu tay. */
export function weekScore(s, day, here = []) {
  const week = Array.from({ length: 7 }, (_, i) => weekStart(day) + i);
  const mia = new Set([...here, ...Object.keys(s.miaDays || {}).filter(d => s.miaDays[d]).map(Number)]);
  return { me: week.filter(d => s.days[d] > 0).length, mia: week.filter(d => mia.has(d)).length };
}
