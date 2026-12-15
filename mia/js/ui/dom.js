/** Tạo phần tử; chữ luôn gắn bằng text node nên dữ liệu người dùng không chạy được mã. */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

export function toast(message) {
  const t = h('div', { class: 'toast', role: 'status' }, message);
  document.body.append(t);
  setTimeout(() => t.remove(), 3500);
}

let voice;
export const RATE = 0.7; // vừa phải cho bé nghe rõ
export const SLOW_RATE = 0.45;

export function speak(text, rate = RATE) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = rate;
  voice ||= speechSynthesis.getVoices().find((v) => /Samantha|Google US English/.test(v.name));
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}

export const speakButton = (text, label = '🔊 Nghe', rate = RATE) =>
  h('button', { class: 'btn soft', type: 'button', onclick: () => speak(text, rate) }, label);

let audio;
const TUNES = { tap: [520], good: [660, 880, 1320], bad: [240, 180], win: [523, 659, 784, 1047, 1319] };
/** Âm thanh tự tạo bằng WebAudio, không cần tệp. */
export function sfx(name) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  audio ||= new Context();
  audio.resume?.();
  TUNES[name].forEach((freq, i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const at = audio.currentTime + i * 0.09;
    osc.type = name === 'bad' ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + 0.2);
  });
}

const CHEERS = ['Tuyệt vời!', 'Giỏi quá!', 'Siêu đỉnh!', 'Đúng rồi!', 'Xuất sắc!'];
/** Chữ khen to nảy giữa màn hình. */
export function cheer(text = CHEERS[Math.floor(Math.random() * CHEERS.length)]) {
  const el = h('div', { class: 'cheer', 'aria-hidden': 'true' }, text);
  document.body.append(el);
  setTimeout(() => el.remove(), 1100);
}

/** Đếm ngược; tự dừng khi màn hình của anchor không còn. */
export function countdown(anchor, seconds, { onTick, onExpire } = {}) {
  const started = Date.now();
  const elapsed = () => (Date.now() - started) / 1000;
  let timer;
  const stop = () => clearInterval(timer);
  const tick = () => {
    const left = Math.max(0, seconds - elapsed());
    onTick?.(left);
    if (!left) { stop(); onExpire?.(); }
  };
  timer = setInterval(() => (anchor.isConnected ? tick() : stop()), 200);
  onTick?.(seconds);
  return { elapsed, stop };
}

/** Pháo giấy ăn mừng, tự biến mất. */
export function confetti(count = 24) {
  const bits = ['💖', '⭐', '🍫', '✨', '🌸', '🎀'];
  const box = h('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: count }, (_, i) =>
    h('span', { style: `left:${Math.random() * 100}%;animation-delay:${Math.random() * 0.4}s` }, bits[i % bits.length])));
  document.body.append(box);
  setTimeout(() => box.remove(), 2200);
}
