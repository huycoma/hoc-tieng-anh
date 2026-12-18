// Mèo con của bé: kiếm cá khi học, cho mèo ăn, mua đồ mặc, làm nhiệm vụ mỗi ngày.
// Toàn hàm thuần trên state để dễ kiểm thử. Dữ liệu nằm ở state.pet và state.daily.
const HOUR = 3600000;
const HUNGER_PER_HOUR = 4; // đầy bụng thì khoảng 25 giờ mới đói meo
const FEED_AMOUNT = 35;
export const FED_PER_LEVEL = 5;
export const CORRECT_PER_FISH = 3;
export const ALL_DONE_BONUS = 5;

export const MISSIONS = [
  { id: 'learn', icon: '🧠', text: 'Trả lời đúng 10 câu', key: 'correct', goal: 10, fish: 3 },
  { id: 'play', icon: '🎮', text: 'Thắng 1 trò chơi', key: 'wins', goal: 1, fish: 3 },
  { id: 'read', icon: '🎤', text: 'Đọc to 3 từ hoặc câu', key: 'reads', goal: 3, fish: 3 },
];

/** slot: head, face, neck, side. Mỗi chỗ chỉ mặc được 1 món. */
export const ITEMS = [
  { id: 'flower', icon: '🌸', name: 'Hoa cài tai', slot: 'side', cost: 6 },
  { id: 'bow', icon: '🎀', name: 'Nơ hồng', slot: 'head', cost: 8 },
  { id: 'scarf', icon: '🧣', name: 'Khăn len', slot: 'neck', cost: 10 },
  { id: 'glasses', icon: '🕶️', name: 'Kính râm', slot: 'face', cost: 12 },
  { id: 'hat', icon: '🎩', name: 'Mũ phù thủy nhỏ', slot: 'head', cost: 16 },
  { id: 'phones', icon: '🎧', name: 'Tai nghe', slot: 'neck', cost: 16 },
  { id: 'wings', icon: '🦋', name: 'Bướm bay cùng', slot: 'side', cost: 20 },
  { id: 'crown', icon: '👑', name: 'Vương miện', slot: 'head', cost: 30 },
];

export const dayKey = (now = Date.now()) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

export function ensurePet(state, now = Date.now()) {
  if (!state.pet || typeof state.pet !== 'object') {
    state.pet = { name: 'Mimi', fish: 0, crumbs: 0, fed: 0, food: 55, foodAt: now, owned: [], wear: {}, streak: 0, best: 0, lastDay: '' };
  }
  return state.pet;
}

/** Sang ngày mới thì làm lại nhiệm vụ. */
export function ensureDaily(state, now = Date.now()) {
  const day = dayKey(now);
  if (!state.daily || state.daily.day !== day) state.daily = { day, correct: 0, wins: 0, reads: 0, claimed: [], bonus: false };
  return state.daily;
}

/** Có học hôm nay thì nối chuỗi ngày. Bỏ 1 ngày thì chuỗi về lại 1, mèo không hề giận. */
function touchDay(state, now) {
  const pet = ensurePet(state, now);
  const day = dayKey(now);
  if (pet.lastDay === day) return;
  pet.streak = pet.lastDay && daysBetween(pet.lastDay, day) === 1 ? pet.streak + 1 : 1;
  pet.best = Math.max(pet.best || 0, pet.streak);
  pet.lastDay = day;
}

export function noteAnswer(state, ok, now = Date.now()) {
  const pet = ensurePet(state, now);
  touchDay(state, now);
  if (!ok) return;
  ensureDaily(state, now).correct += 1;
  pet.crumbs = (pet.crumbs || 0) + 1;
  if (pet.crumbs % CORRECT_PER_FISH === 0) pet.fish += 1;
}

export function noteWin(state, now = Date.now()) {
  touchDay(state, now);
  ensureDaily(state, now).wins += 1;
}

export function noteRead(state, now = Date.now()) {
  touchDay(state, now);
  ensureDaily(state, now).reads += 1;
}

export const liveStreak = (state, now = Date.now()) => {
  const pet = state.pet;
  if (!pet?.lastDay) return 0;
  return daysBetween(pet.lastDay, dayKey(now)) <= 1 ? pet.streak : 0;
};

export function missionStatus(state, now = Date.now()) {
  const daily = ensureDaily(state, now);
  return MISSIONS.map((m) => ({
    ...m,
    have: Math.min(m.goal, daily[m.key] || 0),
    done: (daily[m.key] || 0) >= m.goal,
    claimed: daily.claimed.includes(m.id),
  }));
}

/** Nhận cá của một nhiệm vụ đã xong. Trả về số cá nhận được (0 nếu chưa được). */
export function claimMission(state, id, now = Date.now()) {
  const m = missionStatus(state, now).find((x) => x.id === id);
  if (!m || !m.done || m.claimed) return 0;
  const daily = ensureDaily(state, now);
  const pet = ensurePet(state, now);
  daily.claimed.push(id);
  pet.fish += m.fish;
  return m.fish;
}

/** Làm đủ cả 3 nhiệm vụ trong ngày thì được thêm cá thưởng. */
export function claimBonus(state, now = Date.now()) {
  const daily = ensureDaily(state, now);
  if (daily.bonus || daily.claimed.length < MISSIONS.length) return 0;
  daily.bonus = true;
  ensurePet(state, now).fish += ALL_DONE_BONUS;
  return ALL_DONE_BONUS;
}

export const claimable = (state, now = Date.now()) =>
  missionStatus(state, now).filter((m) => m.done && !m.claimed).length
  + (ensureDaily(state, now).claimed.length === MISSIONS.length && !state.daily.bonus ? 1 : 0);

export function fullness(state, now = Date.now()) {
  const pet = ensurePet(state, now);
  return Math.max(0, Math.round(pet.food - ((now - pet.foodAt) / HOUR) * HUNGER_PER_HOUR));
}

export const mood = (state, now = Date.now()) => {
  const f = fullness(state, now);
  if (f >= 70) return { face: '😻', text: 'no tròn, vui lắm!', tone: 'happy' };
  if (f >= 35) return { face: '🐱', text: 'hơi đói bụng', tone: 'ok' };
  return { face: '😿', text: 'đói meo, bé cho ăn nhé', tone: 'hungry' };
};

export const level = (state) => Math.floor((state.pet?.fed || 0) / FED_PER_LEVEL) + 1;
export const levelTitle = (n) => (n >= 8 ? 'Mèo hoàng gia' : n >= 4 ? 'Mèo lớn' : n >= 2 ? 'Mèo nhí' : 'Mèo con');

/** Cho ăn: tốn 1 cá. Trả về 'ok', 'full' (no rồi) hoặc 'none' (hết cá). */
export function feed(state, now = Date.now()) {
  const pet = ensurePet(state, now);
  if (fullness(state, now) >= 95) return 'full';
  if (pet.fish < 1) return 'none';
  pet.fish -= 1;
  pet.food = Math.min(100, fullness(state, now) + FEED_AMOUNT);
  pet.foodAt = now;
  pet.fed += 1;
  return 'ok';
}

/** Mua đồ. Trả về 'ok', 'owned' hoặc 'poor'. Mua xong mặc luôn. */
export function buy(state, id, now = Date.now()) {
  const pet = ensurePet(state, now);
  const item = ITEMS.find((x) => x.id === id);
  if (!item) return 'none';
  if (pet.owned.includes(id)) return 'owned';
  if (pet.fish < item.cost) return 'poor';
  pet.fish -= item.cost;
  pet.owned.push(id);
  pet.wear[item.slot] = id;
  return 'ok';
}

/** Bấm vào đồ đã có: mặc hoặc cởi. */
export function toggleWear(state, id, now = Date.now()) {
  const pet = ensurePet(state, now);
  const item = ITEMS.find((x) => x.id === id);
  if (!item || !pet.owned.includes(id)) return false;
  if (pet.wear[item.slot] === id) delete pet.wear[item.slot];
  else pet.wear[item.slot] = id;
  return true;
}

export function rename(state, name) {
  const clean = String(name).trim().slice(0, 14);
  if (clean) ensurePet(state).name = clean;
  return clean;
}
