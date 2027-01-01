import { LESSONS, lessonSession, reviewSession, quickSession } from './core/course.js';
import { MISSIONS } from './data/missions.js';
import { finishMission } from './core/mission.js';
import { startMission } from './ui/mission.js';
import { TOPICS } from './data/lessons.js';
import { TRIP_TOPICS } from './data/trips.js';
import * as P from './core/progress.js';
import * as views from './ui/screens.js';
import * as fun from './ui/fun.js';
import { openWheel, wheelButton } from './ui/wheel.js';
import { startPlay } from './ui/play.js';
import { startReader } from './ui/reader.js';
import { say, useVoice } from './ui/speech.js';
import * as C from './core/cloud.js';
import { FIREBASE } from './config.js';

const screens = { ...views, game: fun.game, gift: fun.gift };
const root = document.getElementById('app');
const nav = document.getElementById('nav');
const TRIP_IDS = new Set(TRIP_TOPICS.map(t => t.id));
let state = P.load();
// Tốc độ đã lưu từ bản cũ chuyển sang ba mức mới (chậm, vừa, nhanh).
// Bản mới: Chậm 0.75, Vừa 1 (nói tự nhiên), Nhanh 1.25. Chuyển tốc độ đã lưu một lần.
if (state.rateV !== 2) {
  state.rate = { 0.55: 0.75, 0.65: 0.75, 0.8: 1, 0.85: 1, 1: 1, 1.15: 1.25 }[state.rate] || 1;
  state.rateV = 2;
  P.save(state, false);
}
let tab = 'today';
useVoice(state.voice);

function draw(next = tab) {
  tab = next;
  root.onclick = onClick;
  root.innerHTML = screens[tab](state, P.dayNumber());
  nav.hidden = false;
  nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
  root.querySelectorAll('.wheel-slot').forEach(slot => {
    const box = fun.BOXES.find(b => b.cost === Number(slot.dataset.cost));
    slot.replaceWith(wheelButton(fun.starsLeft(state) >= box.cost, () => spin(box)));
  });
  if (tab === 'settings') root.querySelector('.grid')?.insertAdjacentHTML('beforeend', views.familyCard(familyInfo()));
  window.scrollTo(0, 0);
}

// ---- Mã gia đình: điện thoại và máy tính dùng chung tiến độ ----
const stored = key => { try { return localStorage.getItem(key) || ''; } catch { return ''; } };
const ready = Boolean(FIREBASE.projectId && FIREBASE.apiKey);
let syncNote = 'Chưa đồng bộ lần nào.';
let syncing = false;
let syncTimer;

function familyInfo() {
  return { ready, code: C.prettyCode(stored(C.FAMILY_KEY)), note: syncNote };
}

function refreshFamily() {
  const card = root.querySelector('#family');
  if (card) card.outerHTML = views.familyCard(familyInfo());
}

async function syncNow() {
  const code = stored(C.FAMILY_KEY);
  if (!ready || !code || syncing) return;
  syncing = true;
  try {
    const joining = stored(C.LINK_KEY) !== code;
    const result = await C.syncAdult(state, { ...FIREBASE, code }, { joining, canApply: () => !nav.hidden });
    if (result.action === 'later') return;
    if (result.action === 'pull') {
      const data = P.parseBackup(result.data);
      try { localStorage.setItem(`${P.KEY}-before-sync`, JSON.stringify(state)); } catch { /* bỏ qua */ }
      state = { ...data, voice: state.voice };
      P.save(state, false);
      draw();
    } else if (result.action === 'push') P.save(state, false);
    localStorage.setItem(C.LINK_KEY, code);
    syncNote = `Đã đồng bộ lúc ${new Date().toLocaleTimeString('vi-VN')}.`;
  } catch (e) {
    syncNote = `Chưa đồng bộ được: ${e.message}`;
  } finally {
    syncing = false;
    refreshFamily();
  }
}

function joinFamily(code) {
  localStorage.setItem(C.FAMILY_KEY, code);
  localStorage.removeItem(C.LINK_KEY);
  syncNote = 'Đang đồng bộ';
  refreshFamily();
  syncNow();
}

P.onSave(() => { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, 2500); });
document.addEventListener('visibilitychange', syncNow);
window.addEventListener('online', syncNow);

function spin(box) {
  openWheel({
    title: `🎡 ${box.name}`,
    cost: box.cost,
    items: box.gifts.map(([icon, name]) => ({ icon, name })),
    sound: state.sound,
    note: 'Đưa cho Mia xem nhé.',
    commit: index => {
      const ok = fun.redeem(state, box.cost, index);
      if (ok) P.save(state);
      return !!ok;
    },
    onClose: () => draw('gift'),
  });
}

// starter: các câu làm quen, chỉ ghi vào lịch ôn khi chơi xong.
function play(steps, lesson, starter = []) {
  nav.hidden = true;
  startPlay(root, {
    steps,
    state,
    onAnswer: (id, ok) => { P.answer(state, id, ok, P.dayNumber()); P.save(state); },
    onQuit: () => draw(),
    onFinish: ({ right, asked }) => {
      const today = P.dayNumber();
      const firstTime = lesson && !state.done.includes(lesson.id);
      const xp = right * 5 + (lesson ? 10 : 0);
      if (lesson) P.completeLesson(state, lesson, today);
      for (const p of starter) state.cards[p.id] ||= { box: 1, due: today + 1 };
      P.finishSession(state, today, xp);
      P.save(state);
      celebrate({ right, asked, xp, house: firstTime ? lesson.topic.icon : null });
    },
  });
}

function celebrate({ right, asked, xp, house }) {
  const confetti = Array.from({ length: 24 }, (_, i) =>
    `<i style="left:${(i * 37) % 100}%;background:hsl(${(i * 47) % 360} 90% 60%);animation-delay:${(i % 8) * 0.12}s"></i>`).join('');
  root.onclick = onClick;
  root.innerHTML = `
    <div class="confetti" aria-hidden="true">${confetti}</div>
    <section class="card party">
      <div class="trophy">${house || '🏆'}</div>
      <h1>${house ? 'Bạn vừa xây thêm một ngôi nhà!' : 'Xong rồi!'}</h1>
      <p>Đúng ${right}/${asked} câu · +${xp} điểm · Chuỗi ${state.streak} ngày 🔥</p>
      <button class="btn big" data-act="home">Về trang chính</button>
      <button class="btn ghost" data-act="city">Xem phố của tôi</button>
    </section>`;
}

function openReader(id) {
  nav.hidden = true;
  startReader(root, {
    state,
    topic: TOPICS.find(t => t.id === id),
    onScore: (itemId, score) => {
      const bonus = P.recordRead(state, itemId, score, P.dayNumber());
      P.save(state);
      return bonus;
    },
    onExit: () => draw('read'),
  });
}

const actions = {
  startgame: el => {
    nav.hidden = true;
    fun.startGame(root, {
      key: el.dataset.id,
      state,
      day: P.dayNumber(),
      onChange: () => P.save(state),
      onExit: () => draw('game'),
    });
  },
  giftdone: el => {
    const entry = (state.gifts || []).find(g => g.id === el.dataset.id);
    if (entry) { entry.done = true; P.save(state); draw('gift'); }
  },
  lesson: el => {
    const lesson = LESSONS.find(l => l.id === el.dataset.id);
    play(lessonSession(lesson, P.dueIds(state, P.dayNumber())), lesson);
  },
  trip: () => {
    const mine = LESSONS.filter(l => TRIP_IDS.has(l.topic.id));
    const lesson = mine.find(l => !state.done.includes(l.id)) || mine[0];
    play(lessonSession(lesson, P.dueIds(state, P.dayNumber())), lesson);
  },
  review: () => startReview(10),
  quick: () => {
    const { steps, fresh } = quickSession({ due: P.dueIds(state, P.dayNumber()), weak: P.weakestIds(state), done: state.cards });
    play(steps, null, fresh);
  },
  mission: el => {
    nav.hidden = true;
    startMission(root, {
      mission: MISSIONS.find(m => m.id === el.dataset.id),
      state,
      onFinish: result => {
        const today = P.dayNumber();
        const xp = finishMission(state, el.dataset.id, result, today);
        P.finishSession(state, today, xp);
        P.save(state);
        return xp;
      },
      onQuit: () => draw('today'),
    });
  },
  miaday: () => {
    const today = P.dayNumber();
    (state.miaDays ||= {})[today] = !state.miaDays[today];
    P.save(state);
    draw('today');
  },
  goread: () => draw('read'),
  readtopic: el => openReader(el.dataset.id),
  home: () => draw('today'),
  city: () => draw('city'),
  rate: el => { state.rate = Number(el.dataset.rate); P.save(state); draw(); say('Hello! Nice to meet you. How is it going?', state.rate); },
  sound: () => { state.sound = !state.sound; P.save(state); draw(); },
  familymake: () => joinFamily(C.randomCode()),
  familyjoin: () => {
    const code = C.cleanCode(root.querySelector('#familycode').value);
    if (!C.validCode(code)) { root.querySelector('#familynote').textContent = 'Mã chưa đúng. Mã gồm 12 chữ và số.'; return; }
    if (!confirm('Máy này sẽ lấy tiến độ đang lưu theo mã đó. Tiếp tục?')) return;
    joinFamily(code);
  },
  familynow: () => syncNow(),
  familyoff: () => {
    if (!confirm('Tắt dùng chung trên máy này? Tiến độ vẫn còn trên máy.')) return;
    for (const key of [C.FAMILY_KEY, C.LINK_KEY, 'mia-sync']) localStorage.removeItem(key);
    syncNote = 'Chưa đồng bộ lần nào.';
    refreshFamily();
  },
  testvoice: () => say('Hello! Nice to meet you. How is it going?', state.rate),
  export: async () => {
    const box = root.querySelector('#backup');
    box.value = JSON.stringify(state);
    box.select();
    let message = 'Đã hiện mã. Hãy chép và cất ở Ghi chú.';
    try { await navigator.clipboard.writeText(box.value); message = 'Đã chép mã. Dán vào Ghi chú để cất.'; } catch { /* tự chép tay */ }
    root.querySelector('#note').textContent = message;
  },
  import: () => {
    const note = root.querySelector('#note');
    let data;
    try {
      data = P.parseBackup(root.querySelector('#backup').value);
    } catch {
      note.textContent = 'Mã chưa đúng. Hãy dán lại đủ cả đoạn mã.';
      return;
    }
    if (!confirm('Tiến độ trên máy này sẽ được thay bằng tiến độ trong mã. Tiếp tục?')) return;
    state = data;
    useVoice(state.voice);
    P.save(state);
    draw('today');
  },
};

function onClick(e) {
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled) actions[el.dataset.act](el);
}

function startReview(size) {
  const due = P.dueIds(state, P.dayNumber());
  const rest = P.weakestIds(state).filter(id => !due.includes(id));
  const ids = [...due, ...rest];
  if (ids.length) play(reviewSession(ids, size));
}

nav.onclick = e => {
  const button = e.target.closest('button');
  if (button) draw(button.dataset.tab);
};

root.addEventListener('input', e => {
  if (e.target.id === 'name') { state.name = e.target.value.trim(); P.save(state); }
  if (e.target.id === 'reward') { state.reward = e.target.value; P.save(state); }
});

root.addEventListener('change', e => {
  if (e.target.id !== 'voice') return;
  state.voice = e.target.value;
  useVoice(state.voice);
  P.save(state);
  say('Hello! Nice to meet you.', state.rate);
});

draw('today');
syncNow();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
