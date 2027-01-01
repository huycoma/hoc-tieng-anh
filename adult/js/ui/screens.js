// Các màn ngoài bài học: Hôm nay, Lộ trình, Luyện đọc, Phố của tôi, Cài đặt.
import { TOPICS } from '../data/lessons.js';
import { LESSONS, PHRASES } from '../core/course.js';
import { allItems } from '../core/library.js';
import { liveStreak, dueIds, readSummary, starsLeft } from '../core/progress.js';
import { voiceList, voiceName } from './speech.js';
import { MISSIONS } from '../data/missions.js';
import { miaDaysHere, weekScore, weekStart } from '../core/race.js';

export const esc = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export const nextLesson = s => LESSONS.find(l => !s.done.includes(l.id)) || null;

const GOAL = 50;
const BASE_COUNT = 12; // 12 chủ đề nền tảng chia 4 tuần, còn lại là chuyên đề đi nước ngoài

function weekStrip(s, today) {
  const names = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  return Array.from({ length: 7 }, (_, i) => {
    const day = today - 6 + i;
    const weekday = new Date(day * 86400000).getUTCDay();
    const on = s.days[day] > 0;
    return `<li class="${on ? 'on' : ''} ${day === today ? 'now' : ''}">
      <b>${on ? '🔥' : '·'}</b><span>${names[weekday]}</span></li>`;
  }).join('');
}

// Khối lập phương 3D xoay chậm, mỗi mặt là biểu tượng của chủ đề.
const cube = icon => `<div class="scene" aria-hidden="true"><div class="cube">${`<i>${icon}</i>`.repeat(6)}</div></div>`;

function raceCard(s, day) {
  const here = miaDaysHere();
  const { me, mia } = weekScore(s, day, here);
  const last = weekScore(s, weekStart(day) - 1, here);
  const reward = s.reward || 'Đi ăn kem';
  const auto = here.includes(day);
  const marked = auto || Boolean(s.miaDays?.[day]);
  const lead = me === mia ? 'Đang hòa nhau.' : me > mia ? 'Bạn đang dẫn trước!' : 'Mia đang dẫn trước!';
  const before = last.me || last.mia
    ? `Tuần trước ${last.me}–${last.mia}: ${last.me === last.mia ? 'hòa, cả hai cùng được thưởng' : `${last.me > last.mia ? 'bạn' : 'Mia'} được chọn thưởng`}.` : '';
  return `<section class="card race">
    <h3>🏁 Thi với Mia tuần này</h3>
    <div class="score"><div><b>${me}</b><span>Bạn</span></div><i>ngày học</i><div><b>${mia}</b><span>Mia</span></div></div>
    <p class="muted">${lead} ${before}</p>
    <label>🎁 Thưởng: <input id="reward" value="${esc(reward)}" maxlength="60"></label>
    <button class="btn ghost" data-act="miaday" ${auto ? 'disabled' : ''}>${marked ? '✓ Hôm nay Mia đã học' : 'Đánh dấu Mia đã học hôm nay'}</button>
  </section>`;
}

const missionCard = s => `<section class="card">
    <h3>🎬 Tình huống thật · 3 mạng</h3>
    <div class="duo">${MISSIONS.map(m => `<button class="tile mini trip" data-act="mission" data-id="${m.id}">
      <span>${m.icon}</span><b>${m.vi}</b><small>${s.missions?.[m.id]?.wins ? `Đã qua ${s.missions[m.id].wins} lần` : 'Chưa chơi qua'}</small></button>`).join('')}</div>
  </section>`;

export function today(s, day) {
  const lesson = nextLesson(s);
  const due = dueIds(s, day).length;
  const got = s.days[day] || 0;
  const streak = liveStreak(s, day);
  const studied = Object.keys(s.cards).length;
  const hello = got ? 'Hôm nay bạn đã học rồi. Giỏi lắm!' : 'Chỉ cần vài phút là giữ được lửa.';
  return `
  <header class="top">
    <div><h1>Chào ${esc(s.name || 'bạn')} 👋</h1><p>${hello}</p></div>
    <div class="chips"><span class="chip fire">🔥 ${streak}</span><span class="chip">⭐ ${starsLeft(s)}</span><span class="chip">🛡️ ${s.shields}</span></div>
  </header>
  <div class="cols">
    <section class="card hero" style="--c:${lesson ? lesson.topic.color : '#0ca678'}">
      ${cube(lesson ? lesson.topic.icon : '🏆')}
      ${lesson ? `
        <p class="kicker">Bài hôm nay · ${s.done.length + 1}/${LESSONS.length}</p>
        <h2>${lesson.topic.vi}</h2>
        <p>5 câu mới, trò chơi nghe nói và một đoạn hội thoại. Khoảng 7 phút.</p>
        <button class="btn big white" data-act="lesson" data-id="${lesson.id}">▶ Học ngay</button>`
      : `
        <h2>Bạn đã đi hết lộ trình!</h2>
        <p>Giờ mỗi ngày ôn vài câu để không quên.</p>
        <button class="btn big white" data-act="review">▶ Ôn tập</button>`}
    </section>
    <div class="stack">
      <section class="card">
        <h3>Mục tiêu hôm nay</h3>
        <div class="bar"><i style="width:${Math.min(100, got / GOAL * 100)}%"></i></div>
        <p class="muted">${got}/${GOAL} điểm ${got >= GOAL ? '· Đạt rồi 🎉' : ''}</p>
        <ul class="week">${weekStrip(s, day)}</ul>
      </section>
      <button class="tile lazy" data-act="quick">
        <span>⚡</span><b>Học nhanh 3 phút</b><small>Vài câu hay sai, thêm câu mới. Vẫn giữ chuỗi ngày</small>
      </button>
      <button class="tile review" data-act="review" ${studied ? '' : 'disabled'}>
        <span>🔁</span><b>Ôn câu sắp quên</b><small>${studied ? (due ? `${due} câu đang chờ bạn` : 'Chưa đến hạn, ôn thêm vẫn được') : 'Mở sau bài đầu tiên'}</small>
      </button>
      <div class="duo">
        <button class="tile mini read" data-act="goread"><span>🎤</span><b>Luyện đọc</b><small>Chấm điểm giọng</small></button>
        <button class="tile mini trip" data-act="trip"><span>✈️</span><b>Đi nước ngoài</b><small>Du lịch, công tác</small></button>
      </div>
      ${missionCard(s)}
      ${raceCard(s, day)}
    </div>
  </div>`;
}

function topicRows(s, next, topics) {
  return topics.map(t => {
    const buttons = LESSONS.filter(l => l.topic.id === t.id).map(l => {
      const done = s.done.includes(l.id);
      return `<button class="node ${done ? 'done' : ''} ${next?.id === l.id ? 'next' : ''}" data-act="lesson" data-id="${l.id}">
        ${done ? '✓' : l.part}<small>Bài ${l.part}</small></button>`;
    }).join('');
    return `<li style="--c:${t.color}"><span class="badge">${t.icon}</span><b>${t.vi}</b><div>${buttons}</div></li>`;
  }).join('');
}

export function path(s) {
  const next = nextLesson(s);
  const weeks = [0, 1, 2, 3].map(w =>
    `<section class="card"><h3>Tuần ${w + 1}</h3><ul class="topics">${topicRows(s, next, TOPICS.slice(w * 3, w * 3 + 3))}</ul></section>`).join('');
  const trip = `<section class="card special"><h3>✈️ Chuyên đề đi nước ngoài</h3>
    <p class="muted">Học bất cứ lúc nào, ví dụ trước chuyến đi.</p>
    <ul class="topics">${topicRows(s, next, TOPICS.slice(BASE_COUNT))}</ul></section>`;
  return `<header class="top"><div><h1>Lộ trình</h1><p>Mỗi ngày một bài. Bài nào cũng học lại được, và học theo thứ tự nào cũng được.</p></div></header>
  <div class="grid">${weeks}${trip}</div>`;
}

export function read(s) {
  const rows = TOPICS.map(t => {
    const ids = allItems(t.id).map(i => i.id);
    const sum = readSummary(s, ids);
    return `<button class="rtopic" style="--c:${t.color}" data-act="readtopic" data-id="${t.id}">
      <span class="badge">${t.icon}</span>
      <span><b>${t.vi}</b><small>${sum.tried ? `${sum.good}/${ids.length} mục đạt 80+ · trung bình ${sum.avg}` : `${ids.length} mục chưa đọc`}</small>
        <i class="mini-bar"><u style="width:${sum.good / ids.length * 100}%"></u></i></span></button>`;
  }).join('');
  const all = readSummary(s, TOPICS.flatMap(t => allItems(t.id).map(i => i.id)));
  return `<header class="top"><div><h1>Luyện đọc 🎤</h1><p>Nghe mẫu, đọc thử, nhận điểm từng từ. Đọc đến khi chuẩn.</p></div></header>
  <section class="card summary">
    <div><b>${all.tried}</b><span>mục đã đọc</span></div>
    <div><b>${all.good}</b><span>đạt từ 80 điểm</span></div>
    <div><b>${all.avg ?? '–'}</b><span>điểm trung bình</span></div>
  </section>
  <p class="muted note">Máy chấm theo việc nó nghe hiểu bạn nói. Từ nào bị tô đỏ là máy nghe chưa ra, thường vì phát âm hoặc nhấn âm chưa rõ. Dùng tai nghe và đọc ở nơi yên tĩnh sẽ chính xác hơn.</p>
  <div class="grid">${rows}</div>`;
}

export function city(s) {
  const plots = Array.from({ length: 36 }, (_, i) => {
    const l = LESSONS[i];
    if (!l) return '<div class="plot void"></div>';
    if (!s.done.includes(l.id)) return '<div class="plot"></div>';
    const strength = l.phrases.reduce((n, p) => n + (s.cards[p.id]?.box || 0), 0);
    return `<div class="plot built" style="--c:${l.topic.color};--k:${(0.9 + strength * 0.055).toFixed(2)}">
      <i class="roof">${l.topic.icon}</i><i class="south"></i><i class="east"></i></div>`;
  }).join('');
  const strong = Object.values(s.cards).filter(c => c.box >= 4).length;
  return `<header class="top"><div><h1>Phố của tôi</h1><p>Học một bài, xây một nhà. Ôn càng kỹ, nhà càng cao.</p></div></header>
  <section class="card sky"><div class="land" role="img" aria-label="Phố có ${s.done.length} ngôi nhà">${plots}</div></section>
  <div class="stats">
    <div class="card"><b>${s.done.length}/${LESSONS.length}</b><span>ngôi nhà</span></div>
    <div class="card"><b>${Object.keys(s.cards).length}/${PHRASES.length}</b><span>câu đã học</span></div>
    <div class="card"><b>${strong}</b><span>câu nhớ chắc</span></div>
    <div class="card"><b>${s.best}</b><span>chuỗi ngày dài nhất</span></div>
  </div>`;
}

/** Thẻ "mã gia đình" trong Cài đặt: nhập cùng một mã trên các máy thì dùng chung tiến độ. */
export function familyCard({ ready, code, note }) {
  // Chưa gắn kho lưu thì đồng bộ bằng mã QR.
  if (!ready) return `<section class="card" id="family"><h3>🔄 Đồng bộ điện thoại và máy tính</h3>
    <p class="muted">Máy vừa học tạo mã QR, máy kia quét.</p>
    <div class="row"><a class="btn" href="../sync/index.html">Mở đồng bộ QR</a></div></section>`;
  const body = code
      ? `<p>Mã gia đình: <b>${esc(code)}</b></p>
        <p class="muted">Nhập mã này trên máy kia (cả Người lớn và Mia dùng chung mã). Chỉ đưa cho người trong nhà.</p>
        <p class="muted" id="familynote" role="status">${esc(note)}</p>
        <div class="row"><button class="btn" data-act="familynow">Đồng bộ ngay</button><button class="btn ghost" data-act="familyoff">Tắt</button></div>`
      : `<p class="muted">Máy đang có tiến độ thì bấm "Tạo mã". Máy kia thì gõ mã đó vào.</p>
        <div class="row"><button class="btn" data-act="familymake">Tạo mã</button></div>
        <input id="familycode" placeholder="XXXX-XXXX-XXXX" aria-label="Mã gia đình" autocapitalize="characters" autocomplete="off">
        <div class="row"><button class="btn ghost" data-act="familyjoin">Nhập mã</button></div>
        <p class="muted" id="familynote" role="status"></p>`;
  return `<section class="card" id="family"><h3>📱💻 Dùng chung điện thoại và máy tính</h3>${body}</section>`;
}

export function settings(s) {
  const speeds = [[0.75, 'Chậm'], [1, 'Vừa'], [1.25, 'Nhanh']];
  const voices = voiceList();
  const options = voices.map(v => `<option value="${esc(v.id)}" ${v.id === s.voice ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('');
  return `<header class="top"><div><h1>Cài đặt</h1></div></header>
  <div class="grid">
    <section class="card">
      <label for="name">Tên của bạn</label>
      <input id="name" maxlength="20" value="${esc(s.name)}" autocomplete="off">
      <h3>Giọng đọc mẫu</h3>
      <select id="voice" aria-label="Giọng đọc">
        <option value="">Tự chọn giọng tốt nhất${voiceName() ? ` (đang dùng ${esc(voiceName())})` : ''}</option>
        ${options}
      </select>
      <div class="row"><button class="btn ghost" data-act="testvoice">🔊 Nghe thử</button></div>
      <p class="muted">Muốn giọng hay hơn trên iPhone: vào Cài đặt > Trợ năng > Nội dung được đọc > Giọng nói > Tiếng Anh, tải giọng có chữ <b>Nâng cao</b> hoặc <b>Cao cấp</b> (ví dụ Ava hoặc Samantha), rồi mở lại trang này.</p>
      <h3>Tốc độ đọc</h3>
      <div class="row">${speeds.map(([r, t]) => `<button class="btn ${s.rate === r ? '' : 'ghost'}" data-act="rate" data-rate="${r}">${t}</button>`).join('')}</div>
      <h3>Tiếng báo đúng, sai</h3>
      <button class="btn ${s.sound ? '' : 'ghost'}" data-act="sound">${s.sound ? '🔔 Đang bật' : '🔕 Đang tắt'}</button>
    </section>
    <section class="card">
      <h3>Nhắc mình học mỗi ngày</h3>
      <p>Trên iPhone: mở trang này bằng Safari, bấm nút Chia sẻ rồi chọn <b>Thêm vào MH chính</b>. Sau đó vào app Lời nhắc, đặt nhắc lặp lại hằng ngày vào giờ bạn rảnh.</p>
      <h3>Sao lưu tiến độ</h3>
      <p class="muted">Cất một bản dự phòng, hoặc chuyển tay sang máy khác bằng đoạn mã dưới đây.</p>
      <textarea id="backup" rows="4" spellcheck="false" aria-label="Mã sao lưu"></textarea>
      <div class="row">
        <button class="btn" data-act="export">Lấy mã</button>
        <button class="btn ghost" data-act="import">Khôi phục từ mã</button>
      </div>
      <p id="note" class="muted" role="status"></p>
    </section>
  </div>`;
}
