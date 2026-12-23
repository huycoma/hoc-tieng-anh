// Luật chơi Tìm hình giống nhau: hai bức tranh, một số đồ vật có mặt ở cả hai.
import { shuffle } from './course.js';

// Từng cặp trông na ná nhau để gài bẫy: [hình, tên tiếng Anh, nghĩa].
export const LOOKALIKES = [
  [['🍎', 'apple', 'quả táo'], ['🍅', 'tomato', 'cà chua']],
  [['🐱', 'cat', 'con mèo'], ['🐯', 'tiger', 'con hổ']],
  [['🌷', 'tulip', 'hoa tulip'], ['🌹', 'rose', 'hoa hồng']],
  [['🍋', 'lemon', 'quả chanh'], ['🍊', 'orange', 'quả cam']],
  [['📘', 'blue book', 'sách xanh'], ['📕', 'red book', 'sách đỏ']],
  [['⏰', 'alarm clock', 'đồng hồ báo thức'], ['⌚', 'watch', 'đồng hồ đeo tay']],
  [['🧁', 'cupcake', 'bánh nướng nhỏ'], ['🍰', 'cake', 'bánh kem']],
  [['☕', 'coffee', 'cà phê'], ['🍵', 'tea', 'trà']],
  [['🐶', 'puppy', 'cún con'], ['🐺', 'wolf', 'con sói']],
  [['⚽', 'football', 'bóng đá'], ['🏀', 'basketball', 'bóng rổ']],
  [['🍩', 'donut', 'bánh vòng'], ['🍪', 'cookie', 'bánh quy']],
  [['🐠', 'tropical fish', 'cá cảnh'], ['🐟', 'fish', 'con cá']],
  [['🌵', 'cactus', 'xương rồng'], ['🌴', 'palm tree', 'cây cọ']],
  [['🍓', 'strawberry', 'quả dâu'], ['🍒', 'cherries', 'quả anh đào']],
  [['🚗', 'car', 'ô tô'], ['🚕', 'taxi', 'xe taxi']],
  [['🎸', 'guitar', 'đàn ghi-ta'], ['🎻', 'violin', 'đàn vi-ô-lông']],
  [['🐰', 'rabbit', 'con thỏ'], ['🐭', 'mouse', 'con chuột']],
  [['🐢', 'turtle', 'con rùa'], ['🐸', 'frog', 'con ếch']],
  [['🎩', 'top hat', 'mũ chóp cao'], ['👒', 'sun hat', 'mũ đi nắng']],
  [['⛵', 'sailboat', 'thuyền buồm'], ['🚤', 'speedboat', 'ca nô']],
  [['🔑', 'key', 'chìa khóa'], ['🔒', 'lock', 'ổ khóa']],
  [['👓', 'glasses', 'kính mắt'], ['🕶️', 'sunglasses', 'kính râm']],
  [['🌂', 'umbrella', 'cái ô'], ['🎒', 'backpack', 'ba lô']],
  [['🍞', 'bread', 'bánh mì'], ['🥐', 'croissant', 'bánh sừng bò']],
];

export const SCENES = [
  { id: 'cafe', vi: 'Quán cà phê' },
  { id: 'park', vi: 'Công viên' },
  { id: 'beach', vi: 'Bãi biển' },
  { id: 'room', vi: 'Phòng khách' },
];

const COLS = 4;
const SLOTS = 12;

export const pairCount = level => Math.min(8, 4 + level);
export const nameOf = icon => LOOKALIKES.flat().find(x => x[0] === icon);

// Rải đồ vào lưới 4 x 3, xê dịch một chút cho tự nhiên.
function scatter(icons, rand) {
  const slots = shuffle([...Array(SLOTS).keys()]);
  return icons.map((icon, i) => ({
    icon,
    x: 4 + ((slots[i] % COLS) + 0.5 + (rand() - 0.5) * 0.2) / COLS * 92,
    y: 2 + (Math.floor(slots[i] / COLS) + 0.5 + (rand() - 0.5) * 0.16) / (SLOTS / COLS) * 96,
    turn: Math.round((rand() - 0.5) * 24),
  }));
}

export function makeRound(level, rand = Math.random) {
  const pairs = pairCount(level);
  const families = shuffle(LOOKALIKES);
  // Mỗi họ lấy một hình cho phần giống nhau; các họ còn lại chia hai hình về hai bức.
  const shared = families.slice(0, pairs).map(f => f[rand() < 0.5 ? 0 : 1][0]);
  const rest = families.slice(pairs, pairs + SLOTS - pairs);
  return {
    pairs,
    shared,
    scene: SCENES[(level - 1) % SCENES.length],
    top: scatter(shuffle([...shared, ...rest.map(f => f[0][0])]), rand),
    bottom: scatter(shuffle([...shared, ...rest.map(f => f[1][0])]), rand),
  };
}

export const reward = misses => (misses === 0 ? 40 : misses <= 2 ? 30 : 20);

export const seconds = level => Math.max(60, 100 - level * 5);
export const BONUS = 8;   // giây được thêm khi tìm đúng
export const PENALTY = 10; // giây bị trừ khi chọn nhầm
