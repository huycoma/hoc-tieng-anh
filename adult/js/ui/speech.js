// Giọng đọc và nhận giọng nói của trình duyệt (miễn phí, không gửi dữ liệu đi đâu do mình quản lý).
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// Bỏ các giọng "vui" của Apple vì nghe rất khó chịu khi học.
// Giọng "Siri" trên iPhone có trong danh sách nhưng trong Safari thường im lặng hoàn toàn, nên bỏ luôn.
const NOVELTY = /Siri|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Eddy|Flo\b|Fred|Good News|Grandma|Grandpa|Hysterical|Jester|Junior|Kathy|Organ|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox/i;

function rank(v) {
  let n = 0;
  if (/premium|enhanced|natural|neural/i.test(v.name)) n += 4;
  if (/Samantha|Ava\b|Allison|Evan|Nicky|Zoe|Aria|Jenny|Guy|Google US English/i.test(v.name)) n += 2;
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

function speakNow(text, rate, plain = voiceBroken) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = chosen?.lang || 'en-US';
  if (chosen && !plain) u.voice = chosen;
  u.rate = rate;
  u.pitch = 1;
  u.volume = 1;
  let started = false;
  u.onstart = () => { started = true; if (toast) toast.hidden = true; };
  u.onend = u.onerror = () => { if (current === u) current = null; };
  current = u;
  synth.resume?.();
  synth.speak(u);
  setTimeout(() => {
    if (started || current !== u) return;
    if (!plain && chosen) {
      // Giọng đã chọn im lặng: bỏ nó và đọc lại bằng giọng mặc định.
      voiceBroken = true;
      synth.cancel();
      setTimeout(() => speakNow(text, rate, true), 90);
    } else {
      // Giọng mặc định cũng im lặng: nhắc người dùng kiểm tra công tắc im lặng.
      showSilentHint();
    }
  }, 1500);
}

export function say(text, rate = 0.85) {
  if (!synth) return;
  clearTimeout(timer);
  if (synth.speaking || synth.pending) {
    synth.cancel();
    // Safari bỏ mất câu nếu speak ngay sau cancel, nên chờ một nhịp ngắn.
    timer = setTimeout(() => speakNow(text, rate), 90);
  } else {
    // Không có gì đang đọc: phát ngay trong lúc chạm, iPhone mới chịu phát tiếng.
    speakNow(text, rate);
  }
}

// iPhone chỉ cho phát giọng đọc sau lần chạm đầu tiên, nên mở khóa ngay khi người dùng chạm.
if (synth) {
  const unlock = e => {
    // Nút bấm tự gọi giọng đọc trong lúc chạm, không cần mở khóa thêm.
    if (e.target?.closest?.('button, a')) return;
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
  clearTimeout(timer);
  synth?.cancel();
}

export const canListen = Boolean(Recognition);

let active = null;
export function stopListening() {
  active?.abort();
  active = null;
}

// Trả về [{ transcript, confidence }]; rỗng nếu không nghe thấy gì.
export function listen(onListening) {
  return new Promise((resolve, reject) => {
    stopListening();
    stopSpeaking();
    let rec;
    try { rec = new Recognition(); } catch (err) { reject(err); return; }
    active = rec;
    rec.lang = 'en-US';
    rec.maxAlternatives = 4;
    let heard = [];
    const timer2 = setTimeout(() => rec.stop(), 10000);
    rec.onstart = () => onListening?.();
    rec.onresult = e => {
      heard = [...e.results[0]].map(r => ({ transcript: r.transcript, confidence: r.confidence }));
    };
    rec.onerror = e => {
      clearTimeout(timer2);
      if (e.error === 'no-speech' || e.error === 'aborted') resolve([]);
      else reject(new Error(e.error));
    };
    rec.onend = () => { clearTimeout(timer2); resolve(heard); };
    try { rec.start(); } catch (err) { clearTimeout(timer2); reject(err); }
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
