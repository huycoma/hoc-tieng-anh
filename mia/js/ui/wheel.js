// Vòng quay quà. Tệp này giống hệt nhau ở mia/js/ui/ và adult/js/ui/.
const COLORS = ['#ff6b9d', '#ffb02e', '#4dabf7', '#51cf66', '#9775fa', '#ff8c42', '#22c3c3', '#f06595'];
const DURATION = 6000;

const CSS = `
.wheel-layer { position: fixed; inset: 0; z-index: 10000; display: grid; place-items: center; padding: 16px; background: rgba(40, 20, 70, .72); overflow-y: auto; }
.wheel-card { position: relative; width: min(100%, 420px); box-sizing: border-box; border-radius: 28px; padding: 18px 16px 20px; background: linear-gradient(170deg, #fff, #ffeaf5); color: #3b2458; text-align: center; box-shadow: 0 18px 50px rgba(0, 0, 0, .35); }
.wheel-card h2 { margin: 0 40px 12px; font-size: 1.3rem; line-height: 1.3; }
.wheel-x { position: absolute; top: 12px; right: 12px; width: 42px; height: 42px; border: 0; border-radius: 50%; background: #f1e8fb; color: inherit; font-size: 1.2rem; cursor: pointer; }
.wheel-box { position: relative; width: min(100%, 320px); margin: 0 auto; padding-top: 14px; }
.wheel-pin { position: absolute; z-index: 2; top: -4px; left: 50%; margin-left: -18px; border: 18px solid transparent; border-top: 38px solid #e03131; border-bottom: 0; filter: drop-shadow(0 3px 2px rgba(0, 0, 0, .3)); transform-origin: 50% 0; }
.wheel-pin.tick { animation: wheel-tick .12s; }
@keyframes wheel-tick { 50% { transform: rotate(-16deg); } }
.wheel-disc { display: block; width: 100%; height: auto; border-radius: 50%; box-shadow: 0 0 0 8px #ffd43b, 0 10px 26px rgba(0, 0, 0, .28); }
.wheel-go { display: block; width: 100%; min-height: 58px; margin-top: 22px; border: 0; border-radius: 20px; background: linear-gradient(180deg, #ff5c8a, #e0366a); color: #fff; font: inherit; font-size: 1.15rem; font-weight: 800; box-shadow: 0 6px 0 #a8204a; cursor: pointer; }
.wheel-go:disabled { opacity: .55; cursor: default; }
.wheel-list { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin: 16px 0 0; padding: 0; list-style: none; font-size: .8rem; }
.wheel-list li { padding: 6px 10px; border-radius: 14px; background: #fff; box-shadow: 0 2px 0 rgba(0, 0, 0, .07); }
.wheel-win { animation: wheel-pop .6s both; }
.wheel-win .big { font-size: 6.5rem; line-height: 1.15; animation: wheel-bob 1.2s infinite alternate; }
.wheel-win p { margin: 8px 0; }
.wheel-win .name { font-size: 1.35rem; font-weight: 800; }
@keyframes wheel-pop { from { transform: scale(.3); opacity: 0; } 70% { transform: scale(1.08); } }
@keyframes wheel-bob { to { transform: translateY(-12px) rotate(6deg); } }
.wheel-bit { position: fixed; z-index: 10001; top: -50px; font-size: 1.6rem; pointer-events: none; animation: wheel-fall 2.8s ease-in forwards; }
@keyframes wheel-fall { to { transform: translateY(110vh) rotate(540deg); } }
.wheel-open { display: flex; gap: 10px; align-items: center; justify-content: center; width: 100%; min-height: 64px; margin: 4px 0 14px; border: 0; border-radius: 22px; background: linear-gradient(180deg, #ff5c8a, #e0366a); color: #fff; font: inherit; font-size: 1.1rem; font-weight: 800; box-shadow: 0 6px 0 #a8204a; cursor: pointer; }
.wheel-open span { font-size: 2rem; display: inline-block; }
.wheel-open:not(:disabled) span { animation: wheel-spin 3s linear infinite; }
.wheel-open:disabled { filter: grayscale(.8); opacity: .6; cursor: default; }
@keyframes wheel-spin { to { transform: rotate(360deg); } }
`;

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function addStyle() {
  if (document.getElementById('wheel-style')) return;
  const style = el('style', '', CSS);
  style.id = 'wheel-style';
  document.head.append(style);
}

function disc(items) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '-100 -100 200 200');
  svg.setAttribute('class', 'wheel-disc');
  // Ít quà thì lặp lại cho vòng quay đủ 8 ô, nhìn mới vui.
  const count = items.length * Math.max(1, Math.ceil(8 / items.length));
  const step = (Math.PI * 2) / count;
  const at = (angle, r) => `${(Math.sin(angle) * r).toFixed(2)} ${(-Math.cos(angle) * r).toFixed(2)}`;
  for (let k = 0; k < count; k++) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', `M0 0 L${at(k * step, 100)} A100 100 0 0 1 ${at((k + 1) * step, 100)} Z`);
    const color = k === count - 1 && count % COLORS.length === 1 ? COLORS[3] : COLORS[k % COLORS.length];
    path.setAttribute('fill', color);
    path.setAttribute('stroke', '#fff');
    path.setAttribute('stroke-width', '1.2');
    const icon = document.createElementNS(ns, 'text');
    icon.setAttribute('transform', `rotate(${((k + 0.5) * step * 180) / Math.PI}) translate(0 -73)`);
    icon.setAttribute('text-anchor', 'middle');
    icon.setAttribute('dominant-baseline', 'central');
    icon.setAttribute('font-size', count > 12 ? '17' : '25');
    icon.textContent = items[k % items.length].icon;
    svg.append(path, icon);
  }
  const hub = document.createElementNS(ns, 'circle');
  hub.setAttribute('r', '27');
  hub.setAttribute('fill', '#fff');
  hub.setAttribute('stroke', '#ffd43b');
  hub.setAttribute('stroke-width', '5');
  const star = document.createElementNS(ns, 'text');
  star.setAttribute('text-anchor', 'middle');
  star.setAttribute('dominant-baseline', 'central');
  star.setAttribute('font-size', '30');
  star.textContent = '⭐';
  svg.append(hub, star);
  return { svg, count };
}

function tone(audio, freq, length, delay = 0) {
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const t = audio.currentTime + delay;
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length);
}

function party() {
  const bits = ['🎉', '⭐', '🎊', '💖', '✨', '🎁'];
  for (let k = 0; k < 40; k++) {
    const bit = el('i', 'wheel-bit', bits[k % bits.length]);
    bit.style.left = `${Math.random() * 96}%`;
    bit.style.animationDelay = `${Math.random() * 0.9}s`;
    document.body.append(bit);
    setTimeout(() => bit.remove(), 4000);
  }
}

/** Nút to mở vòng quay, đặt ở đầu mỗi hộp quà. */
export function wheelButton(open, onclick) {
  addStyle();
  const button = el('button', 'wheel-open');
  button.type = 'button';
  button.disabled = !open;
  button.append(el('span', '', '🎡'), document.createTextNode(open ? 'QUAY QUÀ MAY MẮN' : 'Đủ sao sẽ được quay'));
  button.onclick = onclick;
  return button;
}

/**
 * items: [{ icon, name }]. commit(index) trừ sao và ghi món quà, trả về false nếu không đổi được.
 * Quà được ghi ngay lúc bấm quay, nên tắt giữa chừng cũng không quay lại để chọn món khác.
 */
export function openWheel({ title, cost, items, sound = true, note, commit, onClose }) {
  if (!items.length || document.querySelector('.wheel-layer')) return;
  addStyle();
  const layer = el('div', 'wheel-layer');
  const card = el('div', 'wheel-card');
  const x = el('button', 'wheel-x', '✕');
  x.type = 'button';
  x.setAttribute('aria-label', 'Đóng');
  const { svg, count } = disc(items);
  const box = el('div', 'wheel-box');
  const pin = el('i', 'wheel-pin');
  box.append(pin, svg);
  const go = el('button', 'wheel-go', `🎯 Bấm để quay (dùng ${cost} ⭐)`);
  go.type = 'button';
  const list = el('ul', 'wheel-list');
  for (const item of items) list.append(el('li', '', `${item.icon} ${item.name}`));
  card.append(x, el('h2', '', title), box, go, list);
  layer.append(card);
  document.body.append(layer);

  let audio = null;
  let spinning = false;
  const close = () => {
    if (spinning) return;
    layer.remove();
    audio?.close().catch(() => {});
    onClose?.();
  };
  x.onclick = close;

  const show = (item) => {
    spinning = false;
    x.hidden = false;
    const win = el('div', 'wheel-win');
    const ok = el('button', 'wheel-go', '💝 Nhận quà');
    ok.type = 'button';
    ok.onclick = close;
    win.append(el('div', 'big', item.icon), el('p', '', 'Chúc mừng! Quà của bạn là'), el('p', 'name', item.name), el('p', '', note), ok);
    card.replaceChildren(x, win);
    party();
    [523, 659, 784, 1047].forEach((f, k) => tone(audio, f, 0.35, k * 0.14));
  };

  go.onclick = () => {
    if (spinning) return;
    const index = Math.floor(Math.random() * items.length);
    if (!commit(index)) return close();
    spinning = true;
    go.disabled = true;
    go.textContent = 'Đang quay...';
    x.hidden = true;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (sound && Audio) { try { audio = new Audio(); audio.resume(); } catch { audio = null; } }

    const copies = count / items.length;
    const slot = index + items.length * Math.floor(Math.random() * copies);
    const size = 360 / count;
    const target = 360 * 7 - (slot + 0.2 + Math.random() * 0.6) * size;
    const start = performance.now();
    let last = 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      svg.style.transform = `rotate(${target}deg)`;
      setTimeout(() => show(items[index]), 800);
    };
    const frame = (now) => {
      if (done) return;
      const p = Math.min(1, (now - start) / DURATION);
      const angle = target * (1 - (1 - p) ** 4);
      svg.style.transform = `rotate(${angle}deg)`;
      const passed = Math.floor(angle / size);
      if (passed !== last) {
        last = passed;
        tone(audio, 880, 0.05);
        pin.classList.remove('tick');
        void pin.offsetWidth;
        pin.classList.add('tick');
      }
      if (p < 1) requestAnimationFrame(frame); else finish();
    };
    requestAnimationFrame(frame);
    setTimeout(finish, DURATION + 500); // phòng khi trình duyệt tạm dừng hoạt hình
  };
}
