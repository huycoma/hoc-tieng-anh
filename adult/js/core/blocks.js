// Xếp khối 8 x 8: thả khối, lấp đầy hàng hoặc cột để xóa. Toàn hàm thuần để dễ kiểm thử.
export const N = 8;
export const STEP = 500;    // cứ chừng này điểm trong một ván
export const STAR = 10;     // được chừng này sao
export const DAY_CAP = 50;  // nhưng mỗi ngày không quá
export const REVIVES = 2;   // mỗi ván được cứu mấy lần

// Mỗi hình viết theo hàng, "x" là có ô.
export const SHAPES = [
  'x', 'xx', 'x/x', 'xxx', 'x/x/x', 'xxxx', 'x/x/x/x', 'xxxxx', 'x/x/x/x/x',
  'xx/xx', 'xxx/xxx', 'xx/xx/xx', 'xxx/xxx/xxx',
  'x./xx', '.x/xx', 'xx/x.', 'xx/.x',
  'x../xxx', '..x/xxx', 'xxx/x..', 'xxx/..x',
  'xx/x./x.', 'xx/.x/.x', 'x./x./xx', '.x/.x/xx',
  'xxx/.x.', '.x./xxx', 'x./xx/x.', '.x/xx/.x',
  'xx./.xx', '.xx/xx.',
].map(s => s.split('/').flatMap((row, y) => [...row].flatMap((c, x) => (c === 'x' ? [[x, y]] : []))));

export const fits = (board, shape, x, y) => shape.every(([dx, dy]) => {
  const cx = x + dx, cy = y + dy;
  return cx >= 0 && cy >= 0 && cx < N && cy < N && !board[cy * N + cx];
});

export const anyFit = (board, shape) => board.some((_, i) => fits(board, shape, i % N, Math.floor(i / N)));
export const stuck = g => !g.hand.some(p => p && anyFit(g.board, SHAPES[p.s]));

/** Ba khối mới, luôn có ít nhất một khối đặt được (nếu bảng còn chỗ). */
export function deal(board, rand = Math.random) {
  const one = () => ({ s: Math.floor(rand() * SHAPES.length), c: 1 + Math.floor(rand() * 6) });
  const hand = [one(), one(), one()];
  const ok = SHAPES.map((shape, s) => ({ shape, s })).filter(x => anyFit(board, x.shape));
  if (ok.length && !hand.some(p => anyFit(board, SHAPES[p.s]))) hand[0].s = ok[Math.floor(rand() * ok.length)].s;
  return hand;
}

export function newGame(rand = Math.random) {
  const board = new Array(N * N).fill(0);
  return { board, hand: deal(board, rand), score: 0, combo: 0, calm: 0, revives: 0, bombs: 1, paid: 0 };
}

/** Hàng và cột đã đầy. */
export function fullLines(board) {
  const rows = [], cols = [];
  for (let i = 0; i < N; i++) {
    if ([...Array(N).keys()].every(j => board[i * N + j])) rows.push(i);
    if ([...Array(N).keys()].every(j => board[j * N + i])) cols.push(i);
  }
  return { rows, cols };
}

/** Đặt khối thứ `at` vào (x, y). Trả về null nếu không đặt được. */
export function place(g, at, x, y, rand = Math.random) {
  const piece = g.hand[at];
  if (!piece || !fits(g.board, SHAPES[piece.s], x, y)) return null;
  for (const [dx, dy] of SHAPES[piece.s]) g.board[(y + dy) * N + x + dx] = piece.c;
  const { rows, cols } = fullLines(g.board);
  const cleared = new Set();
  for (let i = 0; i < N; i++) {
    for (const r of rows) cleared.add(r * N + i);
    for (const c of cols) cleared.add(i * N + c);
  }
  for (const i of cleared) g.board[i] = 0;
  const lines = rows.length + cols.length;
  // Chuỗi: xóa liên tiếp thì nhân điểm; ba lần đặt không xóa gì thì mất chuỗi.
  if (lines) { g.combo += 1; g.calm = 0; } else if (++g.calm >= 3) g.combo = 0;
  const gain = SHAPES[piece.s].length + (lines ? lines * lines * 10 * g.combo : 0);
  g.score += gain;
  g.hand[at] = null;
  if (g.hand.every(p => !p)) g.hand = deal(g.board, rand);
  return { gain, lines, cleared: [...cleared] };
}

/** Bom: xóa vùng 3 x 3 quanh ô được chọn. */
export function bomb(g, x, y) {
  if (g.bombs < 1) return false;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = x + dx, cy = y + dy;
      if (cx >= 0 && cy >= 0 && cx < N && cy < N) g.board[cy * N + cx] = 0;
    }
  }
  g.bombs -= 1;
  return true;
}

/** Cứu ván: dọn bốn hàng giữa và chia khối mới. */
export function revive(g, rand = Math.random) {
  if (g.revives >= REVIVES) return false;
  g.board.fill(0, 2 * N, 6 * N);
  g.hand = deal(g.board, rand);
  g.revives += 1;
  return true;
}

/** Số sao vừa kiếm thêm nhờ qua mốc điểm; `today` là số sao trò này đã trả hôm nay. */
export function starsDue(g, today) {
  const reached = Math.floor(g.score / STEP);
  const due = Math.min((reached - g.paid) * STAR, Math.max(0, DAY_CAP - today));
  g.paid = Math.max(g.paid, reached);
  return due;
}
