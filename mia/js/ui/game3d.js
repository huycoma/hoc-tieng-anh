// Bộ máy chạy 3D dùng chung: bé chạm làn có đáp án trước khi hết giờ.
import { h, speak, confetti, cheer, sfx } from './dom.js';
import { FAST_SECONDS } from '../core/worlds.js';
import * as S from '../core/state.js';

export const CANDY_LOOK = { sky: ['#8fd3ff', '#ffd6ef'], ground: '#b9efc4', road: '#ffc1e0', deco: ['🍭', '🍬'], ride: '🛹', back: '🌈' };

export function playRoad(ctx, { title, look, gates, lives: maxLives, seconds, onFinish, onExit }) {
  let index = 0;
  let lives = maxLives;
  let lane = 1;
  let x = 1; // vị trí vẽ, trượt dần tới làn đã chọn
  let z = 1; // khoảng cách tới cổng: 1 ở chân trời, 0 là chạm
  let elapsed = 0;
  let chosen = false;
  let pause = 0;
  let time = 0;
  let fast = 0;
  let last;
  let frame;

  const canvas = h('canvas', { class: 'road', role: 'img', 'aria-label': 'Đường chạy 3D' });
  const hearts = h('span', { class: 'pill' });
  const clock = h('span', { class: 'clock' });
  const prompt = h('p', { class: 'meaning' });
  const sub = h('p', { class: 'muted' });
  const listen = h('button', { class: 'btn soft', type: 'button', onclick: () => speak(gates[index].say) }, '🔊 Nghe lại');
  const status = h('p', { class: 'feedback', 'aria-live': 'polite' });
  const buttons = [0, 1, 2].map((k) => h('button', { class: 'btn lane', type: 'button', onclick: () => choose(k) }));

  const drawHearts = () => { hearts.textContent = `${'💖'.repeat(lives)}${'🤍'.repeat(maxLives - lives)} ${index + 1}/${gates.length}`; };

  const showGate = () => {
    const gate = gates[index];
    z = 1;
    elapsed = 0;
    chosen = false;
    status.textContent = '';
    clock.textContent = `⏱ ${seconds} giây`;
    drawHearts();
    prompt.textContent = gate.title;
    sub.textContent = gate.sub;
    listen.hidden = !gate.say;
    gate.lanes.forEach((text, k) => { buttons[k].textContent = text; buttons[k].classList.remove('right', 'wrong', 'chosen'); });
    if (gate.say) speak(gate.say);
  };

  /** Chạm một làn là chốt đáp án, Mia lao tới cổng. */
  const choose = (k) => {
    if (pause || chosen) return;
    lane = k;
    chosen = true;
    buttons[k].classList.add('chosen');
    sfx('tap');
  };

  const hit = (timedOut) => {
    const gate = gates[index];
    const ok = !timedOut && lane === gate.answer;
    ctx.store.update((s) => {
      S.recordAnswer(s, gate.word.id, ok);
      if (ok && elapsed <= FAST_SECONDS) ctx.pendingFast = (ctx.pendingFast || 0) + 1;
    });
    buttons[gate.answer].classList.add('right');
    if (ok) {
      const quick = elapsed <= FAST_SECONDS;
      if (quick) fast++;
      sfx('good');
      cheer(quick ? '⚡ Nhanh quá!' : undefined);
      confetti(12);
      status.textContent = quick ? '+1 sao nhanh ⚡' : 'Đúng rồi!';
    } else {
      lives--;
      sfx('bad');
      if (!timedOut) buttons[lane].classList.add('wrong');
      status.textContent = `${timedOut ? 'Hết giờ. ' : ''}Đáp án: ${gate.lanes[gate.answer]} (${gate.word.en}: ${gate.word.vi})`;
      speak(gate.word.en);
    }
    drawHearts();
    pause = 1.6;
  };

  const onKey = (e) => {
    if (chosen || pause) return;
    if (e.key === 'ArrowLeft') lane = Math.max(0, lane - 1);
    if (e.key === 'ArrowRight') lane = Math.min(2, lane + 1);
    if (e.key === 'ArrowUp' || e.key === 'Enter') { e.preventDefault(); choose(lane); }
  };
  const stop = () => { cancelAnimationFrame(frame); window.removeEventListener('keydown', onKey); };

  canvas.addEventListener('pointerdown', (e) => {
    const box = canvas.getBoundingClientRect();
    choose(Math.min(2, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * 3))));
  });

  const loop = (now) => {
    if (!canvas.isConnected) return stop();
    const real = Math.min(1, (now - (last ?? now)) / 1000); // đồng hồ chạy đúng giờ thật dù máy chậm
    const dt = Math.min(0.05, real); // chuyển động thì giữ mượt
    last = now;
    time += dt * (chosen && !pause ? 3 : 1);
    x += (lane - x) * Math.min(1, dt * 10);
    if (pause) {
      pause = Math.max(0, pause - dt);
      if (!pause) {
        index++;
        if (index >= gates.length || lives <= 0) { stop(); return onFinish(lives > 0, fast); }
        showGate();
      }
    } else if (chosen) {
      z -= dt * 1.8;
      if (z <= 0) { z = 0; hit(false); }
    } else {
      elapsed += real;
      z = 1 - (elapsed / seconds) * 0.9; // cổng tiến gần dần theo đồng hồ
      if (elapsed >= seconds) hit(true);
    }
    clock.textContent = `⏱ ${Math.max(0, Math.ceil(seconds - elapsed))} giây`;
    clock.classList.toggle('hurry', !chosen && seconds - elapsed <= 5);
    draw(canvas, { x, z, time, words: gates[index].lanes, showSigns: !pause, look });
    frame = requestAnimationFrame(loop);
  };

  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => { stop(); onExit(); } }, '✕ Thoát'), h('strong', {}, title), hearts),
    h('section', { class: 'card center race' }, clock, prompt, sub, listen, canvas, h('div', { class: 'lanes' }, buttons), status));
  window.addEventListener('keydown', onKey);
  showGate();
  draw(canvas, { x, z, time, words: gates[0].lanes, showSigns: true, look });
  frame = requestAnimationFrame(loop);
}

// ---- Vẽ phối cảnh ----
const FAR = 0.18; // tỉ lệ kích thước ở chân trời

function draw(canvas, { x, z, time, words, showSigns, look }) {
  const width = canvas.clientWidth || 340;
  const height = canvas.clientHeight || 340;
  const ratio = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  const g = canvas.getContext('2d');
  g.setTransform(ratio, 0, 0, ratio, 0, 0);

  const horizon = height * 0.3;
  const near = height * 0.82;
  const laneWidth = width * 0.31;
  const scale = (d) => FAR / (FAR + d * (1 - FAR)); // d: 0 gần, 1 xa
  const project = (lanePos, d) => {
    const s = scale(d);
    return { s, x: width / 2 + (lanePos - 1) * laneWidth * s, y: horizon + (near - horizon) * ((s - FAR) / (1 - FAR)) };
  };
  const quad = (points, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    points.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.closePath();
    g.fill();
  };
  const circle = (cx, cy, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); };
  const emoji = (text, px, py, size) => {
    g.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#000';
    g.fillText(text, px, py);
  };

  const sky = g.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, look.sky[0]);
  sky.addColorStop(1, look.sky[1]);
  g.fillStyle = sky;
  g.fillRect(0, 0, width, horizon);
  emoji(look.back, width / 2, horizon - 6, horizon * 0.7);
  for (let i = 0; i < 5; i++) {
    const px = ((i * 97 + time * 9) % (width + 40)) - 20;
    circle(px, 14 + ((i * 37) % (horizon * 0.5)), 2 + (i % 3), '#ffffffcc');
  }

  g.fillStyle = look.ground;
  g.fillRect(0, horizon, width, height - horizon);
  const edge = (side, d) => project(1 + side * 1.55, d);
  const bottom = -0.12;
  quad([[edge(-1, 1).x, horizon], [edge(1, 1).x, horizon], [edge(1, bottom).x, edge(1, bottom).y], [edge(-1, bottom).x, edge(-1, bottom).y]], look.road);
  for (let i = 0; i < 12; i++) {
    const d = 1 - (((i / 12) + time * 0.22) % 1);
    for (const between of [0.5, 1.5]) {
      const a = project(between, d);
      const b = project(between, Math.max(bottom, d - 0.04));
      quad([[a.x - 3 * a.s, a.y], [a.x + 3 * a.s, a.y], [b.x + 3 * b.s, b.y], [b.x - 3 * b.s, b.y]], '#ffffffdd');
    }
  }
  for (let i = 5; i >= 0; i--) {
    const d = 1 - (((i / 6) + time * 0.22) % 1);
    for (const side of [-1, 1]) {
      const p = project(1 + side * 2.05, d);
      emoji(look.deco[(i + (side > 0 ? 1 : 0)) % look.deco.length], p.x, p.y, Math.max(8, 74 * p.s));
    }
  }

  if (showSigns) {
    words.forEach((word, k) => {
      const p = project(k, Math.max(0, z));
      const w = laneWidth * 0.94 * p.s;
      const hgt = 54 * p.s;
      const top = p.y - hgt - 46 * p.s;
      g.fillStyle = '#ffffffcc';
      g.fillRect(p.x - w / 2 + 4 * p.s, top, 5 * p.s, p.y - top);
      g.fillRect(p.x + w / 2 - 9 * p.s, top, 5 * p.s, p.y - top);
      g.fillStyle = ['#ff4fa3', '#8b5cf6', '#1596cf'][k];
      g.beginPath();
      if (g.roundRect) g.roundRect(p.x - w / 2, top, w, hgt, 14 * p.s);
      else g.rect(p.x - w / 2, top, w, hgt);
      g.fill();
      g.lineWidth = 3 * p.s;
      g.strokeStyle = '#fff';
      g.stroke();
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `800 ${Math.max(7, 22 * p.s)}px ui-rounded, "Segoe UI", sans-serif`;
      g.fillText(word, p.x, top + hgt / 2, w * 0.9);
    });
  }

  // Bé Mia và phương tiện của thế giới này
  const me = project(x, 0);
  const bounce = Math.sin(time * 9) * 3;
  const cx = me.x;
  const base = near + 26 + bounce;
  g.fillStyle = '#0002';
  g.beginPath();
  g.ellipse(cx, near + 50, 38, 8, 0, 0, Math.PI * 2);
  g.fill();
  emoji(look.ride, cx, base + 30, 52);
  quad([[cx - 11, base - 40], [cx + 11, base - 40], [cx + 25, base - 4], [cx - 25, base - 4]], '#ff4fa3');
  circle(cx - 21, base - 50, 9, '#6b3a22');
  circle(cx + 21, base - 50, 9, '#6b3a22');
  circle(cx, base - 54, 18, '#6b3a22');
  quad([[cx, base - 70], [cx - 14, base - 79], [cx - 14, base - 62]], '#ffd23f');
  quad([[cx, base - 70], [cx + 14, base - 79], [cx + 14, base - 62]], '#ffd23f');
  circle(cx, base - 70, 4, '#f08c00');
}
