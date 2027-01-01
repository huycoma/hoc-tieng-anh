// Mèo con của bé: kiếm cá khi học, chăm mèo (ăn, tắm, vuốt ve, chơi), mua đồ, đổi phòng, nhiệm vụ mỗi ngày.
// Toàn hàm thuần trên state để dễ kiểm thử. Dữ liệu nằm ở state.pet và state.daily.
const HOUR = 3600000;
const HUNGER_PER_HOUR = 4; // đầy bụng thì khoảng 25 giờ mới đói meo
const DIRT_PER_HOUR = 3;
const LOVE_LOSS_PER_HOUR = 2;
export const FED_PER_LEVEL = 5;
export const CORRECT_PER_FISH = 3;
export const ALL_DONE_BONUS = 5;
export const YARN_PER_DAY = 3;
export const QUIZ_PER_DAY = 5;
export const PATS_PER_FISH = 10;
export const PAT_FISH_PER_DAY = 3;
export const EGG_COST = 6;
export const FISHING_PER_DAY = 5;
export const PARTY_PER_DAY = 3;
export const HUNT_PER_DAY = 3;
export const FISH_GOALS = [8, 12, 16, 20, 22, 25, 28, 32, 36]; // điểm cần để mở màn câu cá kế tiếp (màn 1 -> 2, 2 -> 3...)
const EGG_REFUND = [2, 4, 8]; // trứng ra bạn đã có thì được hoàn cá
/** Bạn thú ấp ra từ trứng. tier: 0 thường, 1 hiếm, 2 siêu hiếm. */
export const FRIENDS = [
  { id: 'chick', icon: '🐥', name: 'Gà con', en: 'chick', tier: 0 }, { id: 'bunny', icon: '🐰', name: 'Thỏ con', en: 'bunny', tier: 0 },
  { id: 'hamster', icon: '🐹', name: 'Chuột hamster', en: 'hamster', tier: 0 }, { id: 'frog', icon: '🐸', name: 'Ếch xanh', en: 'frog', tier: 0 },
  { id: 'turtle', icon: '🐢', name: 'Rùa nhỏ', en: 'turtle', tier: 0 }, { id: 'ladybug', icon: '🐞', name: 'Bọ rùa', en: 'ladybug', tier: 0 },
  { id: 'duck', icon: '🦆', name: 'Vịt con', en: 'duck', tier: 0 }, { id: 'lamb', icon: '🐑', name: 'Cừu non', en: 'lamb', tier: 0 },
  { id: 'fox', icon: '🦊', name: 'Cáo đỏ', en: 'fox', tier: 1 }, { id: 'panda', icon: '🐼', name: 'Gấu trúc', en: 'panda', tier: 1 },
  { id: 'koala', icon: '🐨', name: 'Koala', en: 'koala', tier: 1 }, { id: 'penguin', icon: '🐧', name: 'Chim cánh cụt', en: 'penguin', tier: 1 },
  { id: 'unicorn', icon: '🦄', name: 'Kỳ lân', en: 'unicorn', tier: 1 },
  { id: 'dragon', icon: '🐉', name: 'Rồng thần', en: 'dragon', tier: 2 }, { id: 'dino', icon: '🦖', name: 'Khủng long', en: 'dinosaur', tier: 2 },
  // Bạn thú tự vẽ (hình trong pals.js)
  { id: 'bunny-bow', icon: '🐰', name: 'Thỏ Nơ Hồng', en: 'bunny', tier: 0 }, { id: 'bear-berry', icon: '🐻', name: 'Gấu Dâu', en: 'bear', tier: 0 },
  { id: 'boba', icon: '🧋', name: 'Bé Trà Sữa', en: 'bubble tea', tier: 0 }, { id: 'cupcake', icon: '🧁', name: 'Bé Bánh Kem', en: 'cupcake', tier: 0 },
  { id: 'star-cat', icon: '🐱', name: 'Mèo Sao Tím', en: 'cat', tier: 1 }, { id: 'rainbow-corn', icon: '🦄', name: 'Kỳ Lân Cầu Vồng', en: 'unicorn', tier: 1 },
  { id: 'fairy', icon: '🧚', name: 'Tiên Hoa', en: 'fairy', tier: 1 }, { id: 'princess', icon: '👸', name: 'Công Chúa Nhỏ', en: 'princess', tier: 1 },
  { id: 'mermaid', icon: '🧜', name: 'Tiên Cá', en: 'mermaid', tier: 2 }, { id: 'angel-cloud', icon: '☁️', name: 'Thiên Thần Mây', en: 'angel', tier: 2 },
  { id: 'panda-bow', icon: '🐼', name: 'Gấu Trúc Nơ', en: 'panda', tier: 0 }, { id: 'puppy', icon: '🐶', name: 'Cún Má Hồng', en: 'puppy', tier: 0 },
  { id: 'chick-flower', icon: '🐥', name: 'Gà Cài Hoa', en: 'chick', tier: 0 }, { id: 'strawberry', icon: '🍓', name: 'Bé Dâu Tây', en: 'strawberry', tier: 0 },
  { id: 'donut', icon: '🍩', name: 'Bé Donut', en: 'donut', tier: 0 }, { id: 'icecream', icon: '🍦', name: 'Bé Kem', en: 'ice cream', tier: 0 },
  { id: 'ballerina', icon: '🩰', name: 'Bé Múa Ba Lê', en: 'ballerina', tier: 1 }, { id: 'penguin-pink', icon: '🐧', name: 'Cánh Cụt Khăn Hồng', en: 'penguin', tier: 1 },
  { id: 'frog-prince', icon: '🐸', name: 'Ếch Hoàng Tử', en: 'frog prince', tier: 1 }, { id: 'honeybee', icon: '🐝', name: 'Ong Mật Xinh', en: 'bee', tier: 1 },
  { id: 'koala-flower', icon: '🐨', name: 'Koala Cài Hoa', en: 'koala', tier: 1 }, { id: 'moon-bunny', icon: '🌙', name: 'Thỏ Mặt Trăng', en: 'moon bunny', tier: 2 },
  { id: 'candy-princess', icon: '🍭', name: 'Công Chúa Kẹo', en: 'candy princess', tier: 2 }, { id: 'rainbow-cloud', icon: '🌈', name: 'Mây Cầu Vồng', en: 'rainbow', tier: 2 },
];
export const SHOW_MAX = 8; // số bạn thú được ở trong nhà cùng mèo
export const COOK_PER_DAY = 3; // số món được thưởng cá mỗi ngày, nấu thì không giới hạn
export const STYLE_PER_DAY = 3;

/** Các bạn đang ở trong nhà mèo: bé tự chọn, chưa chọn thì là 5 bạn mới nhất. */
export function shownFriends(state) {
  const pet = ensurePet(state);
  const picked = (pet.show || []).filter((id) => pet.friends.includes(id));
  return picked.length ? picked.slice(0, SHOW_MAX) : pet.friends.slice(-SHOW_MAX);
}

/** Bấm vào bạn trong sổ: cho vào nhà hoặc cho ra. Trả về 'in', 'out', 'full' hoặc 'none'. */
export function toggleShow(state, id) {
  const pet = ensurePet(state);
  if (!pet.friends.includes(id)) return 'none';
  const now = shownFriends(state);
  if (now.includes(id)) {
    if (now.length === 1) return 'none';
    pet.show = now.filter((x) => x !== id);
    return 'out';
  }
  if (now.length >= SHOW_MAX) return 'full';
  pet.show = [...now, id];
  return 'in';
}

/** Nấu xong một món (stars 1-3): mèo ăn luôn, không tốn cá. Trả về số cá thưởng. */
export function finishCook(state, stars, now = Date.now()) {
  const pet = ensurePet(state, now);
  const daily = ensureDaily(state, now);
  pet.food = Math.min(100, fullness(state, now) + 30);
  pet.foodAt = now;
  addLove(state, 10, now);
  daily.cares += 1;
  if ((daily.cooked || 0) >= COOK_PER_DAY) return 0;
  daily.cooked = (daily.cooked || 0) + 1;
  const fish = Math.max(1, Math.min(3, stars));
  pet.fish += fish;
  return fish;
}

/**
 * Điểm của từng giám khảo. Có sở thích (met): 5 điểm, đúng ý +3, diễn tốt +2, được 1-5 sao.
 * Không có (mèo diễn): 7-10 điểm, 2-5 sao.
 */
export function judge({ match, poses, hearts, met }) {
  if (met) {
    const bonus = [match, poses, Math.floor(hearts / 3)].map((n) => Math.min(2, Math.floor(n / 2)));
    const scores = bonus.map((b, k) => 5 + (met[k] ? 3 : 0) + b);
    return { scores, stars: Math.max(1, Math.min(5, Math.round(scores.reduce((a, b) => a + b, 0) / 3) - 5)) };
  }
  const scores = [7 + Math.min(3, match), 7 + Math.min(3, poses), 7 + Math.min(3, Math.floor(hearts / 4))];
  return { scores, stars: Math.max(2, Math.min(5, Math.round(scores.reduce((a, b) => a + b, 0) / 3) - 5)) };
}

/** Ban giám khảo có sẵn; bé đổi được bằng Tiên Hoa hoặc các bạn đã ấp ra. */
export const JUDGES_DEFAULT = ['panda-bow', 'ballerina', 'frog-prince'];

export const judgePool = (state) => [...new Set([...JUDGES_DEFAULT, 'fairy', ...ensurePet(state).friends])]
  .filter((id) => FRIENDS.some((f) => f.id === id));

/** Luôn đủ 3 giám khảo khác nhau, thiếu thì lấy bạn có sẵn bù vào. */
export function judgesOf(state) {
  const pool = judgePool(state);
  const picked = (ensurePet(state).judges || []).filter((id) => pool.includes(id));
  return [...new Set([...picked, ...JUDGES_DEFAULT])].slice(0, 3);
}

/** Mời thêm một bạn làm giám khảo: bạn được mời lâu nhất nghỉ. */
export function pickJudge(state, id) {
  const now = judgesOf(state);
  if (now.includes(id) || !judgePool(state).includes(id)) return false;
  ensurePet(state).judges = [...now.slice(1), id];
  return true;
}

export const COVERS_MAX = 6;

/** Ghi lại một buổi diễn: cộng sao (để mở đồ mới) và giữ 6 bìa tạp chí gần nhất. */
export function recordShow(state, cover) {
  const pet = ensurePet(state);
  pet.styleStars = (pet.styleStars || 0) + cover.stars;
  pet.covers = [cover, ...(pet.covers || [])].slice(0, COVERS_MAX);
}

/** Trình diễn thời trang xong: mỗi ngày 3 lần đầu được thưởng 2 cá. */
export function finishStyle(state, now = Date.now()) {
  const pet = ensurePet(state, now);
  const daily = ensureDaily(state, now);
  addLove(state, 8, now);
  if ((daily.styled || 0) >= STYLE_PER_DAY) return 0;
  daily.styled = (daily.styled || 0) + 1;
  pet.fish += 2;
  return 2;
}
export const TIERS = ['Thường', 'Hiếm', 'Siêu hiếm'];

export const MISSIONS = [
  { id: 'learn', icon: '🧠', text: 'Trả lời đúng 10 câu', key: 'correct', goal: 10, fish: 3 },
  { id: 'play', icon: '🎮', text: 'Thắng 1 trò chơi', key: 'wins', goal: 1, fish: 3 },
  { id: 'read', icon: '🎤', text: 'Đọc to 3 từ hoặc câu', key: 'reads', goal: 3, fish: 3 },
  { id: 'care', icon: '🐾', text: 'Chăm mèo 2 lần (ăn, tắm hoặc chơi)', key: 'cares', goal: 2, fish: 2 },
];

export const FOODS = [
  { id: 'fish', icon: '🐟', name: 'Cá', cost: 1, fill: 35, love: 0 },
  { id: 'milk', icon: '🥛', name: 'Sữa', cost: 2, fill: 55, love: 5 },
  { id: 'cake', icon: '🍰', name: 'Bánh kem', cost: 4, fill: 80, love: 15 },
];

/** slot: head, face, neck, side. Mỗi chỗ chỉ mặc được 1 món. */
export const ITEMS = [
  { id: 'star', icon: '⭐', name: 'Ngôi sao nhỏ', slot: 'side', cost: 5 },
  { id: 'flower', icon: '🌸', name: 'Hoa cài tai', slot: 'side', cost: 6 },
  { id: 'bow', icon: '🎀', name: 'Nơ hồng', slot: 'head', cost: 8 },
  { id: 'bell', icon: '🔔', name: 'Chuông nhỏ', slot: 'neck', cost: 8 },
  { id: 'scarf', icon: '🧣', name: 'Khăn len', slot: 'neck', cost: 10 },
  { id: 'cap', icon: '🧢', name: 'Mũ lưỡi trai', slot: 'head', cost: 14 },
  { id: 'hat', icon: '🎩', name: 'Mũ phù thủy nhỏ', slot: 'head', cost: 16 },
  { id: 'phones', icon: '🎧', name: 'Tai nghe', slot: 'neck', cost: 16 },
  { id: 'wings', icon: '🦋', name: 'Bướm bay cùng', slot: 'side', cost: 20 },
  { id: 'rainbow', icon: '🌈', name: 'Cầu vồng nhỏ', slot: 'side', cost: 24 },
  { id: 'crown', icon: '👑', name: 'Vương miện', slot: 'head', cost: 30 },
  { id: 'unicorn', icon: '🦄', name: 'Mũ kỳ lân', slot: 'head', cost: 36 },
];

export const ROOMS = [
  { id: 'home', name: 'Phòng nhỏ ấm áp', cost: 0, deco: '🛋️🪴' },
  { id: 'pink', name: 'Phòng công chúa', cost: 12, deco: '🏰🎀' },
  { id: 'garden', name: 'Vườn hoa', cost: 16, deco: '🌷🦋' },
  { id: 'sea', name: 'Bãi biển', cost: 22, deco: '🐚🌴' },
  { id: 'night', name: 'Đêm đầy sao', cost: 28, deco: '🌙✨' },
  { id: 'candy', name: 'Xứ kẹo ngọt', cost: 34, deco: '🍭🍩' },
];

export const dayKey = (now = Date.now()) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

export function ensurePet(state, now = Date.now()) {
  if (!state.pet || typeof state.pet !== 'object') state.pet = { tv: 2, sv: 2 }; // thú mới không cần trả lại lượt
  const p = state.pet;
  const fill = (k, v) => { if (p[k] === undefined) p[k] = v; };
  fill('name', 'Mimi'); fill('fish', 0); fill('crumbs', 0); fill('fed', 0);
  fill('food', 55); fill('foodAt', now); fill('clean', 70); fill('cleanAt', now); fill('love', 30); fill('loveAt', now);
  fill('owned', []); fill('wear', {}); fill('rooms', ['home']); fill('room', 'home');
  fill('friends', []); fill('fishLv', 1); fill('streak', 0); fill('best', 0); fill('lastDay', '');
  // Bé không thích kính nên bỏ hẳn: tháo ra, ai đã mua thì trả lại 12 cá.
  if (p.owned.includes('glasses')) { p.owned = p.owned.filter((id) => id !== 'glasses'); p.fish += 12; }
  if (p.wear.face === 'glasses') delete p.wear.face;
  // Trả Ngôi sao thời trang về ban đầu một lần (mẹ đã chơi thử).
  if (p.sv !== 2) { p.sv = 2; p.styleStars = 0; p.covers = []; if (state.daily) state.daily.styled = 0; }
  return p;
}

const DAILY_ZERO = { correct: 0, wins: 0, reads: 0, cares: 0, feeds: 0, baths: 0, pats: 0, patFish: 0, yarn: 0, asked: 0, fishing: 0, party: 0, hunt: 0, cooked: 0, styled: 0, egg: false };

/** Sang ngày mới thì làm lại nhiệm vụ. */
export function ensureDaily(state, now = Date.now()) {
  const day = dayKey(now);
  if (!state.daily || state.daily.day !== day) state.daily = { day, ...DAILY_ZERO, claimed: [], bonus: false };
  // Bản cập nhật trò mới: trả lại lượt câu cá và tiệc trà một lần để bé chơi thử từ đầu.
  if (state.pet && state.pet.tv !== 2) { state.pet.tv = 2; state.daily.fishing = 0; state.daily.party = 0; }
  else for (const [k, v] of Object.entries(DAILY_ZERO)) if (state.daily[k] === undefined) state.daily[k] = v;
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
  // Giữ các ngày đã học gần đây để phần Người lớn đếm thi đua trong tuần.
  pet.days = [...(pet.days || []), day].slice(-30);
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
  ensureDaily(state, now).claimed.push(id);
  ensurePet(state, now).fish += m.fish;
  return m.fish;
}

/** Làm đủ nhiệm vụ trong ngày thì được thêm cá thưởng. */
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

const decay = (value, since, now, perHour) => Math.max(0, Math.round(value - ((now - since) / HOUR) * perHour));

export const fullness = (state, now = Date.now()) => { const p = ensurePet(state, now); return decay(p.food, p.foodAt, now, HUNGER_PER_HOUR); };
export const cleanliness = (state, now = Date.now()) => { const p = ensurePet(state, now); return decay(p.clean, p.cleanAt, now, DIRT_PER_HOUR); };
export const love = (state, now = Date.now()) => { const p = ensurePet(state, now); return decay(p.love, p.loveAt, now, LOVE_LOSS_PER_HOUR); };

export const mood = (state, now = Date.now()) => {
  const f = fullness(state, now);
  const dirty = cleanliness(state, now) < 30;
  if (f < 35) return { face: '😿', text: 'đói meo, bé cho ăn nhé', tone: 'hungry', dirty };
  if (dirty) return { face: '🐱', text: 'lem luốc, cần được tắm', tone: 'ok', dirty };
  if (f >= 70) return { face: '😻', text: 'no tròn, vui lắm!', tone: 'happy', dirty };
  return { face: '🐱', text: 'hơi đói bụng', tone: 'ok', dirty };
};

export const level = (state) => Math.floor((state.pet?.fed || 0) / FED_PER_LEVEL) + 1;
export const levelTitle = (n) => (n >= 8 ? 'Mèo hoàng gia' : n >= 4 ? 'Mèo lớn' : n >= 2 ? 'Mèo nhí' : 'Mèo con');

/** Hình dạng của mèo: từ cấp 5 đến cấp 10, mỗi cấp đổi sang một hình mới. form = 0 là mèo con ban đầu. */
export const FORMS = [
  { form: 0, lv: 1, name: 'Mèo con' },
  { form: 5, lv: 5, name: 'Mèo Hồng Đào' },
  { form: 6, lv: 6, name: 'Mèo Tiên Bướm' },
  { form: 7, lv: 7, name: 'Mèo Công Chúa' },
  { form: 8, lv: 8, name: 'Mèo Tiên Cá' },
  { form: 9, lv: 9, name: 'Mèo Ngân Hà' },
  { form: 10, lv: 10, name: 'Mèo Phượng Hoàng' },
];

/** Mèo Bông (theo bé mèo bông của Mia): mỗi cấp từ 1 đến 10 một bộ trang phục riêng. */
export const BONG_FORMS = ['Bông Bé Xíu', 'Bông Nơ Hồng', 'Bông Dâu Tây', 'Bông Ong Vàng', 'Bông Hoa Đào', 'Bông Thủy Thủ', 'Bông Tiên Nữ', 'Bông Tiên Cá', 'Bông Công Chúa', 'Bông Thiên Thần']
  .map((name, i) => ({ form: i ? i + 1 : 0, lv: i + 1, name }));

// Hai bé mèo: cá, đồ đã mua, phòng và bạn thú dùng chung; còn tên, cấp, bụng, sạch, yêu thương, đồ đang mặc thì riêng.
export const CATS = [{ id: 'mimi', name: 'Mimi' }, { id: 'bong', name: 'Bông' }];
const OWN = ['name', 'fed', 'form', 'food', 'foodAt', 'clean', 'cleanAt', 'love', 'loveAt', 'wear'];
export const catKind = (state) => (state.pet?.kind === 'bong' ? 'bong' : 'mimi');
export const formsOf = (state) => (catKind(state) === 'bong' ? BONG_FORMS : FORMS);

/** Đổi sang chăm bé mèo kia. Mèo đang chăm được cất nguyên vẹn. */
export function switchCat(state, kind, now = Date.now()) {
  const p = ensurePet(state, now);
  const cat = CATS.find((c) => c.id === kind);
  if (!cat || kind === catKind(state)) return false;
  const keep = Object.fromEntries(OWN.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));
  const coming = p.other || { name: cat.name, fed: 0, food: 55, foodAt: now, clean: 70, cleanAt: now, love: 30, loveAt: now, wear: {} };
  OWN.forEach((k) => delete p[k]);
  Object.assign(p, coming);
  p.other = keep;
  p.kind = kind;
  return true;
}

/** Tên, cấp, hình và đồ đang mặc của một bé mèo, dù đang chăm hay đang cất. */
export function catInfo(state, kind) {
  const p = ensurePet(state);
  const data = kind === catKind(state) ? p : p.other || { name: CATS.find((c) => c.id === kind).name, fed: 0, wear: {} };
  const lv = Math.floor((data.fed || 0) / FED_PER_LEVEL) + 1;
  const open = (kind === 'bong' ? BONG_FORMS : FORMS).filter((f) => lv >= f.lv);
  const form = (open.find((f) => f.form === data.form) || open[open.length - 1]).form;
  return { name: data.name, lv, form, wear: Object.values(data.wear || {}) };
}

/** Bé gái lớn lên theo mèo cấp cao nhất, để đổi sang mèo mới không bị mất tóc và váy đã mở. */
export function girlForm(state) {
  const lv = Math.max(...CATS.map((c) => catInfo(state, c.id).lv));
  const open = FORMS.filter((f) => lv >= f.lv);
  const mimi = catKind(state) === 'mimi' ? state.pet : state.pet.other;
  return (open.find((f) => f.form === mimi?.form) || open[open.length - 1]).form;
}

/** Hình đang dùng: bé đã chọn thì theo bé, chưa thì hình mới nhất đã mở. */
export function catForm(state) {
  const open = formsOf(state).filter((f) => level(state) >= f.lv);
  return open.find((f) => f.form === state.pet?.form) || open[open.length - 1];
}

export function chooseForm(state, form) {
  const found = formsOf(state).find((f) => f.form === form);
  if (!found || level(state) < found.lv) return false;
  ensurePet(state).form = form;
  return true;
}

function addLove(state, amount, now) {
  const pet = ensurePet(state, now);
  pet.love = Math.min(100, love(state, now) + amount);
  pet.loveAt = now;
}

/** Cho ăn: tốn cá. Trả về 'ok', 'full' (no rồi) hoặc 'none' (hết cá). */
export function feed(state, foodId = 'fish', now = Date.now()) {
  const pet = ensurePet(state, now);
  const food = FOODS.find((x) => x.id === foodId);
  if (!food) return 'none';
  if (fullness(state, now) >= 95) return 'full';
  if (pet.fish < food.cost) return 'none';
  pet.fish -= food.cost;
  pet.food = Math.min(100, fullness(state, now) + food.fill);
  pet.foodAt = now;
  pet.fed += 1;
  // Vừa mở hình mới thì mặc định hiện hình mới.
  if (formsOf(state).some((f) => f.lv > 1 && pet.fed === (f.lv - 1) * FED_PER_LEVEL)) delete pet.form;
  if (food.love) addLove(state, food.love, now);
  const daily = ensureDaily(state, now);
  daily.feeds += 1;
  daily.cares += 1;
  return 'ok';
}

/** Tắm miễn phí. Trả về 'ok' hoặc 'clean' (đang sạch rồi). */
export function bathe(state, now = Date.now()) {
  const pet = ensurePet(state, now);
  if (cleanliness(state, now) >= 90) return 'clean';
  pet.clean = 100;
  pet.cleanAt = now;
  addLove(state, 10, now);
  const daily = ensureDaily(state, now);
  daily.baths += 1;
  daily.cares += 1;
  return 'ok';
}

/** Vuốt ve một cái. Cứ 10 cái được 1 cá (tối đa 3 cá mỗi ngày). Trả về số cá vừa được. */
export function pat(state, now = Date.now()) {
  const daily = ensureDaily(state, now);
  addLove(state, 2, now);
  daily.pats += 1;
  if (daily.pats % PATS_PER_FISH === 0 && daily.patFish < PAT_FISH_PER_DAY) {
    daily.patFish += 1;
    ensurePet(state, now).fish += 1;
    return 1;
  }
  return 0;
}

export const yarnLeft = (state, now = Date.now()) => Math.max(0, YARN_PER_DAY - ensureDaily(state, now).yarn);

/** Bắt đầu một lượt bắt bóng len. Vào chơi là tính 1 lượt. */
export function startYarn(state, now = Date.now()) {
  if (!yarnLeft(state, now)) return false;
  const daily = ensureDaily(state, now);
  daily.yarn += 1;
  daily.cares += 1;
  addLove(state, 5, now);
  return true;
}

/** Cứ 6 điểm được 1 cá, tối đa 4 cá mỗi lượt. */
export function finishYarn(state, score, now = Date.now()) {
  const fish = Math.min(4, Math.floor(Math.max(0, score) / 6));
  ensurePet(state, now).fish += fish;
  return fish;
}

export const fishingLeft = (state, now = Date.now()) => Math.max(0, FISHING_PER_DAY - (ensureDaily(state, now).fishing || 0));

/** Bắt đầu một lượt câu cá. Vào chơi là tính 1 lượt. */
export function startFishing(state, now = Date.now()) {
  if (!fishingLeft(state, now)) return false;
  const daily = ensureDaily(state, now);
  daily.fishing = (daily.fishing || 0) + 1;
  daily.cares += 1;
  addLove(state, 5, now);
  return true;
}

export const fishingLevel = (state) => ensurePet(state).fishLv;

/** Cứ 5 điểm được 1 cá, màn càng cao thưởng tối đa càng nhiều (5 + số màn). Đủ điểm mục tiêu ở màn cao nhất đang mở thì mở màn kế. */
export function finishFishing(state, score, level = 1, now = Date.now()) {
  const pet = ensurePet(state, now);
  const fish = Math.min(5 + level, Math.floor(Math.max(0, score) / 5));
  pet.fish += fish;
  if (level === pet.fishLv && level <= FISH_GOALS.length && score >= FISH_GOALS[level - 1]) pet.fishLv = level + 1;
  return fish;
}

export const partyLeft = (state, now = Date.now()) => Math.max(0, PARTY_PER_DAY - (ensureDaily(state, now).party || 0));

/** Bắt đầu một buổi tiệc trà cùng mèo. Vào chơi là tính 1 lượt. */
export function startParty(state, now = Date.now()) {
  if (!partyLeft(state, now)) return false;
  const daily = ensureDaily(state, now);
  daily.party = (daily.party || 0) + 1;
  daily.cares += 1;
  addLove(state, 8, now);
  return true;
}

/** 2 câu đúng được 1 cá (tối đa 4), đúng hết thì thêm 1 cá. Tính vào nhiệm vụ chơi game. */
export function finishParty(state, correct, total, now = Date.now()) {
  const fish = Math.min(4, Math.floor(correct / 2)) + (total > 0 && correct >= total ? 1 : 0);
  ensurePet(state, now).fish += fish;
  if (correct >= Math.ceil(total * 0.75)) noteWin(state, now);
  return fish;
}

export const huntLeft = (state, now = Date.now()) => Math.max(0, HUNT_PER_DAY - (ensureDaily(state, now).hunt || 0));

/** Bắt đầu một lượt bắt chuột. Vào chơi là tính 1 lượt. */
export function startHunt(state, now = Date.now()) {
  if (!huntLeft(state, now)) return false;
  const daily = ensureDaily(state, now);
  daily.hunt = (daily.hunt || 0) + 1;
  daily.cares += 1;
  addLove(state, 6, now);
  return true;
}

/** Cứ 8 điểm được 1 cá, tối đa 5 cá. Đủ 16 điểm tính là thắng 1 trò cho nhiệm vụ. */
export function finishHunt(state, score, now = Date.now()) {
  const fish = Math.min(5, Math.floor(Math.max(0, score) / 8));
  ensurePet(state, now).fish += fish;
  if (score >= 16) noteWin(state, now);
  return fish;
}

export const eggFree = (state, now = Date.now()) => !ensureDaily(state, now).egg;

/** Ấp trứng: mỗi ngày 1 trứng miễn phí, sau đó 6 cá. Ra bạn mới thì vào phòng mèo; trùng thì hoàn cá. */
export function openEgg(state, rand = Math.random, now = Date.now()) {
  const pet = ensurePet(state, now);
  const daily = ensureDaily(state, now);
  const free = !daily.egg;
  if (!free && pet.fish < EGG_COST) return { ok: false };
  if (free) daily.egg = true; else pet.fish -= EGG_COST;
  const roll = rand();
  const tier = roll < 0.05 ? 2 : roll < 0.3 ? 1 : 0;
  const pool = FRIENDS.filter((f) => f.tier === tier);
  const friend = pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
  const isNew = !pet.friends.includes(friend.id);
  const refund = isNew ? 0 : EGG_REFUND[tier];
  if (isNew) pet.friends.push(friend.id); else pet.fish += refund;
  return { ok: true, friend, isNew, free, refund };
}

export const quizLeft = (state, now = Date.now()) => Math.max(0, QUIZ_PER_DAY - ensureDaily(state, now).asked);

/** Mèo hỏi bài: mỗi ngày tối đa 5 câu. Đúng được 1 cá. Trả về số cá được. */
export function answerQuiz(state, ok, now = Date.now()) {
  if (!quizLeft(state, now)) return 0;
  ensureDaily(state, now).asked += 1;
  if (!ok) return 0;
  ensurePet(state, now).fish += 1;
  return 1;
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

/** Mua phòng mới (rồi dọn mèo vào ở) hoặc chuyển sang phòng đã có. Trả về 'ok', 'poor' hoặc 'none'. */
export function chooseRoom(state, id, now = Date.now()) {
  const pet = ensurePet(state, now);
  const room = ROOMS.find((x) => x.id === id);
  if (!room) return 'none';
  if (!pet.rooms.includes(id)) {
    if (pet.fish < room.cost) return 'poor';
    pet.fish -= room.cost;
    pet.rooms.push(id);
  }
  pet.room = id;
  return 'ok';
}

export function rename(state, name) {
  const clean = String(name).trim().slice(0, 14);
  if (clean) ensurePet(state).name = clean;
  return clean;
}
