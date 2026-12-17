// Nghe bé đọc bằng micro. Trả về { promise, abort }; promise cho ra [{ transcript, confidence }], rỗng nếu không nghe thấy.
import { stopSpeaking } from './dom.js';

export const recognitionApi = () => window.SpeechRecognition || window.webkitSpeechRecognition;

const session = (type) => {
  try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* máy không hỗ trợ */ }
};

export function listen() {
  let current = null;
  let cancelled = false;
  const promise = (async () => {
    try {
      current = once();
      return await current.promise;
    } catch (err) {
      // Micro đôi khi chưa kịp sẵn sàng ngay sau khi phát tiếng: chờ một nhịp rồi thử lại 1 lần.
      if (cancelled || /not-allowed|service-not-allowed/.test(err?.message || '')) throw err;
      await new Promise((r) => setTimeout(r, 600));
      if (cancelled) return [];
      current = once();
      return current.promise;
    }
  })();
  return { promise, abort() { cancelled = true; current?.abort(); } };
}

function once() {
  let rec;
  const promise = new Promise((resolve, reject) => {
    stopSpeaking();
    // Chế độ 'playback' của iPhone khóa micro, nên chuyển sang vừa phát vừa thu trước khi nghe.
    session('play-and-record');
    const Api = recognitionApi();
    rec = new Api();
    rec.lang = 'en-US';
    rec.maxAlternatives = 5;
    // Lấy cả kết quả tạm: Safari hay dừng trước khi kịp trả kết quả cuối.
    rec.interimResults = true;
    let heard = [];
    let quiet = 0;
    const stop = () => { try { rec.stop(); } catch { /* đã dừng */ } };
    const limit = setTimeout(stop, 10000);
    const clear = () => { clearTimeout(limit); clearTimeout(quiet); };
    rec.onresult = (e) => {
      const results = Array.from(e.results);
      const count = Math.max(...results.map((r) => r.length));
      heard = Array.from({ length: count }, (_, k) => ({
        transcript: results.map((r) => (r[k] || r[0]).transcript).join(' ').trim(),
        confidence: results[0][k]?.confidence || 0,
      })).filter((x) => x.transcript);
      clearTimeout(quiet);
      quiet = setTimeout(stop, 1800);
    };
    rec.onerror = (e) => {
      clear();
      if (heard.length || e.error === 'no-speech' || e.error === 'aborted') resolve(heard);
      else reject(new Error(e.error));
    };
    rec.onend = () => { clear(); resolve(heard); };
    try { rec.start(); } catch (err) { clear(); reject(err); }
  });
  return { promise, abort() { try { rec?.abort(); } catch { /* đã dừng */ } } };
}
