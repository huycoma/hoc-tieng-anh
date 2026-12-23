// Ly thủy tinh 3D vẽ trên canvas: xoay được, rót nhiều tầng, đá nổi, kem, hơi nóng, khuấy, xay và uống.
import { itemById } from '../core/cafe.js';

const W = 360;
const H = 430;
const CX = 176;
const BOTTOM = 372;
const HEIGHT = 214;
const R0 = 66; // bán kính đáy
const R1 = 92; // bán kính miệng
const TILT = 0.3; // nhìn từ trên xuống
const MAX = 0.92;

const radius = f => R0 + (R1 - R0) * f;
const level = f => BOTTOM - HEIGHT * f;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const rgb = (c, k = 0, a = 1) => `rgba(${c.map(v => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))).join(',')},${a})`;
const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function createCup(canvas) {
  const ctx = canvas.getContext('2d');
  let layers, ice, bits, drops, cream, pour, stirring, blending, blended, mixed, straw, drink, wobble, yaw, drag, phin, hot;

  function clear() {
    layers = []; ice = []; bits = []; drops = []; cream = 0; pour = null; stirring = 0; blending = 0; blended = false;
    mixed = 0; straw = false; drink = null; wobble = 0; phin = null; hot = true;
  }
  clear();
  yaw = 0.5;
  let last = 0;
  let owed = 0;

  const height = () => layers.reduce((n, l) => n + l.now, 0);
  const average = () => {
    let sum = [0, 0, 0], vol = 0;
    for (const l of layers) { sum = sum.map((v, i) => v + l.color[i] * l.now); vol += l.now; }
    return vol ? sum.map(v => v / vol) : [255, 255, 255];
  };

  function splash(color, n = 14) {
    const y = level(height());
    for (let i = 0; i < n; i++) drops.push({ x: CX + (Math.random() - 0.5) * 50, y, vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 3, life: 1, color });
  }

  /** tool: 'phin' | 'machine' cho cà phê, để vẽ đúng đồ nghề lúc rót. */
  function add(id, tool) {
    const item = itemById(id);
    const color = hex(item.color);
    const room = Math.max(0, MAX - layers.reduce((n, l) => n + l.vol, 0));
    wobble = 1;
    // Chạm tiếp khi đang rót thì rót cho xong tầng trước luôn, không bắt chờ.
    if (pour) { pour.layer.now = pour.layer.vol; pour = null; phin = null; }
    if (item.kind === 'cream') { cream = 0.001; return; }
    if (item.kind === 'ice') {
      hot = false;
      for (let i = 0; i < 4; i++) ice.push({ a: i * 1.7 + 0.3, d: i ? 0.55 : 0.12, y: -30 - i * 55, v: 0, spin: i * 1.3, tip: i * 0.7, in: false });
      return;
    }
    if (item.kind === 'sugar') {
      for (let i = 0; i < 9; i++) bits.push({ x: CX + (Math.random() - 0.5) * 80, y: 40 - i * 16, v: 1, life: 1, size: 7 });
      return;
    }
    const layer = { color, vol: Math.min(item.vol, room), now: 0, foam: item.kind === 'egg', id };
    layers.push(layer);
    mixed = 0;
    pour = { layer, color, thick: id === 'condensed' || item.kind === 'egg' ? 11 : 7, t: 0, drip: id === 'coffee' && tool === 'phin' };
    phin = id === 'coffee' ? tool : null;
  }

  function loop(now) {
    if (!canvas.isConnected) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * ratio);
    if (w && canvas.width !== w) { canvas.width = w; canvas.height = Math.round(w * H / W); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
    // Chạy theo thời gian thật: màn 120 Hz không nhanh gấp đôi, máy chậm không bị ì.
    owed = Math.min(1500, owed + (last ? now - last : 16.7));
    last = now;
    for (; owed >= 16.6; owed -= 16.7) step();
    paint(now / 1000);
    requestAnimationFrame(loop);
  }

  function step() {
    wobble *= 0.965;
    if (pour) {
      pour.t += pour.drip ? 0.008 : 0.016;
      pour.layer.now = pour.layer.vol * clamp((pour.t - 0.1) / 0.8);
      if (pour.t >= 1) { pour.layer.now = pour.layer.vol; pour = null; phin = null; }
      else wobble = Math.max(wobble, 0.35);
    }
    for (const b of bits) {
      b.v += 0.35; b.y += b.v;
      if (b.y > level(height()) - 4) { b.y = level(height()) - 4; b.life -= 0.04; b.v = 0; }
    }
    bits = bits.filter(b => b.life > 0);
    for (const c of ice) {
      const target = height() * HEIGHT + 4 - Math.floor(ice.indexOf(c) / 2) * 26;
      const y = BOTTOM - Math.max(22, target);
      if (c.y < y) { c.v += 0.55; c.y += c.v; if (c.y >= y) { c.y = y; c.v *= -0.25; if (!c.in) { c.in = true; wobble = 1; splash(average(), 9); } } }
      else if (c.v < 0) { c.v += 0.55; c.y += c.v; }
      else c.y += (y - c.y) * 0.08;
      c.spin += 0.004 + wobble * 0.03 + (stirring ? 0.09 : 0);
      if (stirring) c.a += 0.07;
    }
    for (const d of drops) { d.vy += 0.22; d.x += d.vx; d.y += d.vy; d.life -= 0.03; }
    drops = drops.filter(d => d.life > 0);
    if (cream) cream = Math.min(1, cream + 0.02);
    if (stirring) { stirring = Math.max(0, stirring - 0.008); mixed = Math.min(1, mixed + 0.012); wobble = Math.max(wobble, 0.3); }
    if (blending) {
      blending = Math.max(0, blending - 0.008); mixed = Math.min(1, mixed + 0.02); wobble = 1; yaw += 0.02;
      if (!blending) { blended = true; ice = []; }
    }
    if (drink) {
      drink.t = Math.min(1, drink.t + 0.0045);
      const left = 1 - clamp((drink.t - 0.2) / 0.65) * 0.85;
      for (const l of layers) l.now = l.vol * left;
      cream = cream && Math.max(0.001, left * 1.1 - 0.1);
      if (drink.t > 0.2 && drink.t < 0.85) wobble = Math.max(wobble, 0.28);
      if (drink.t >= 1) { const done = drink.done; drink = null; done(); }
    }
  }

  const ellipse = (y, r, from = 0, to = Math.PI * 2, ccw = false) => ctx.ellipse(CX, y, r, r * TILT, 0, from, to, ccw);
  const shade = (color, r) => {
    const g = ctx.createLinearGradient(CX - r, 0, CX + r, 0);
    g.addColorStop(0, rgb(color, -0.28)); g.addColorStop(0.3, rgb(color, 0.1)); g.addColorStop(0.55, rgb(color)); g.addColorStop(1, rgb(color, -0.35));
    return g;
  };

  function paintLayers(t) {
    const all = average();
    let at = 0;
    layers.forEach((l, i) => {
      if (l.now <= 0.001) return;
      const top = at + l.now;
      // Lớp bọt trứng nổi trên mặt nên giữ màu khi khuấy.
      const color = blend(l.color, all, l.foam ? mixed * 0.25 : mixed);
      ctx.fillStyle = shade(color, radius(top));
      ctx.beginPath();
      ellipse(level(top), radius(top), Math.PI, 0, true);
      ctx.lineTo(CX + radius(at), level(at));
      ellipse(level(at), radius(at), 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      at = top;
      const last = i === layers.length - 1;
      const y = level(top) + (last ? Math.sin(t * 9) * wobble * 3 : 0);
      ctx.fillStyle = rgb(color, last ? 0.22 : 0.12, last ? 1 : 0.6);
      ctx.beginPath();
      ctx.ellipse(CX, y, radius(top), radius(top) * TILT, last ? Math.sin(t * 7) * wobble * 0.06 : 0, 0, Math.PI * 2);
      ctx.fill();
      if (last && (l.foam || blended)) {
        ctx.fillStyle = rgb(color, 0.5, 0.85);
        for (let k = 0; k < 40; k++) {
          const a = k * 2.4 + yaw;
          const d = Math.sqrt((k + 0.5) / 40) * radius(top) * 0.9;
          ctx.beginPath(); ctx.arc(CX + Math.cos(a) * d, y + Math.sin(a) * d * TILT, 1.5 + (k % 3), 0, Math.PI * 2); ctx.fill();
        }
      }
    });
    if (blended && at) {
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      for (let k = 0; k < 60; k++) {
        const f = ((k * 0.137) % 1) * at;
        const a = k * 2.4 + yaw;
        ctx.fillRect(CX + Math.cos(a) * radius(f) * 0.92, level(f) + Math.sin(a) * radius(f) * TILT, 3, 3);
      }
    }
  }

  // Đá viên: khối lập phương thật, xoay rồi chiếu xuống mặt phẳng.
  function paintCube(c) {
    const s = 17;
    const orbit = c.a + yaw;
    const x = CX + Math.cos(orbit) * c.d * 68;
    const y = c.y + Math.sin(orbit) * c.d * 68 * TILT;
    const [ca, sa, cb, sb] = [Math.cos(c.spin + yaw), Math.sin(c.spin + yaw), Math.cos(c.tip), Math.sin(c.tip)];
    const points = [];
    for (let i = 0; i < 8; i++) {
      let px = i & 1 ? s : -s, py = i & 2 ? s : -s, pz = i & 4 ? s : -s;
      [px, pz] = [px * ca - pz * sa, px * sa + pz * ca];
      [py, pz] = [py * cb - pz * sb, py * sb + pz * cb];
      points.push([x + px, y + py + pz * TILT, pz]);
    }
    const faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
      .map(f => ({ f, z: f.reduce((n, i) => n + points[i][2], 0) }))
      .sort((a, b) => a.z - b.z);
    faces.forEach((face, k) => {
      ctx.fillStyle = `rgba(225,244,255,${0.16 + k * 0.05})`;
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      face.f.forEach((i, j) => (j ? ctx.lineTo(points[i][0], points[i][1]) : ctx.moveTo(points[i][0], points[i][1])));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  function paintHandle() {
    const sin = Math.sin(yaw);
    const out = Math.cos(yaw);
    const at = (f, extra) => [CX + out * (radius(f) + extra), level(f) + sin * (radius(f) + extra) * TILT];
    ctx.lineCap = 'round';
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(...at(0.78, -2));
      ctx.bezierCurveTo(...at(0.84, 62), ...at(0.2, 58), ...at(0.27, -2));
    };
    ctx.strokeStyle = 'rgba(150,190,220,.75)'; ctx.lineWidth = 17; trace(); ctx.stroke();
    ctx.strokeStyle = 'rgba(245,252,255,.9)'; ctx.lineWidth = 8; trace(); ctx.stroke();
  }

  function paintCream() {
    const base = level(height()) - 2;
    const size = radius(height()) * 0.88 * clamp(cream * 2);
    for (let i = 0; i < 4; i++) {
      const k = clamp(cream * 4 - i);
      if (!k) break;
      const r = size * (1 - i * 0.23) * k;
      const x = CX + Math.cos(yaw * 2 + i * 2) * 6;
      const y = base - i * 17;
      const g = ctx.createRadialGradient(x - r * 0.3, y - 10, 2, x, y, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f3e2c4');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.34 + 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (cream > 0.95) {
      ctx.fillStyle = '#7a4a24';
      for (let k = 0; k < 16; k++) {
        const a = k * 2.4 + yaw;
        ctx.fillRect(CX + Math.cos(a) * (10 + k * 2.6), base - 34 + Math.sin(a) * (6 + k * 0.8) + k, 5, 3);
      }
    }
  }

  function paintPour(t) {
    const surface = level(height());
    const top = 62;
    const sway = Math.sin(t * 11) * 2.5;
    ctx.save();
    if (phin === 'phin') {
      const y = level(1) - 34;
      const metal = shade([196, 202, 212], 56);
      ctx.fillStyle = metal;
      ctx.beginPath(); ctx.ellipse(CX, y + 30, 74, 74 * TILT, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(CX - 46, y - 30, 92, 56);
      ctx.beginPath(); ctx.ellipse(CX, y - 30, 50, 50 * TILT, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shade([160, 168, 182], 20);
      ctx.fillRect(CX - 9, y - 58, 18, 22);
      ctx.fillStyle = rgb(pour.color);
      for (let k = 0; k < 5; k++) {
        const fall = (t * 1.6 + k / 5) % 1;
        const dy = y + 40 + fall * fall * Math.max(10, surface - y - 40);
        ctx.beginPath(); ctx.ellipse(CX + (k % 2 ? 12 : -10), dy, 3.5, 6, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      if (phin === 'machine') {
        ctx.fillStyle = shade([60, 64, 76], 90);
        ctx.fillRect(CX - 90, 0, 180, 44);
        ctx.fillStyle = shade([200, 206, 216], 30);
        ctx.fillRect(CX - 26, 44, 52, 18);
        ctx.fillRect(CX - 8, 62, 16, 10);
      } else {
        // Ca rót nghiêng.
        ctx.translate(CX + 40, 44);
        ctx.rotate(-0.55);
        const g = ctx.createLinearGradient(-30, 0, 32, 0);
        g.addColorStop(0, '#d5d9e6'); g.addColorStop(0.35, '#ffffff'); g.addColorStop(1, '#b9bfd2');
        ctx.fillStyle = g;
        ctx.strokeStyle = '#c3c8da'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(32, -6, 17, -1.4, 1.4); ctx.stroke(); // quai ca
        ctx.beginPath();
        ctx.moveTo(-40, -34); ctx.lineTo(32, -30); ctx.quadraticCurveTo(38, 24, 14, 26); ctx.lineTo(-14, 26); ctx.quadraticCurveTo(-34, 20, -30, -22);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = rgb(pour.color);
        ctx.beginPath(); ctx.ellipse(1, -32, 32, 7, 0.05, 0, Math.PI * 2); ctx.fill();
        ctx.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
      }
      ctx.strokeStyle = rgb(pour.color);
      ctx.lineCap = 'round';
      ctx.lineWidth = pour.thick * clamp(Math.min(pour.t * 7, (1 - pour.t) * 7));
      if (ctx.lineWidth > 0.5) {
        ctx.beginPath();
        ctx.moveTo(CX + 2, phin === 'machine' ? 74 : top - 18);
        ctx.bezierCurveTo(CX + sway, top + 50, CX - sway, surface - 60, CX + sway, surface);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function paint(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    // Bóng đổ và đĩa lót.
    ctx.fillStyle = 'rgba(80,45,20,.18)';
    ctx.beginPath(); ctx.ellipse(CX, BOTTOM + 24, 132, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shade([255, 246, 232], 128);
    ctx.beginPath(); ctx.ellipse(CX, BOTTOM + 12, 126, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8c48f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(CX, BOTTOM + 11, 96, 24, 0, 0, Math.PI * 2); ctx.stroke();

    // Cả ly lắc lư quanh đáy; khi uống thì nhấc lên và nghiêng.
    const lift = drink ? Math.sin(clamp(drink.t) * Math.PI) : 0;
    ctx.translate(CX, BOTTOM - lift * 70);
    ctx.rotate(Math.sin(t * (blending ? 40 : 13)) * wobble * (blending ? 0.05 : 0.028) - lift * 0.34);
    ctx.translate(-CX, -BOTTOM);
    ctx.translate(0, Math.sin(t * 1.6) * 1.6);

    if (Math.sin(yaw) < 0) paintHandle();
    // Thành ly phía sau.
    ctx.fillStyle = 'rgba(220,240,255,.28)';
    ctx.beginPath();
    ellipse(level(1), R1, Math.PI, 0);
    ctx.lineTo(CX + R0, BOTTOM);
    ellipse(BOTTOM, R0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();

    paintLayers(t);
    for (const c of ice) if (c.in || c.y > 0) paintCube(c);

    if (stirring) {
      const a = t * 9;
      const x = CX + Math.cos(a) * 34;
      const y = level(height()) + Math.sin(a) * 34 * TILT;
      ctx.strokeStyle = '#c9ced8'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + 40, level(1) - 66); ctx.lineTo(x, y + 28); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2.5;
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(CX, level(height()), 24 + k * 20, (24 + k * 20) * TILT, 0, a + k, a + k + 2); ctx.stroke(); }
    }
    if (cream) paintCream();
    if (straw) {
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ff6f91'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(CX - 16, BOTTOM - 16); ctx.lineTo(CX + 52, level(1) - 82); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 12; ctx.setLineDash([9, 17]); ctx.stroke(); ctx.setLineDash([]);
    }

    // Thủy tinh phía trước: viền, vệt sáng.
    ctx.strokeStyle = 'rgba(120,165,200,.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(CX - R1, level(1)); ctx.lineTo(CX - R0, BOTTOM);
    ellipse(BOTTOM, R0, Math.PI, 0, true);
    ctx.lineTo(CX + R1, level(1));
    ctx.stroke();
    ctx.beginPath(); ellipse(level(1), R1); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ellipse(level(1) + 3, R1 - 4); ctx.stroke();
    ctx.lineCap = 'round';
    for (const [x, width, alpha] of [[-0.72, 11, 0.45], [-0.5, 4, 0.5], [0.76, 5, 0.3]]) {
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(CX + x * R1, level(0.86)); ctx.lineTo(CX + x * R0, level(0.1)); ctx.stroke();
    }
    if (Math.sin(yaw) >= 0) paintHandle();

    // Hơi nóng.
    if (hot && height() > 0.1 && !pour && !drink) {
      ctx.lineCap = 'round'; ctx.lineWidth = 6;
      for (let k = 0; k < 3; k++) {
        const rise = (t * 0.35 + k / 3) % 1;
        const x = CX - 34 + k * 34;
        const y = level(height()) - 14 - rise * 90 - (cream ? 50 : 0);
        ctx.strokeStyle = `rgba(255,255,255,${0.75 * Math.sin(rise * Math.PI)})`;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 14, y - 14, x - 14, y - 28, x + Math.sin(t + k) * 6, y - 44);
        ctx.stroke();
      }
    }
    ctx.restore();

    if (pour) paintPour(t);
    for (const b of bits) {
      ctx.fillStyle = `rgba(255,255,255,${b.life})`;
      ctx.fillRect(b.x, b.y, b.size, b.size);
      ctx.strokeStyle = `rgba(180,190,200,${b.life})`; ctx.lineWidth = 1; ctx.strokeRect(b.x, b.y, b.size, b.size);
    }
    for (const d of drops) {
      ctx.fillStyle = rgb(d.color, 0.1, d.life);
      ctx.beginPath(); ctx.arc(d.x, d.y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Kéo ngang để xoay ly.
  canvas.addEventListener('pointerdown', e => { drag = e.clientX; wobble = Math.max(wobble, 0.4); try { canvas.setPointerCapture(e.pointerId); } catch { /* máy cũ */ } });
  canvas.addEventListener('pointermove', e => { if (drag == null) return; yaw += (e.clientX - drag) / 60; drag = e.clientX; });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; });
  requestAnimationFrame(loop);

  return {
    add,
    clear,
    get busy() { return Boolean(pour || stirring || blending || drink); },
    get mixing() { return Boolean(stirring || blending || drink); },
    stir() { stirring = 1; },
    blend() { blending = 1; hot = false; },
    drink(done) { straw = true; drink = { t: 0, done }; },
  };
}
