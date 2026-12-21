import { playSlow, prepareSlow, stopSlow } from './slow.js';
import { playClip, prepareClip, stopClip } from './clips.js';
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

const PREFS_KEY = 'mia-prefs';
const SPEEDS = { slow: 0.8, normal: 1, natural: 1.3 };
export function prefs() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(PREFS_KEY)); } catch { /* dùng mặc định */ }
  return { voice: '', speed: 'normal', sound: true, ...saved };
}
export const savePrefs = (patch) => localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs(), ...patch }));
export const englishVoices = () => (window.speechSynthesis?.getVoices() || []).filter((v) => /^en[-_]/i.test(v.lang) && !/Siri/i.test(v.name));

export const RATE = 0.95; // gần tốc độ nói thường, bé vẫn nghe rõ
export const SLOW_RATE = 0.45;

let run = 0;
/** Dừng giọng đọc, kể cả chuỗi đọc chậm đang dở. */
export function stopSpeaking() {
  run++;
  stopSlow();
  stopClip();
  window.speechSynthesis?.cancel();
}

let held = null; // giữ tham chiếu để Safari không thu hồi câu đang đọc làm chuỗi đọc chậm bị đứt
/** normal = true: đọc tốc độ vừa, bất kể Cài đặt đang để mức nào. */
export function speak(text, rate = RATE, { normal = false } = {}) {
  const { speed: pace } = prefs();
  const slowAsked = rate <= SLOW_RATE;
  if (!slowAsked) {
    // Giọng thu sẵn trước (luôn phát được trên iPhone); không có thì dùng giọng máy.
    stopSpeaking();
    const mine = run;
    const mul = normal ? 1 : SPEEDS[pace] || 1;
    playClip(text, { name: 'v', speed: Math.min(1.5, Math.max(0.7, (rate / RATE) * mul)) })
      .then((ok) => { if (!ok && mine === run) speakVoice(text, rate, { normal }); });
    return;
  }
  speakVoice(text, rate, { normal });
}

function speakVoice(text, rate, { normal }) {
  if (!('speechSynthesis' in window)) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* máy không hỗ trợ */ }
  stopSpeaking();
  const mine = run;
  const { voice: wanted, speed } = prefs();
  const voices = englishVoices();
  // Ưu tiên giọng có sẵn trong máy: giọng "Google" qua mạng thường không đổi tốc độ.
  const voice = voices.find((v) => v.name === wanted)
    || voices.find((v) => /Samantha/.test(v.name))
    || voices.find((v) => v.localService && /^en[-_]US/i.test(v.lang))
    || voices.find((v) => v.localService)
    || voices[0];
  const make = (part) => {
    const u = new SpeechSynthesisUtterance(part);
    u.lang = 'en-US';
    u.rate = rate * (normal ? 1 : SPEEDS[speed] || 1);
    if (voice) u.voice = voice;
    return u;
  };
  // Chỉ nút 🐢 Nghe chậm mới đọc từng từ. Cài đặt Chậm chỉ giảm tốc độ nhẹ.
  const slow = rate <= SLOW_RATE;
  if (!slow) { speechSynthesis.speak(make(text)); return; }
  if (!/\s/.test(String(text).trim()) && playSlow(text)) return;
  // iPhone thường bỏ qua chỉnh tốc độ, nên đọc chậm = đọc từng từ có nghỉ; một từ thì đọc 2 lần.
  const words = String(text).trim().split(/\s+/);
  const parts = words.length > 1 ? words : [words[0], words[0]];
  const gap = words.length > 1 ? 450 : 900;
  let k = 0;
  const step = () => {
    if (mine !== run || k >= parts.length) return;
    const u = make(parts[k++]);
    held = u;
    u.onend = () => setTimeout(step, gap);
    speechSynthesis.speak(u);
  };
  step();
}

export const speakButton = (text, label = '🔊 Nghe vừa', rate = RATE) =>
  (rate <= SLOW_RATE ? (!/\s/.test(String(text).trim()) && prepareSlow(text)) : prepareClip(text), h('button', { class: 'btn soft', type: 'button', onclick: () => speak(text, rate, { normal: rate === RATE }) }, label));

/** Cặp nút nghe vừa và nghe chậm cho một từ hoặc một câu. */
export const speakPair = (text) =>
  h('div', { class: 'row listen-pair' }, speakButton(text), speakButton(text, '🐢 Nghe chậm', SLOW_RATE));

let audio;
const TUNES = { tap: [520], good: [660, 880, 1320], bad: [240, 180], win: [523, 659, 784, 1047, 1319] };
/** Âm thanh tự tạo bằng WebAudio, không cần tệp. */
export function sfx(name) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context || !prefs().sound) return;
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
