// Các màn hình của bé: bản đồ, học từ, thử thách, ôn tập, Cambridge, quà.
import { KID } from '../core/profiles.js';
import { h, speak, speakButton, toast, confetti, sfx, SLOW_RATE } from './dom.js';
import { sayAndSpell, GAMES } from './play.js';
import { runQuiz } from './runner.js';
import { stages } from '../core/levels.js';
import { makeChallenge, makeReview, uniqueEmojiIds, PASS_SCORE } from '../core/quiz.js';
import * as S from '../core/state.js';
import { shuffle } from '../core/util.js';
import { levelProgress, currentLevel, learnedCount, PARTS } from '../core/progress.js';
import { CAMBRIDGE_SETS, GRAMMAR, grammarQuestions } from '../data/cambridge.js';

const result = (ctx, { score, total, ok, message, actions }) => {
  if (ok) { sfx('win'); confetti(40); }
  ctx.root.replaceChildren(h('section', { class: 'card center' },
    h('p', { class: 'emoji bob' }, ok ? '🏆' : '💪'),
    h('h2', {}, `${score}/${total} câu đúng`),
    h('p', {}, message),
    actions.map(([label, fn], i) => h('button', { class: `btn ${i ? 'soft' : 'primary'}`, type: 'button', onclick: fn }, label))));
};

const meter = (percent) => h('span', { class: 'meter', role: 'progressbar', 'aria-valuenow': String(percent), 'aria-valuemin': '0', 'aria-valuemax': '100' }, h('i', { style: `width:${percent}%` }));

export function mapView(ctx) {
  const { state } = ctx.store;
  const now = currentLevel(state, ctx.levels);
  const info = now && levelProgress(state, now);
  const learned = learnedCount(state);
  const nodes = ctx.levels.map((l) => {
    const open = S.isUnlocked(state, l.n);
    const p = levelProgress(state, l);
    return h('button', {
      class: `node ${p.passed ? 'passed' : ''} ${open ? '' : 'locked'} ${l.n === now?.n ? 'next' : ''} ${l.type}`,
      type: 'button', disabled: !open, title: l.title, 'aria-label': `Cấp ${l.n}: ${l.title}`,
      onclick: () => ctx.go('level', l.n),
    }, h('b', {}, p.passed ? `✔ ${l.n}` : String(l.n)), h('small', {}, !open ? '🔒' : p.percent && !p.passed ? `${p.done}/${p.total} chặng` : l.title));
  });
  ctx.root.replaceChildren(
    h('section', { class: 'hero' },
      h('div', { class: 'hero-icon', 'aria-hidden': 'true' }, '👧'),
      h('h1', {}, '🍫 Mia Chocolate'),
      h('p', {}, `Chào bé ${KID}! Hôm nay mình chơi và học nhé ✨`),
      h('button', { class: 'btn soft', type: 'button', onclick: () => ctx.go('settings') }, '🔄 Đổi bé học')),
    h('section', { class: 'stats' },
      h('div', {}, h('b', {}, String(state.xp)), ' XP'),
      h('div', {}, '⭐ ', h('b', {}, String(S.starsAvailable(state))), ' Sao Vàng'),
      h('div', {}, h('b', {}, String(S.passedCount(state))), `/${ctx.levels.length} cấp`)),
    now ? h('section', { class: 'card now' },
      h('h3', {}, `📍 ${KID} đang ở cấp ${now.n}: ${now.title}`),
      meter(info.percent),
      h('p', {}, `${info.label} · xong ${info.done}/${info.total} chặng`),
      h('p', { class: 'muted' }, `Đã học ${learned}/${ctx.words.length} từ`),
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => resume(ctx, now) }, learned ? '▶ Học tiếp' : '▶ Bắt đầu học')) : null,
    h('div', { class: 'map' }, nodes));
}

/** Vào đúng chỗ đang học dở. */
function resume(ctx, level) {
  const p = levelProgress(ctx.store.state, level);
  if (p.stage === null) return challenge(ctx, level);
  const at = p.part || { p: 'cards', i: 0 };
  if (at.p === 'say' || at.p === 'spell') return practice(ctx, level, p.stage, at.p, at.i);
  if (at.p === 'game') return stageGame(ctx, level, p.stage);
  return cards(ctx, level, p.stage, at.i);
}

const savePart = (ctx, level, s, p, i = 0) => ctx.store.update((state) => {
  state.last = level.n;
  state.levels[level.n] = { ...state.levels[level.n], part: { s, p, i } };
});

export function levelView(ctx, n) {
  const level = ctx.levels.find((l) => l.n === n);
  if (!level || !S.isUnlocked(ctx.store.state, n)) return ctx.go('map');
  const { state } = ctx.store;
  const info = levelProgress(state, level);
  const groups = stages(level.words);
  const path = groups.map((g, i) => {
    const current = info.part ? info.part.s === i : !info.passed && info.stage === i;
    const done = i < info.done;
    const status = current ? `▶ Đang học${info.part ? `: ${PARTS[info.part.p]}` : ''}` : done ? '✅ Đã học' : '🕒 Chưa học';
    return h('button', { class: `step ${done ? 'done' : ''} ${current ? 'current' : ''}`, type: 'button', onclick: () => (current ? resume(ctx, level) : cards(ctx, level, i)) },
      h('span', { class: 'step-icon', 'aria-hidden': 'true' }, done ? '🌟' : ['🌸', '🦋', '🍭', '🌈'][i % 4]),
      h('span', { class: 'step-body' },
        h('b', {}, `Chặng ${i + 1}`), h('em', {}, status),
        h('span', { class: 'chips' }, g.map((w) => h('span', { class: state.words[w.id] ? 'chip known' : 'chip' }, w.en)))));
  });
  const best = state.levels[n]?.best;
  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => ctx.go('map') }, '← Bản đồ'), h('strong', {}, `Cấp ${n}: ${level.title}`), h('span')),
    h('section', { class: 'card center now' },
      meter(info.percent),
      h('p', {}, `${info.label} · đã học ${info.done}/${info.total} chặng`),
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => (info.passed ? challenge(ctx, level) : resume(ctx, level)) }, info.passed ? '🏆 Làm lại thử thách' : info.percent ? '▶ Học tiếp chỗ đang dở' : '▶ Bắt đầu cấp này')),
    h('div', { class: 'path' }, path),
    h('section', { class: 'card' },
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => challenge(ctx, level) }, `🏆 Thử thách 10 câu (đạt ${PASS_SCORE}/10)`),
      best !== undefined ? h('p', { class: 'muted' }, `Điểm cao nhất: ${best}/10`) : null));
}

/** Thanh 3 bước của một chặng. */
const steps = (active, jumps) => h('div', { class: 'steps' }, ['👀 Xem', '🎤 Đọc', '✏️ Viết', '🎮 Chơi'].map((label, k) => h('button', { class: k < active ? 'past' : k === active ? 'on' : '', type: 'button', onclick: () => { if (k !== active) { sfx('tap'); jumps[k](); } } }, label)));

function cards(ctx, level, stageIndex, start = 0) {
  ctx.busy(true);
  const groups = stages(level.words);
  const words = groups[stageIndex];
  let i = Math.min(start, words.length - 1);
  const show = () => {
    const w = words[i];
    savePart(ctx, level, stageIndex, 'cards', i);
    ctx.store.update((s) => S.markSeen(s, w.id));
    ctx.root.replaceChildren(
      h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => ctx.go('level', level.n) }, '✕ Thoát'), h('strong', {}, `Chặng ${stageIndex + 1}/${groups.length}`), h('span', { class: 'pill' }, `${i + 1}/${words.length}`)),
      tabsFor(ctx, level, stageIndex, 0)(),
      h('section', { class: `card center flash flip-in tone${i % 5}` },
        h('button', { class: 'emoji bob tap', type: 'button', 'aria-label': `Nghe từ ${w.en}`, onclick: () => { sfx('tap'); speak(w.en); } }, w.emoji),
        h('h2', { class: 'big' }, w.en),
        h('p', { class: 'muted' }, [w.pos, w.ipa ? ` /${w.ipa}/` : ''].join('')),
        w.hint ? h('p', {}, `Đọc gần giống: ${w.hint}`) : null,
        h('p', { class: 'meaning' }, w.vi),
        h('div', { class: 'row' }, speakButton(w.en), speakButton(w.en, '🐢 Nghe chậm', SLOW_RATE)),
        w.tip ? h('p', { class: 'tip' }, `💡 ${w.tip}`) : null,
        h('p', { class: 'sentence' }, w.ex), h('p', { class: 'muted' }, w.exVi), speakButton(w.ex, '🔊 Nghe cả câu')),
      h('div', { class: 'row' },
        h('button', { class: 'btn soft', type: 'button', disabled: i === 0, onclick: () => { i--; show(); } }, '← Trước'),
        h('button', { class: 'btn primary', type: 'button', onclick: () => {
          sfx('tap');
          if (i + 1 < words.length) { i++; show(); return; }
          practice(ctx, level, stageIndex);
        } }, i + 1 < words.length ? 'Tiếp →' : 'Đọc to 🎤')));
    speak(w.en);
  };
  show();
}

/** Sau 5 thẻ: đọc to và viết đúng từng từ, rồi một trò chơi, rồi sang chặng sau. */
function practice(ctx, level, stageIndex, mode = 'say', start = 0) {
  ctx.busy(true);
  window.scrollTo(0, 0);
  sayAndSpell(ctx.root, {
    words: stages(level.words)[stageIndex],
    mode,
    start,
    tabs: tabsFor(ctx, level, stageIndex, mode === 'say' ? 1 : 2),
    onStep: (i) => savePart(ctx, level, stageIndex, mode, i),
    onAnswer: (w, ok) => ctx.store.update((s) => S.recordAnswer(s, w.id, ok)),
    onExit: () => ctx.go('level', level.n),
    onDone: () => (mode === 'say' ? practice(ctx, level, stageIndex, 'spell') : stageGame(ctx, level, stageIndex)),
  });
}

/** Bốn nút chuyển bước, hiện ở mọi màn của chặng để bé quay lại lúc nào cũng được. */
const tabsFor = (ctx, level, stageIndex, active) => () => steps(active, [
  () => cards(ctx, level, stageIndex),
  () => practice(ctx, level, stageIndex, 'say'),
  () => practice(ctx, level, stageIndex, 'spell'),
  () => stageGame(ctx, level, stageIndex),
]);

function stageGame(ctx, level, stageIndex) {
  const groups = stages(level.words);
  savePart(ctx, level, stageIndex, 'game');
  playGame(ctx, level, GAMES[stageIndex % GAMES.length], groups[stageIndex], tabsFor(ctx, level, stageIndex, 3), () => {
    ctx.store.update((s) => {
      const { part, ...saved } = s.levels[level.n] || {};
      s.levels[level.n] = { ...saved, stage: Math.max(saved.stage || 0, stageIndex + 1) };
    });
    const last = stageIndex + 1 >= groups.length;
    sfx('win');
    confetti(40);
    ctx.root.replaceChildren(h('section', { class: 'card center pop' },
      h('p', { class: 'emoji bob' }, '🌟'),
      h('h2', {}, `${KID} xong chặng ${stageIndex + 1}/${groups.length}!`),
      meter(levelProgress(ctx.store.state, level).percent),
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => (last ? challenge(ctx, level) : cards(ctx, level, stageIndex + 1)) }, last ? '🏆 Vào thử thách' : `Học chặng ${stageIndex + 2} →`),
      h('button', { class: 'btn soft', type: 'button', onclick: () => ctx.go('level', level.n) }, 'Nghỉ một chút')));
  });
}
function playGame(ctx, level, game, words, tabs, onDone) {
  ctx.busy(true);
  game.run(ctx.root, {
    words,
    tabs,
    pool: level.words,
    onAnswer: (w, ok) => ctx.store.update((s) => S.recordAnswer(s, w.id, ok)),
    onExit: () => ctx.go('level', level.n),
    onDone,
  });
}

function challenge(ctx, level) {
  ctx.busy(true);
  const pool = level.words.length >= 4 ? level.words.concat(ctx.words) : ctx.words;
  const unique = uniqueEmojiIds(ctx.words);
  ctx.store.update((s) => { s.last = level.n; });
  runQuiz(ctx.root, {
    title: `Thử thách cấp ${level.n}`,
    questions: makeChallenge(level.words, shuffle(pool).slice(0, 60).concat(level.words), unique),
    onAnswer: (q, ok) => ctx.store.update((s) => S.recordAnswer(s, q.word.id, ok)),
    onExit: () => ctx.go('level', level.n),
    onDone: (score, total) => {
      const before = S.starsEarned(ctx.store.state);
      ctx.store.update((s) => S.finishLevel(s, level.n, score, PASS_SCORE));
      const star = S.starsEarned(ctx.store.state) > before;
      const ok = score >= PASS_SCORE;
      const next = ctx.levels.find((l) => l.n === level.n + 1);
      result(ctx, {
        score, total, ok,
        message: ok ? `${star ? 'Con được thêm 1 Sao Vàng ⭐' : 'Con đã qua cấp này.'}${S.passedCount(ctx.store.state) % 10 === 0 ? ' Một thế giới 3D mới vừa mở trong mục Game! 🌍' : ''}` : `Cần ${PASS_SCORE} câu đúng. Thử lại nhé.`,
        actions: ok
          ? [['🎮 Thư giãn với trò chơi', () => ctx.go('race', level.n)], next ? [`Sang cấp ${next.n}`, () => ctx.go('level', next.n)] : ['Về bản đồ', () => ctx.go('map')], ['Về bản đồ', () => ctx.go('map')]]
          : [['Làm lại', () => challenge(ctx, level)], ['Xem lại từ', () => ctx.go('level', level.n)]],
      });
    },
  });
}

export function reviewView(ctx) {
  const list = S.reviewOrder(ctx.store.state, ctx.words);
  const due = list.filter((w) => ctx.store.state.words[w.id].due <= Date.now()).length;
  const start = (mode) => {
    ctx.busy(true);
    runQuiz(ctx.root, {
      title: 'Ôn tập',
      questions: makeReview(S.reviewOrder(ctx.store.state, ctx.words).slice(0, 10), ctx.words, mode),
      onAnswer: (q, ok) => ctx.store.update((s) => S.recordAnswer(s, q.word.id, ok)),
      onExit: () => ctx.go('review'),
      onDone: (score, total) => result(ctx, { score, total, ok: score / total >= 0.8, message: 'Ôn đều mỗi ngày là nhớ lâu.', actions: [['Ôn tiếp', () => start(mode)], ['Xong', () => ctx.go('map')]] }),
    });
  };
  ctx.root.replaceChildren(h('section', { class: 'card center' },
    h('h2', {}, 'Ôn tập'),
    list.length === 0 ? h('p', {}, 'Con học vài từ trên bản đồ trước, rồi quay lại đây nhé.') : [
      h('p', {}, `${list.length} từ đã học, ${due} từ đến hạn ôn.`),
      [['mix', '🎲 Trộn đủ kiểu'], ['cloze', '🧩 Đục lỗ câu'], ['missing', '🔤 Thiếu chữ cái'], ['typing', '⌨️ Gõ từ']].map(([m, label]) =>
        h('button', { class: 'btn wide', type: 'button', onclick: () => start(m) }, label)),
    ]));
}

export function cambridgeView(ctx, level = 'Starters') {
  const { state } = ctx.store;
  const byId = new Map(ctx.words.map((w) => [w.id, w]));
  const mark = (id) => (state.cambridge[id] >= 0.8 ? '✅ ' : '');
  const finish = (id, again) => (score, total) => {
    ctx.store.update((s) => { s.cambridge[id] = Math.max(s.cambridge[id] || 0, score / total); });
    const ok = score / total >= 0.8;
    result(ctx, { score, total, ok, message: ok ? 'Xong bài này rồi!' : 'Cần đúng từ 80% trở lên.', actions: [['Làm lại', again], ['Danh sách bài', () => ctx.go('cambridge', level)]] });
  };
  const vocab = (set) => {
    const words = set.words.map((id) => byId.get(id)).filter(Boolean);
    const quiz = () => {
      ctx.busy(true);
      const picked = shuffle(words).slice(0, 10);
      const unique = uniqueEmojiIds(ctx.words);
      runQuiz(ctx.root, {
        title: set.title,
        questions: makeChallenge(picked, words.concat(shuffle(ctx.words).slice(0, 20)), unique),
        onAnswer: (q, ok) => ctx.store.update((s) => S.recordAnswer(s, q.word.id, ok)),
        onExit: () => vocab(set), onDone: finish(set.id, quiz),
      });
    };
    ctx.root.replaceChildren(
      h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => ctx.go('cambridge', level) }, '← Quay lại'), h('strong', {}, set.title), h('span')),
      h('button', { class: 'btn primary wide', type: 'button', onclick: quiz }, '🏆 Làm bài kiểm tra'),
      h('section', { class: 'card' }, words.map((w) => h('div', { class: 'word-row' },
        h('span', {}, `${w.emoji} `, h('b', {}, w.en), ` : ${w.vi}`, h('br'), h('small', { class: 'muted' }, w.ex)), speakButton(w.en, '🔊')))));
  };
  const grammar = (g) => {
    ctx.busy(true);
    const start = () => runQuiz(ctx.root, {
      title: g.title, questions: grammarQuestions(g),
      onAnswer: (q, ok) => { if (ok) ctx.store.update((s) => { s.xp += 10; }); },
      onExit: () => ctx.go('cambridge', level), onDone: finish(g.id, () => grammar(g)),
    });
    ctx.root.replaceChildren(h('section', { class: 'card center' },
      h('h2', {}, g.title), h('p', {}, g.explain), h('button', { class: 'btn primary', type: 'button', onclick: start }, 'Bắt đầu 5 câu'),
      h('button', { class: 'btn soft', type: 'button', onclick: () => ctx.go('cambridge', level) }, 'Quay lại')));
  };
  ctx.root.replaceChildren(
    h('div', { class: 'row tabs' }, ['Starters', 'Movers', 'Flyers'].map((l) =>
      h('button', { class: `btn ${l === level ? 'primary' : 'soft'}`, type: 'button', onclick: () => ctx.go('cambridge', l) }, l))),
    h('section', { class: 'card' }, h('h3', {}, 'Từ vựng theo chủ đề'),
      CAMBRIDGE_SETS.filter((s) => s.level === level).map((s) => h('button', { class: 'btn stage', type: 'button', onclick: () => vocab(s) }, `${mark(s.id)}${s.title} (${s.words.length} từ)`))),
    h('section', { class: 'card' }, h('h3', {}, 'Ngữ pháp'),
      GRAMMAR.filter((g) => g.level === level).map((g) => h('button', { class: 'btn stage', type: 'button', onclick: () => grammar(g) }, `${mark(g.id)}${g.title}`))));
}

const STATUS = { pending: '⏳ Chờ mẹ duyệt', approved: '✅ Mẹ đã duyệt', rejected: '↩️ Mẹ chưa đồng ý' };
