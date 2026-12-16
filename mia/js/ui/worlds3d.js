import { KID } from '../core/profiles.js';
// Chín kiểu chơi của các thế giới (đường chạy 3D nằm ở game3d.js) và lâu đài gom lại.
import { h, speak, confetti, cheer, sfx, countdown, SLOW_RATE } from './dom.js';
import { FAST_SECONDS } from '../core/worlds.js';
import { matchSpeech } from '../core/play.js';
import * as S from '../core/state.js';
import { norm } from '../core/util.js';

const Recognition = () => window.SpeechRecognition || window.webkitSpeechRecognition;

const TITLES = {
  fish: '🎣 Câu cá', butterfly: '🦋 Bướm tìm hoa', ice: '🧊 Phá băng', caravan: '🐫 Đoàn lạc đà',
  rocket: '🚀 Phóng tên lửa', lights: '🌃 Bật đèn', cloud: '🦄 Nhảy trên mây', dragon: '🐉 Đấu rồng con',
};
const PRIZES = ['🐧', '🦊', '🐼', '🐰', '🦄', '🐱'];

export function playWorld(ctx, world, { rounds, onFinish, onExit }) {
  let index = 0;
  let lives = world.lives;
  let fast = 0;
  let won = 0; // số lượt đúng trong cửa hiện tại
  let stage = -1;
  let clock;
  let timers = [];
  let recognition;

  const hearts = h('span', { class: 'pill' });
  const banner = h('p', { class: 'muted' });
  const timeText = h('span', { class: 'clock' });
  const prompt = h('p', { class: 'meaning' });
  const extra = h('div', { class: 'row' });
  const field = h('div');
  const status = h('p', { class: 'feedback', 'aria-live': 'polite' });
  const memo = {}; // giữ cảnh qua các lượt (băng đã vỡ, độ cao...)

  const clear = () => {
    timers.forEach(clearTimeout);
    timers = [];
    clock?.stop();
    try { recognition?.abort(); } catch { /* đã dừng */ }
  };
  const later = (fn, ms) => timers.push(setTimeout(() => { if (field.isConnected) fn(); }, ms));
  const drawHearts = () => { hearts.textContent = `${'💖'.repeat(lives)}${'🤍'.repeat(world.lives - lives)} ${index + 1}/${rounds.length}`; };

  const show = () => {
    const round = rounds[index];
    if (round.stage !== stage) { stage = round.stage; won = 0; }
    let over = false;
    status.textContent = '';
    prompt.textContent = '';
    extra.replaceChildren();
    field.className = `scene scene-${round.type}`;
    field.replaceChildren();
    banner.textContent = world.game === 'castle' ? `🏰 Cửa ${round.stage + 1}/5: ${TITLES[round.type]}` : world.mission;
    drawHearts();

    const end = (ok, message, wait = 1500) => {
      if (over) return;
      over = true;
      const quick = ok && clock && clock.elapsed() <= FAST_SECONDS;
      clock?.stop();
      const asked = round.words || [round.word];
      ctx.store.update((s) => {
        asked.forEach((w) => S.recordAnswer(s, w.id, ok));
        if (quick) S.addFast(s);
      });
      if (quick) fast++;
      if (ok) { won++; sfx('good'); cheer(quick ? '⚡ Nhanh quá!' : undefined); confetti(14); }
      else { lives--; sfx('bad'); speak(round.word.en); }
      drawHearts();
      status.textContent = `${message || (ok ? `Đúng rồi: ${round.word.en}` : `Đáp án: ${round.word.en} (${round.word.vi})`)}${quick ? ' · +1 ⚡' : ''}`;
      later(() => {
        index++;
        if (index >= rounds.length || lives <= 0) { clear(); onFinish(lives > 0, fast); } else { clear(); show(); }
      }, wait);
    };

    const api = {
      round, field, prompt, extra, status, memo, end, later,
      isOver: () => over,
      won: () => won,
      /** Bấm sai một bước: mất 1 tim nhưng vẫn làm tiếp lượt này. */
      miss: (el) => {
        sfx('bad');
        el?.classList.remove('shake');
        void el?.offsetWidth;
        el?.classList.add('shake');
        lives--;
        drawHearts();
        if (lives <= 0) end(false, 'Hết tim rồi.');
      },
      setRecognition: (r) => { recognition = r; },
      startClock: () => {
        clock?.stop();
        clock = countdown(field, round.seconds, {
          onTick: (left) => {
            timeText.textContent = `⏱ ${Math.ceil(left)} giây`;
            timeText.classList.toggle('hurry', left <= 5);
          },
          onExpire: () => end(false, `Hết giờ. Đáp án: ${round.word.en}`),
        });
      },
    };
    clock = undefined;
    timeText.textContent = `⏱ ${round.seconds} giây`;
    timeText.classList.remove('hurry');
    if (SCENES[round.type](api) !== 'hold') api.startClock();
  };

  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => { clear(); onExit(); } }, '✕ Thoát'), h('strong', {}, `${world.icon} ${world.name}`), hearts),
    h('section', { class: 'card center race' }, banner, timeText, prompt, extra, field, status));
  show();
}

const listenButton = (text, label = '🔊 Nghe') => h('button', { class: 'btn soft', type: 'button', onclick: () => speak(text) }, label);
const decor = (cls, text) => h('span', { class: cls, 'aria-hidden': 'true' }, text);

// Mỗi cảnh dựng một lượt chơi. Trả về 'hold' nếu chưa cho đồng hồ chạy ngay.
const SCENES = {
  fish({ round, field, prompt, extra, end, isOver }) {
    prompt.textContent = '👂 Nghe rồi câu đúng con cá';
    extra.append(listenButton(round.word.en), h('button', { class: 'btn soft', type: 'button', onclick: () => speak(round.word.en, SLOW_RATE) }, '🐢 Nghe chậm'));
    const line = h('i', { class: 'fishline' });
    const icons = ['🐠', '🐟', '🐡', '🐙'];
    field.append(decor('boat', '🚣'), line, decor('weed', '🌿'), decor('weed right', '🪸'));
    round.options.forEach((en, k) => {
      const fish = h('button', { class: `fish c${k}`, type: 'button', 'data-word': en, style: `top:${70 + k * 64}px; animation-duration:${5 + k * 1.3}s; animation-delay:-${k * 2.1}s`, onclick: () => {
        if (isOver()) return;
        const ok = en === round.word.en;
        // Thả dây từ thuyền xuống đúng chỗ con cá đang bơi.
        const box = field.getBoundingClientRect();
        const at = fish.getBoundingClientRect();
        fish.style.animationPlayState = 'paused';
        line.style.left = `${at.left - box.left + at.width / 2}px`;
        line.style.height = `${at.top - box.top}px`;
        fish.classList.add(ok ? 'caught' : 'shake');
        end(ok, null, 1700);
      } }, decor('fish-icon', icons[k]), h('b', {}, en));
      field.append(fish);
    });
    speak(round.word.en);
  },

  butterfly({ round, field, prompt, miss, end, isOver }) {
    prompt.textContent = 'Bấm con bướm, rồi bấm bông hoa đúng nghĩa';
    let chosen;
    let done = 0;
    const flies = round.top.map((w, k) => h('button', { class: `butterfly c${k}`, type: 'button', 'data-id': w.id, onclick: (e) => {
      if (isOver()) return;
      flies.forEach((f) => f.classList.remove('picked'));
      chosen = { w, el: e.currentTarget };
      chosen.el.classList.add('picked');
      speak(w.en);
    } }, decor('wing', '🦋'), h('b', {}, w.en)));
    const flowers = round.bottom.map((w, k) => h('button', { class: 'flower', type: 'button', 'data-id': w.id, onclick: (e) => {
      const flower = e.currentTarget;
      if (isOver() || !chosen) return;
      if (chosen.w.id !== w.id) return miss(flower);
      const from = chosen.el.getBoundingClientRect();
      const to = flower.getBoundingClientRect();
      chosen.el.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top - 30}px) scale(.85)`;
      chosen.el.classList.remove('picked');
      chosen.el.disabled = flower.disabled = true;
      flower.classList.add('bloom');
      chosen = null;
      sfx('tap');
      if (++done === round.words.length) end(true, 'Cả đàn bướm đã về nhà!');
    } }, decor('petal', ['🌷', '🌻', '🌺', '🌸'][k]), h('b', {}, w.vi)));
    field.append(h('div', { class: 'quad' }, flies), h('div', { class: 'quad' }, flowers));
  },

  ice({ round, field, prompt, extra, memo, end, won, isOver }) {
    prompt.textContent = `${round.word.emoji} ${round.word.vi}: ${round.masked}`;
    extra.append(listenButton(round.word.en));
    if (round.step === 0) memo.prize = PRIZES[Math.floor(Math.random() * PRIZES.length)];
    const broken = won();
    const cubes = Array.from({ length: round.steps }, (_, k) => h('span', { class: k < broken ? 'cube gone' : 'cube' }));
    const snow = round.options.map((letter) => h('button', { class: 'snowball', type: 'button', 'data-letter': letter, onclick: (e) => {
      if (isOver()) return;
      const ok = letter === round.letter;
      e.currentTarget.classList.add(ok ? 'throw' : 'shake');
      if (ok) cubes[broken].classList.add('gone');
      const last = ok && broken + 1 === round.steps;
      end(ok, last ? `Cứu được bạn ${memo.prize} rồi!` : null, last ? 2500 : 1400);
    } }, letter));
    field.append(h('div', { class: 'icebox' }, decor('prisoner', memo.prize), h('div', { class: 'cubes' }, cubes)), h('div', { class: 'snowballs' }, snow));
    speak(round.word.en);
  },

  caravan({ round, field, prompt, extra, status, miss, end, isOver }) {
    prompt.textContent = `“${round.word.exVi || round.word.vi}”`;
    extra.append(listenButton(round.word.ex, '🔊 Nghe cả câu'));
    let next = 0;
    const line = h('div', { class: 'camels' });
    const blocks = h('div', { class: 'blocks' }, round.mixed.map((token) => h('button', { class: 'sand', type: 'button', onclick: (e) => {
      if (isOver()) return;
      const el = e.currentTarget;
      if (token !== round.tokens[next]) return miss(el);
      next++;
      el.disabled = true;
      sfx('tap');
      line.append(h('span', { class: 'camel' }, decor('camel-icon', '🐫'), h('b', {}, token)));
      if (next === round.tokens.length) {
        speak(round.word.ex);
        status.textContent = round.word.ex;
        end(true, round.word.ex, 2600);
      }
    } }, token)));
    field.append(decor('sun', '☀️'), decor('cactus', '🌵'), line, blocks);
  },

  rocket({ round, field, prompt, extra, memo, miss, end, won, isOver }) {
    const target = round.word.en.toLowerCase();
    prompt.textContent = `${round.word.emoji} ${round.word.vi}`;
    extra.append(listenButton(round.word.en));
    if (round.step === 0) memo.done = 0;
    let typed = '';
    const rocket = decor('rocket', '🚀');
    const lift = () => { rocket.style.bottom = `${8 + ((won() + typed.length / target.length) / round.steps) * 120}px`; };
    const slots = h('div', { class: 'slots' });
    const draw = () => slots.replaceChildren(...[...target].map((c, k) => h('span', { class: k < typed.length ? 'slot full' : 'slot' }, k < typed.length ? c : '')));
    const keys = h('div', { class: 'keys' }, round.keys.map((letter) => h('button', { class: 'key', type: 'button', 'data-letter': letter, onclick: (e) => {
      if (isOver()) return;
      const el = e.currentTarget;
      if (letter !== target[typed.length]) return miss(el);
      typed += letter;
      el.disabled = true;
      sfx('tap');
      draw();
      lift();
      if (typed === target) { speak(round.word.en); rocket.classList.add('blast'); end(true, `${round.word.en}: phóng!`); }
    } }, letter)));
    draw();
    lift();
    field.append(h('div', { class: 'space' }, decor('planet', '🪐'), decor('star-a', '✨'), decor('star-b', '⭐'), rocket), slots, keys);
    speak(round.word.en);
  },

  lights(api) {
    const { round, field, prompt, extra, status, miss, end, later, isOver } = api;
    let step = 0;
    let ready = false;
    let started = false;
    prompt.textContent = `👂 Nghe ${round.sequence.length} từ, rồi bật đèn đúng thứ tự`;
    const windows = round.windows.map((w) => h('button', { class: 'window', type: 'button', 'data-word': w.en, onclick: (e) => {
      if (isOver() || !ready) return;
      const el = e.currentTarget;
      if (w.en !== round.sequence[step].en) return miss(el);
      el.classList.add('lit');
      el.disabled = true;
      sfx('tap');
      if (++step === round.sequence.length) end(true, round.sequence.map((x) => x.en).join(' → '), 1800);
    } }, h('b', {}, w.en)));
    // Máy đọc lần lượt; đọc xong đồng hồ mới chạy.
    const play = () => {
      ready = false;
      status.textContent = 'Nghe nhé…';
      round.sequence.forEach((w, k) => later(() => speak(w.en), k * 1500 + 200));
      later(() => {
        ready = true;
        status.textContent = 'Đến lượt Mia!';
        if (!started) { started = true; api.startClock(); }
      }, round.sequence.length * 1500 + 200);
    };
    extra.append(h('button', { class: 'btn soft', type: 'button', onclick: () => { if (ready && !isOver()) play(); } }, '🔁 Nghe lại'));
    field.append(decor('moon', '🌙'), h('div', { class: 'tower' }, windows), decor('street', '🚗 🌳 🚕'));
    play();
    return 'hold';
  },

  cloud({ round, field, prompt, extra, end, won, isOver }) {
    prompt.textContent = `${round.word.emoji} ${round.word.vi}: viết thế nào là đúng?`;
    extra.append(listenButton(round.word.en));
    const unicorn = decor('unicorn', '🦄');
    const clouds = round.options.map((text, k) => h('button', { class: `puff p${k}`, type: 'button', 'data-word': text, onclick: (e) => {
      if (isOver()) return;
      const el = e.currentTarget;
      const ok = text === round.word.en;
      if (ok) {
        const from = unicorn.getBoundingClientRect();
        const to = el.getBoundingClientRect();
        unicorn.style.transform = `translate(${to.left - from.left + 20}px, ${to.top - from.top - 40}px)`;
      } else el.classList.add('fall');
      end(ok);
    } }, h('b', {}, text)));
    field.append(decor('height', `🏔️ Tầng ${won()}/${round.steps}`), decor('rainbow', '🌈'), ...clouds, unicorn);
    speak(round.word.en);
  },

  dragon(api) {
    const { round, field, prompt, status, memo, end, won, isOver, setRecognition } = api;
    const { word } = round;
    const Api = Recognition();
    const hp = h('i', { style: `width:${(1 - won() / round.steps) * 100}%` });
    const dragon = decor('dragon', '🐉');
    const spell = decor('spell', '🔮');
    const actions = h('div', { class: 'dragon-actions' });

    const win = () => {
      spell.classList.add('cast');
      dragon.classList.add('hurt');
      hp.style.width = `${(1 - (won() + 1) / round.steps) * 100}%`;
      end(true, won() + 1 === round.steps ? `Rồng con chịu thua, làm bạn với ${KID} rồi! 💞` : `Phép thuật trúng rồi: ${word.en}`, 1800);
    };
    // Không dùng được micro thì chọn từ; khi đó ẩn từ tiếng Anh để không lộ đáp án.
    const choose = () => {
      prompt.textContent = `${word.emoji} ${word.vi}`;
      status.textContent = 'Chọn đúng từ để phóng phép.';
      actions.replaceChildren(...round.options.map((en) => h('button', { class: 'btn lane', type: 'button', 'data-word': en, onclick: () => {
        if (isOver()) return;
        if (norm(en) === norm(word.en)) { speak(word.en); win(); } else end(false);
      } }, en)));
    };

    prompt.textContent = `${word.emoji} ${word.en} · ${word.vi}`;
    if (memo.noMic || !Api) choose();
    else {
      const mic = h('button', { class: 'btn mic', type: 'button', onclick: () => {
        if (isOver()) return;
        speechSynthesis?.cancel();
        const r = new Api();
        setRecognition(r);
        r.lang = 'en-US';
        r.maxAlternatives = 5;
        mic.classList.add('listening');
        status.textContent = `👂 ${KID} đọc đi, máy đang nghe…`;
        r.onresult = (e) => {
          if (isOver() || !mic.isConnected) return;
          const heard = Array.from(e.results[0], (a) => a.transcript);
          if (matchSpeech(word.en, heard)) win();
          else status.textContent = `Máy nghe là "${heard[0]}". Đọc lại nhé.`;
        };
        r.onerror = (e) => {
          if (isOver() || !mic.isConnected) return;
          if (e.error === 'no-speech') status.textContent = 'Máy chưa nghe thấy, đọc to hơn nhé.';
          else if (e.error !== 'aborted') { memo.noMic = true; choose(); }
        };
        r.onend = () => mic.classList.remove('listening');
        try { r.start(); } catch { memo.noMic = true; choose(); }
      } }, '🎤 Đọc to để phóng phép');
      actions.append(mic, h('div', { class: 'row' }, listenButton(word.en), h('button', { class: 'btn soft', type: 'button', onclick: () => { memo.noMic = true; choose(); } }, 'Không dùng micro')));
      speak(word.en);
    }
    field.append(h('span', { class: 'meter hp' }, hp), dragon, decor('hero-girl', '🧚'), spell, decor('lava', '🌋🔥🌋🔥🌋'), actions);
  },
};
