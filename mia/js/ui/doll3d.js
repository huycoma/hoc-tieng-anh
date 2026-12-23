// Bé gái 3D xoay được, tự dựng hình khối và vẽ bằng WebGL (không dùng thư viện ngoài).
// Toạ độ theo hình 2D cũ: X = x - 70, Y = 130 - y, Z hướng về người xem.

const rgb = (hex) => {
  const s = hex.replace('#', '');
  const full = s.length === 3 ? [...s].map((c) => c + c).join('') : s;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
const HAIR = ['#6b3d22', '#2b2230', '#f2c14e', '#ff7fb5', '#9b6bd6', '#4fa8e8'];
const SKIN = '#ffdcc2';
const HEAD = { c: [0, 68, 0], r: [35, 38, 32] };

// ---- Hình khối ----
function builder() {
  const data = []; // mỗi đỉnh: vị trí 3, pháp tuyến 3, màu 3, độ bóng 1
  const push = (p, n, c, gloss) => data.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], gloss);
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

  // Lưới (u, v) trong 0..1; at(u, v) trả về { p, n, c }. keep lọc bỏ tam giác.
  const grid = (nu, nv, at, gloss, keep) => {
    const pts = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(at(i / nu, j / nv));
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        for (const tri of [[a, a + 1, a + nu + 1], [a + 1, a + nu + 2, a + nu + 1]]) {
          const v = tri.map((k) => pts[k]);
          if (keep && !keep([0, 1, 2].map((d) => (v[0].p[d] + v[1].p[d] + v[2].p[d]) / 3))) continue;
          for (const q of v) push(q.p, q.n, q.c, gloss);
        }
      }
    }
  };

  /** Khối bầu dục tâm c, bán kính r; yaw/pitch xoay cho áp lên mặt; roll nghiêng. */
  const ball = (c, r, color, { gloss = 0.15, yaw = 0, pitch = 0, roll = 0, seg = 24, keep, shade } = {}) => {
    const base = rgb(color);
    const turn = ([x, y, z]) => {
      [x, y] = [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll)];
      [y, z] = [y * Math.cos(pitch) + z * Math.sin(pitch), -y * Math.sin(pitch) + z * Math.cos(pitch)];
      [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
      return [x, y, z];
    };
    grid(seg, Math.max(6, seg * 0.75 | 0), (u, v) => {
      const a = u * Math.PI * 2;
      const b = v * Math.PI - Math.PI / 2;
      const d = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)];
      const local = [d[0] * r[0], d[1] * r[1], d[2] * r[2]];
      const p = turn(local).map((x, i) => x + c[i]);
      const n = turn(norm([d[0] / r[0], d[1] / r[1], d[2] / r[2]]));
      return { p, n, c: shade ? shade(p, base) : base };
    }, gloss, keep);
  };

  /** Ống tròn từ a đến b, hai đầu bo tròn. */
  const tube = (a, b, r1, r2, color, { gloss = 0.15, seg = 14, shade } = {}) => {
    const axis = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const side = norm(Math.abs(axis[1]) < 0.9 ? [axis[2], 0, -axis[0]] : [0, -axis[2], axis[1]]);
    const up = [axis[1] * side[2] - axis[2] * side[1], axis[2] * side[0] - axis[0] * side[2], axis[0] * side[1] - axis[1] * side[0]];
    const col = rgb(color);
    grid(seg, 1, (u, v) => {
      const t = u * Math.PI * 2;
      const n = [0, 1, 2].map((i) => side[i] * Math.cos(t) + up[i] * Math.sin(t));
      const r = v ? r2 : r1;
      const end = v ? b : a;
      const p = end.map((x, i) => x + n[i] * r);
      return { p, n, c: shade ? shade(p, col) : col };
    }, gloss);
    ball(a, [r1, r1, r1], color, { gloss, seg: 10, shade });
    ball(b, [r2, r2, r2], color, { gloss, seg: 10, shade });
  };

  /** Khối tròn xoay (váy, áo): profile = [[y, bán kính, màu]] từ trên xuống. */
  const lathe = (profile, { depth = 0.75, gloss = 0.2, from = 0, to = Math.PI * 2, wave = 0, z = 0 } = {}) => {
    for (let k = 0; k < profile.length - 1; k++) {
      const [y0, r0, c0] = profile[k];
      const [y1, r1, c1 = c0] = profile[k + 1];
      const col = [rgb(c0), rgb(c1)];
      const slope = (r1 - r0) / Math.max(1, y0 - y1);
      grid(48, 4, (u, v) => {
        const a = from + u * (to - from);
        const ripple = 1 + wave * Math.sin(a * 10) * ((k + v) / (profile.length - 1));
        const r = (r0 + (r1 - r0) * v) * ripple;
        const n = norm([Math.sin(a) + wave * Math.cos(a * 10) * 2 * Math.cos(a), slope, Math.cos(a) / depth - wave * Math.cos(a * 10) * 2 * Math.sin(a)]);
        return { p: [r * Math.sin(a), y0 + (y1 - y0) * v, r * depth * Math.cos(a) + z], n, c: col[0] };
      }, gloss);
    }
  };

  return { grid, ball, tube, lathe, done: () => new Float32Array(data) };
}

/** Điểm trên mặt trước của đầu, kèm góc để đặt chi tiết áp sát. */
function onFace(x, y, out = 0) {
  const [rx, ry, rz] = HEAD.r;
  const nx = Math.max(-0.97, Math.min(0.97, x / rx));
  const ny = Math.max(-0.97, Math.min(0.97, (y - HEAD.c[1]) / ry));
  const nz = Math.sqrt(Math.max(0.03, 1 - nx * nx - ny * ny));
  const yaw = Math.atan2(nx / rx, nz / rz);
  const pitch = Math.atan2(ny / ry, Math.hypot(nx / rx, nz / rz));
  return { p: [x, y, nz * rz + out], yaw, pitch };
}

function face(b, look) {
  const skin = rgb(SKIN);
  const spots = [];
  if (look.blush) spots.push({ at: [[-23, 50], [23, 50]], color: rgb(look.blush), rx: 12, ry: 9, power: look.blushOn });
  else spots.push({ at: [[-23, 50], [23, 50]], color: rgb('#ff8aa8'), rx: 11, ry: 8, power: 0.5 });
  // Phấn mắt: một lớp mỏng, màu pha với da, chỉ nằm trên mí.
  if (look.shadow) spots.push({ at: [[-14.5, 69.5], [14.5, 69.5]], color: mix(rgb(look.shadow), skin, 0.25), rx: 9, ry: 6, power: look.shadowOn * 0.7 });
  // Má hồng và phấn mắt tô thẳng vào màu da.
  b.ball(HEAD.c, HEAD.r, SKIN, { seg: 72, gloss: 0.08, shade: (p) => {
    let c = skin;
    if (p[2] > 0) for (const s of spots) for (const [x, y] of s.at) c = mix(c, s.color, s.power * (1 - Math.hypot((p[0] - x) / s.rx, (p[1] - y) / s.ry)) * 1.4);
    return c;
  } });
  const flat = (x, y, rx, ry, color, out, extra = {}) => {
    const s = onFace(x, y, out);
    b.ball(s.p, [rx, ry, 1.4], color, { yaw: s.yaw, pitch: s.pitch, seg: 18, gloss: 0.3, ...extra });
  };
  const line = (points, r, color, out) => {
    for (let i = 0; i < points.length - 1; i++) b.tube(onFace(points[i][0], points[i][1], out).p, onFace(points[i + 1][0], points[i + 1][1], out).p, r, r, color, { seg: 8 });
  };
  // Mặt dễ thương, đổi theo cảm xúc: happy, laugh, sad, cry, surprised, wink.
  const mood = look.mood || 'happy';
  const DARK = '#3b2030';
  for (const side of [-1, 1]) {
    const x = side * 14;
    const closed = mood === 'laugh' || mood === 'cry' || (mood === 'wink' && side === 1);
    if (closed) {
      const up = mood === 'cry' ? -1 : 1; // cười: mắt cong lên, khóc: nhắm chúc xuống
      line([[x - 5, 62 - up], [x - 2.5, 62 + up * 1.4], [x, 62 + up * 2.2], [x + 2.5, 62 + up * 1.4], [x + 5, 62 - up]], 1.1, DARK, 1);
    } else {
      const big = mood === 'surprised' ? 1.18 : 1;
      flat(x, 62, 3.9 * big, 4.7 * big, DARK, 0.5, { gloss: 0.5 });
      flat(x + 1.3, 64, 1.5, 1.7, '#ffffff', 2.2, { gloss: 0 });
      flat(x - 1.3, 60, 0.8, 0.8, '#ffffff', 2.2, { gloss: 0 });
      b.tube(onFace(x + side * 3.2, 65, 1.6).p, onFace(x + side * 6.4, 66.8, 2).p, 0.6, 0.15, DARK, { seg: 6 });
    }
    // Lông mày: buồn thì đầu trong nhướng lên, ngạc nhiên thì cao hơn.
    const tilt = mood === 'sad' || mood === 'cry' ? 2.2 : 0;
    const lift = mood === 'surprised' ? 2 : 0;
    line([[x - 3.6, 73 + lift - side * tilt], [x, 74.2 + lift], [x + 3.6, 73 + lift + side * tilt]], 0.45, '#c08a70', 0.6);
    if (mood === 'cry') {
      for (const [dx, dy, r] of [[5, 57, 1.8], [6.5, 52, 2.4], [7.5, 45.5, 3.2]]) flat(x + side * dx, dy, r, r * 1.3, '#7fd0ff', 2.2, { gloss: 0.9 });
    }
  }
  const lips = look.lips && look.lips !== '#c2456b' ? look.lips : '#e8708c';
  if (mood === 'laugh') {
    flat(0, 43.5, 6.5, 5, '#8c2f45', 0.6);
    flat(0, 41.5, 4, 2.4, '#ff8a9e', 1.6);
    line([[-6.5, 46.5], [0, 47.4], [6.5, 46.5]], 0.9, lips, 1.4);
  } else if (mood === 'surprised') {
    flat(0, 43, 3.8, 4.6, lips, 0.6);
    flat(0, 43, 2.3, 3, '#8c2f45', 1.6);
  } else if (mood === 'sad' || mood === 'cry') {
    line([[-5.5, 41.5], [-3, 44], [0, 44.8], [3, 44], [5.5, 41.5]], 1, lips, 0.7);
  } else {
    line([[-6, 47.5], [-3.2, 44.6], [0, 43.6], [3.2, 44.6], [6, 47.5]], 1, lips, 0.7);
    // Đã tô son thì môi dưới có màu.
    if (lips !== '#e0567a' && lips !== '#e8708c') flat(0, 42.4, 3.4, 1.6, lips, 0.5, { gloss: 0.6 });
  }
  const stickerColor = { '💖': '#ff3d8b', '⭐': '#ffd21f', '🌸': '#ff9ecb', '🦋': '#4fb6ff', '💎': '#7fe7ff', '🍓': '#ff3b4f' };
  for (const s of look.stickers || []) {
    const x = s.x - 70;
    const y = 130 - s.y;
    const color = stickerColor[s.icon] || '#ff3d8b';
    for (const [dx, dy] of [[0, 2.6], [-2.6, 0.6], [2.6, 0.6], [-1.6, -2.4], [1.6, -2.4], [0, 0]]) flat(x + dx, y + dy, 2.2, 2.2, color, dx || dy ? 2.2 : 3, { gloss: 0.6 });
  }
}

function hair(b, style, color) {
  const [, cy] = HEAD.c;
  const gloss = 0.35;
  // Vệt sáng mềm quanh đầu và vân sợi tóc rất nhẹ.
  const shine = (p, c) => {
    const streak = 1 + 0.05 * Math.sin(p[0] * 1.25 + Math.sin(p[1] * 0.12) * 2);
    return mix(c.map((v) => Math.min(1, v * streak)), [1, 0.93, 0.85], 0.26 * (1 - Math.abs(p[1] - (cy + 29 - p[0] * p[0] * 0.007)) / 7));
  };
  const open = (p) => !(p[2] > -2 && p[1] - cy < 22 - (p[0] / 33) ** 4 * 14 && Math.abs(p[0]) < 33);
  const low = style === 'short hair' ? -20 : -8;
  b.ball([0, cy + 2, -2], [39, 42, 36], color, { seg: 144, gloss, shade: shine, keep: (p) => p[1] - cy > (p[2] > 4 ? low - 6 : p[2] > -12 ? low - 14 : -32) && open(p) });
  // Mái mềm: một mảng ôm trán, mép dưới lượn thành từng lọn tròn đầu.
  const base = rgb(color);
  const surface = (x, dy, lift) => {
    const shell = 36 * Math.sqrt(Math.max(0, 1 - (x / 39) ** 2 - ((dy - 2) / 42) ** 2)) - 2;
    return [x, cy + dy, Math.max(shell, onFace(x, cy + dy).p[2] + 1.6) + lift];
  };
  b.grid(96, 24, (u, v) => {
    const x = -32 + u * 64;
    const bottom = 14 + Math.abs(Math.sin(u * Math.PI * 5)) ** 0.6 * -3 + 3 - (x / 32) ** 4 * 12;
    const dy = 40 + (bottom - 40) * v;
    const lift = 0.7 + Math.sin(v * Math.PI) * 1.8;
    const p = surface(x * (0.55 + 0.45 * Math.min(1, v * 1.6)), dy, lift);
    const n = [p[0] / 39 ** 2, (p[1] - cy) / 42 ** 2, p[2] / 36 ** 2];
    const len = Math.hypot(...n);
    return { p, n: n.map((k) => k / len), c: shine(p, base) };
  }, gloss);
  // Đường cong trơn a -> b -> c, to ở giữa, thon ở ngọn.
  const lock = (from, via, to, size, color2 = color) => {
    const at = (s) => [0, 1, 2].map((i) => (1 - s) ** 2 * from[i] + 2 * s * (1 - s) * via[i] + s * s * to[i]);
    const col = rgb(color2);
    const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((k) => k / l); };
    // Một mặt liền bao quanh đường cong, không bị khía giữa các đốt.
    b.grid(20, 40, (u, v) => {
      const s = v;
      const axis = unit([0, 1, 2].map((i) => (1 - s) * (via[i] - from[i]) + s * (to[i] - via[i])));
      const side = unit([-axis[1], axis[0], 0]);
      const up = [axis[1] * side[2] - axis[2] * side[1], axis[2] * side[0] - axis[0] * side[2], axis[0] * side[1] - axis[1] * side[0]];
      const a = u * Math.PI * 2;
      const n = [0, 1, 2].map((i) => side[i] * Math.cos(a) + up[i] * Math.sin(a));
      const r = size(s) * Math.sqrt(Math.max(0, 1 - s ** 8));
      const p = at(s).map((k, i) => k + n[i] * r);
      return { p, n, c: shine(p, col) };
    }, gloss);
  };
  // Hai lọn mảnh ôm má.
  for (const s of [-1, 1]) lock([s * 31, cy + 18, 16], [s * 38, cy - 2, 18], [s * 30, cy - 20, 20], (k) => 3.6 - 2.4 * k * k);
  if (style === 'long hair') {
    b.lathe([[72, 38, color], [40, 37, color], [6, 40, color], [-8, 34, color]], { depth: 0.75, from: Math.PI * 0.55, to: Math.PI * 1.45, gloss, wave: 0.03, z: -6 });
    for (const s of [-1, 1]) b.tube([s * 34, 70, 4], [s * 35, 22, 8], 7, 4, color, { gloss });
  } else if (style === 'two buns') {
    for (const s of [-1, 1]) { b.ball([s * 30, cy + 40, -2], [15, 15, 15], color, { gloss }); b.ball([s * 25, cy + 30, 8], [4, 4, 4], '#ff5fa2', { gloss: 0.6, seg: 10 }); }
  } else if (style === 'short hair') {
    for (const s of [-1, 1]) b.ball([s * 33, cy - 14, 0], [9, 16, 18], color, { gloss });
  } else if (style === 'pigtails') {
    for (const s of [-1, 1]) {
      // Chùm tóc tròn đầy, ngọn cong ra ngoài.
      lock([s * 37, cy + 3, -4], [s * 62, cy - 16, -4], [s * 46, cy - 42, -2], (k) => 6 + 7 * Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.8) - 5 * k ** 3);
      for (const d of [-1, 1]) b.ball([s * 39 + d * 6, cy + 4, 4], [6.5, 4.5, 3], '#ff5fa2', { gloss: 0.6, seg: 12, roll: d * 0.4 });
      b.ball([s * 39, cy + 4, 7], [3, 3, 2.5], '#ff86bc', { seg: 10 });
    }
  } else if (style === 'curly hair') {
    for (let i = 0; i < 90; i++) {
      const a = i * 2.39996;
      const h = 1 - (i / 90) * 1.5;
      const r = Math.sqrt(Math.max(0, 1 - h * h));
      const p = [Math.sin(a) * r * 40, cy + h * 42, Math.cos(a) * r * 36 - 3];
      if (open([p[0], p[1] - 6, p[2]])) b.ball(p, [9, 9, 9], color, { gloss, seg: 10 });
    }
    for (const s of [-1, 1]) for (const [x, y] of [[40, 50], [42, 36], [38, 23]]) b.ball([s * x, y, -4], [10, 10, 10], color, { gloss, seg: 12 });
  }
}

// Điểm trên thân váy để đính sao, hoa.
const onDress = (b, list, color, r = 3.2, width = (y) => 24 + (20 - y) * 0.4) => {
  for (const [a, y] of list) b.ball([Math.sin(a) * width(y), y, Math.cos(a) * width(y) * 0.75], [r, r, r * 0.7], color, { gloss: 0.6, seg: 10, yaw: a });
};
const SPRINKLES = [[-0.7, -8], [0.5, -20], [-0.1, -36], [0.9, -48], [-1, -52], [0.2, -2], [2.4, -18], [-2.4, -38], [3.1, -10], [1.7, -40]];

function dress(b, name) {
  const top = (color, bottom = -2) => b.lathe([[22, 8, color], [18, 19, color], [bottom, 17, color]]);
  const skirt = (color, hemY, hem, opts) => b.lathe([[2, 17.5, color], [(2 + hemY) / 2, (17 + hem) / 2 + 3, color], [hemY, hem, color]], { wave: 0.05, ...opts });
  const belt = (color) => b.lathe([[4, 18.2, color], [-1, 18.6, color]]);
  if (name === 'pink dress') { top('#ff7fb5'); skirt('#ff7fb5', -58, 44); belt('#ffffff'); }
  if (name === 'swimsuit') { top('#33c9c0', -8); b.lathe([[-8, 17, '#33c9c0'], [-24, 19, '#33c9c0'], [-34, 8, '#33c9c0']]); belt('#ffffff'); }
  if (name === 'school uniform') { top('#ffffff'); skirt('#3d5a99', -46, 38, { wave: 0.1 }); b.tube([0, 20, 13], [0, 4, 15], 2.5, 4, '#e23b4e'); belt('#2c4275'); }
  if (name === 'flower dress') { top('#ffe27a'); skirt('#ffe27a', -60, 45); belt('#ff6fa8'); onDress(b, SPRINKLES, '#ff6fa8', 4.5); }
  if (name === 'star dress') { top('#4a3490'); skirt('#4a3490', -60, 45); belt('#ffd54f'); onDress(b, SPRINKLES, '#ffe27a', 3.4); }
  if (name === 'princess gown') { top('#b79cff'); skirt('#b79cff', -104, 58, { wave: 0.07 }); b.lathe([[0, 19, '#e3d6ff'], [-32, 37, '#e3d6ff']], { wave: 0.12 }); belt('#ffd54f'); onDress(b, SPRINKLES.map(([a, y]) => [a, y * 1.7]), '#ffffff', 2.6, (y) => 25 - y * 0.34); }
  if (name === 'ballet dress') { top('#ffb0d4'); for (const [y, r] of [[2, 46], [-6, 40], [-12, 34]]) b.lathe([[y + 3, 16, '#ffd9ec'], [y - 6, r, '#ffc1e0']], { wave: 0.1, depth: 0.85 }); belt('#ff6fa8'); }
  if (name === 'rainbow gown') {
    top('#ff6b6b');
    ['#ff6b6b', '#ffb84d', '#ffe66d', '#6bd47c', '#5ec8ff', '#b388ff'].forEach((c, k) => b.lathe([[2 - k * 16, 17 + k * 6, c], [-18 - k * 16, 27 + k * 6, c]], { wave: 0.05 }));
  }
}

function body(b, look, names) {
  const gold = '#ffcc33';
  for (const s of [-1, 1]) {
    b.tube([s * 9, -18, 0], [s * 10, -112, 0], 7, 4.6, SKIN);
    b.tube([s * 17, 15, 0], [s * 31, -3, 0], 5.6, 4.6, SKIN);
    b.tube([s * 31, -3, 0], [s * 44, -27, 3], 4.6, 3.6, SKIN);
    b.ball([s * 45, -30, 3], [4.6, 5.4, 4], SKIN);
  }
  b.tube([0, 36, 0], [0, 18, 0], 8, 8.5, '#f6c8aa');
  dress(b, names.dress);
  for (const s of [-1, 1]) {
    const x = s * 10;
    const shoe = (color, ry = 5.5) => b.ball([x + s, -114, 4], [8.5, ry, 12], color, { gloss: 0.6 });
    if (names.shoes === 'pink shoes') { shoe('#ff4f93'); b.ball([x + s, -109, 13], [3, 2, 2], '#ffffff', { seg: 8 }); }
    if (names.shoes === 'gold shoes') shoe(gold);
    if (names.shoes === 'sandals') { shoe('#c98a5b', 3); b.tube([x - 6, -110, 7], [x + 6, -110, 7], 1.8, 1.8, '#a86b3c'); }
    if (names.shoes === 'sneakers') { shoe('#4a78d6', 7); b.ball([x + s, -118, 4], [9.5, 2.5, 13], '#ffffff'); }
    if (names.shoes === 'purple boots') { b.tube([x, -88, 0], [x, -111, 1], 7, 7.5, '#8d5bd0', { gloss: 0.5 }); shoe('#8d5bd0', 6.5); }
  }
  const beads = (color, r, drop) => { for (let i = 0; i <= 10; i++) { const a = -1.5 + i * 0.3; b.ball([Math.sin(a) * 15, 20 - Math.cos(a) * drop, Math.cos(a) * 13 + 2], [r, r, r], color, { gloss: 0.8, seg: 10 }); } };
  if (names.neck === 'pearls') beads('#f4f4ff', 2.4, 9);
  if (names.neck === 'flower lei') { beads('#ff6fa8', 4, 13); beads('#ffd54f', 1.6, 17); }
  if (names.neck === 'red bow tie') for (const s of [-1, 1]) { b.ball([s * 5, 15, 16], [5.5, 3.6, 2.5], '#e23b4e', { roll: s * 0.25 }); b.ball([0, 15, 18], [2.2, 2.2, 2.2], '#ff7a89', { seg: 8 }); }
  if (names.neck === 'diamond') { beads(gold, 1.3, 10); b.ball([0, 7, 17], [5, 6, 3], '#8fe3ff', { gloss: 1, seg: 6 }); }
  if (names.wings !== 'no wings') {
    const parts = names.wings === 'fairy wings' ? [[30, 30, 24, 15, 0.6, '#bff0ff'], [26, -4, 18, 11, -0.6, '#d6c8ff']]
      : names.wings === 'angel wings' ? [[34, 36, 28, 12, 0.75, '#ffffff'], [35, 22, 26, 9, 0.35, '#f4f4ff'], [30, 9, 21, 7, -0.05, '#ebebff']]
        : [[36, 34, 27, 23, 0.5, '#ff8ec6'], [29, -8, 20, 17, -0.5, '#ffb347']];
    for (const s of [-1, 1]) for (const [x, y, rx, ry, roll, c] of parts) {
      b.ball([s * x, y, -22], [rx, ry, 3], c, { roll: s * roll, gloss: 0.7 });
      if (names.wings === 'butterfly wings') b.ball([s * (x + 4), y, -22], [rx * 0.4, ry * 0.4, 4], '#fff3a8', { roll: s * roll });
    }
  }
}

function extra(b, name) {
  if (name === 'sunglasses') {
    for (const s of [-1, 1]) { const f = onFace(s * 14.5, 66, 8); b.ball(f.p, [11, 10, 2], '#2b2230', { yaw: f.yaw, gloss: 0.9 }); b.tube(onFace(s * 24, 68, 7).p, [s * 36, 68, 4], 1.2, 1.2, '#ff5fa2'); }
    b.tube(onFace(-4, 68, 9).p, onFace(4, 68, 9).p, 1.4, 1.4, '#ff5fa2');
  }
  if (name === 'pink headphones' || name === 'cat headphones') {
    const cat = name === 'cat headphones';
    const main = cat ? '#b98cff' : '#ff5fa2';
    const arc = (a) => [Math.cos(a) * 43, 68 + Math.sin(a) * 47, 2];
    for (let i = 0; i < 24; i++) b.tube(arc((i / 24) * Math.PI), arc(((i + 1) / 24) * Math.PI), 3, 3, main, { gloss: 0.7, seg: 10 });
    for (const s of [-1, 1]) {
      b.ball([s * 41, 62, 2], [7, 13, 13], main, { gloss: 0.8 });
      b.ball([s * 47, 62, 2], [3, 8, 8], '#ffffff', { gloss: 0.8, seg: 16 });
      b.ball([s * 49.5, 62, 2], [2, 3.6, 3.6], '#ffd54f', { gloss: 0.9, seg: 10 });
      if (cat) {
        b.tube([s * 24, 106, 2], [s * 31, 126, 2], 9, 0.8, main, { gloss: 0.6 });
        b.tube([s * 24.5, 108, 7], [s * 30, 121, 5], 4.5, 0.5, '#ffc1e0', { gloss: 0.6 });
      }
    }
  }
  if (name === 'crown') {
    b.lathe([[116, 17, '#ffd54f'], [106, 19, '#e8b21f']], { depth: 0.9, gloss: 0.8 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const p = [Math.sin(a) * 17, 115, Math.cos(a) * 15]; b.tube(p, [p[0] * 1.12, 128, p[2] * 1.12], 3.6, 0.8, '#ffd54f', { gloss: 0.8 }); b.ball([p[0] * 1.14, 129, p[2] * 1.14], [2.4, 2.4, 2.4], i % 2 ? '#ff4f93' : '#5ec8ff', { gloss: 1, seg: 8 }); }
  }
  if (name === 'backpack') { b.ball([0, -2, -24], [20, 24, 13], '#ff8a3d', { gloss: 0.3 }); b.ball([0, -10, -35], [11, 9, 5], '#ffd0a8'); for (const s of [-1, 1]) b.tube([s * 11, 17, 13], [s * 14, -6, 14], 1.8, 1.8, '#d9661f'); }
  if (name === 'balloon') { b.tube([45, -30, 3], [52, 62, 0], 0.6, 0.6, '#8a8a99'); b.ball([54, 84, 0], [19, 23, 19], '#ff5a70', { gloss: 0.9, seg: 32 }); }
  if (name === 'magic wand') { b.tube([45, -30, 6], [58, 24, 8], 1.8, 1.8, '#c98a5b'); b.ball([59, 29, 8], [6, 6, 3], '#ffd54f', { gloss: 1 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.tube([59, 29, 8], [59 + Math.sin(a) * 13, 29 + Math.cos(a) * 13, 8], 3.6, 0.5, '#ffd54f', { gloss: 1, seg: 8 }); } }
}

export const NECK = 28; // trên cổ thì phóng to, dưới cổ thì thu ngắn
export const HEAD_SCALE = 1.14;
function childShape(v) {
  for (let i = 0; i < v.length; i += 10) {
    const y = v[i + 1];
    if (y >= NECK) { v[i] *= HEAD_SCALE; v[i + 1] = NECK + (y - NECK) * HEAD_SCALE; v[i + 2] *= HEAD_SCALE; }
    else v[i + 1] = NECK + (y - NECK) * 0.8;
  }
  return v;
}

/** names = tên từng món đang mặc. Trả về mảng đỉnh để vẽ. */
export function buildDoll(look, names) {
  const b = builder();
  const color = HAIR[look.color] || HAIR[0];
  body(b, look, names);
  face(b, look);
  hair(b, names.hair, color);
  extra(b, names.extra);
  const girl = childShape(b.done());
  if (!look.pet) return girl;
  const cat = buildCat();
  const all = new Float32Array(girl.length + cat.length);
  all.set(girl);
  all.set(cat, girl.length);
  return all;
}

/** Mèo đi cạnh bé, dây dắt nối từ tay trái của bé đến vòng cổ. Toạ độ đã tính sẵn (không co theo dáng bé). */
function buildCat() {
  const b = builder();
  const fur = '#f6a95c';
  const white = '#fff4e6';
  const x = -74;
  b.ball([x, -68, 0], [15, 15, 14], fur);
  b.ball([x, -70, 9], [9, 10, 7], white);
  for (const [dx, z] of [[-9, 8], [9, 8], [-10, -6], [10, -6]]) {
    b.tube([x + dx, -72, z], [x + dx, -86, z + 1], 4.6, 4, fur);
    b.ball([x + dx, -87, z + 3], [5, 3.4, 5.5], white, { seg: 12 });
  }
  b.ball([x, -40, 6], [18, 16, 15], fur, { seg: 32 });
  b.ball([x, -46, 18], [8, 5.5, 4], white);
  for (const s of [-1, 1]) {
    b.tube([x + s * 10, -31, 5], [x + s * 16, -17, 4], 7.5, 0.6, fur);
    b.tube([x + s * 10.5, -29, 10], [x + s * 14.5, -21, 8], 3.6, 0.4, '#ffb3c6');
    b.ball([x + s * 7, -38, 20], [2.6, 3.4, 1.8], '#3b2030', { gloss: 0.6, seg: 12 });
    b.ball([x + s * 7 + 0.9, -36.6, 21.8], [0.9, 1, 0.6], '#ffffff', { seg: 8 });
    b.ball([x + s * 12, -45, 18], [3.2, 2, 1.4], '#ff8aa8', { seg: 8 });
    b.tube([x + s * 9, -45, 20], [x + s * 22, -43, 18], 0.4, 0.3, '#ffffff', { seg: 6 });
  }
  b.ball([x, -43.5, 22], [2, 1.5, 1.2], '#ff6f91', { seg: 8 });
  const tail = [[x - 10, -72, -10], [x - 22, -68, -12], [x - 27, -56, -10], [x - 24, -46, -8]];
  for (let i = 0; i < tail.length - 1; i++) b.tube(tail[i], tail[i + 1], 4.5, 4.5, i === 2 ? white : fur);
  b.lathe([[-52.5, 12.5, '#ff4f93'], [-57, 13, '#ff4f93']].map(([y, r, c]) => [y, r, c]), { depth: 0.95 });
  const collar = b.done();
  // Vòng cổ dựng quanh trục giữa nên dời sang chỗ mèo (là khối cuối cùng được thêm).
  const start = collar.length - 48 * 4 * 6 * 10;
  for (let i = start; i < collar.length; i += 10) { collar[i] += x; collar[i + 2] += 4; }
  const d = builder();
  d.ball([x + 2, -58, 18], [3, 3, 3], '#ffd54f', { gloss: 0.9, seg: 10 });
  const hand = [-45, -18.4, 4];
  const sag = [-50, -52, 16];
  const neck = [x + 11, -54, 11];
  const at = (s) => [0, 1, 2].map((i) => (1 - s) ** 2 * hand[i] + 2 * s * (1 - s) * sag[i] + s * s * neck[i]);
  for (let i = 0; i < 14; i++) d.tube(at(i / 14), at((i + 1) / 14), 1.3, 1.3, '#ff4f93', { seg: 8 });
  d.ball(hand, [4, 2.5, 4], '#ff4f93', { seg: 10 });
  const rest = d.done();
  const out = new Float32Array(collar.length + rest.length);
  out.set(collar);
  out.set(rest, collar.length);
  return out;
}

// ---- Vẽ ----
const VERT = `attribute vec3 p; attribute vec3 n; attribute vec3 c; attribute float g;
uniform float yaw; uniform vec3 view; uniform float aspect; varying vec3 vn; varying vec3 vc; varying float vg;
void main() {
  float s = sin(yaw), k = cos(yaw);
  vec3 q = vec3(p.x * k + p.z * s, p.y, p.z * k - p.x * s);
  vn = vec3(n.x * k + n.z * s, n.y, n.z * k - n.x * s); vc = c; vg = g;
  float half_ = view.z * 0.5;
  float w = 1.0 - q.z / 900.0;
  gl_Position = vec4((q.x - view.x) / (half_ * aspect), (q.y - view.y) / half_, -q.z / 300.0 * w, w);
}`;
const FRAG = `precision mediump float; varying vec3 vn; varying vec3 vc; varying float vg;
void main() {
  vec3 n = normalize(vn); if (!gl_FrontFacing && n.z < 0.0) n = -n;
  vec3 light = normalize(vec3(-0.35, 0.55, 0.75));
  float d = max(dot(n, light), 0.0);
  vec3 col = vc * (0.64 + 0.42 * d) + vec3(0.09, 0.02, 0.05) * (1.0 - d);
  float spec = pow(max(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 28.0);
  float rim = pow(1.0 - abs(n.z), 3.0);
  col += vec3(1.0, 0.93, 0.95) * (spec * vg * 0.55 + rim * 0.16);
  gl_FragColor = vec4(col, 1.0);
}`;

export const VIEWS = { full: [0, 25, 248], face: [0, 72, 116] };
let view3d; // chỉ tạo một lần: iPhone giới hạn số khung 3D

function create() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const compile = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  [['p', 3, 0], ['n', 3, 3], ['c', 3, 6], ['g', 1, 9]].forEach(([name, size, offset]) => {
    const at = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 40, offset * 4);
  });
  gl.enable(gl.DEPTH_TEST);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const u = { yaw: uniform('yaw'), view: uniform('view'), aspect: uniform('aspect') };
  let count = 0;

  const api = {
    canvas, yaw: 0, view: VIEWS.full, idle: false, spinning: 0, running: false,
    set(vertices) { gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW); count = vertices.length / 10; },
    draw(width, height, yaw = api.yaw, view = api.view) {
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(u.yaw, yaw);
      gl.uniform3fv(u.view, view);
      gl.uniform1f(u.aspect, width / height);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    },
    spin() { api.spinning = performance.now(); },
  };
  const loop = (now) => {
    if (!canvas.isConnected) { api.running = false; return; }
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    let yaw = api.yaw + (api.idle ? Math.sin(now / 1100) * 0.45 : 0);
    if (api.spinning) {
      const t = (now - api.spinning) / 1100;
      if (t >= 1) api.spinning = 0;
      else yaw += t * t * (3 - 2 * t) * Math.PI * 2;
    }
    if (w && h) api.draw(w, h, yaw);
    requestAnimationFrame(loop);
  };
  api.start = () => { if (!api.running) { api.running = true; requestAnimationFrame(loop); } };

  // Kéo ngón tay ngang để xoay.
  let last = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!canvas.classList.contains('turnable')) return;
    last = e.clientX;
    api.yaw += api.idle ? Math.sin(performance.now() / 1100) * 0.45 : 0;
    api.idle = false;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* máy cũ */ }
  });
  canvas.addEventListener('pointermove', (e) => { if (last === null) return; api.yaw += (e.clientX - last) / 55; last = e.clientX; });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { last = null; });
  return api;
}

export function getView() {
  if (view3d === undefined) {
    try { view3d = create(); } catch { view3d = null; }
  }
  return view3d;
}
