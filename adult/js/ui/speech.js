import { playClip, stopClip } from './clips.js';
// Giọng đọc và nhận giọng nói của trình duyệt (miễn phí, không gửi dữ liệu đi đâu do mình quản lý).
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// Bỏ các giọng "vui" của Apple vì nghe rất khó chịu khi học.
// Giọng "Siri" trên iPhone có trong danh sách nhưng trong Safari thường im lặng hoàn toàn, nên bỏ luôn.
const NOVELTY = /Siri|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Eddy|Flo\b|Fred|Good News|Grandma|Grandpa|Hysterical|Jester|Junior|Kathy|Organ|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox/i;

function rank(v) {
  let n = 0;
  if (/premium|enhanced|natural|neural/i.test(v.name)) n += 4;
  if (/Samantha|Ava\b|Allison|Evan|Nicky|Zoe|Aria|Jenny|Guy/i.test(v.name)) n += 2;
  // Giọng qua mạng (Google) thường không đổi tốc độ đọc, nên xếp sau giọng có sẵn trong máy.
  if (v.localService) n += 3;
  if (/^en[-_]US/i.test(v.lang)) n += 1;
  return n;
}

const english = () => (synth?.getVoices() || [])
  .filter(v => /^en[-_]/i.test(v.lang) && !NOVELTY.test(v.name))
  .sort((a, b) => rank(b) - rank(a));

let wanted = '';
let chosen = null;
function pick() {
  const list = english();
  chosen = list.find(v => v.voiceURI === wanted || v.name === wanted) || list[0] || null;
}
if (synth) {
  pick();
  synth.addEventListener?.('voiceschanged', pick);
}

export const voiceList = () => english().map(v => ({ id: v.voiceURI || v.name, name: v.name, lang: v.lang }));
export const voiceName = () => chosen?.name || '';
export function useVoice(id) { wanted = id || ''; pick(); }

// Giữ tham chiếu để trình duyệt không thu hồi giữa chừng làm câu bị cụt.
let current = null;
let timer = 0;
let toast = null;
let toastTimer = 0;
function showSilentHint() {
  if (!toast) {
    toast = document.createElement('div');
    toast.setAttribute('role', 'status');
    toast.style.cssText = 'position:fixed;left:12px;right:12px;bottom:16px;z-index:99;padding:12px 14px;border-radius:14px;background:#2b2250;color:#fff;font:600 15px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.3)';
    toast.textContent = 'Chưa nghe thấy tiếng? Hãy gạt công tắc im lặng bên cạnh iPhone (không thấy màu cam), tăng âm lượng, rồi bấm 🔊 lần nữa.';
    document.body.appendChild(toast);
  }
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 7000);
}

// Nếu giọng đã chọn không phát được tiếng nào thì chuyển sang giọng mặc định của máy.
let voiceBroken = false;

function speakNow(text, rate, plain = voiceBroken, done = null) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = chosen?.lang || 'en-US';
  if (chosen && !plain) u.voice = chosen;
  u.rate = rate;
  u.pitch = 1;
  u.volume = 1;
  let started = false;
  u.onstart = () => { started = true; if (toast) toast.hidden = true; };
  u.onend = () => { if (current !== u) return; current = null; done?.(); };
  u.onerror = () => { if (current === u) current = null; };
  current = u;
  synth.resume?.();
  synth.speak(u);
  setTimeout(() => {
    if (started || current !== u) return;
    if (!plain && chosen) {
      // Giọng đã chọn im lặng: bỏ nó và đọc lại bằng giọng mặc định.
      voiceBroken = true;
      synth.cancel();
      current = null;
      timer = setTimeout(() => speakNow(text, rate, true, done), 90);
    } else {
      // Giọng mặc định cũng im lặng: nhắc người dùng kiểm tra công tắc im lặng.
      showSilentHint();
    }
  }, 1500);
}

// iPhone mặc định tắt tiếng web khi công tắc im lặng bật. Chuyển sang chế độ "phát nhạc"
// (như app nghe nhạc) và giữ một đoạn âm thanh im lặng chạy để tiếng đọc vẫn nghe được.
let keeper = null;
function silentWav() {
  const n = 800; // 0,1 giây, 8000 Hz, 8 bit
  const b = new Uint8Array(44 + n).fill(128);
  const w = (o, s) => [...s].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
  const d = (o, v) => { b[o] = v & 255; b[o + 1] = (v >> 8) & 255; b[o + 2] = (v >> 16) & 255; b[o + 3] = (v >> 24) & 255; };
  w(0, 'RIFF'); d(4, 36 + n); w(8, 'WAVE'); w(12, 'fmt '); d(16, 16);
  b[20] = 1; b[22] = 1; d(24, 8000); d(28, 8000); b[32] = 1; b[34] = 8;
  w(36, 'data'); d(40, n);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
function playbackMode() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* bỏ qua */ }
  try {
    if (!keeper) {
      keeper = new window.Audio(silentWav());
      keeper.loop = true;
      keeper.setAttribute('playsinline', '');
    }
    keeper.play?.().catch(() => {});
  } catch { /* bỏ qua */ }
}
playbackMode();

function begin(text, rate) {
  if (rate > 0.6) { speakNow(text, rate); return; }
  // iPhone thường bỏ qua chỉnh tốc độ, nên đọc chậm = đọc từng từ có nghỉ; một từ thì đọc 2 lần.
  const words = String(text).trim().split(/\s+/);
  const parts = words.length > 1 ? words : [words[0], words[0]];
  const gap = words.length > 1 ? 450 : 900;
  let k = 0;
  const step = () => {
    if (k >= parts.length) return;
    speakNow(parts[k++], rate, voiceBroken, () => { timer = setTimeout(step, gap); });
  };
  step();
}

let turn = 0;
/** Đọc to: ưu tiên giọng thu sẵn (luôn phát được), không có thì dùng giọng máy. */
export function say(text, rate = 1) {
  const mine = ++turn;
  const slow = rate <= 0.6;
  clearTimeout(timer);
  synth?.cancel();
  playClip(text, { name: slow ? 's' : 'v', speed: slow ? 1 : 1 + (rate - 1) * 0.6 })
    .then(ok => { if (!ok && mine === turn) sayVoice(text, rate); });
}

function sayVoice(text, rate) {
  if (!synth) return;
  playbackMode();
  clearTimeout(timer);
  current = null;
  if (synth.speaking || synth.pending) {
    synth.cancel();
    // Safari bỏ mất câu nếu speak ngay sau cancel, nên chờ một nhịp ngắn.
    timer = setTimeout(() => begin(text, rate), 90);
  } else {
    // Không có gì đang đọc: phát ngay trong lúc chạm, iPhone mới chịu phát tiếng.
    begin(text, rate);
  }
}

// iPhone chỉ cho phát giọng đọc sau lần chạm đầu tiên, nên mở khóa ngay khi người dùng chạm.
if (synth) {
  const unlock = e => {
    // Nút bấm tự gọi giọng đọc trong lúc chạm, không cần mở khóa thêm.
    if (e.target?.closest?.('button, a')) return;
    playbackMode();
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    synth.speak(u);
    window.removeEventListener('touchend', unlock, true);
    window.removeEventListener('click', unlock, true);
  };
  window.addEventListener('touchend', unlock, true);
  window.addEventListener('click', unlock, true);
}

export function stopSpeaking() {
  turn++;
  stopClip();
  clearTimeout(timer);
  current = null;
  synth?.cancel();
}

export const canListen = Boolean(Recognition);

// Nghe đúng là dừng ngay; máy im hoặc treo (iPhone hay bị) thì tự kết thúc, không để người học phải chờ.
const NO_SPEECH_MS = 5000; // micro mở rồi mà không nghe gì
const QUIET_MS = 1200; // ngừng nói
const MAX_MS = 10000;
const START_MS = 10000; // chờ máy mở micro (lần đầu còn phải bấm cho phép)
const END_MS = 700; // đã bảo dừng mà máy không trả lời

let active = null; // lượt đang nghe: hàm kết thúc ngay
let attempt = 0;
export function stopListening() {
  attempt++;
  active?.();
  active = null;
}
/** Người học bấm "đọc xong": chấm luôn phần đã nghe được. */
export const finishListening = () => active?.();

// Trả về [{ transcript, confidence }]; rỗng nếu không nghe thấy gì. enough(heard) đúng thì chấm luôn.
export async function listen(onListening, enough) {
  const mine = ++attempt;
  try {
    return await listenOnce(onListening, enough);
  } catch (err) {
    // Micro đôi khi chưa kịp sẵn sàng ngay sau khi phát tiếng: chờ một nhịp rồi thử lại 1 lần.
    if (mine !== attempt || /not-allowed|service-not-allowed/.test(err?.message || '')) throw err;
    await new Promise(r => setTimeout(r, 300));
    if (mine !== attempt) return [];
    return listenOnce(onListening, enough);
  }
}

function listenOnce(onListening, enough) {
  return new Promise((resolve, reject) => {
    active?.();
    stopSpeaking();
    keeper?.pause(); // nhường micro; lần đọc kế tiếp sẽ tự bật lại
    // Chế độ 'playback' của iPhone khóa micro, nên chuyển sang vừa phát vừa thu trước khi nghe.
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch { /* bỏ qua */ }
    let rec;
    try { rec = new Recognition(); } catch (err) { reject(err); return; }
    rec.lang = 'en-US';
    rec.maxAlternatives = 4;
    // Lấy cả kết quả tạm: Safari hay dừng trước khi kịp trả kết quả cuối.
    rec.interimResults = true;
    let heard = [];
    let over = false;
    let limit = 0;
    let quiet = 0;
    let force = 0;
    let most = 0;
    const done = error => {
      if (over) return;
      over = true;
      [limit, quiet, force, most].forEach(clearTimeout);
      try { rec.abort(); } catch { /* đã dừng */ }
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* bỏ qua */ }
      if (error && !heard.length) reject(new Error(error));
      else resolve(heard);
    };
    const end = () => done();
    const stop = () => {
      try { rec.stop(); } catch { /* đã dừng */ }
      clearTimeout(force);
      force = setTimeout(end, END_MS);
    };
    active = end;
    rec.onstart = () => {
      if (over) return;
      clearTimeout(limit);
      limit = setTimeout(stop, NO_SPEECH_MS);
      most = setTimeout(stop, MAX_MS);
      onListening?.();
    };
    rec.onresult = e => {
      if (over) return;
      const results = [...e.results];
      const count = Math.max(...results.map(r => r.length));
      heard = Array.from({ length: count }, (_, k) => ({
        transcript: results.map(r => (r[k] || r[0]).transcript).join(' ').trim(),
        confidence: results[0][k]?.confidence || 0,
      })).filter(h => h.transcript);
      if (heard.length && enough?.(heard)) return done();
      clearTimeout(limit);
      clearTimeout(quiet);
      quiet = setTimeout(stop, QUIET_MS);
    };
    rec.onerror = e => done(e.error === 'no-speech' || e.error === 'aborted' ? undefined : e.error);
    rec.onend = end;
    limit = setTimeout(stop, START_MS);
    try { rec.start(); } catch (err) { done(err.message || 'start'); }
  });
}
const standalone = () => window.navigator.standalone === true
  || window.matchMedia?.('(display-mode: standalone)').matches;

export function micMessage(err) {
  const code = err?.message || 'unknown';
  const tag = ` (mã lỗi: ${code})`;
  // iPhone thường chặn nhận giọng nói khi mở từ biểu tượng ngoài màn hình chính.
  const app = standalone()
    ? ' Bạn đang mở dạng ứng dụng ngoài màn hình chính, iPhone hay chặn micro ở chế độ này. Hãy mở trang bằng Safari rồi thử lại.'
    : '';
  if (code === 'not-allowed' || code === 'service-not-allowed') {
    return `Chưa dùng được micro. Hãy bấm Cho phép khi iPhone hỏi, và bật Đọc chính tả trong Cài đặt > Cài đặt chung > Bàn phím.${app}${tag}`;
  }
  if (code === 'network') return `Cần có mạng để máy nghe giọng nói. Hãy kiểm tra Wi-Fi rồi thử lại.${tag}`;
  return `Máy này chưa nghe được giọng nói. Bạn thử lại hoặc mở bằng Safari trên iPhone, Chrome trên laptop.${app}${tag}`;
}

let ctx = null;
export function beep(ok) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  ctx ||= new Audio();
  ctx.resume?.();
  (ok ? [660, 990] : [300, 220]).forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const at = ctx.currentTime + 0.05 + i * 0.12;
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.09, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.22);
  });
}
