// Màn "Mèo con": chăm sóc (ăn, tắm, vuốt ve), chơi (bắt bóng len, mèo hỏi bài), nhiệm vụ, cửa hàng.
import { h, speak, sfx, confetti, toast } from './dom.js';
import * as P from '../core/pet.js';
import * as S from '../core/state.js';
import { shuffle } from '../core/util.js';
import { catSvg } from './catart.js';
import { roomSvg } from './rooms.js';

// Việc cần làm sau lần vẽ lại kế tiếp: nháy sáng khi mua đồ, hiệu ứng khi chuyển phòng.
const next = { flash: false, room: false };
const thumb = (id) => { const e = h('span', { class: 'room-thumb', 'aria-hidden': 'true' }); e.innerHTML = roomSvg(id); return e; };

const HELLO = ['Hello! I love you!', 'Let us play today!', 'You are so smart!', 'I am happy!', 'Good morning, friend!'];
const YUM = ['Yummy! Thank you!', 'Delicious!', 'Meow! I love it!'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const TABS = [['care', '🏠', 'Chăm sóc'], ['play', '🎮', 'Chơi'], ['pals', '🥚', 'Bạn bè'], ['task', '📋', 'Nhiệm vụ'], ['shop', '🛍️', 'Cửa hàng']];
let tab = 'care';

/** Mèo cùng đồ đang mặc, xếp chồng bằng CSS. */
export function catFigure(state, extra = '') {
  const pet = P.ensurePet(state);
  const mood = P.mood(state);
  const size = Math.min(1.1, 0.85 + (P.level(state) - 1) * 0.04);
  const worn = Object.values(pet.wear).map((id) => P.ITEMS.find((x) => x.id === id)).filter(Boolean);
  const body = h('span', { class: 'cat-body', 'aria-hidden': 'true' });
  body.innerHTML = catSvg(mood.tone);
  return h('div', { class: `cat ${mood.tone} ${mood.dirty ? 'dirty' : ''} ${extra}`, style: `--size:${size}` },
    body,
    worn.map((item) => h('span', { class: `cat-wear on-${item.slot}`, 'aria-hidden': 'true' }, item.icon)));
}

const meter = (label, value) => h('div', { class: 'pet-meter' }, h('small', {}, `${label} ${value}%`), h('span', { class: 'meter' }, h('i', { style: `width:${value}%` })));

function floatBits(host, bits, count = 8) {
  for (let k = 0; k < count; k++) {
    const bit = h('i', { class: 'float-bit', style: `left:${10 + Math.random() * 80}%;animation-delay:${k * 0.07}s` }, pick(bits));
    host.append(bit);
    setTimeout(() => bit.remove(), 1800);
  }
}

export function petView(ctx) {
  const { state } = ctx.store;
  const pet = P.ensurePet(state);
  P.ensureDaily(state);
  const redraw = () => petView(ctx);
  const change = (fn) => ctx.store.update(fn);
  const mood = P.mood(state);
  const lv = P.level(state);
  const room = P.ROOMS.find((r) => r.id === pet.room) || P.ROOMS[0];

  const figure = catFigure(state, 'big');
  const backdrop = h('div', { class: 'room-back', 'aria-hidden': 'true' });
  backdrop.innerHTML = roomSvg(room.id);
  const hint = h('p', { class: 'bath-hint' });
  const scrub = h('span', { class: 'meter bath-meter' }, h('i', { style: 'width:0%' }));
  // Bạn thú ấp ra từ trứng đi chơi trong phòng; chạm vào bạn thì bạn nhảy và đọc tên tiếng Anh.
  const crew = pet.friends.slice(-4).map((id, k) => {
    const f = P.FRIENDS.find((x) => x.id === id);
    if (!f) return null;
    const el = h('button', { class: 'friend', type: 'button', 'aria-label': f.name, style: `left:${12 + k * 22}%;bottom:${8 + (k % 2) * 26}px;animation-delay:${-k * 1.3}s` }, f.icon);
    el.addEventListener('click', () => {
      el.classList.remove('hop');
      void el.offsetWidth;
      el.classList.add('hop');
      sfx('good');
      speak(f.en);
    });
    return el;
  });
  const scene = h('div', { class: `room room-${room.id} ${next.room ? 'switching' : ''}` },
    backdrop, h('i', { class: 'room-shadow' }), ...crew, figure, hint, scrub);
  const loveBar = h('i', { style: `width:${P.love(state)}%` });
  let bathing = false;
  let bathNow = () => {};

  // Vuốt ve và tắm bằng ngón tay: kéo ngón tay lên mèo. Chạm nhẹ một cái cũng được vuốt.
  const svgEl = figure.querySelector('svg');
  const sponge = h('i', { class: 'sponge', 'aria-hidden': 'true' }, '🧽');
  figure.append(sponge);
  let touch = null;
  let rubbed = 0;
  let petted = 0;
  let foamCount = 0;
  const dirt0 = Math.max(0.15, 1 - P.cleanliness(state) / 100);
  const patOnce = () => {
    let got = 0;
    change((s) => { got = P.pat(s); });
    loveBar.style.width = `${P.love(state)}%`;
    floatBits(scene, ['💖', '💗', '💕'], 2);
    sfx('tap');
    if (got) toast('Vuốt ve ngoan quá! +1 🐟');
    else if (state.daily.pats % 5 === 1) speak(pick(HELLO));
  };
  const foam = (x, y) => {
    if (foamCount > 70) return;
    foamCount += 1;
    const size = 16 + Math.random() * 22;
    figure.append(h('i', { class: 'foam-bit', style: `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px` }));
  };
  const finishBath = () => {
    bathing = false;
    figure.classList.remove('bathing');
    scene.classList.remove('bathing');
    figure.classList.add('rinse');
    floatBits(scene, ['🫧', '✨', '💦'], 14);
    sfx('win');
    speak('So clean! Thank you!');
    change((s) => P.bathe(s));
    setTimeout(redraw, 1500);
  };
  figure.addEventListener('pointerdown', (e) => {
    touch = { x: e.clientX, y: e.clientY, moved: 0 };
    try { figure.setPointerCapture(e.pointerId); } catch { /* máy cũ */ }
    if (bathing) sponge.style.opacity = '1';
  });
  figure.addEventListener('pointermove', (e) => {
    if (!touch) return;
    const rect = figure.getBoundingClientRect();
    const d = Math.hypot(e.clientX - touch.x, e.clientY - touch.y);
    touch.x = e.clientX;
    touch.y = e.clientY;
    touch.moved += d;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (bathing) {
      sponge.style.transform = `translate(${x - 20}px, ${y - 20}px)`;
      rubbed += d;
      if (Math.floor(rubbed / 24) > foamCount) foam(x, y);
      const pct = Math.min(100, (rubbed / 650) * 100);
      scrub.firstChild.style.width = `${pct}%`;
      if (svgEl) svgEl.style.filter = `drop-shadow(0 8px 5px #0003) sepia(${(dirt0 * (1 - pct / 100) * 0.5).toFixed(2)})`;
      if (pct >= 100) finishBath();
    } else {
      petted += d;
      if (petted >= 90) {
        petted = 0;
        figure.classList.add('purr');
        patOnce();
      }
    }
  });
  const lift = () => {
    if (!touch) return;
    const tap = touch.moved < 10;
    touch = null;
    sponge.style.opacity = '0';
    if (tap && !bathing) {
      figure.classList.remove('wiggle');
      void figure.offsetWidth;
      figure.classList.add('wiggle');
      patOnce();
    }
    setTimeout(() => figure.classList.remove('purr'), 400);
  };
  figure.addEventListener('pointerup', lift);
  figure.addEventListener('pointercancel', lift);
  figure.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') patOnce(); });
  figure.tabIndex = 0;
  figure.setAttribute('role', 'button');
  figure.setAttribute('aria-label', `Vuốt ve ${pet.name}`);

  // Vào chế độ tắm: mèo hơi lem luốc, bé xoa ngón tay lên mèo cho đến khi sạch.
  bathNow = () => {
    if (bathing) { bathing = false; figure.classList.remove('bathing'); scene.classList.remove('bathing'); return redraw(); }
    if (P.cleanliness(state) >= 90) return toast(`${pet.name} đang thơm tho rồi!`);
    bathing = true;
    rubbed = 0;
    figure.classList.add('bathing');
    scene.classList.add('bathing');
    hint.textContent = '🧼 Dùng ngón tay xoa lên mèo để tắm nhé!';
    scrub.firstChild.style.width = '0%';
    if (svgEl) svgEl.style.filter = `drop-shadow(0 8px 5px #0003) sepia(${(dirt0 * 0.5).toFixed(2)})`;
    sfx('tap');
  };

  // Mèo tự đi dạo quanh phòng: đi qua lại, lúc gần lúc xa (xa thì nhỏ hơn), quay đầu theo hướng đi.
  const body = figure.querySelector('.cat-body');
  let at = 50;
  const roam = () => {
    if (!figure.isConnected) return;
    if (!bathing && !touch) {
      const to = 24 + Math.random() * 52;
      const far = Math.random();
      const secs = Math.max(1.6, Math.abs(to - at) / 11);
      figure.style.transitionDuration = `${secs}s`;
      body.style.transform = `scaleX(${to < at ? -1 : 1})`;
      figure.style.left = `${to}%`;
      figure.style.bottom = `${10 + far * 34}px`;
      figure.style.setProperty('--far', String(1 - far * 0.22));
      figure.classList.add('walking');
      at = to;
      setTimeout(() => figure.classList.remove('walking'), secs * 1000);
    }
    setTimeout(roam, 3200 + Math.random() * 3000);
  };
  setTimeout(roam, 900);

  const nameBox = h('input', { value: pet.name, maxlength: '14', 'aria-label': 'Tên mèo', class: 'pet-name' });
  nameBox.addEventListener('change', () => change((s) => P.rename(s, nameBox.value)));

  const tabs = h('div', { class: 'pet-tabs' }, TABS.map(([id, icon, label]) =>
    h('button', { type: 'button', class: id === tab ? 'on' : '', onclick: () => { tab = id; redraw(); } }, h('span', {}, icon), label)));

  const panels = {
    care() {
      const feedBtn = (food) => h('button', { class: 'food', type: 'button', disabled: pet.fish < food.cost, onclick: () => {
        let result;
        change((s) => { result = P.feed(s, food.id); });
        if (result === 'full') return toast(`${pet.name} no rồi, lát nữa cho ăn nhé!`);
        if (result === 'none') return toast('Hết cá rồi. Làm nhiệm vụ hoặc học để kiếm cá nhé!');
        sfx('good');
        confetti(24);
        speak(pick(YUM));
        redraw();
      } }, h('span', { class: 'prize-icon', 'aria-hidden': 'true' }, food.icon), h('b', {}, food.name), h('small', {}, `${food.cost} 🐟`));
      return [
        h('section', { class: 'card' },
          h('label', { class: 'row' }, 'Tên mèo: ', nameBox),
          h('div', { class: 'meters' },
            meter('🍽️ Bụng', P.fullness(state)), meter('🛁 Sạch', P.cleanliness(state)),
            h('div', { class: 'pet-meter' }, h('small', {}, '💖 Yêu thương'), h('span', { class: 'meter' }, loveBar))),
          h('p', { class: 'muted' }, `Lớn thêm: ${pet.fed % P.FED_PER_LEVEL}/${P.FED_PER_LEVEL} bữa ăn nữa là ${pet.name} lớn lên. Bấm vào ${pet.name} để vuốt ve (10 cái được 1 🐟, tối đa ${P.PAT_FISH_PER_DAY} 🐟 mỗi ngày).`)),
        h('h2', {}, '🍽️ Cho ăn'),
        h('div', { class: 'foods' }, P.FOODS.map(feedBtn)),
        h('button', { class: 'btn primary wide bath', type: 'button', onclick: () => bathNow() }, '🛁 Tắm cho mèo: xoa bằng ngón tay'),
      ];
    },
    pals() {
      const free = P.eggFree(state);
      const owned = new Set(pet.friends);
      const hatch = (btn) => {
        let res;
        change((s) => { res = P.openEgg(s); });
        if (!res.ok) return toast(`Cần ${P.EGG_COST} 🐟 để ấp trứng. Chơi hoặc làm nhiệm vụ để kiếm cá nhé!`);
        btn.disabled = true;
        const egg = btn.querySelector('.egg');
        const label = btn.querySelector('b');
        egg.classList.add('shake');
        label.textContent = 'Trứng đang nứt...';
        sfx('tap');
        setTimeout(() => {
          egg.classList.remove('shake');
          egg.textContent = res.friend.icon;
          egg.classList.add('pop-out');
          sfx('win');
          confetti(res.friend.tier ? 130 : 50);
          speak(res.isNew ? `A new friend! ${res.friend.en}!` : `${res.friend.en}!`);
          label.textContent = res.isNew
            ? `🎉 Bạn mới: ${res.friend.name} (${P.TIERS[res.friend.tier]})!`
            : `${res.friend.name} đã có rồi, hoàn ${res.refund} 🐟`;
          next.flash = res.isNew;
          setTimeout(redraw, 2800);
        }, 1400);
      };
      const egg = h('button', { class: `egg-btn ${free ? 'free' : ''}`, type: 'button', disabled: !free && pet.fish < P.EGG_COST, onclick: () => hatch(egg) },
        h('span', { class: 'egg', 'aria-hidden': 'true' }, '🥚'),
        h('b', {}, free ? '🎁 Ấp trứng MIỄN PHÍ hôm nay!' : `Ấp trứng: ${P.EGG_COST} 🐟`));
      const cells = P.FRIENDS.map((f) => h('div', { class: `friend-cell tier-${f.tier} ${owned.has(f.id) ? 'got' : ''}` },
        h('span', { 'aria-hidden': 'true' }, owned.has(f.id) ? f.icon : '❔'),
        h('small', {}, owned.has(f.id) ? f.name : P.TIERS[f.tier])));
      return [
        h('section', { class: 'card center egg-card' },
          h('h3', {}, '🥚 Trứng bất ngờ'),
          h('p', {}, `Ấp trứng ra bạn thú mới, bạn sẽ vào phòng chơi với ${pet.name}. Có bạn Hiếm và Siêu hiếm nữa! Mỗi ngày được 1 trứng miễn phí.`),
          egg),
        h('h2', {}, `📖 Sổ sưu tập ${pet.friends.length}/${P.FRIENDS.length}`),
        h('div', { class: 'friend-grid' }, cells),
        h('p', { class: 'muted' }, 'Chạm vào bạn thú trong phòng để nghe tên tiếng Anh của bạn ấy nhé.'),
      ];
    },
    play() {
      const yarn = P.yarnLeft(state);
      const quiz = P.quizLeft(state);
      const fishing = P.fishingLeft(state);
      return [
        h('section', { class: 'card play-card' },
          h('h3', {}, '🎣 Câu cá biển'),
          h('p', {}, 'Cá bơi ngang, bấm vào để câu! 🌟 cá vàng được 5 điểm, nhưng tránh 🦈 cá mập nhé (trừ 3 điểm). Cứ 5 điểm được 1 🐟, tối đa 6 🐟.'),
          h('button', { class: 'btn game wide', type: 'button', disabled: !fishing, onclick: () => fishingGame(ctx, redraw) }, fishing ? `▶ Chơi (còn ${fishing}/${P.FISHING_PER_DAY} lượt hôm nay)` : 'Hết lượt hôm nay, mai chơi tiếp nhé')),
        h('section', { class: 'card play-card' },
          h('h3', {}, '🧶 Bắt bóng len'),
          h('p', {}, `Bóng len chạy nhanh lắm! Bấm thật nhanh để bắt. Cứ 4 quả bắt được là 1 🐟 (tối đa 3 🐟).`),
          h('button', { class: 'btn game wide', type: 'button', disabled: !yarn, onclick: () => yarnGame(ctx, redraw) }, yarn ? `▶ Chơi (còn ${yarn}/${P.YARN_PER_DAY} lượt hôm nay)` : 'Hết lượt hôm nay, mai chơi tiếp nhé')),
        h('section', { class: 'card play-card' },
          h('h3', {}, `📚 ${pet.name} hỏi bài`),
          h('p', {}, `${pet.name} muốn học từ tiếng Anh. Bé chọn giúp mèo nhé! Đúng được 1 🐟, mỗi ngày ${P.QUIZ_PER_DAY} câu.`),
          h('button', { class: 'btn game wide', type: 'button', disabled: !quiz, onclick: () => quizGame(ctx, redraw) }, quiz ? `▶ Trả lời (còn ${quiz}/${P.QUIZ_PER_DAY} câu hôm nay)` : 'Hết câu hỏi hôm nay, mai tiếp nhé')),
      ];
    },
    task() {
      const rows = P.missionStatus(state).map((m) => h('div', { class: `mission ${m.done ? 'done' : ''}` },
        h('span', { class: 'm-icon', 'aria-hidden': 'true' }, m.icon),
        h('span', { class: 'm-body' }, h('b', {}, m.text),
          h('span', { class: 'meter' }, h('i', { style: `width:${(m.have / m.goal) * 100}%` })),
          h('small', {}, `${m.have}/${m.goal}`)),
        m.claimed ? h('span', { class: 'm-got' }, '✅')
          : h('button', { class: 'btn primary', type: 'button', disabled: !m.done, onclick: () => {
            change((s) => P.claimMission(s, m.id));
            sfx('win');
            toast(`+${m.fish} 🐟`);
            redraw();
          } }, m.done ? `Nhận ${m.fish} 🐟` : `${m.fish} 🐟`)));
      const daily = state.daily;
      const allClaimed = daily.claimed.length === P.MISSIONS.length;
      const count = P.MISSIONS.length;
      return [h('section', { class: 'card' }, rows,
        h('button', { class: 'btn game wide', type: 'button', disabled: !allClaimed || daily.bonus, onclick: () => {
          change((s) => P.claimBonus(s));
          sfx('win');
          confetti(80);
          toast(`Làm đủ ${count} nhiệm vụ! +${P.ALL_DONE_BONUS} 🐟`);
          redraw();
        } }, daily.bonus ? '🎁 Đã nhận thưởng hôm nay' : allClaimed ? `🎁 Nhận thưởng đủ ${count} nhiệm vụ: +${P.ALL_DONE_BONUS} 🐟` : `🎁 Làm đủ ${count} nhiệm vụ để nhận thưởng thêm`))];
    },
    shop() {
      const rooms = P.ROOMS.map((r) => {
        const owned = pet.rooms.includes(r.id);
        return h('button', { class: `shop-item room-card ${pet.room === r.id ? 'wearing' : ''}`, type: 'button', disabled: !owned && pet.fish < r.cost, onclick: () => {
          let result;
          const was = pet.room;
          change((s) => { result = P.chooseRoom(s, r.id); });
          if (result === 'ok') {
            sfx('win');
            if (!owned) confetti(40);
            if (was !== r.id) { next.room = true; next.flash = true; toast(`${pet.name} chuyển sang ${r.name}!`); }
          }
          redraw();
        } }, thumb(r.id), h('b', {}, r.name),
        h('small', {}, pet.room === r.id ? '✔ Đang ở đây' : owned ? 'Bấm để chuyển vào' : `${r.cost} 🐟`));
      });
      const items = P.ITEMS.map((item) => {
        const owned = pet.owned.includes(item.id);
        const wearing = pet.wear[item.slot] === item.id;
        return h('button', { class: `shop-item ${wearing ? 'wearing' : ''}`, type: 'button', disabled: !owned && pet.fish < item.cost, onclick: () => {
          if (owned) change((s) => P.toggleWear(s, item.id));
          else {
            let result;
            change((s) => { result = P.buy(s, item.id); });
            if (result === 'ok') { sfx('win'); confetti(40); speak('I love it!'); }
          }
          next.flash = true;
          redraw();
        } },
        h('span', { class: 'prize-icon', 'aria-hidden': 'true' }, item.icon),
        h('b', {}, item.name),
        h('small', {}, owned ? (wearing ? '✔ Đang mặc, bấm để cởi' : 'Bấm để mặc') : `${item.cost} 🐟`));
      });
      return [h('h2', {}, '🏠 Phòng của mèo'), h('div', { class: 'shop' }, rooms), h('h2', {}, '👗 Đồ mặc cho mèo'), h('div', { class: 'shop' }, items)];
    },
  };

  // Khung mèo nằm cố định ở đầu màn hình: bé đổi đồ, đổi phòng ở bên dưới vẫn thấy mèo thay đổi ngay.
  const stage = h('section', { class: `pet-stage ${next.flash ? 'flash' : ''}` },
    scene,
    h('p', { class: 'pet-say' }, `${pet.name} ${mood.text}`),
    h('p', { class: 'pet-sub' }, `${P.levelTitle(lv)} · cấp ${lv} · 🔥 ${P.liveStreak(state)} · 🐟 ${pet.fish} cá`));
  next.flash = false;
  next.room = false;
  ctx.root.replaceChildren(stage, tabs, ...panels[tab]());
}

/** Bắt bóng len: bóng hiện ở chỗ ngẫu nhiên khoảng 1 giây, bấm trúng là bắt được. */
function yarnGame(ctx, back) {
  let ok = false;
  ctx.store.update((s) => { ok = P.startYarn(s); });
  if (!ok) return back();
  ctx.busy(true);
  const TOTAL = 20;
  let shown = 0;
  let caught = 0;
  const score = h('strong', {}, '0 🧶');
  const field = h('div', { class: 'yarn-field' });
  const status = h('p', { class: 'muted' }, 'Bấm vào quả bóng len nhé!');
  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => { stopped = true; ctx.busy(false); back(); } }, '✕ Thoát'), h('strong', {}, '🧶 Bắt bóng len'), score),
    h('section', { class: 'card center' }, status, field));
  let stopped = false;
  const finish = () => {
    if (stopped) return;
    stopped = true;
    let fish = 0;
    ctx.store.update((s) => { fish = P.finishYarn(s, caught); });
    ctx.busy(false);
    sfx(fish ? 'win' : 'tap');
    if (fish) confetti(60);
    ctx.root.replaceChildren(h('section', { class: 'card center pop' },
      h('p', { class: 'emoji bob' }, fish ? '🎉' : '🧶'),
      h('h2', {}, `Bắt được ${caught}/${TOTAL} quả!`),
      h('p', { class: 'meaning' }, fish ? `+${fish} 🐟` : 'Chưa đủ 4 quả để được cá, lần sau cố nhé!'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: back }, 'Về với mèo')));
  };
  const next = () => {
    if (stopped || !field.isConnected) return;
    if (shown >= TOTAL) return finish();
    shown += 1;
    const ball = h('button', { class: 'yarn', type: 'button', 'aria-label': 'Bóng len', style: `left:${Math.random() * 78}%;top:${Math.random() * 74}%` }, '🧶');
    let hit = false;
    ball.addEventListener('click', () => {
      if (hit) return;
      hit = true;
      caught += 1;
      score.textContent = `${caught} 🧶`;
      sfx('good');
      ball.classList.add('caught');
      ball.textContent = '💥';
      setTimeout(() => ball.remove(), 250);
    });
    field.append(ball);
    setTimeout(() => ball.remove(), 1150);
    setTimeout(next, 1000);
  };
  setTimeout(next, 600);
}

/** Câu cá: cá bơi ngang màn hình, bấm trúng để câu. Cá vàng điểm cao, cá mập bị trừ điểm. */
function fishingGame(ctx, back) {
  let ok = false;
  ctx.store.update((s) => { ok = P.startFishing(s); });
  if (!ok) return back();
  ctx.busy(true);
  const TIME = 25;
  const KINDS = [{ e: '🐟', p: 1, w: 5 }, { e: '🐠', p: 1, w: 4 }, { e: '🐡', p: 2, w: 2 }, { e: '🌟', p: 5, w: 1 }, { e: '🦈', p: -3, w: 2 }];
  const total = KINDS.reduce((n, k) => n + k.w, 0);
  let left = TIME;
  let score = 0;
  let stopped = false;
  const scoreEl = h('strong', {}, '0 điểm');
  const timeEl = h('strong', {}, `⏱ ${TIME}`);
  const sea = h('div', { class: 'sea-field' });
  const stop = () => { stopped = true; clearInterval(clock); clearInterval(spawner); };
  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => { stop(); ctx.busy(false); back(); } }, '✕ Thoát'), h('strong', {}, '🎣 Câu cá'), timeEl),
    h('section', { class: 'card center' }, h('p', { class: 'muted' }, 'Bấm vào cá để câu. Tránh cá mập 🦈!'), scoreEl, sea));
  const finish = () => {
    if (stopped) return;
    stop();
    let fish = 0;
    ctx.store.update((s) => { fish = P.finishFishing(s, score); });
    ctx.busy(false);
    sfx(fish ? 'win' : 'tap');
    if (fish) confetti(70);
    ctx.root.replaceChildren(h('section', { class: 'card center pop' },
      h('p', { class: 'emoji bob' }, fish ? '🎉' : '🎣'),
      h('h2', {}, `Được ${score} điểm!`),
      h('p', { class: 'meaning' }, fish ? `+${fish} 🐟` : 'Chưa đủ 5 điểm để được cá, lần sau cố nhé!'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: back }, 'Về với mèo')));
  };
  const spawn = () => {
    if (stopped || !sea.isConnected) return;
    let roll = Math.random() * total;
    const kind = KINDS.find((k) => (roll -= k.w) < 0) || KINDS[0];
    const dir = Math.random() < 0.5 ? 'l' : 'r';
    const secs = (kind.p === 5 ? 1.6 : 2.2) + Math.random() * 1.2;
    const fish = h('button', { class: `swim swim-${dir}`, type: 'button', 'aria-label': 'Cá', style: `top:${6 + Math.random() * 74}%;animation-duration:${secs}s` }, kind.e);
    let hit = false;
    fish.addEventListener('pointerdown', () => {
      if (hit) return;
      hit = true;
      score = Math.max(0, score + kind.p);
      scoreEl.textContent = `${score} điểm`;
      sfx(kind.p < 0 ? 'bad' : 'good');
      fish.classList.add('caught');
      fish.textContent = kind.p > 0 ? `+${kind.p}` : `${kind.p}`;
      setTimeout(() => fish.remove(), 350);
    });
    fish.addEventListener('animationend', () => fish.remove());
    sea.append(fish);
  };
  const clock = setInterval(() => {
    left -= 1;
    timeEl.textContent = `⏱ ${left}`;
    if (left <= 0) finish();
  }, 1000);
  const spawner = setInterval(spawn, 620);
  spawn();
}

/** Mèo hỏi bài: nhìn hình và nghĩa tiếng Việt, chọn từ tiếng Anh đúng. */
function quizGame(ctx, back) {
  const { state } = ctx.store;
  const seen = ctx.words.filter((w) => state.words[w.id]);
  const source = seen.length >= 4 ? seen : ctx.words.slice(0, 60);
  const total = Math.min(P.quizLeft(state), source.length);
  const questions = shuffle(source).slice(0, total);
  if (!questions.length) return back();
  const pet = P.ensurePet(state);
  let index = 0;
  let won = 0;
  ctx.busy(true);

  const show = () => {
    const word = questions[index];
    const wrong = shuffle(ctx.words.filter((w) => w.en !== word.en)).slice(0, 2);
    const options = shuffle([word, ...wrong]);
    const status = h('p', { class: 'feedback', 'aria-live': 'polite' });
    let locked = false;
    ctx.root.replaceChildren(
      h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => { ctx.busy(false); back(); } }, '✕ Thoát'), h('strong', {}, `📚 ${pet.name} hỏi bài`), h('span', { class: 'pill' }, `${index + 1}/${questions.length}`)),
      h('section', { class: 'card center' },
        h('p', { class: 'emoji bob' }, word.emoji || '📝'),
        h('p', { class: 'meaning' }, `"${word.vi}" tiếng Anh là gì?`),
        h('div', { class: 'quiz-options' }, options.map((o) => h('button', { class: 'btn opt', type: 'button', onclick: (e) => {
          if (locked) return;
          locked = true;
          const right = o.en === word.en;
          let fish = 0;
          ctx.store.update((s) => {
            S.recordAnswer(s, word.id, right);
            fish = P.answerQuiz(s, right);
          });
          if (right) won += fish;
          e.currentTarget.classList.add(right ? 'right' : 'wrong');
          sfx(right ? 'good' : 'bad');
          speak(word.en);
          status.textContent = right ? `Đúng rồi: ${word.en}! +1 🐟` : `Là "${word.en}" nhé. Mình nhớ lần sau!`;
          setTimeout(() => { index += 1; if (index < questions.length) show(); else end(); }, 1700);
        } }, o.en))),
        h('button', { class: 'btn soft', type: 'button', onclick: () => speak(word.en) }, '🔊 Nghe từ'),
        status));
  };
  const end = () => {
    ctx.busy(false);
    if (won) confetti(70);
    ctx.root.replaceChildren(h('section', { class: 'card center pop' },
      h('p', { class: 'emoji bob' }, won ? '🎉' : '📚'),
      h('h2', {}, `${pet.name} học được ${won} từ mới!`),
      h('p', { class: 'meaning' }, won ? `+${won} 🐟` : 'Lần sau mình thử lại nhé!'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: back }, 'Về với mèo')));
  };
  show();
}
