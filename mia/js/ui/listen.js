// Nghe bé đọc bằng micro. Trả về { promise, abort, finish }; promise cho ra [{ transcript, confidence }], rỗng nếu không nghe thấy.
// Không bao giờ để bé phải chờ: nghe đúng là dừng ngay, máy im hoặc treo thì tự kết thúc.
import { stopSpeaking } from './dom.js';

export const recognitionApi = () => window.SpeechRecognition || window.webkitSpeechRecognition;

const NO_SPEECH_MS = 4500; // micro mở rồi mà không nghe gì
const QUIET_MS = 900; // bé ngừng nói
const MAX_MS = 8000;
const START_MS = 10000; // chờ máy mở micro (lần đầu còn phải bấm cho phép)
const END_MS = 700; // đã bảo dừng mà máy không trả lời (iPhone hay bị)

const session = (type) => {
  try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* máy không hỗ trợ */ }
};

/** enough(heard) trả về true thì chấm luôn, không đợi bé im. */
export function listen({ enough } = {}) {
  let current = null;
  let cancelled = false;
  const promise = (async () => {
    try {
      current = once(enough);
      return await current.promise;
    } catch (err) {
      // Micro đôi khi chưa kịp sẵn sàng ngay sau khi phát tiếng: chờ một nhịp rồi thử lại 1 lần.
      if (cancelled || /not-allowed|service-not-allowed/.test(err?.message || '')) throw err;
      await new Promise((r) => setTimeout(r, 300));
      if (cancelled) return [];
      current = once(enough);
      return current.promise;
    }
  })();
  return {
    promise,
    abort() { cancelled = true; current?.abort(); },
    finish() { cancelled = true; current?.finish(); },
  };
}

function once(enough) {
  let rec;
  let end = () => {};
  let heard = [];
  const promise = new Promise((resolve, reject) => {
    let over = false;
    let limit = 0;
    let quiet = 0;
    let force = 0;
    const done = (error) => {
      if (over) return;
      over = true;
      clearTimeout(limit); clearTimeout(quiet); clearTimeout(force);
      try { rec.abort(); } catch { /* đã dừng */ }
      session('playback'); // trả loa về để giọng đọc mẫu không bị im
      if (error && !heard.length) reject(new Error(error));
      else resolve(heard);
    };
    end = () => done();
    const stop = () => {
      try { rec.stop(); } catch { /* đã dừng */ }
      clearTimeout(force);
      force = setTimeout(done, END_MS);
    };
    const wait = (ms) => { clearTimeout(limit); limit = setTimeout(stop, ms); };
    stopSpeaking();
    // Chế độ 'playback' của iPhone khóa micro, nên chuyển sang vừa phát vừa thu trước khi nghe.
    session('play-and-record');
    const Api = recognitionApi();
    rec = new Api();
    rec.lang = 'en-US';
    rec.maxAlternatives = 5;
    // Lấy cả kết quả tạm: Safari hay dừng trước khi kịp trả kết quả cuối.
    rec.interimResults = true;
    let most = 0;
    rec.onstart = () => {
      wait(NO_SPEECH_MS);
      most = setTimeout(stop, MAX_MS);
    };
    rec.onresult = (e) => {
      const results = Array.from(e.results);
      const count = Math.max(...results.map((r) => r.length));
      heard = Array.from({ length: count }, (_, k) => ({
        transcript: results.map((r) => (r[k] || r[0]).transcript).join(' ').trim(),
        confidence: results[0][k]?.confidence || 0,
      })).filter((x) => x.transcript);
      if (heard.length && enough?.(heard)) { clearTimeout(most); done(); return; }
      clearTimeout(limit);
      clearTimeout(quiet);
      quiet = setTimeout(stop, QUIET_MS);
    };
    rec.onerror = (e) => {
      clearTimeout(most);
      done(e.error === 'no-speech' || e.error === 'aborted' ? undefined : e.error);
    };
    rec.onend = () => { clearTimeout(most); done(); };
    wait(START_MS);
    try { rec.start(); } catch (err) { done(err.message || 'start'); }
  });
  return { promise, abort() { end(); }, finish() { end(); } };
}
