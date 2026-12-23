// Luật chơi Quán cafe Mai Lisa: kho đồ, công thức, chấm điểm. Toàn hàm thuần để dễ kiểm thử.

// kind: liquid (rót), egg (bọt trứng), cream (kem phủ), sugar (viên đường), ice (đá viên). vol: phần ly chiếm chỗ.
export const ITEMS = [
  { id: 'coffee', icon: '🫘', vi: 'Bột cà phê', en: 'ground coffee', kind: 'liquid', color: '#4a2511', vol: 0.24 },
  { id: 'condensed', icon: '🥫', vi: 'Sữa đặc', en: 'condensed milk', kind: 'liquid', color: '#f1d9a0', vol: 0.14 },
  { id: 'milk', icon: '🥛', vi: 'Sữa tươi', en: 'fresh milk', kind: 'liquid', color: '#fbf5ea', vol: 0.3 },
  { id: 'sugar', icon: '🍬', vi: 'Đường', en: 'sugar', kind: 'sugar', color: '#ffffff', vol: 0.03 },
  { id: 'ice', icon: '🧊', vi: 'Đá', en: 'ice cubes', kind: 'ice', color: '#d7f1ff', vol: 0.14 },
  { id: 'egg', icon: '🥚', vi: 'Trứng gà', en: 'egg yolk', kind: 'egg', color: '#ffd45c', vol: 0.2 },
  { id: 'matcha', icon: '🍵', vi: 'Bột matcha', en: 'matcha powder', kind: 'liquid', color: '#86ab45', vol: 0.22 },
  { id: 'chocolate', icon: '🍫', vi: 'Sô-cô-la', en: 'chocolate', kind: 'liquid', color: '#6b3619', vol: 0.18 },
  { id: 'cream', icon: '🍦', vi: 'Kem tươi', en: 'whipped cream', kind: 'cream', color: '#fffaf0', vol: 0 },
];

// Đồ nghề: kiếm một lần, dùng mãi.
export const TOOLS = [
  { id: 'phin', icon: '🫖', vi: 'Phin pha cà phê', en: 'coffee filter' },
  { id: 'whisk', icon: '🥣', vi: 'Máy đánh trứng', en: 'egg whisk' },
  { id: 'chasen', icon: '🎋', vi: 'Chổi đánh matcha', en: 'bamboo whisk' },
  { id: 'machine', icon: '☕', vi: 'Máy pha espresso', en: 'espresso machine' },
  { id: 'blender', icon: '🌀', vi: 'Máy xay', en: 'blender' },
];

export const itemById = id => ITEMS.find(i => i.id === id) || TOOLS.find(t => t.id === id);
const isTool = id => TOOLS.some(t => t.id === id);

// add: thứ tự cho vào ly. mix: 'stir' khuấy, 'blend' xay, 'none' để nguyên tầng. open: số ly đã bán để mở món.
export const RECIPES = [
  { id: 'suada', icon: '🧋', vi: 'Cà phê sữa đá', en: 'Iced milk coffee', tools: ['phin'], add: ['condensed', 'coffee', 'ice'], mix: 'stir', open: 0 },
  { id: 'den', icon: '☕', vi: 'Cà phê đen đá', en: 'Iced black coffee', tools: ['phin'], add: ['sugar', 'coffee', 'ice'], mix: 'stir', open: 0 },
  { id: 'matcha', icon: '🍵', vi: 'Matcha latte đá', en: 'Iced matcha latte', tools: ['chasen'], add: ['sugar', 'milk', 'ice', 'matcha'], mix: 'none', open: 1 },
  { id: 'bacxiu', icon: '🥛', vi: 'Bạc xỉu', en: 'White coffee', tools: ['phin'], add: ['condensed', 'milk', 'ice', 'coffee'], mix: 'none', open: 2 },
  { id: 'latte', icon: '🤎', vi: 'Latte nóng', en: 'Hot latte', tools: ['machine'], add: ['coffee', 'milk'], mix: 'none', open: 3 },
  { id: 'trung', icon: '🥚', vi: 'Cà phê trứng', en: 'Egg coffee', tools: ['phin', 'whisk'], add: ['condensed', 'coffee', 'egg'], mix: 'none', open: 4 },
  { id: 'mocha', icon: '🍫', vi: 'Mocha kem', en: 'Mocha with cream', tools: ['machine'], add: ['chocolate', 'coffee', 'milk', 'cream'], mix: 'none', open: 6 },
  { id: 'daxay', icon: '🥤', vi: 'Sô-cô-la đá xay', en: 'Chocolate frappe', tools: ['blender'], add: ['chocolate', 'milk', 'ice', 'cream'], mix: 'blend', open: 8 },
];

export const COMBO = 3; // đúng liên tiếp chừng này câu thì được thêm một món

export function ensure(s) {
  s.cafe ||= {};
  s.cafe.pantry ||= {};
  s.cafe.tools ||= [];
  s.cafe.best ||= {};
  s.cafe.served ||= 0;
  s.cafe.picks ||= 0; // số món được lấy mà chưa lấy
  s.cafe.combo ||= 0;
  return s.cafe;
}

export function answered(s, ok) {
  const c = ensure(s);
  if (!ok) { c.combo = 0; return 0; }
  c.combo += 1;
  const gained = c.combo % COMBO === 0 ? 2 : 1;
  c.picks += gained;
  return gained;
}

export function take(s, id) {
  const c = ensure(s);
  if (c.picks < 1 || !itemById(id)) return false;
  if (isTool(id)) {
    if (c.tools.includes(id)) return false;
    c.tools.push(id);
  } else c.pantry[id] = (c.pantry[id] || 0) + 1;
  c.picks -= 1;
  return true;
}

export const unlocked = s => RECIPES.filter(r => r.open <= ensure(s).served);
export const craving = (s, day) => { const list = unlocked(s); return list[day % list.length]; };

/** Những thứ còn thiếu để pha được một món. */
export function missing(s, recipe) {
  const c = ensure(s);
  return [...recipe.tools.filter(t => !c.tools.includes(t)), ...recipe.add.filter(i => !c.pantry[i])];
}

/** Lý do chưa cho được món này vào ly, hoặc chuỗi rỗng. */
export function needTool(s, id) {
  const { tools } = ensure(s);
  const has = t => tools.includes(t);
  if (id === 'coffee' && !has('phin') && !has('machine')) return 'phin';
  if (id === 'egg' && !has('whisk')) return 'whisk';
  if (id === 'matcha' && !has('chasen')) return 'chasen';
  return '';
}

// Độ dài dãy con chung dài nhất: đo xem thứ tự cho vào đúng tới đâu.
function inOrder(a, b) {
  const row = new Array(b.length + 1).fill(0);
  for (const x of a) {
    let diag = 0;
    for (let j = 1; j <= b.length; j++) {
      const up = row[j];
      row[j] = x === b[j - 1] ? diag + 1 : Math.max(row[j], row[j - 1]);
      diag = up;
    }
  }
  return row[b.length];
}

/** Chấm ly theo thang 10: đúng nguyên liệu 7, đúng thứ tự 1,5, khuấy/xay đúng 1,5. */
export function score(recipe, added, mix) {
  const hit = recipe.add.filter(i => added.includes(i)).length;
  const extra = added.filter(i => !recipe.add.includes(i)).length;
  const taste = Math.max(0, (hit - extra * 0.7) / recipe.add.length);
  const order = inOrder(added, recipe.add) / recipe.add.length;
  const mixed = mix === recipe.mix ? 1 : 0;
  const total = Math.round((taste * 7 + (taste ? order * 1.5 + mixed * 1.5 : 0)) * 10) / 10;
  return { total, lost: recipe.add.filter(i => !added.includes(i)), extra: added.filter(i => !recipe.add.includes(i)), order: order === 1, mixed: Boolean(mixed) };
}

export const starsFor = total => (total >= 9 ? 30 : total >= 7 ? 20 : total >= 5 ? 10 : 0);
export const medals = total => (total >= 9 ? 3 : total >= 7 ? 2 : total >= 5 ? 1 : 0);

/** Mời Mia uống: trừ nguyên liệu đã dùng, ghi điểm cao nhất, tính ly đã bán. */
export function serve(s, recipe, added, mix, peeks = 0) {
  const c = ensure(s);
  for (const id of added) if (c.pantry[id]) c.pantry[id] -= 1;
  const result = score(recipe, added, mix);
  result.total = Math.max(0, Math.round((result.total - peeks) * 10) / 10); // mỗi lần xem lại công thức trừ 1 điểm
  if (result.total >= 5) c.served += 1;
  c.best[recipe.id] = Math.max(c.best[recipe.id] || 0, result.total);
  return result;
}
