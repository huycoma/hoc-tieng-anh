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
  const tube = (a, b, r1, r2, color, { gloss = 0.15, seg = 14, shade, caps = true } = {}) => {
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
    if (!caps) return;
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
    decal(b, 0, 46, (a) => { const s = Math.sin(a); return [Math.cos(a) * 6, s > 0 ? s * 0.6 : s * 5.6]; }, '#c2425f', 1.6);
    decal(b, 0, 42.6, (a) => [Math.cos(a) * 3.2, Math.sin(a) * 1.7], '#ff8fa3', 2.2);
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
  for (const s of look.stickers || []) sticker(b, s.icon, s.x - 70, 130 - s.y);
}

/** Miếng áp sát mặt; edge(góc) = điểm viền quanh tâm (x, y); puff > 0 thì phồng như thạch, sáng ở góc trên trái. */
function decal(b, x, y, edge, color, out, { puff = 0, gloss = 0.35, light = 0 } = {}) {
  const c = rgb(color);
  b.grid(72, 6, (u, v) => {
    const [dx, dy] = edge(u * Math.PI * 2);
    const p = onFace(x + dx * v, y + dy * v, out).p;
    // Vùng trán có mái tóc: đẩy hình dán ra trước tóc để không bị che.
    const high = p[1] - HEAD.c[1];
    if (high > 11) p[2] = Math.max(p[2], 36 * Math.sqrt(Math.max(0, 1 - (p[0] / 39) ** 2 - ((high - 2) / 42) ** 2)) + 1 + out);
    p[2] += puff * Math.sqrt(Math.max(0, 1 - v * v));
    const [rx, ry, rz] = HEAD.r;
    const len = Math.hypot(dx, dy) || 1;
    const tilt = puff ? v * v * 0.95 : 0;
    const n = [p[0] / rx ** 2 * 30 + (dx / len) * tilt, (p[1] - HEAD.c[1]) / ry ** 2 * 30 + (dy / len) * tilt, 1 - tilt * 0.4];
    const size = Math.hypot(...n);
    const shine = light * Math.max(0, (dy * v - dx * v) / 7);
    return { p, n: n.map((k) => k / size), c: mix(c, [1, 1, 1], shine) };
  }, gloss);
}

/** Viền đa giác (tâm nhìn thấy mọi đỉnh): trả về điểm trên viền theo góc. */
const polygon = (points) => (a) => {
  const d = [Math.cos(a), Math.sin(a)];
  for (let i = 0; i < points.length; i++) {
    const [px, py] = points[i];
    const [qx, qy] = points[(i + 1) % points.length];
    const ex = qx - px;
    const ey = qy - py;
    const det = ex * d[1] - ey * d[0];
    if (Math.abs(det) < 1e-9) continue;
    const s = (d[0] * py - d[1] * px) / det;
    const r = (ex * py - ey * px) / det;
    if (s >= -1e-6 && s <= 1 + 1e-6 && r >= 0) return [d[0] * r, d[1] * r];
  }
  return [0, 0];
};
const scale = (edge, k) => (a) => edge(a).map((v) => v * k);
const circle = (rx, ry = rx) => (a) => [Math.cos(a) * rx, Math.sin(a) * ry];
const STAR = polygon(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 3.1 : 6.8; return [Math.cos(a) * r, Math.sin(a) * r]; }));
const HEART = polygon(Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return [6.2 * Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) * 0.38]; }));
const GEM = polygon([[-3.4, 4.6], [3.4, 4.6], [6, 1.4], [0, -6], [-6, 1.4]]);
const BERRY = polygon([[0, -6], [3.4, -3.6], [5.2, 0.4], [4.4, 3.4], [0, 3], [-4.4, 3.4], [-5.2, 0.4], [-3.4, -3.6]]);

function sticker(b, icon, x, y) {
  const K = 0.72; // thu nhỏ cho gọn
  const put = (edge, color, out, dx = 0, dy = 0, opts = {}) => decal(b, x + dx * K, y + dy * K, scale(edge, K), color, out, opts);
  const jelly = (edge, color, dx = 0, dy = 0, out = 4.3) => put(edge, color, out, dx, dy, { puff: 2, gloss: 1, light: 0.55 });
  const rim = (edge, dx = 0, dy = 0) => put(scale(edge, 1.17), '#ffffff', 4, dx, dy);
  const spark = (dx, dy, r = 0.9) => put(circle(r), '#ffffff', 6.6, dx, dy, { gloss: 1 });
  if (icon === '⭐') { rim(STAR); jelly(STAR, '#ffc61a'); spark(-1.6, 1.6); }
  else if (icon === '🌸') {
    for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i * Math.PI * 2) / 5; rim(circle(2.8), Math.cos(a) * 3.3, Math.sin(a) * 3.3); }
    for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i * Math.PI * 2) / 5; jelly(circle(2.8), '#ff86bd', Math.cos(a) * 3.3, Math.sin(a) * 3.3); }
    jelly(circle(2.3), '#ffd93b', 0, 0, 5.4); spark(-0.7, 0.8, 0.6);
  } else if (icon === '🦋') {
    for (const s of [-1, 1]) { rim(circle(3.4, 3.7), s * 3.5, 1.8); rim(circle(2.5, 2.7), s * 2.8, -2.8); }
    for (const s of [-1, 1]) { jelly(circle(3.4, 3.7), '#8f7bff', s * 3.5, 1.8); jelly(circle(2.5, 2.7), '#ff8fd0', s * 2.8, -2.8); spark(s * 4.4, 3, 0.7); }
    jelly(circle(0.9, 4.6), '#5a3d8c', 0, 0, 5.6);
  } else if (icon === '💎') {
    rim(GEM); put(GEM, '#46c8f5', 4.3, 0, 0, { puff: 1.6, gloss: 1, light: 0.7 });
    put(polygon([[-2.4, 3.6], [2.4, 3.6], [1.2, 1.4], [-1.2, 1.4]]), '#d9f8ff', 6.2, 0, 0, { gloss: 1 });
    put(polygon([[-1.3, 1.2], [1.3, 1.2], [0, -4.2]]), '#9ce6ff', 6.2, 0, 0, { gloss: 1 });
    spark(-2.6, 2.4, 0.7);
  } else if (icon === '🍓') {
    rim(BERRY); jelly(BERRY, '#ff3b5c');
    for (const [dx, dy] of [[-2.3, 0.2], [2.3, 0.2], [0, -1.7], [0, 1.2], [-1.3, -3.4], [1.3, -3.4]]) spark(dx, dy, 0.45);
    for (const dx of [-2.2, 0, 2.2]) put(circle(1.4, 1.9), '#4cc46a', 6.4, dx, 3.8 + (dx ? 0 : 0.7), { gloss: 0.6 });
  } else { rim(HEART); jelly(HEART, '#ff4f93'); spark(-2.6, 2); spark(-3.6, 0.2, 0.45); }
}

/** Mắt của bé: open = false là đang nhắm (chớp mắt). */
function eyes(b, mood, open) {
  const DARK = '#3b2030';
  const flat = (x, y, rx, ry, color, out, gloss) => { const s = onFace(x, y, out); b.ball(s.p, [rx, ry, 1.4], color, { yaw: s.yaw, pitch: s.pitch, seg: 18, gloss }); };
  const line = (points, r) => { for (let i = 0; i < points.length - 1; i++) b.tube(onFace(points[i][0], points[i][1], 1).p, onFace(points[i + 1][0], points[i + 1][1], 1).p, r, r, DARK, { seg: 8 }); };
  for (const side of [-1, 1]) {
    const x = side * 14;
    const closed = !open || mood === 'laugh' || mood === 'cry' || (mood === 'wink' && side === 1);
    if (closed) {
      const up = mood === 'cry' || (!open && mood !== 'laugh') ? -1 : 1; // cười: mắt cong lên, chớp/khóc: cong xuống
      line([[x - 5, 62 - up], [x - 2.5, 62 + up * 1.4], [x, 62 + up * 2.2], [x + 2.5, 62 + up * 1.4], [x + 5, 62 - up]], 1.1);
      continue;
    }
    const big = mood === 'surprised' ? 1.18 : 1;
    flat(x, 62, 3.9 * big, 4.7 * big, DARK, 0.5, 0.5);
    flat(x + 1.3, 64, 1.5, 1.7, '#ffffff', 2.2, 0);
    flat(x - 1.3, 60, 0.8, 0.8, '#ffffff', 2.2, 0);
    b.tube(onFace(x + side * 3.2, 65, 1.6).p, onFace(x + side * 6.4, 66.8, 2).p, 0.6, 0.15, DARK, { seg: 6 });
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
  // Đường chân mái theo kiểu: mái chéo vuốt sang một bên, mái rẽ ngôi để lộ giữa trán.
  const wavy = style.startsWith('wavy');
  const wispy = style === 'ponytail' || style === 'wavy air bangs';
  const sweep = style === 'side bangs' || style === 'wavy side bangs' ? (x) => 29 - 24 * Math.min(1, Math.max(0, (x + 32) / 64)) ** 1.7
    : style === 'braids' || style === 'wavy hair' ? (x) => 33 - 29 * Math.min(1, Math.abs(x) / 32) ** 1.35 : null;
  const edge = sweep || ((x) => 22 - (x / 33) ** 4 * 14);
  const open = (p) => !(p[2] > -2 && p[1] - cy < edge(p[0]) && Math.abs(p[0]) < 33);
  const low = style === 'short hair' ? -20 : -8;
  b.ball([0, cy + 2, -2], [39, 42, 36], color, { seg: 144, gloss, shade: shine, keep: (p) => p[1] - cy > (p[2] > 4 ? low - 6 : p[2] > -12 ? low - 14 : -32) && open(p) });
  // Mái mềm: một mảng ôm trán, mép dưới lượn thành từng lọn tròn đầu.
  const base = rgb(color);
  const surface = (x, dy, lift) => {
    const shell = 36 * Math.sqrt(Math.max(0, 1 - (x / 39) ** 2 - ((dy - 2) / 42) ** 2)) - 2;
    return [x, cy + dy, Math.max(shell, onFace(x, cy + dy).p[2] + 1.6) + lift];
  };
  if (!wispy) b.grid(96, 24, (u, v) => {
    const x = -32 + u * 64;
    const bottom = sweep ? sweep(x) - Math.abs(Math.sin(u * Math.PI * 7)) ** 0.6 * 1.6
      : style === 'wavy straight bangs' ? 12.5 - (x / 32) ** 8 * 11 // mái ngang cắt bằng
      : 14 + Math.abs(Math.sin(u * Math.PI * 5)) ** 0.6 * -3 + 3 - (x / 32) ** 4 * 12;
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
  const tie = (p, s) => { for (const d of [-1, 1]) b.ball([p[0] + d * 5.5, p[1], p[2]], [6, 4.2, 3], '#ff5fa2', { gloss: 0.6, seg: 12, roll: d * 0.4 * s }); b.ball([p[0], p[1], p[2] + 2], [2.8, 2.8, 2.4], '#ffd54f', { gloss: 0.9, seg: 10 }); };
  // Mái thưa: từng lọn mảnh, thấy trán giữa các lọn.
  if (wispy) for (let i = -4; i <= 4; i++) lock(surface(i * 5.4, 34, 0.5), surface(i * 7, 24, 2.4), surface(i * 7.4 + 1.5, 11 + Math.abs(i) * 0.3, 2), (k) => 2.5 - 1.9 * k);
  if (style === 'ponytail') { // đuôi ngựa buộc cao một bên
    lock([22, cy + 34, -8], [72, cy + 44, -12], [50, cy - 34, -4], (k) => 6 + 9 * Math.sin(Math.min(1, k * 1.1) * Math.PI * 0.85) - 4 * k ** 3);
    lock([26, cy + 32, -4], [58, cy + 22, 0], [58, cy - 18, 0], (k) => 6 - 4 * k);
    tie([31, cy + 37, 4], 1);
  } else if (style === 'side bangs') {
    b.lathe([[72, 38, color], [40, 37, color], [6, 41, color], [-14, 36, color]], { depth: 0.75, from: Math.PI * 0.55, to: Math.PI * 1.45, gloss, wave: 0.04, z: -6 });
    lock(surface(-22, 36, 1), surface(8, 30, 4), [34, cy - 4, 17], (k) => 5 + 3 * Math.sin(k * Math.PI) - 4 * k);
    lock([-34, cy + 14, 8], [-46, cy - 18, 12], [-30, cy - 46, 14], (k) => 7 - 4 * k);
    lock([35, cy + 4, 8], [30, cy - 30, 14], [44, cy - 48, 10], (k) => 7 - 4 * k);
    for (const [r, c, z] of [[5, '#ffffff', 26], [2.4, '#ff5fa2', 29]]) for (let i = 0; i < (r > 3 ? 5 : 1); i++) b.ball([-27 + (r > 3 ? Math.cos(i * 1.2566) * 5 : 0), cy + 22 + (r > 3 ? Math.sin(i * 1.2566) * 5 : 0), z], [r, r, 2], r > 3 ? '#ffd1e6' : c, { gloss: 0.6, seg: 10 });
  } else if (style === 'braids') {
    // Hai bím tết: các đốt tóc so le trái phải, buộc nơ ở ngọn.
    for (const s of [-1, 1]) {
      lock([s * 33, cy + 20, 2], [s * 42, cy, 6], [s * 37, cy - 14, 8], () => 8);
      for (let i = 0; i < 6; i++) for (const d of [-1, 1]) b.ball([s * (37 + i * 0.8) + d * 3, cy - 16 - i * 8 - (d > 0 ? 3.5 : 0), 9], [6.6 - i * 0.4, 5.2, 6 - i * 0.3], color, { gloss, roll: d * 0.75, seg: 12 });
      tie([s * 42, cy - 64, 12], s);
      lock([s * 42, cy - 66, 9], [s * 44, cy - 74, 10], [s * 40, cy - 80, 11], (k) => 4.6 - 2 * k);
    }
  } else if (wavy) {
    b.lathe([[72, 38, color], [46, 39, color], [22, 37, color], [0, 44, color], [-20, 36, color]], { depth: 0.7, from: Math.PI * 0.55, to: Math.PI * 1.45, gloss, wave: 0.07, z: -7 });
    for (const s of [-1, 1]) {
      lock([s * 30, cy + 26, 8], [s * 48, cy + 4, 8], [s * 37, cy - 16, 8], () => 8);
      lock([s * 37, cy - 16, 8], [s * 27, cy - 36, 8], [s * 43, cy - 50, 8], () => 8);
      lock([s * 43, cy - 50, 8], [s * 55, cy - 62, 8], [s * 39, cy - 72, 8], (k) => 8 - 4.5 * k);
    }
  } else if (style === 'long hair') {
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
  if (name === 'ao dai') { // tà trước, tà sau; quần trắng vẽ theo chân
    top('#e8384f');
    for (const mid of [0, Math.PI]) b.lathe([[0, 17.6, '#e8384f'], [-45, 23, '#e8384f'], [-94, 27, '#e8384f']], { from: mid - 1.05, to: mid + 1.05, depth: 0.8 });
    b.lathe([[27, 8.6, '#ffd54f'], [20, 9.4, '#ffd54f']], { gloss: 0.8 });
    onDress(b, [[0.2, -30], [-0.3, -42], [0.05, -56], [-0.15, -70], [0.4, -66]], '#ffd54f', 3.6, (y) => 17 - y * 0.12);
  }
  if (name === 'strawberry dress') {
    top('#ffffff'); skirt('#ff4d6d', -62, 45, { wave: 0.08 }); belt('#2f9e44');
    onDress(b, SPRINKLES, '#fff3bf', 2.2, (y) => 18 - y * 0.43);
    for (const s of [-1, 1]) b.tube([s * 9, 22, 11], [s * 6, 2, 15], 2.2, 2.2, '#ff4d6d');
    b.ball([0, 11, 17], [4.6, 5.4, 3], '#ff4d6d', { gloss: 0.7, seg: 12 }); b.ball([0, 16.5, 18], [3.6, 1.6, 2], '#2f9e44', { seg: 10 });
  }
  if (name === 'denim overalls') {
    top('#ffe066');
    b.lathe([[4, 18.4, '#4a78d6'], [-18, 20.5, '#4a78d6'], [-24, 17, '#4a78d6']]);
    for (const s of [-1, 1]) { b.tube([s * 9, -20, 0], [s * 10, -46, 0], 9.6, 8.4, '#4a78d6'); b.tube([s * 9, 22, 11], [s * 8, 2, 17], 2.4, 2.4, '#3b62b8'); b.ball([s * 8, 2, 18], [2.6, 2.6, 2], '#ffd54f', { gloss: 0.9, seg: 10 }); }
    b.ball([0, -4, 14.5], [10, 9, 3], '#3b62b8'); b.ball([0, -4, 17.5], [3.4, 3, 1.6], '#ff6fa8', { seg: 10 });
  }
  if (name === 'snow dress') {
    top('#a5d8ff'); skirt('#d0ebff', -100, 52, { wave: 0.08 }); belt('#ffffff');
    b.lathe([[20, 18, '#e7f5ff'], [-102, 60, '#74c0fc']], { from: Math.PI * 0.62, to: Math.PI * 1.38, depth: 0.7, z: -7 });
    onDress(b, SPRINKLES.map(([a, y]) => [a, y * 1.6]), '#ffffff', 3, (y) => 24 - y * 0.28);
  }
  if (name === 'unicorn dress') {
    top('#eebefa');
    [['#ffc9de', 2, -22, 30], ['#d0bfff', -18, -44, 40], ['#a5d8ff', -40, -68, 49]].forEach(([c, y0, y1, r]) => b.lathe([[y0, r - 12, c], [y1, r, c]], { wave: 0.1 }));
    belt('#ffd54f'); for (const s of [-1, 1]) b.ball([s * 17, 17, 4], [8, 6, 7], '#ffc9de', { gloss: 0.4 });
    b.tube([0, 8, 16], [0, 18, 19], 3, 0.5, '#ffd54f', { gloss: 1, seg: 8 });
  }
  if (name === 'rainbow gown') {
    top('#ff6b6b');
    ['#ff6b6b', '#ffb84d', '#ffe66d', '#6bd47c', '#5ec8ff', '#b388ff'].forEach((c, k) => b.lathe([[2 - k * 16, 17 + k * 6, c], [-18 - k * 16, 27 + k * 6, c]], { wave: 0.05 }));
  }
  if (name === 'sunflower dress') { top('#69c36b'); skirt('#69c36b', -60, 45); belt('#8d5524'); onDress(b, SPRINKLES, '#ffd43b', 5.5); }
  if (name === 'mermaid dress') {
    top('#f783ac');
    b.lathe([[2, 17.5, '#20c9b0'], [-40, 22, '#20c9b0'], [-80, 14, '#12b886'], [-108, 40, '#63e6be']], { wave: 0.08 });
    belt('#ffd54f'); onDress(b, SPRINKLES, '#96f2d7', 3, (y) => 19 - y * 0.06);
  }
  if (name === 'pajamas') { top('#a5d8ff'); b.lathe([[0, 18, '#a5d8ff'], [-20, 20, '#a5d8ff']]); belt('#ffffff'); onDress(b, SPRINKLES.filter(([, y]) => y > -22), '#ffffff', 2.6); }
  if (name === 'chef apron') { top('#ffffff'); skirt('#ff922b', -48, 34); belt('#d9480f'); b.ball([0, -12, 20], [13, 24, 3], '#ffffff'); for (const y of [16, 9]) b.ball([0, y, 15], [2, 2, 1.5], '#d9480f', { seg: 8 }); }
  if (name === 'doctor coat') { top('#ffffff'); skirt('#ffffff', -62, 32); belt('#dee2e6'); b.tube([0, 16, 16], [0, 4, 17], 2, 2, '#e23b4e'); b.tube([-6, 10, 16], [6, 10, 16], 2, 2, '#e23b4e'); }
  if (name === 'police uniform') { top('#4c6ef5'); b.lathe([[0, 18, '#1f2a5c'], [-20, 20, '#1f2a5c']]); belt('#111a40'); b.ball([-7, 10, 15], [4, 4.5, 2], '#ffd43b', { gloss: 1, seg: 8 }); }
  if (name === 'galaxy dress') { top('#1c1650'); skirt('#1c1650', -102, 56, { wave: 0.07 }); belt('#b197fc'); const far = SPRINKLES.map(([a, y]) => [a, y * 1.7]); onDress(b, far, '#74c0fc', 3, (y) => 24 - y * 0.32); onDress(b, far.map(([a, y]) => [a + 1.6, y * 0.6]), '#ffe27a', 2.2, (y) => 24 - y * 0.32); }
  if (name === 'wedding dress') { top('#ffffff'); skirt('#ffffff', -108, 64, { wave: 0.1 }); b.lathe([[0, 19, '#fff0f6'], [-45, 42, '#fff0f6']], { wave: 0.14 }); belt('#ffc9de'); onDress(b, SPRINKLES.map(([a, y]) => [a, y * 1.7]), '#ffd6e7', 3, (y) => 25 - y * 0.38); }
  if (name === 'cherry dress') { top('#fff5f5'); skirt('#fff5f5', -58, 44); belt('#e03131'); onDress(b, SPRINKLES, '#e03131', 4.2); }
  if (name === 'raincoat') { top('#ffd43b'); skirt('#ffd43b', -56, 34); belt('#f08c00'); for (const y of [14, 2, -18, -34]) b.ball([0, y, y > 0 ? 15 : 23], [2.4, 2.4, 2], '#f08c00', { seg: 8 }); }
  if (name === 'winter coat') { top('#c92a2a'); skirt('#c92a2a', -44, 31); b.lathe([[-40, 30, '#ffffff'], [-50, 33, '#ffffff']]); b.lathe([[24, 10, '#ffffff'], [17, 16, '#ffffff']]); for (const y of [8, -6, -22]) b.ball([0, y, y > 0 ? 16 : 20], [3, 3, 2.4], '#ffffff', { seg: 8 }); }
  if (name === 'hoodie') { top('#845ef7'); b.lathe([[0, 18, '#845ef7'], [-20, 21, '#845ef7']]); b.ball([0, 20, -12], [16, 11, 9], '#7048e8'); b.ball([0, -8, 17], [11, 7, 3], '#b197fc'); for (const s of [-1, 1]) b.tube([s * 5, 18, 14], [s * 5, 4, 18], 0.9, 0.9, '#ffffff'); }
  if (name === 'tennis outfit') { top('#ffffff'); skirt('#37b24d', -30, 35, { wave: 0.14 }); belt('#ffffff'); b.tube([-12, 14, 14], [12, 14, 14], 1.6, 1.6, '#37b24d'); }
  if (name === 'hula skirt') { top('#ff6fa8', 6); b.lathe([[6, 16, SKIN], [-6, 17, SKIN]]); belt('#f59f00'); for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; b.tube([Math.sin(a) * 18, -2, Math.cos(a) * 13], [Math.sin(a) * 34, -52, Math.cos(a) * 26], 2.6, 1.8, i % 2 ? '#82c91e' : '#5c940d', { seg: 6 }); } for (let i = -3; i <= 3; i++) b.ball([i * 5, 20 - Math.abs(i) * -1 - 6, 14], [3, 3, 3], i % 2 ? '#ffd43b' : '#ff6fa8', { seg: 8 }); }
  if (name === 'astronaut suit') { top('#f1f3f5'); b.lathe([[0, 19, '#f1f3f5'], [-22, 21, '#f1f3f5']]); belt('#adb5bd'); b.ball([0, 6, 16], [9, 6.5, 3], '#4dabf7', { gloss: 0.9 }); for (const [x, c] of [[-4, '#ff6b6b'], [4, '#ffd43b']]) b.ball([x, -10, 20], [2.6, 2.6, 2], c, { seg: 8 }); b.lathe([[27, 11, '#adb5bd'], [21, 13, '#adb5bd']], { gloss: 0.8 }); }
  if (name === 'pilot uniform') { top('#1c3d7a'); b.lathe([[0, 18, '#1c3d7a'], [-20, 20, '#1c3d7a']]); belt('#14284f'); b.tube([0, 20, 13], [0, 6, 16], 1.8, 2.8, '#ffffff'); for (const s of [-1, 1]) { b.tube([s * 5, 9, 16], [s * 13, 11, 14], 1.4, 1.4, '#ffd43b', { gloss: 0.9 }); b.ball([s * 17, 17, 2], [7, 2.6, 7], '#ffd43b', { gloss: 0.9 }); } }
  if (name === 'butterfly dress') { top('#15aabf'); skirt('#15aabf', -84, 52, { wave: 0.07 }); belt('#ffd8f0'); for (const [y, z] of [[-34, 30], [11, 16]]) for (const s of [-1, 1]) { b.ball([s * 7, y + 4, z], [7, 6, 2], '#ffd8f0', { roll: s * 0.5, gloss: 0.7 }); b.ball([s * 5, y - 5, z], [4.5, 4.5, 2], '#f783ac', { gloss: 0.7 }); } }
  if (name === 'ice cream dress') { top('#ff8fc3'); b.lathe([[2, 17.5, '#ff8fc3'], [-18, 28, '#ff8fc3']], { wave: 0.06 }); b.lathe([[-16, 25, '#fff3bf'], [-40, 38, '#fff3bf']], { wave: 0.08 }); b.lathe([[-38, 35, '#96f2d7'], [-66, 49, '#96f2d7']], { wave: 0.1 }); belt('#ffffff'); onDress(b, SPRINKLES, '#ffffff', 2.4); }
}

function leg(b, s, names) {
  const x = s * 10;
  b.tube([s * 9, -18, 0], [x, -112, 0], 7, 4.6, SKIN);
  if (names.dress === 'ao dai') b.tube([s * 9, -18, 0], [x, -108, 0], 8.6, 8, '#fdfdff', { gloss: 0.3 });
  const pants = { pajamas: '#a5d8ff', 'police uniform': '#1f2a5c', hoodie: '#364fc7', 'astronaut suit': '#f1f3f5', 'pilot uniform': '#14284f', 'winter coat': '#343a40' }[names.dress];
  if (pants) b.tube([s * 9, -18, 0], [x, -106, 0], 8.8, 7.6, pants);
  const shoe = (color, ry = 5.5) => b.ball([x + s, -114, 4], [8.5, ry, 12], color, { gloss: 0.6 });
  if (names.shoes === 'pink shoes') { shoe('#ff4f93'); b.ball([x + s, -109, 13], [3, 2, 2], '#ffffff', { seg: 8 }); }
  if (names.shoes === 'gold shoes') shoe('#ffcc33');
  if (names.shoes === 'sandals') { shoe('#c98a5b', 3); b.tube([x - 6, -110, 7], [x + 6, -110, 7], 1.8, 1.8, '#a86b3c'); }
  if (names.shoes === 'sneakers') { shoe('#4a78d6', 7); b.ball([x + s, -118, 4], [9.5, 2.5, 13], '#ffffff'); }
  if (names.shoes === 'purple boots') { b.tube([x, -88, 0], [x, -111, 1], 7, 7.5, '#8d5bd0', { gloss: 0.5 }); shoe('#8d5bd0', 6.5); }
  if (names.shoes === 'red shoes') shoe('#e23b4e');
  if (names.shoes === 'ballet shoes') { shoe('#ffb0d4', 4.5); b.tube([x - 4, -100, 5], [x + 4, -108, 6], 1, 1, '#ff86bd'); b.tube([x + 4, -100, 5], [x - 4, -108, 6], 1, 1, '#ff86bd'); }
  if (names.shoes === 'rain boots') { b.tube([x, -86, 0], [x, -111, 1], 7.5, 8, '#ffd43b', { gloss: 0.9 }); shoe('#ffd43b', 7); }
  if (names.shoes === 'snow boots') { b.tube([x, -90, 0], [x, -111, 1], 7.5, 8, '#c9855b'); b.ball([x, -89, 0], [10, 5, 10], '#ffffff'); shoe('#c9855b', 7); }
  if (names.shoes === 'roller skates') { b.tube([x, -96, 0], [x, -111, 1], 7, 7.5, '#ff6fa8'); shoe('#ff6fa8', 6); for (const z of [-3, 12]) b.ball([x + s, -121, z], [4.5, 4.5, 4.5], '#5ec8ff', { gloss: 0.9, seg: 10 }); }
}

function arm(b, s) {
  b.tube([s * 17, 15, 0], [s * 31, -3, 0], 5.6, 4.6, SKIN);
  b.tube([s * 31, -3, 0], [s * 44, -27, 3], 4.6, 3.6, SKIN);
  b.ball([s * 45, -30, 3], [4.6, 5.4, 4], SKIN);
}

function torso(b, look, names) {
  const gold = '#ffcc33';
  b.tube([0, 36, 0], [0, 18, 0], 8, 8.5, '#f6c8aa');
  if (GROWTH[look.form] && look.gown) growthGown(b, GROWTH[look.form]);
  else dress(b, names.dress);
  const beads = (color, r, drop) => { for (let i = 0; i <= 10; i++) { const a = -1.5 + i * 0.3; b.ball([Math.sin(a) * 15, 20 - Math.cos(a) * drop, Math.cos(a) * 13 + 2], [r, r, r], color, { gloss: 0.8, seg: 10 }); } };
  if (names.neck === 'pearls') beads('#f4f4ff', 2.4, 9);
  if (names.neck === 'flower lei') { beads('#ff6fa8', 4, 13); beads('#ffd54f', 1.6, 17); }
  if (names.neck === 'red bow tie') for (const s of [-1, 1]) { b.ball([s * 5, 15, 16], [5.5, 3.6, 2.5], '#e23b4e', { roll: s * 0.25 }); b.ball([0, 15, 18], [2.2, 2.2, 2.2], '#ff7a89', { seg: 8 }); }
  if (names.neck === 'diamond') { beads(gold, 1.3, 10); b.ball([0, 7, 17], [5, 6, 3], '#8fe3ff', { gloss: 1, seg: 6 }); }
  if (names.neck === 'scarf') { for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; b.ball([Math.sin(a) * 11, 22, Math.cos(a) * 11], [4.6, 4.6, 4.6], '#ff922b', { seg: 10 }); } b.tube([7, 20, 12], [10, -2, 18], 4.6, 4, '#ff922b'); }
  if (names.neck === 'heart necklace') { beads(gold, 1.3, 10); for (const s of [-1, 1]) b.ball([s * 2.6, 8, 17], [3.8, 3.8, 2.6], '#ff4f93', { gloss: 1, seg: 12 }); b.tube([0, 7, 17], [0, 1, 17], 4.6, 0.6, '#ff4f93', { gloss: 1 }); }
  if (names.neck === 'medal') { for (const s of [-1, 1]) b.tube([s * 9, 22, 11], [0, 6, 16], 1.8, 1.8, '#4c6ef5'); b.ball([0, 3, 17], [6, 6, 2.5], '#ffd43b', { gloss: 1 }); }
  if (names.wings === 'fairy wings') for (const s of [-1, 1]) {
    membrane(b, s, [[8, 12], [24, 40], [48, 58], [60, 48], [46, 26], [24, 12]], '#ffffff', '#99e9f2', '#3bc9db');
    membrane(b, s, [[8, 6], [30, 4], [48, -14], [40, -28], [24, -18]], '#ffffff', '#d0bfff', '#9775fa', -21);
  }
  if (names.wings === 'angel wings') featherWing(b, [[8, 66, 7, '#ffffff', '#d0ebff'], [7, 48, 7, '#ffffff', '#edf2ff'], [6, 30, 6.5, '#ffffff', '#ffffff']]);
  if (names.wings === 'butterfly wings') butterflyWing(b, '#ffe3ec', '#f76bab', '#fff3bf', '#c2255c', '#ffffff');
}

/** Mũ nón đội trên đầu. */
function hat(b, name) {
  const dome = (color, y = 100, r = [35, 24, 33], cut = y + 2) => b.ball([0, y, -2], r, color, { gloss: 0.25, seg: 40, keep: (p) => p[1] > cut });
  const ring = (y0, r0, y1, r1, color) => b.lathe([[y0, r0, color], [y1, r1, color]], { depth: 0.92, z: -2 });
  const dot = (p, r, color) => b.ball(p, [r, r, r], color, { gloss: 0.7, seg: 12 });
  const around = (n, y, rx, rz, make) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; make([Math.sin(a) * rx, y, Math.cos(a) * rz - 2], i); } };
  if (name === 'sun hat') { ring(106, 31, 99, 58, '#f5cd6b'); dome('#f5cd6b', 103); ring(112, 33.5, 105, 35.5, '#ff6fa8'); }
  if (name === 'pink cap') { dome('#ff5fa2', 99, [37, 27, 35]); b.ball([0, 102, 34], [22, 2.6, 17], '#e64980', { gloss: 0.4 }); dot([0, 126, -2], 4, '#ffffff'); }
  if (name === 'party hat') { b.tube([0, 106, 0], [0, 142, 0], 20, 0.8, '#5ec8ff', { gloss: 0.5, seg: 28 }); dot([0, 143, 0], 6, '#ff5fa2'); around(5, 115, 15, 15, (p, i) => dot([p[0], p[1] + (i % 2) * 7, p[2] + 2], 2.8, '#ffd43b')); }
  if (name === 'beanie') { dome('#7950f2', 98, [38, 29, 36]); ring(104, 38, 97, 39, '#b197fc'); dot([0, 129, -2], 9, '#ffffff'); }
  if (name === 'bunny ears') for (const s of [-1, 1]) { b.ball([s * 17, 128, 0], [8.5, 23, 5], '#ffffff', { roll: -s * 0.22 }); b.ball([s * 17, 128, 4.5], [4, 17, 2], '#ffb0d4', { roll: -s * 0.22 }); }
  if (name === 'flower crown') around(14, 101, 33, 31, (p, i) => { const c = ['#ff6fa8', '#ffd43b', '#b197fc'][i % 3]; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; dot([p[0] + Math.cos(a) * 3.4, p[1] + Math.sin(a) * 3.4, p[2]], 3.2, c); } dot([p[0] * 1.06, p[1], p[2] * 1.06 + 1], 2.4, '#ffffff'); });
  if (name === 'big bow') { for (const s of [-1, 1]) b.ball([s * 15, 112, 16], [15, 11, 7], '#e23b4e', { roll: s * 0.35, gloss: 0.6 }); dot([0, 111, 20], 7, '#ff7a89'); }
  if (name === 'chef hat') { ring(122, 24, 103, 26, '#ffffff'); for (const [x, y, z, r] of [[0, 130, -2, 20], [-18, 124, -2, 15], [18, 124, -2, 15], [0, 124, 12, 14], [0, 124, -16, 14]]) b.ball([x, y, z], [r, r * 0.8, r], '#ffffff', { gloss: 0.15 }); }
  if (name === 'police cap') { b.ball([0, 118, -2], [37, 10, 34], '#1f2a5c'); ring(117, 32, 102, 31, '#1f2a5c'); ring(108, 32.5, 102, 32.5, '#111a40'); b.ball([0, 103, 30], [22, 2.4, 13], '#111a40', { gloss: 0.6 }); b.ball([0, 113, 30], [6, 7, 3], '#ffd43b', { gloss: 1, seg: 8 }); }
  if (name === 'witch hat') { ring(107, 27, 100, 56, '#3b2a6b'); b.tube([0, 103, -2], [10, 145, -8], 26, 0.8, '#3b2a6b', { seg: 28 }); ring(111, 27, 105, 29, '#ff922b'); }
  if (name === 'unicorn horn') { b.tube([0, 106, 14], [0, 144, 22], 7, 0.5, '#ffd54f', { gloss: 1 }); for (const s of [-1, 1]) { b.tube([s * 22, 100, 8], [s * 30, 122, 8], 8, 0.8, '#ffffff'); dot([s * 12, 105, 22], 6, s < 0 ? '#eebefa' : '#a5d8ff'); } }
  if (name === 'tiara') { for (let i = -4; i <= 4; i++) { const p = [i * 6.4, 103 - i * i * 0.5, 27 - i * i * 0.75]; dot(p, 2.6, '#ffd54f'); if (i % 2 === 0) { const tall = 16 - Math.abs(i) * 2; b.tube(p, [p[0], p[1] + tall, p[2] - 1], 2.4, 0.6, '#ffd54f', { gloss: 1, seg: 8 }); dot([p[0], p[1] + tall, p[2]], 2.8, i ? '#ff8fc3' : '#8fe3ff'); } } }
}

function extra(b, name) {
  // Đồ cầm ở tay phải.
  if (name === 'teddy bear') { const fur = '#c98a5b'; b.ball([52, -34, 10], [10, 12, 8], fur); b.ball([52, -17, 11], [10, 9, 8], fur); for (const s of [-1, 1]) { b.ball([52 + s * 7, -9, 11], [4.5, 4.5, 3], fur, { seg: 10 }); b.ball([52 + s * 3.5, -15, 19], [1.4, 1.4, 1], '#3b2030', { seg: 8 }); b.ball([52 + s * 6, -45, 12], [4.5, 5, 4], fur, { seg: 10 }); } b.ball([52, -20, 18.5], [4.5, 3.4, 2], '#ffe3cb', { seg: 10 }); }
  if (name === 'ice cream') { b.tube([47, -36, 6], [50, -12, 8], 1, 7, '#e0a458'); b.ball([50, -7, 8], [9, 8, 8], '#ff8fc3', { gloss: 0.5 }); b.ball([50, 3, 8], [7, 7, 7], '#fff3bf', { gloss: 0.5 }); b.ball([50, 11, 8], [2.6, 2.6, 2.6], '#e23b4e', { seg: 8 }); }
  if (name === 'umbrella') { b.tube([45, -34, 5], [52, 60, 0], 1.4, 1.4, '#8a8a99'); b.ball([50, 56, 0], [30, 22, 26], '#5ec8ff', { gloss: 0.5, seg: 40, keep: (p) => p[1] > 56 }); b.ball([52, 82, 0], [2.6, 4, 2.6], '#ff5fa2', { seg: 8 }); }
  if (name === 'flowers') { for (const [x, y, c] of [[42, -4, '#ff6fa8'], [56, -6, '#ffd43b'], [49, 6, '#b197fc']]) { b.tube([45, -34, 5], [x, y, 8], 1.4, 1.4, '#2f9e44'); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; b.ball([x + Math.cos(a) * 4, y + Math.sin(a) * 4, 8], [3.8, 3.8, 2.5], c, { seg: 10 }); } b.ball([x, y, 10], [2.6, 2.6, 2], '#ffffff', { seg: 8 }); } }
  if (name === 'handbag') { for (const s of [-1, 1]) b.tube([45, -32, 5], [45 + s * 9, -46, 6], 1.2, 1.2, '#a61e4d'); b.ball([45, -55, 6], [13, 11, 7], '#e64980', { gloss: 0.6 }); b.ball([45, -51, 13], [2.8, 2.8, 2], '#ffd43b', { gloss: 1, seg: 8 }); }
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

// ---- Bé lớn lên cùng mèo: cấp 5 đến 10, mỗi cấp một màu tóc, một bộ váy và trang sức riêng. ----
const GROWTH = {
  5: { hair: '#ff86bb', top: '#ff9cc7', skirt: '#ffc2dc', belt: '#e8519a', hem: -66, wide: 47 },
  6: { hair: '#9b72f5', top: '#a98bff', skirt: '#d3c4ff', belt: '#ffd43b', hem: -70, wide: 48 },
  7: { hair: '#f7b733', top: '#ffffff', skirt: '#fff3d0', belt: '#ffd43b', hem: -100, wide: 56, rainbow: true },
  8: { hair: '#22b8a6', top: '#38d9c4', skirt: '#96f2d7', belt: '#ffc2d9', hem: -106, wide: 30 },
  9: { hair: '#3b2a8c', top: '#33277a', skirt: '#4c3bb0', belt: '#ffd43b', hem: -102, wide: 57 },
  10: { hair: '#f76707', top: '#e03131', skirt: '#ff6b35', belt: '#ffd43b', hem: -106, wide: 62 },
};

function growthGown(b, g) {
  b.lathe([[22, 8, g.top], [18, 19, g.top], [-2, 17, g.top]]);
  b.lathe([[2, 17.5, g.skirt], [(2 + g.hem) / 2, (17 + g.wide) / 2 + 1, g.skirt], [g.hem, g.wide, g.skirt]], { wave: 0.07 });
  b.lathe([[4, 18.2, g.belt], [-1, 18.6, g.belt]], { gloss: 0.8 });
  if (g.rainbow) ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'].forEach((c, k) => { const y = -40 - k * 10; const r = 17 + ((2 - y) / (2 - g.hem)) * (g.wide - 17) + 1.5; b.lathe([[y, r, c], [y - 7, r + 4, c]], { wave: 0.07 }); });
  else onDress(b, SPRINKLES.map(([a, y]) => [a, y * (-g.hem / 72)]), g.belt, 2.8, (y) => 24 - y * ((g.wide - 24) / -g.hem));
}

// ---- Cánh: màng cánh bo cong và lông vũ từng chiếc, đổi màu dần từ gốc ra ngọn. ----
/** Màng cánh: đường viền mượt đi qua các điểm (bên phải), s = -1 thì lật sang trái. */
function membrane(b, s, points, inner, outer, rim, z = -22) {
  const n = points.length;
  const edge = (u) => {
    const i = Math.floor(u * n) % n;
    const t = u * n - Math.floor(u * n);
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
    return [0, 1].map((d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t * t * t));
  };
  const mid = [0, 1].map((d) => points.reduce((sum, p) => sum + p[d], 0) / n);
  const layer = (from, to, a, c, lift) => b.grid(72, 6, (u, v) => {
    const e = edge(u);
    const r = from + (to - from) * v;
    const [x, y] = [0, 1].map((d) => mid[d] + (e[d] - mid[d]) * r);
    return { p: [s * x, y, z + lift + r * r * 4], n: [-s * (x - mid[0]) / 90, -(y - mid[1]) / 90, 1], c: mix(rgb(a), rgb(c), v) };
  }, 0.55);
  layer(0, 0.9, inner, outer, 0);
  layer(0.9, 1, rim, rim, 0.2);
}

/** Một chiếc lông: từ gốc vươn theo góc, giữa phình, ngọn nhọn. */
function feather(b, s, [x, y], angle, len, width, inner, tip, z) {
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  b.grid(14, 4, (u, v) => {
    const half = width * Math.sin(Math.PI * Math.min(1, u * 0.82 + 0.12)) ** 0.6 * (1 - u ** 5);
    const side = (v * 2 - 1) * half;
    const bend = u * u * len * 0.14; // ngọn lông cong nhẹ xuống
    const ridge = 1 - (v * 2 - 1) ** 2;
    return { p: [s * (x + dx * len * u - dy * side), y + dy * len * u + dx * side - bend, z + ridge * 2.2], n: [s * dy * (v * 2 - 1) * 0.6, -dx * (v * 2 - 1) * 0.6, 1], c: mix(rgb(inner), rgb(tip), u) };
  }, 0.5);
}

/** Cánh lông vũ ba lớp: lông dài phía sau, lông ngắn dần phủ lên gốc. */
function featherWing(b, layers) {
  for (const s of [-1, 1]) layers.forEach(([count, len, width, inner, tip], k) => {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      feather(b, s, [10, 10], 1.12 - t * 1.5, len * (1 - Math.abs(t - 0.2) * 0.45), width, inner, tip, -26 + k * 2.6 + i * 0.12);
    }
  });
}

function butterflyWing(b, inner, outer, low, rim, dot) {
  for (const s of [-1, 1]) {
    membrane(b, s, [[8, 14], [20, 44], [42, 64], [64, 60], [66, 40], [50, 20], [28, 10]], inner, outer, rim);
    membrane(b, s, [[8, 8], [30, 8], [52, -6], [50, -30], [34, -40], [24, -28], [14, -10]], low, inner, rim, -21);
    for (const [x, y, r] of [[55, 52, 4.4], [57, 38, 2.6], [46, 56, 2.2], [42, -24, 3.6], [44, -10, 2]]) b.ball([s * x, y, -15], [r, r, 1.6], dot, { gloss: 0.7, seg: 12 });
    for (const [x, y] of [[44, 48], [46, 26], [38, -20]]) b.tube([s * 10, 10, -20], [s * x, y, -17], 1, 0.4, rim, { seg: 6 });
  }
}

const ANGEL = [[7, 68, 9.5, '#fff9db', '#ffe066'], [6, 50, 9.5, '#ffffff', '#fff3bf'], [5, 32, 9, '#ffffff', '#ffffff']];
const PHOENIX = [[8, 76, 7.5, '#f76707', '#c92a2a'], [7, 55, 7, '#ffa94d', '#f76707'], [6, 34, 6.5, '#ffe066', '#ffa94d']];

function finWing(b) {
  for (const s of [-1, 1]) {
    membrane(b, s, [[8, 12], [24, 42], [50, 56], [50, 38], [68, 32], [52, 18], [66, 2], [44, 0], [50, -20], [28, -12], [10, -2]], '#c3fae8', '#38d9c4', '#0ca678');
    for (const [x, y] of [[47, 52], [63, 31], [61, 3], [47, -17]]) b.tube([s * 9, 6, -19], [s * x, y, -17], 1.5, 0.5, '#e6fcf5', { seg: 6 });
  }
}

/** Cánh, áo choàng phía sau lưng. */
function growthBack(b, form) {
  if (form === 6) butterflyWing(b, '#e5dbff', '#845ef7', '#ffdeeb', '#5f3dc4', '#ffffff');
  if (form === 7) featherWing(b, ANGEL);
  if (form === 8) finWing(b);
  if (form === 9) b.lathe([[20, 17, '#241a66'], [-95, 55, '#5c4bd6']], { from: Math.PI * 0.6, to: Math.PI * 1.4, depth: 0.6, z: -8 });
  if (form === 10) featherWing(b, PHOENIX);
}

/** Trang sức trên đầu và trước ngực. crowned: đang đội vương miện thì bỏ phần trên đỉnh đầu. */
function growthJewels(b, form, crowned) {
  const gem = (p, r, c) => b.ball(p, r, c, { gloss: 1, seg: 12 });
  const star = (p, size, c) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.tube(p, [p[0] + Math.sin(a) * size, p[1] + Math.cos(a) * size, p[2]], size * 0.3, 0.4, c, { gloss: 1, seg: 8 }); } };
  if (form === 5) for (const s of [-1, 1]) {
    for (const t of [-1, 1]) b.ball([s * 24 + t * 6, 101, 22], [7, 5, 3], '#ff4f93', { roll: t * 0.45, gloss: 0.7, seg: 12 });
    gem([s * 24, 101, 25], [3, 3, 3], '#ffffff');
  }
  if (form === 6) for (const s of [-1, 1]) { b.tube([s * 9, 104, 16], [s * 22, 128, 16], 1, 1, '#5f3dc4'); gem([s * 23, 130, 16], [4.5, 4.5, 4.5], '#ffd43b'); }
  if (form === 7 && !crowned) for (let i = 0; i < 24; i++) { const at = (k) => { const a = (k / 24) * Math.PI * 2; return [Math.cos(a) * 24, 124, Math.sin(a) * 15]; }; b.tube(at(i), at(i + 1), 2.4, 2.4, '#ffd43b', { gloss: 1, seg: 8 }); }
  if (form === 8 && !crowned) { for (let i = -2; i <= 2; i++) b.tube([0, 102, 24], [i * 8, 120 - Math.abs(i) * 3, 22], 4, 1.6, '#ffc2d9', { gloss: 0.8 }); gem([0, 103, 27], [4, 4, 3], '#ffffff'); for (const [x, y, r] of [[-48, 96, 5], [-55, 76, 3], [50, 108, 4]]) gem([x, y, 4], [r, r, r], '#c5f6fa'); }
  if (form === 9) { if (!crowned) for (let i = 0; i < 12; i++) { const at = (k) => { const a = 0.9 + (k / 12) * 4.5; return [Math.cos(a) * 11, 122 + Math.sin(a) * 11, 18]; }; const r = (k) => 0.8 + Math.sin((k / 12) * Math.PI) * 3.6; b.tube(at(i), at(i + 1), r(i), r(i + 1), '#ffe066', { gloss: 1, seg: 8 }); } star([-44, 104, 6], 8, '#ffe066'); star([46, 88, 6], 6, '#b197fc'); }
  if (form === 10 && !crowned) { for (let i = -2; i <= 2; i++) b.tube([i * 8, 103, 24 - Math.abs(i) * 2], [i * 11, 132 - Math.abs(i) * 7, 20], 4.2, 0.6, i % 2 ? '#ff6b35' : '#ffd43b', { gloss: 1, seg: 8 }); gem([0, 105, 28], [4.5, 5.5, 3], '#e03131'); }
  // Ghim cài trước ngực.
  const chest = { 5: '#ff2e7e', 6: '#ffd43b', 7: '#4dabf7', 8: '#ff8fb8', 9: '#74c0fc', 10: '#ffd43b' }[form];
  gem([0, 10, 17.5], [4.5, 5, 3], chest);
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

const part = (make) => { const b = builder(); make(b); return b.done(); };
const blinking = (t, shift) => (t + shift) % 3.4 > 3.24;
const HAND = [-45, -18.4, 4];

/** Vị trí một điểm sau khi áp tư thế (giống hệt phép biến đổi trong shader). */
function moved(p, { pivot = [0, 0, 0], move = [0, 0, 0], turn = [0, 0] }) {
  let [x, y, z] = p.map((v, i) => v - pivot[i]);
  const [pitch, roll] = turn;
  [y, z] = [y * Math.cos(pitch) - z * Math.sin(pitch), y * Math.sin(pitch) + z * Math.cos(pitch)];
  [x, y] = [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll)];
  return [x + pivot[0] + move[0], y + pivot[1] + move[1], z + pivot[2] + move[2]];
}

/**
 * Dáng của bé theo thời gian. walk = true: đang dắt đi dạo (bước chân, vung tay, đi qua lại);
 * walk = false: đứng yên nhưng vẫn thở, nghiêng đầu, đung đưa tay. still = true: đứng im (trang điểm).
 */
function poses(t, walk, still) {
  const off = still ? 0 : 1;
  const go = walk ? off : 0;
  const w = t * 5.2;
  const stroll = [Math.sin(t * 0.75) * 17 * go, Math.abs(Math.sin(w)) * 3.2 * go + Math.sin(t * 2.2) * 0.8 * off * (1 - go), 0];
  const at = (pivot, roll = 0, pitch = 0, extra = [0, 0, 0]) => ({ pivot, turn: [pitch, roll], move: stroll.map((v, i) => v + extra[i]) });
  const step = (s) => Math.max(0, s * Math.sin(w)) * go;
  const legPose = (s) => at([s * 9, -8.8, 0], s * step(s) * 0.05, -step(s) * 0.34, [0, step(s) * 5, step(s) * 3]);
  return {
    body: at([0, -8.8, 0], Math.sin(w) * 0.035 * go),
    head: at([0, 30, 0], Math.sin(go ? w : t * 1.5) * (go ? 0.06 : 0.07 * off)),
    legL: legPose(-1),
    legR: legPose(1),
    armL: at([-17, 17.6, 0], (Math.sin(w) * 0.1 * go) + Math.sin(t * 1.8) * 0.04 * off),
    armR: at([17, 17.6, 0], (Math.sin(w) * 0.3 * go) + (Math.sin(t * 1.8 + 1) * 0.09 * off), -Math.sin(w) * 0.25 * go),
    stroll,
  };
}

/**
 * names = tên từng món đang mặc. pal = hình điểm ảnh của bạn được dắt (không có thì là Tiên Hoa 3D).
 * Trả về { parts, yaw }: mỗi phần cử động theo tư thế riêng.
 */
export function buildDoll(look, names, pal = null) {
  const grow = GROWTH[look.form];
  const color = (grow && look.tint && grow.hair) || HAIR[look.color] || HAIR[0];
  const mood = look.mood || 'happy';
  const walk = Boolean(look.pet);
  const held = ['balloon', 'magic wand', 'teddy bear', 'ice cream', 'umbrella', 'flowers', 'handbag'].includes(names.extra);
  const piece = (key, make) => ({ data: childShape(part(make)), at: (t, still) => poses(t, walk, still)[key] });
  const parts = [
    piece('legL', (b) => leg(b, -1, names)),
    piece('legR', (b) => leg(b, 1, names)),
    piece('body', (b) => { torso(b, look, names); if (grow && names.wings === 'no wings') growthBack(b, look.form); if (names.extra === 'backpack') extra(b, names.extra); }),
    piece('armL', (b) => arm(b, -1)),
    piece('armR', (b) => { arm(b, 1); if (held) extra(b, names.extra); }),
    piece('head', (b) => { face(b, look); hair(b, names.hair, color); if (!held && names.extra !== 'backpack') extra(b, names.extra); extra(b, names.phones); hat(b, names.hat); if (grow) growthJewels(b, look.form, names.extra === 'crown' || (names.hat && names.hat !== 'no hat')); }),
    ...[true, false].map((open) => ({ data: childShape(part((b) => eyes(b, mood, open))), at: (t, still) => (blinking(t, 1.2) === open ? null : poses(t, walk, still).head) })),
  ];
  if (walk) { // váy dài thì bay xa hơn để không bị che
    const x = /gown/.test(names.dress) ? -83 : -73;
    parts.push(...(pal ? buildPal(x, pal) : buildFairy(x)));
  }
  // Đi qua lại thì người hơi quay về phía đang đi.
  return { parts, yaw: (t, still) => (walk && !still ? Math.cos(t * 0.75) * 0.28 : 0) };
}

/** Tiên Hoa bay cạnh bé: thân tròn hồng, vòng hoa, cánh vỗ, chớp mắt, cầm đũa thần, có dây dắt. */
function buildFairy(x) {
  const y = -52;
  const DARK = '#3b2030';
  const float = (t) => [poses(t, true, false).stroll[0] + Math.sin(t * 1.7) * 3, Math.sin(t * 3.4) * 4, 0];
  const dot = (b, p, r, color, gloss = 0.2, seg = 16) => b.ball(p, r, color, { gloss, seg });
  const bodyPart = part((b) => {
    dot(b, [x, y, 0], [22, 21, 17], '#ffd9e6', 0.25, 40);
    for (const s of [-1, 1]) dot(b, [x + s * 13, y - 4, 13.6], [4.6, 2.8, 2], '#ff8fb0', 0);
    const smile = [[-4.5, -3], [-2.3, -5.4], [0, -6], [2.3, -5.4], [4.5, -3]];
    for (let i = 0; i < smile.length - 1; i++) b.tube([x + smile[i][0], y + smile[i][1], 16.8], [x + smile[i + 1][0], y + smile[i + 1][1], 16.8], 0.9, 0.9, DARK, { seg: 8 });
    [-2, -1, 0, 1, 2].forEach((k) => {
      const p = [x + k * 9.4, y + 22 - k * k * 2.1, 9 - Math.abs(k) * 1.5];
      const petal = k % 2 ? '#ffd95a' : '#ff6fa8';
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; dot(b, [p[0] + Math.cos(a) * 3, p[1] + Math.sin(a) * 3, p[2]], [2.8, 2.8, 2], petal, 0.3, 10); }
      dot(b, [p[0], p[1], p[2] + 2], [1.9, 1.9, 1.4], '#ffffff', 0.3, 10);
    });
    for (const s of [-1, 1]) dot(b, [x + 14 + s * 3.6, y - 16, 13], [3.8, 2.8, 2], '#ff4f93', 0.6);
    dot(b, [x + 14, y - 16, 14.4], [1.9, 1.9, 1.6], '#ff86bc', 0.6);
  });
  const eyeOpen = part((b) => {
    for (const s of [-1, 1]) {
      dot(b, [x + s * 8, y + 3, 15.6], [3.2, 4, 1.8], DARK, 0.5);
      dot(b, [x + s * 8 + 1, y + 4.6, 17.4], [1.2, 1.3, 0.7], '#ffffff', 0);
    }
  });
  const eyeShut = part((b) => {
    for (const s of [-1, 1]) {
      const c = x + s * 8;
      b.tube([c - 3.4, y + 3.6, 16.4], [c, y + 1.8, 17], 0.9, 0.9, DARK, { seg: 8 });
      b.tube([c, y + 1.8, 17], [c + 3.4, y + 3.6, 16.4], 0.9, 0.9, DARK, { seg: 8 });
    }
  });
  const wing = (s) => part((b) => {
    b.ball([x + s * 25, y + 7, -8], [14, 19, 3], '#c4eefc', { roll: -s * 0.5, gloss: 0.8 });
    b.ball([x + s * 22, y - 10, -9], [9, 11, 2.5], '#dcd2ff', { roll: s * 0.5, gloss: 0.8 });
  });
  const wand = part((b) => {
    b.tube([x - 20, y - 10, 10], [x - 29, y + 9, 10], 1.4, 1.4, '#c98a5b');
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.tube([x - 30, y + 12, 10], [x - 30 + Math.sin(a) * 8, y + 12 + Math.cos(a) * 8, 10], 2.6, 0.4, '#ffd54f', { gloss: 1, seg: 8 }); }
    dot(b, [x - 30, y + 12, 11], [3, 3, 2], '#ffe27a', 0.9, 10);
    dot(b, [x - 19, y - 9, 12], [4, 3.6, 3], '#ffd9e6', 0.2, 10);
  });
  // Dây dắt: nối bàn tay đang đung đưa của bé với nơ của Tiên Hoa.
  const leash = leashTo([x + 14, y - 16, 15], float);
  const follow = (t) => ({ move: float(t) });
  const flap = (s) => (t) => ({ move: float(t), pivot: [x + s * 14, y, -8], scale: [0.72 + 0.28 * Math.cos(t * 11), 1, 1] });
  return [
    { data: bodyPart, at: follow },
    { data: eyeOpen, at: (t) => (blinking(t, 0) ? null : follow(t)) },
    { data: eyeShut, at: (t) => (blinking(t, 0) ? follow(t) : null) },
    { data: wing(-1), at: flap(-1) },
    { data: wing(1), at: flap(1) },
    { data: wand, at: (t) => ({ move: [float(t)[0], float(t)[1] + Math.sin(t * 5) * 2.5, 0] }) },
    { data: leash, live: true, at: () => ({}) },
  ];
}

function leashTo(anchor, float) {
  return (t) => part((b) => {
    const hand = moved(HAND, poses(t, true, false).armL);
    const off = float(t);
    const end = anchor.map((v, i) => v + off[i]);
    const sag = [(hand[0] + end[0]) / 2 + 4, Math.min(hand[1], end[1]) - 20, 18];
    const at = (s) => [0, 1, 2].map((i) => (1 - s) ** 2 * hand[i] + 2 * s * (1 - s) * sag[i] + s * s * end[i]);
    for (let i = 0; i < 16; i++) b.tube(at(i / 16), at((i + 1) / 16), 1.2, 1.2, '#ff4f93', { seg: 8, caps: false });
    b.ball(hand, [4, 2.5, 4], '#ff4f93', { seg: 10 });
  });
}

/** Bạn trong sổ sưu tập đi cạnh bé: mỗi điểm ảnh của hình vẽ thành một ô vuông nhỏ, giữ đúng màu. */
function buildPal(x, { size, data }) {
  const y = -54;
  const width = 62;
  const cell = width / size;
  const out = [];
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const k = (j * size + i) * 4;
      if (data[k + 3] < 110) continue;
      const c = [data[k] / 255, data[k + 1] / 255, data[k + 2] / 255];
      const x0 = x - width / 2 + i * cell;
      const y0 = y + width / 2 - j * cell;
      for (const [px, py] of [[x0, y0], [x0, y0 - cell], [x0 + cell, y0], [x0 + cell, y0], [x0, y0 - cell], [x0 + cell, y0 - cell]]) out.push(px, py, 4, 0, 0, 1, ...c, 0);
    }
  }
  const float = (t) => [poses(t, true, false).stroll[0] + Math.sin(t * 1.7) * 3, Math.sin(t * 3.4) * 4, 0];
  return [
    { data: new Float32Array(out), at: (t) => ({ move: float(t) }) },
    { data: leashTo([x + 14, y - 8, 6], float), live: true, at: () => ({}) },
  ];
}

// ---- Vẽ ----
const VERT = `attribute vec3 p; attribute vec3 n; attribute vec3 c; attribute float g;
uniform vec3 move; uniform vec3 pivot; uniform vec3 size; uniform vec2 turn; uniform float yaw; uniform vec3 view; uniform float aspect; varying vec3 vn; varying vec3 vc; varying float vg;
void main() {
  float s = sin(yaw), k = cos(yaw);
  vec3 r = (p - pivot) * size; vec3 rn = n;
  float cp = cos(turn.x), sp = sin(turn.x), cr = cos(turn.y), sr = sin(turn.y);
  r = vec3(r.x, r.y * cp - r.z * sp, r.y * sp + r.z * cp); rn = vec3(rn.x, rn.y * cp - rn.z * sp, rn.y * sp + rn.z * cp);
  r = vec3(r.x * cr - r.y * sr, r.x * sr + r.y * cr, r.z); rn = vec3(rn.x * cr - rn.y * sr, rn.x * sr + rn.y * cr, rn.z);
  vec3 m = pivot + r + move;
  vec3 q = vec3(m.x * k + m.z * s, m.y, m.z * k - m.x * s);
  vn = vec3(rn.x * k + rn.z * s, rn.y, rn.z * k - rn.x * s); vc = c; vg = g;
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
  const attributes = [['p', 3, 0], ['n', 3, 3], ['c', 3, 6], ['g', 1, 9]].map(([name, size, offset]) => {
    const at = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at);
    return [at, size, offset];
  });
  gl.enable(gl.DEPTH_TEST);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const u = Object.fromEntries(['yaw', 'view', 'aspect', 'move', 'pivot', 'size', 'turn'].map((name) => [name, uniform(name)]));
  // Mỗi mảng đỉnh một bộ đệm, chỉ nạp một lần.
  let buffers = new Map();
  let scene = { parts: [], yaw: () => 0 };
  const liveBuffer = gl.createBuffer();
  const render = (data, pose, live) => {
    let buffer = live ? liveBuffer : buffers.get(data);
    if (live || !buffer) {
      if (!live) { buffer = gl.createBuffer(); buffers.set(data, buffer); }
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    } else gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [at, size, offset] of attributes) gl.vertexAttribPointer(at, size, gl.FLOAT, false, 40, offset * 4);
    gl.uniform3fv(u.move, pose.move || [0, 0, 0]);
    gl.uniform3fv(u.pivot, pose.pivot || [0, 0, 0]);
    gl.uniform3fv(u.size, pose.scale || [1, 1, 1]);
    gl.uniform2fv(u.turn, pose.turn || [0, 0]);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / 10);
  };

  const api = {
    canvas, yaw: 0, view: VIEWS.full, idle: false, spinning: 0, running: false, still: false,
    set(next) { for (const buffer of buffers.values()) gl.deleteBuffer(buffer); buffers = new Map(); scene = next; },
    draw(width, height, yaw = api.yaw, view = api.view, t = 0) {
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(u.yaw, yaw + scene.yaw(t, api.still));
      gl.uniform3fv(u.view, view);
      gl.uniform1f(u.aspect, width / height);
      for (const item of scene.parts) {
        const pose = item.at(t, api.still);
        if (pose) render(item.live ? item.data(t) : item.data, pose, item.live);
      }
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
    if (w && h) api.draw(w, h, yaw, api.view, now / 1000);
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
