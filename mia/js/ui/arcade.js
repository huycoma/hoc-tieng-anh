import { KID } from '../core/profiles.js';
// Mục Game: 10 trò vui theo cấp bé đang học và 10 thế giới 3D mở theo mốc 10 cấp.
import { h, speak, confetti, cheer, sfx, countdown } from './dom.js';
import { GAMES } from './play.js';
import { playRoad, CANDY_LOOK } from './game3d.js';
import { playWorld } from './worlds3d.js';
import { ARCADE, ROUNDS, makeRounds, makeTrueFalse, fallingSpots } from '../core/arcade.js';
import { WORLDS, FAST_SECONDS, worldUnlocked, worldWords, makeGate, makeRounds as makeWorldRounds } from '../core/worlds.js';
import { letterPuzzle } from '../core/play.js';
import * as S from '../core/state.js';
import { TEST_OPEN_WORLDS } from '../config.js';
import { currentLevel } from '../core/progress.js';
import { shuffle } from '../core/util.js';

const LIVES = 3;
const PLAYS_PER_LEVEL = 5;

/** Mỗi cấp được bốc ngẫu nhiên 5 trong 10 trò, và mỗi trò chỉ chơi 1 lần cho cấp đó. */
function lessonGames(ctx, n) {
  let entry = ctx.store.state.arcade?.[n];
  if (!entry) {
    entry = { keys: shuffle(ARCADE.map((g) => g.key)).slice(0, PLAYS_PER_LEVEL), played: [] };
    ctx.store.update((s) => { s.arcade = { ...s.arcade, [n]: entry }; });
  }
  const played = entry.played || [];
  const games = ARCADE.filter((g) => entry.keys.includes(g.key));
  return { games, played, left: games.filter((g) => !played.includes(g.key)).length };
}

/** Cấp dùng làm nội dung: cấp được chọn, không thì cấp cao nhất đã qua, chưa qua cấp nào thì cấp đang học. */
function contentLevel(ctx, levelNumber) {
  const { state } = ctx.store;
  return ctx.levels.find((l) => l.n === levelNumber)
    || [...ctx.levels].reverse().find((l) => state.levels[l.n]?.passed)
    || currentLevel(state, ctx.levels) || ctx.levels[0];
}

const starLine = (state) => `⭐ ${S.starsAvailable(state)} Sao Vàng · ⚡ ${(state.fastStars || 0) % S.FAST_PER_STAR}/${S.FAST_PER_STAR} sao nhanh`;
const toNextStar = (state) => `Thắng thêm ${S.WINS_PER_STAR - (state.winCount || 0)} vòng nữa được 1 ⭐`;

export function arcadeView(ctx, levelNumber) {
  const { state } = ctx.store;
  const level = contentLevel(ctx, levelNumber);
  const passed = S.passedCount(state);
  const lesson = lessonGames(ctx, level.n);
  const picker = h('select', { 'aria-label': 'Chơi với từ của cấp', onchange: (e) => ctx.go('race', Number(e.target.value)) },
    ctx.levels.filter((l) => S.isUnlocked(state, l.n)).map((l) => h('option', { value: String(l.n), selected: l.n === level.n }, `Cấp ${l.n}: ${l.title}`)));
  ctx.root.replaceChildren(
    h('section', { class: 'hero' },
      h('div', { class: 'hero-icon', 'aria-hidden': 'true' }, '🎮'),
      h('h1', {}, 'Game của Mia'),
      h('p', {}, starLine(state)),
      h('p', {}, toNextStar(state))),
    h('h2', {}, '🎲 5 trò vui của cấp này'),
    h('p', { class: 'muted' }, lesson.left ? `Mỗi trò chơi 1 lần. Cấp này còn ${lesson.left} trò chưa chơi.` : 'Đã chơi hết 5 trò của cấp này. Học cấp mới để được chơi tiếp nhé.'),
    h('label', { class: 'card picker' }, 'Chơi với từ của', picker),
    h('div', { class: 'arcade' }, lesson.games.map((game) => {
      const wins = state.games?.[game.key] || 0;
      return h('button', { class: `game-card tier${Math.ceil(game.level / 2)}`, type: 'button', disabled: lesson.played.includes(game.key), 'aria-label': `Trò ${game.level}: ${game.title}`, onclick: () => start(ctx, game, level.n) },
        h('span', { class: 'game-no' }, String(game.level)),
        h('span', { class: 'game-icon', 'aria-hidden': 'true' }, game.icon),
        h('b', {}, game.title),
        h('small', {}, game.speed),
        h('small', {}, lesson.played.includes(game.key) ? '✅ Đã chơi ở cấp này' : `⏱ ${game.limit} giây${wins ? ` · 🏆 ${wins}` : ''}`));
    })),
    h('h2', {}, '🌍 10 thế giới 3D'),
    h('p', { class: 'muted' }, `${KID} đã qua ${passed}/100 cấp. Cứ qua thêm 10 cấp là mở một thế giới mới.`),
    h('p', { class: 'muted' }, `Chơi thoải mái không giới hạn lượt, nhưng thắng đủ ${S.WORLD_MAX_WINS} vòng ở thế giới nào thì thế giới đó khóa lại. Cứ thắng đủ ${S.WORLD_WINS_PER_STAR} lần (ở thế giới nào cũng được) là được 1 ⭐. Thắng thêm ${S.worldWinsToStar(state)} lần nữa được 1 ⭐.`),
    TEST_OPEN_WORLDS ? h('p', { class: 'testing' }, '🔓 Đang mở thử cả 10 thế giới') : null,
    h('div', { class: 'worlds' }, WORLDS.map((world) => {
      const open = TEST_OPEN_WORLDS || worldUnlocked(world, passed);
      const record = S.worldRecord(state, world.key);
      const locked = S.worldLocked(state, world.key);
      const range = world.n === 10 ? 'Cả 100 cấp' : `Cấp ${world.need - 9} đến ${world.need}`;
      return h('button', { class: `world ${open ? '' : 'locked'} ${world.n === 10 ? 'final' : ''}`, type: 'button', disabled: !open || locked, 'aria-label': `Thế giới ${world.n}: ${world.name}`,
        style: `background:linear-gradient(135deg, ${world.sky[0]}, ${world.sky[1]})`, onclick: () => startWorld(ctx, world) },
      h('span', { class: 'game-icon', 'aria-hidden': 'true' }, open ? world.icon : '🔒'),
      h('span', { class: 'world-body' },
        h('b', {}, `${world.n}. ${world.name}`),
        h('small', {}, `${range} · ${world.mission}`),
        h('small', {}, open ? (locked ? `✅ Hoàn thành ${S.WORLD_MAX_WINS}/${S.WORLD_MAX_WINS} vòng thắng` : `🏆 Đã thắng ${record.wins}/${S.WORLD_MAX_WINS} vòng`) : `Qua thêm ${world.need - passed} cấp để mở`)));
    })));
}

function startWorld(ctx, world) {
  let allowed = false;
  ctx.store.update((s) => { allowed = S.playWorldOnce(s, world.key); });
  if (!allowed) return ctx.go('race');
  ctx.busy(true);
  ctx.pendingFast = 0;
  sfx('win');
  const words = worldWords(world, ctx.levels);
  const rounds = makeWorldRounds(world, words, ctx.words);
  const options = {
    onExit: () => ctx.go('race'),
    onFinish: (win) => showResult(ctx, { key: world.key, world, win, again: !S.worldLocked(ctx.store.state, world.key) ? () => startWorld(ctx, world) : null, back: () => ctx.go('race'), champion: win && world.n === 10 }),
  };
  if (world.game !== 'road') return playWorld(ctx, world, { ...options, rounds });
  playRoad(ctx, { title: `${world.icon} ${world.name}`, look: CANDY_LOOK, lives: world.lives, seconds: world.seconds, gates: rounds, ...options });
}

function start(ctx, game, levelNumber) {
  const n = contentLevel(ctx, levelNumber).n;
  const lesson = lessonGames(ctx, n);
  if (!lesson.games.includes(game) || lesson.played.includes(game.key)) return ctx.go('race', n);
  ctx.store.update((s) => { s.arcade[n].played = [...lesson.played, game.key]; });
  ctx.busy(true);
  ctx.pendingFast = 0;
  sfx('tap');
  const words = contentLevel(ctx, levelNumber).words;
  const back = () => ctx.go('race', levelNumber);
  const finish = (win) => showResult(ctx, {
    key: game.key, win, back,

  });
  const answer = (w, ok) => ctx.store.update((s) => S.recordAnswer(s, w.id, ok));
  if (game.key === 'road') {
    return playRoad(ctx, {
      title: `${game.icon} ${game.title}`, look: CANDY_LOOK, lives: LIVES, seconds: game.limit,
      gates: shuffle(words).slice(0, ROUNDS).map((w) => makeGate(w, words.length >= 3 ? words : ctx.words)),
      onExit: back, onFinish: finish,
    });
  }
  if (game.key === 'memory' || game.key === 'chocolate') {
    return GAMES.find((g) => g.key === game.key).run(ctx.root, {
      words: shuffle(words).slice(0, 5), pool: words, onAnswer: answer, onExit: back, onDone: () => finish(true),
      clock: { seconds: game.limit, lives: LIVES, onFast: () => { ctx.pendingFast += 1; }, onFail: () => finish(false) },
    });
  }
  arena(ctx, game, words, { answer, finish, back });
}

function showResult(ctx, { key, world, win, again, back, champion }) {
  const lessonDone = world ? `Thế giới này thắng đủ ${S.WORLD_MAX_WINS} vòng rồi, mình sang thế giới khác nhé!` : 'Trò này đã chơi xong ở cấp này. Mình chọn trò khác nhé.';
  let star = false;
  // Sao nhanh kiếm trong lúc chơi chỉ được cộng khi qua được vòng.
  // Thế giới 3D không cộng sao nhanh: chỉ tính sao theo số lần qua được.
  const fast = win && !world ? ctx.pendingFast || 0 : 0;
  ctx.pendingFast = 0;
  if (win) {
    ctx.store.update((s) => { star = world ? S.winWorld(s, key) : S.winGame(s, key); for (let k = 0; k < fast; k++) S.addFast(s); });
    sfx('win');
    confetti(champion ? 160 : 60);
  }
  ctx.busy(false);
  const { state } = ctx.store;
  const total = state.fastStars || 0;
  const fromFast = Math.floor(total / S.FAST_PER_STAR) - Math.floor((total - fast) / S.FAST_PER_STAR);
  ctx.root.replaceChildren(h('section', { class: 'card center pop' },
    h('p', { class: 'emoji bob' }, champion ? '👑' : win ? '🏆' : '💪'),
    h('h2', {}, champion ? `${KID} là Nữ hoàng Sô cô la!` : win ? `${KID} thắng rồi!` : 'Hết tim mất rồi'),
    h('p', { class: 'meaning' }, star ? `Đủ ${world ? S.WORLD_WINS_PER_STAR : S.WINS_PER_STAR} lần thắng: +1 Sao Vàng ⭐` : win ? (world ? `Thắng thêm ${S.worldWinsToStar(state)} lần nữa ở bất kỳ thế giới nào là được 1 ⭐` : toNextStar(state)) : 'Chưa qua vòng này nên chưa được cộng sao.'),
    world ? null : h('p', {}, fast ? `Vòng này nhanh ${fast} câu: +${fast} ⚡` : `Qua vòng và trả lời đúng trong ${FAST_SECONDS} giây để được sao nhanh ⚡`),
    fromFast > 0 ? h('p', { class: 'meaning' }, `Đủ ${S.FAST_PER_STAR} sao nhanh: +${fromFast} Sao Vàng ⭐`) : null,
    h('p', { class: 'muted' }, starLine(state)),
    again ? h('button', { class: 'btn primary wide', type: 'button', onclick: again }, '🔁 Chơi vòng nữa') : h('p', { class: 'muted' }, lessonDone),
    h('button', { class: 'btn soft', type: 'button', onclick: back }, 'Chọn trò khác')));
}

/** Khung chung cho các trò có chuyển động: tim, câu hỏi, sân chơi và đồng hồ. */
function arena(ctx, game, words, { answer, finish, back }) {
  const rounds = game.key === 'truefalse' ? makeTrueFalse(words, ctx.words)
    : game.key === 'fairy' ? makeRounds(words, ctx.words, 1, 5)
    : makeRounds(words, ctx.words, game.choices);
  let index = 0;
  let lives = LIVES;
  let frame;
  let waiting;
  let clock;

  const hearts = h('span', { class: 'pill' });
  const prompt = h('p', { class: 'meaning' });
  const extra = h('div', { class: 'row' });
  const timeText = h('span', { class: 'clock' });
  const timer = h('i');
  const field = h('div', { class: `field field-${game.key}` });
  const status = h('p', { class: 'feedback', 'aria-live': 'polite' });
  const stop = () => { cancelAnimationFrame(frame); clearTimeout(waiting); clock?.stop(); };
  const drawHearts = () => { hearts.textContent = `${'💖'.repeat(lives)}${'🤍'.repeat(LIVES - lives)} ${index + 1}/${rounds.length}`; };

  const loseLife = () => { lives--; sfx('bad'); drawHearts(); };

  const show = () => {
    const round = rounds[index];
    const { word } = round;
    // Vật thể càng về cuối vòng càng chạy nhanh hơn một chút; đồng hồ trả lời giữ nguyên.
    const motion = game.seconds / (1 + index * 0.05);
    let over = false;
    let last;
    let moved = 0;

    const end = (ok, message, el) => {
      if (over) return;
      over = true;
      cancelAnimationFrame(frame);
      const quick = ok && clock.elapsed() <= FAST_SECONDS;
      clock.stop();
      answer(word, ok);
      if (quick) ctx.pendingFast += 1;
      if (ok) { sfx('good'); cheer(quick ? '⚡ Nhanh quá!' : undefined); confetti(12); el?.classList.add('burst'); }
      else { loseLife(); el?.classList.add('shake'); speak(word.en); }
      status.textContent = message || (ok ? `Đúng rồi: ${word.en}${quick ? ' · +1 ⚡' : ''}` : `Đáp án: ${word.en} (${word.vi})`);
      waiting = setTimeout(() => {
        if (!field.isConnected) return;
        index++;
        if (index >= rounds.length || lives <= 0) { stop(); finish(lives > 0); } else show();
      }, 1400);
    };

    status.textContent = '';
    drawHearts();
    prompt.textContent = game.key === 'bubbles' ? '👂 Nghe và tìm từ' : `${word.emoji} ${word.vi}`;
    extra.replaceChildren(h('button', { class: 'btn soft', type: 'button', onclick: () => speak(word.en) }, '🔊 Nghe'));
    field.replaceChildren();
    clock?.stop();
    clock = countdown(field, game.limit, {
      onTick: (left) => {
        timeText.textContent = `⏱ ${Math.ceil(left)} giây`;
        timeText.classList.toggle('hurry', left <= 5);
        timer.style.width = `${(left / game.limit) * 100}%`;
      },
      onExpire: () => end(false, `Hết giờ. Đáp án: ${word.en}`),
    });
    const update = BUILD[game.key]({
      field, extra, round, seconds: motion, end,
      wrongLetter: () => { loseLife(); if (lives <= 0) end(false, 'Hết tim rồi.'); },
      isOver: () => over,
    });
    if (game.key !== 'truefalse' && game.key !== 'fairy') speak(word.en);

    const loop = (now) => {
      if (!field.isConnected) return stop();
      moved += Math.min(0.05, (now - (last ?? now)) / 1000);
      last = now;
      update?.(moved);
      if (!over) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
  };

  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => { stop(); back(); } }, '✕ Thoát'), h('strong', {}, `${game.icon} ${game.title}`), hearts),
    h('section', { class: 'card center race' }, timeText, prompt, extra, h('span', { class: 'meter timer' }, timer), field, status));
  show();
}

const target = (cls, text, onclick) => h('button', { class: `target ${cls}`, type: 'button', onclick }, h('span', {}, text));

/** Vật thể mang từ: chạm đúng thì qua câu, chạm sai mất tim. */
const wordTargets = ({ field, round, end }, cls) => round.options.map((en, k) => {
  const el = target(`${cls} c${k % 4}`, en, () => end(en === round.word.en, null, el));
  el.dataset.word = en;
  field.append(el);
  return el;
});

const size = (field) => ({ w: field.clientWidth || 320, h: field.clientHeight || 340 });
const place = (el, x, y) => { el.style.transform = `translate(${x}px, ${y}px)`; };

// Mỗi trò trả về hàm update(giây đã trôi) để di chuyển vật thể.
const BUILD = {
  balloons(api) {
    const items = wordTargets(api, 'ball');
    return (t) => {
      const { w, h: height } = size(api.field);
      // Bay hết thì quay lại từ dưới, đến khi hết giờ.
      const run = (t / api.seconds) % 1;
      items.forEach((el, k) => place(el, ((k + 0.5) / items.length) * w - 50 + Math.sin(t * 1.5 + k) * 10, height - 80 - run * (height + 60) + (k % 2) * 30));
    };
  },
  bubbles(api) {
    const items = wordTargets(api, 'bubble');
    return (t) => {
      const { w, h: height } = size(api.field);
      const pace = 12 / api.seconds;
      items.forEach((el, k) => place(el,
        (w - 108) * (0.5 + 0.5 * Math.sin(t * pace * (0.55 + k * 0.06) + k * 1.9)),
        (height - 108) * ((k + 0.15 * Math.sin(t * pace * 1.2 + k)) / Math.max(1, items.length - 1) * 0.9 + 0.05)));
    };
  },
  belt(api) {
    const items = wordTargets(api, 'cake');
    return (t) => {
      const { w, h: height } = size(api.field);
      const gap = 128;
      const run = w + gap * items.length;
      const moved = ((t / api.seconds) * run) % run;
      items.forEach((el, k) => place(el, ((moved + (items.length - 1 - k) * gap) % run) - 112, height / 2 - 55 + Math.sin(t * 4 + k) * 5));
    };
  },
  rain(api) {
    const items = wordTargets(api, 'candy');
    const lanes = shuffle(items.map((_, k) => k));
    return (t) => {
      const { w, h: height } = size(api.field);
      items.forEach((el, k) => {
        const fall = (t / api.seconds + k * 0.13) % 1;
        place(el, (lanes[k] / items.length) * (w - 100) + (lanes[k] ? 12 : 0), -60 + fall * (height + 60));
      });
    };
  },
  truefalse({ field, extra, round, end }) {
    extra.replaceChildren();
    field.append(h('div', { class: 'tf-card pop' }, h('p', { class: 'big' }, round.word.en), h('p', { class: 'meaning' }, `${round.shown.emoji} ${round.shown.vi}`)),
      h('div', { class: 'tf-row' }, [[true, '✅ Đúng'], [false, '❌ Sai']].map(([value, label]) => {
        const el = h('button', { class: 'btn tf', type: 'button', 'data-value': String(value), onclick: () => end(value === round.truth, round.truth ? `"${round.word.en}" đúng là ${round.word.vi}.` : `Không khớp: "${round.word.en}" là ${round.word.vi}.`, el) }, label);
        return el;
      })));
    speak(round.word.en);
  },
  fairy({ field, round, end, wrongLetter, isOver }) {
    const { slots, tiles } = letterPuzzle(round.word.en);
    const filled = slots.map((c) => (/[a-z]/i.test(c) ? '' : c));
    const line = h('div', { class: 'slots' });
    const draw = () => line.replaceChildren(...filled.map((c) => h('span', { class: c ? 'slot full' : 'slot' }, c === ' ' ? ' ' : c)));
    const items = tiles.map((letter) => {
      const el = h('button', { class: 'target drop', type: 'button', onclick: () => {
        if (isOver()) return;
        const at = filled.indexOf('');
        if (letter.toLowerCase() !== slots[at].toLowerCase()) {
          el.classList.remove('shake');
          void el.offsetWidth;
          el.classList.add('shake');
          wrongLetter();
          return;
        }
        filled[at] = slots[at];
        el.hidden = true;
        sfx('tap');
        draw();
        if (!filled.includes('')) { speak(round.word.en); end(true, `${round.word.en}: ${round.word.vi}`); }
      } }, h('span', {}, letter));
      el.dataset.letter = letter;
      return el;
    });
    draw();
    field.append(line, ...items);
    return (t) => {
      const { w, h: height } = size(field);
      const spots = fallingSpots(items.length, w);
      items.forEach((el, k) => {
        const fall = (t * 0.22 + spots[k].phase) % 1; // rơi hết thì quay lại từ trên
        place(el, spots[k].x, 56 + fall * (height - 118));
      });
    };
  },
  popup({ field, round, end }) {
    const holes = Array.from({ length: 6 }, () => h('div', { class: 'hole' }));
    field.append(...holes);
    let cycle = -1;
    return (t) => {
      const now = Math.floor(t / 1.5);
      if (now === cycle) return;
      cycle = now;
      const spots = shuffle(holes);
      holes.forEach((hole) => hole.replaceChildren());
      round.options.forEach((en, k) => {
        const el = target(`peek c${k % 4}`, en, () => end(en === round.word.en, null, el));
        el.dataset.word = en;
        spots[k].append(el);
      });
    };
  },
};
