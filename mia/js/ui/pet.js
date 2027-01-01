// Màn "Mèo con": chăm sóc (ăn, tắm, vuốt ve), chơi (bắt bóng len, mèo hỏi bài), nhiệm vụ, cửa hàng.
import { h, speak, sfx, confetti, toast } from './dom.js';
import * as P from '../core/pet.js';
import * as S from '../core/state.js';
import { shuffle } from '../core/util.js';
import { catSvg, itemIconHtml, setCatForm } from './catart.js';
import { roomSvg } from './rooms.js';
import { friendHtml } from './pals.js';
import { kitchenView } from './kitchen.js';
import { fashionView } from './fashion.js';

// Việc cần làm sau lần vẽ lại kế tiếp: nháy sáng khi mua đồ, hiệu ứng khi chuyển phòng.
const next = { flash: false, room: false };
const thumb = (id) => { const e = h('span', { class: 'room-thumb', 'aria-hidden': 'true' }); e.innerHTML = roomSvg(id); return e; };

const HELLO = ['Hello! I love you!', 'Let us play today!', 'You are so smart!', 'I am happy!', 'Good morning, friend!'];
const YUM = ['Yummy! Thank you!', 'Delicious!', 'Meow! I love it!'];
// Hình tròn màu và số khó đoán với bé, không dùng trong các trò ghép hình với từ.
const ABSTRACT = /[\u{1F534}\u{1F7E0}-\u{1F7E4}\u26AB\u26AA\u{1F535}\u{1F51F}]|[0-9]\uFE0F?\u20E3/u;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const TABS = [['care', '🏠', 'Chăm sóc'], ['play', '🎮', 'Chơi'], ['pals', '🥚', 'Bạn bè'], ['task', '📋', 'Nhiệm vụ'], ['shop', '🛍️', 'Cửa hàng']];
let tab = 'care';

/** Mèo cùng đồ đang mặc, xếp chồng bằng CSS. */
export function catFigure(state, extra = '') {
  const pet = P.ensurePet(state);
  const mood = P.mood(state);
  setCatForm(P.catForm(state).form, P.catKind(state));
  const size = Math.min(1.1, 0.9 + (P.level(state) - 1) * 0.04);
  const worn = Object.values(pet.wear).map((id) => P.ITEMS.find((x) => x.id === id)).filter(Boolean);
  const body = h('span', { class: 'cat-body', 'aria-hidden': 'true' });
  body.innerHTML = catSvg(mood.tone, worn.map((item) => item.id));
  return h('div', { class: `cat ${mood.tone} ${mood.dirty ? 'dirty' : ''} ${extra}`, style: `--size:${size}` }, body);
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
  const crew = P.shownFriends(state).map((id, k) => {
    const f = P.FRIENDS.find((x) => x.id === id);
    if (!f) return null;
    const el = h('button', { class: 'friend', type: 'button', 'aria-label': f.name, style: `left:${[2, 18, 65, 78, 34, 3, 77, 50][k]}%;bottom:${[8, 56, 54, 8, 3, 60, 62, 3][k]}px;animation-delay:${-k * 1.3}s` });
    el.innerHTML = friendHtml(f);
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
        const grown = P.formsOf(state).find((f) => f.lv > 1 && f.lv === P.level(state) && pet.fed % P.FED_PER_LEVEL === 0);
        if (grown) {
          sfx('win');
          confetti(150);
          toast(`🎉 ${pet.name} lớn lên thành ${grown.name}!`);
          speak(`Wow! ${pet.name} is growing up!`);
          next.flash = true;
        } else {
          confetti(24);
          speak(pick(YUM));
        }
        redraw();
      } }, h('span', { class: 'prize-icon', 'aria-hidden': 'true' }, food.icon), h('b', {}, food.name), h('small', {}, `${food.cost} 🐟`));
      // Hành trình lớn lên: xem các hình đã mở và còn bao nhiêu bữa nữa; chạm để đổi qua lại.
      const now = P.catForm(state).form;
      const forms = P.formsOf(state).map((f) => {
        const open = lv >= f.lv;
        const art = h('span', { class: 'form-art', 'aria-hidden': 'true' });
        art.innerHTML = catSvg('happy', [], null, f.form);
        const need = (f.lv - 1) * P.FED_PER_LEVEL - pet.fed;
        return h('button', { class: `form-cell ${open ? '' : 'locked'} ${now === f.form ? 'on' : ''}`, type: 'button', 'aria-pressed': String(now === f.form), onclick: () => {
          if (!open) return toast(`Cho ăn thêm ${need} bữa nữa để thành ${f.name}!`);
          change((s) => P.chooseForm(s, f.form));
          next.flash = true;
          redraw();
        } }, art, h('b', {}, open ? f.name : '???'), h('small', {}, open ? `Cấp ${f.lv}` : `🔒 Cấp ${f.lv} · còn ${need} bữa`));
      });
      // Bé chọn chăm bé mèo mình thích; mỗi bé lớn riêng.
      const chooser = h('div', { class: 'cat-choose' }, P.CATS.map((c) => {
        const info = P.catInfo(state, c.id);
        const on = P.catKind(state) === c.id;
        const art = h('span', { class: 'form-art', 'aria-hidden': 'true' });
        art.innerHTML = catSvg('happy', info.wear, null, info.form, c.id);
        return h('button', { class: `form-cell ${on ? 'on' : ''}`, type: 'button', 'aria-pressed': String(on), onclick: () => {
          if (on) return;
          change((s) => { P.switchCat(s, c.id); });
          sfx('win');
          speak(`Hello, ${info.name}!`);
          next.flash = true;
          redraw();
        } }, art, h('b', {}, info.name), h('small', {}, `${on ? '💗 Đang chăm · ' : ''}cấp ${info.lv}`));
      }));
      return [
        h('h2', {}, '🐱 Bé chọn chăm mèo nào?'),
        chooser,
        h('section', { class: 'card' },
          h('label', { class: 'row' }, 'Tên mèo: ', nameBox),
          h('div', { class: 'meters' },
            meter('🍽️ Bụng', P.fullness(state)), meter('🛁 Sạch', P.cleanliness(state)),
            h('div', { class: 'pet-meter' }, h('small', {}, '💖 Yêu thương'), h('span', { class: 'meter' }, loveBar))),
          h('p', { class: 'muted' }, `Lớn thêm: ${pet.fed % P.FED_PER_LEVEL}/${P.FED_PER_LEVEL} bữa ăn nữa là ${pet.name} lớn lên. Bấm vào ${pet.name} để vuốt ve (10 cái được 1 🐟, tối đa ${P.PAT_FISH_PER_DAY} 🐟 mỗi ngày).`)),
        h('h2', {}, '🍽️ Cho ăn'),
        h('div', { class: 'foods' }, P.FOODS.map(feedBtn)),
        h('h2', {}, `🌱 ${pet.name} và bé lớn lên`),
        h('p', { class: 'muted' }, 'Chọn hình nào thì ở Ngôi sao thời trang, bé cũng có tóc, váy và trang sức cùng kiểu.'),
        h('div', { class: 'form-row' }, forms),
        h('button', { class: 'btn soft wide', type: 'button', onclick: () => { tab = 'pals'; redraw(); } }, `🐾 Chọn bạn thú vào nhà (${P.shownFriends(state).length}/${P.SHOW_MAX})`),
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
          egg.innerHTML = friendHtml(res.friend);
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
      const inHouse = P.shownFriends(state);
      const cells = P.FRIENDS.map((f) => {
        const pic = h('span', { 'aria-hidden': 'true' });
        pic.innerHTML = owned.has(f.id) ? friendHtml(f) : '❔';
        const home = inHouse.includes(f.id);
        return h('button', { class: `friend-cell tier-${f.tier} ${owned.has(f.id) ? 'got' : ''} ${home ? 'home' : ''}`, type: 'button', disabled: !owned.has(f.id), 'aria-pressed': String(home), onclick: () => {
          let result;
          change((s) => { result = P.toggleShow(s, f.id); });
          if (result === 'full') return toast(`Nhà đã đủ ${P.SHOW_MAX} bạn. Chạm một bạn có 🏠 để cho ra trước nhé.`);
          if (result === 'none') return toast('Nhà cần ít nhất 1 bạn.');
          if (result === 'in') speak(f.en);
          redraw();
        } }, pic, h('small', {}, owned.has(f.id) ? f.name : P.TIERS[f.tier]), home ? h('i', { class: 'home-mark', 'aria-hidden': 'true' }, '🏠') : '');
      });
      return [
        h('section', { class: 'card center egg-card' },
          h('h3', {}, '🥚 Trứng bất ngờ'),
          h('p', {}, `Ấp trứng ra bạn thú mới, bạn sẽ vào phòng chơi với ${pet.name}. Có bạn Hiếm và Siêu hiếm nữa! Mỗi ngày được 1 trứng miễn phí.`),
          egg),
        h('h2', {}, `📖 Sổ sưu tập ${pet.friends.length}/${P.FRIENDS.length}`),
        h('div', { class: 'friend-grid' }, cells),
        h('p', { class: 'muted' }, `Chạm vào bạn đã mở trong sổ để chọn bạn yêu thích vào nhà (tối đa ${P.SHOW_MAX} bạn, có dấu 🏠). Chạm vào bạn trong phòng để nghe tên tiếng Anh.`),
      ];
    },
    play() {
      const yarn = P.yarnLeft(state);
      const quiz = P.quizLeft(state);
      const fishing = P.fishingLeft(state);
      const party = P.partyLeft(state);
      const hunt = P.huntLeft(state);
      return [
        h('section', { class: 'card play-card' },
          h('h3', {}, `👩‍🍳 Bếp của ${pet.name}`),
          h('p', {}, `Tự cắt, nhào, nướng để làm pizza, bánh kem và kem cho ${pet.name} ăn! Nấu bao nhiêu cũng được, ${P.COOK_PER_DAY} món đầu mỗi ngày được thưởng 🐟.`),
          h('button', { class: 'btn primary wide', type: 'button', onclick: () => kitchenView(ctx, redraw) }, '▶ Vào bếp')),
        h('section', { class: 'card play-card' },
          h('h3', {}, '👗 Ngôi sao thời trang'),
          h('p', {}, `Chọn đồ cho bé hoặc cho ${pet.name} theo chủ đề rồi lên sàn diễn! ${P.STYLE_PER_DAY} lần đầu mỗi ngày được 2 🐟.`),
          h('button', { class: 'btn primary wide', type: 'button', onclick: () => fashionView(ctx, redraw) }, '▶ Đi diễn')),
        h('section', { class: 'card play-card' },
          h('h3', {}, `🍰 Tiệc trà cùng ${pet.name}`),
          h('p', {}, `${pet.name} nói món muốn ăn bằng tiếng Anh, bé nghe rồi chọn đúng món cho mèo nhé! 8 món, đúng 2 món được 1 🐟 (đúng hết thưởng thêm).`),
          h('button', { class: 'btn game wide', type: 'button', disabled: !party, onclick: () => partyGame(ctx, redraw) }, party ? `▶ Cùng chơi (còn ${party}/${P.PARTY_PER_DAY} lượt hôm nay)` : 'Hết lượt hôm nay, mai chơi tiếp nhé')),
        h('section', { class: 'card play-card' },
          h('h3', {}, `🐭 ${pet.name} bắt chuột`),
          h('p', {}, 'Nghe từ tiếng Anh rồi đập đúng chuột đang cầm món đó! Đập trúng liên tiếp được combo, phô mai 🧀 được 5 điểm. Cứ 8 điểm được 1 🐟 (tối đa 5 🐟).'),
          h('button', { class: 'btn game wide', type: 'button', disabled: !hunt, onclick: () => huntGame(ctx, redraw) }, hunt ? `▶ Chơi (còn ${hunt}/${P.HUNT_PER_DAY} lượt hôm nay)` : 'Hết lượt hôm nay, mai chơi tiếp nhé')),
        h('section', { class: 'card play-card' },
          h('h3', {}, '🎣 Câu cá biển'),
          h('p', {}, 'Mèo cầm cần câu trên cầu gỗ. Bấm vào chỗ có cá để thả dây câu! 🌟 cá vàng được 5 điểm, tránh 🥾 chiếc ủng cũ (trừ 1 điểm). Có 5 màn, thêm 💎 hộp kim cương và 🥅 lưới to. Cứ 5 điểm được 1 🐟.'),
          h('button', { class: 'btn game wide', type: 'button', disabled: !fishing, onclick: () => fishingMenu(ctx, redraw) }, fishing ? `▶ Chơi (còn ${fishing}/${P.FISHING_PER_DAY} lượt hôm nay)` : 'Hết lượt hôm nay, mai chơi tiếp nhé')),
        h('section', { class: 'card play-card' },
          h('h3', {}, '🧶 Bắt bóng len'),
          h('p', {}, `Bóng len nảy khắp nơi, bấm để mèo nhảy vồ! Bắt liền nhau được combo, 🌟 và 🐟 điểm cao, tránh con ong 🐝. Cứ 6 điểm được 1 🐟 (tối đa 4 🐟).`),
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
      const icon = (item) => { const el = h('span', { class: 'prize-icon', 'aria-hidden': 'true' }); el.innerHTML = itemIconHtml(item); return el; };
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
        icon(item),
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

/** Bắt bóng len: bóng nảy khắp sân, bấm trúng để mèo nhảy vồ. Bắt liên tiếp được combo; cá và sao điểm cao; tránh con ong. */
function yarnGame(ctx, back) {
  let ok = false;
  ctx.store.update((s) => { ok = P.startYarn(s); });
  if (!ok) return back();
  ctx.busy(true);
  const TIME = 25;
  const SIZE = 54;
  const KINDS = [
    { e: '🧶', p: 1, w: 6 }, { e: '🧶', p: 1, w: 3, cls: 'pinkball' }, { e: '🐟', p: 3, w: 2 },
    { e: '🌟', p: 5, w: 1, cls: 'gold' }, { e: '🐝', p: -2, w: 2, cls: 'bee' }, { e: '⏰', p: 0, w: 1, power: 'time' },
  ];
  const total = KINDS.reduce((n, k) => n + k.w, 0);
  let left = TIME;
  let score = 0;
  let combo = 0;
  let stopped = false;
  const items = new Set();
  const scoreEl = h('strong', {}, '0 điểm');
  const timeEl = h('strong', {}, `⏱ ${TIME}`);
  const comboEl = h('span', { class: 'combo-badge', hidden: true });
  const field = h('div', { class: 'yarn-field yarn2' });
  const cat = h('span', { class: 'y2-cat', 'aria-hidden': 'true' });
  const mood = (tone) => { cat.innerHTML = catSvg(tone); };
  mood('ok');
  field.append(cat, h('p', { class: 'rod-hint y2-hint' }, '👆 Bấm bóng len để mèo vồ! Tránh con ong 🐝'));
  const stop = () => { stopped = true; clearInterval(clock); clearInterval(spawner); };
  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => { stop(); ctx.busy(false); back(); } }, '✕ Thoát'), h('strong', {}, '🧶 Bắt bóng len'), timeEl),
    h('section', { class: 'card center' }, h('div', { class: 'row' }, scoreEl, comboEl), field));

  const floatText = (text, x, y) => {
    const el = h('i', { class: 'y2-pop' }, text);
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    field.append(el);
    setTimeout(() => el.remove(), 800);
  };
  const setCombo = (n) => {
    combo = n;
    const mult = 1 + Math.min(2, Math.floor(combo / 4));
    comboEl.hidden = combo < 2;
    comboEl.textContent = `🔥 Combo ${combo}${mult > 1 ? ` · x${mult}` : ''}`;
    return mult;
  };
  const finish = () => {
    if (stopped) return;
    stop();
    let fish = 0;
    ctx.store.update((s) => { fish = P.finishYarn(s, score); });
    ctx.busy(false);
    sfx(fish ? 'win' : 'tap');
    if (fish) confetti(60);
    ctx.root.replaceChildren(h('section', { class: 'card center pop' },
      h('p', { class: 'emoji bob' }, fish ? '🎉' : '🧶'),
      h('h2', {}, `Được ${score} điểm!`),
      h('p', { class: 'meaning' }, fish ? `+${fish} 🐟` : 'Chưa đủ 6 điểm để được cá, lần sau cố nhé!'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: back }, 'Về với mèo')));
  };
  const catch1 = (it) => {
    items.delete(it);
    const kind = it.kind;
    field.querySelector('.y2-hint')?.remove();
    cat.style.left = `${Math.min(field.clientWidth - 70, Math.max(0, it.x - 8))}px`;
    cat.classList.remove('pounce'); void cat.offsetWidth; cat.classList.add('pounce');
    let text;
    if (kind.power === 'time') { left += 4; timeEl.textContent = `⏱ ${left}`; text = '+4 giây'; setCombo(combo + 1); mood('happy'); sfx('good'); }
    else if (kind.p < 0) { setCombo(0); score = Math.max(0, score + kind.p); text = `${kind.p}`; mood('hungry'); sfx('bad'); }
    else { const mult = setCombo(combo + 1); const gain = kind.p * mult; score += gain; text = `+${gain}`; mood('happy'); sfx('good'); if (kind.p >= 5) confetti(30); }
    scoreEl.textContent = `${score} điểm`;
    it.el.classList.add('caught');
    it.el.textContent = text;
    floatText(text, it.x, it.y - 10);
    setTimeout(() => { it.el.remove(); if (!stopped) mood('ok'); }, 380);
  };
  field.addEventListener('pointerdown', (e) => {
    if (e.target === field && combo) { setCombo(0); sfx('tap'); }
  });
  const spawn = () => {
    if (stopped || !field.isConnected || items.size >= 7) return;
    let roll = Math.random() * total;
    const kind = KINDS.find((k) => (roll -= k.w) < 0) || KINDS[0];
    const W = field.clientWidth || 320;
    const angle = Math.random() * Math.PI * 2;
    const speed = 110 + Math.random() * 90;
    const el = h('button', { class: `y2-item ${kind.cls || ''}`, type: 'button', 'aria-label': kind.e }, kind.e);
    const it = { el, kind, x: Math.random() * (W - SIZE), y: Math.random() * 120, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed + 40, age: 0, life: kind.p >= 5 ? 2.6 : 3.8 };
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (items.has(it)) catch1(it); });
    items.add(it);
    field.append(el);
  };
  let last = performance.now();
  const tick = (now) => {
    if (stopped) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const W = field.clientWidth;
    const H = field.clientHeight - 74;
    const ramp = 1 + ((TIME - left) / TIME) * 0.9;
    items.forEach((it) => {
      it.x += it.vx * dt * ramp; it.y += it.vy * dt * ramp; it.age += dt;
      if (it.x < 0 || it.x > W - SIZE) { it.vx = -it.vx; it.x = Math.min(W - SIZE, Math.max(0, it.x)); }
      if (it.y < 0 || it.y > H - SIZE) { it.vy = -it.vy; it.y = Math.min(H - SIZE, Math.max(0, it.y)); }
      if (it.age > it.life) { items.delete(it); it.el.remove(); return; }
      it.el.style.transform = `translate(${it.x}px, ${it.y}px) rotate(${(it.age * 200) % 360}deg)`;
    });
    requestAnimationFrame(tick);
  };
  const clock = setInterval(() => { left -= 1; timeEl.textContent = `⏱ ${Math.max(0, left)}`; if (left <= 0) finish(); }, 1000);
  const spawner = setInterval(spawn, 520);
  requestAnimationFrame((now) => { last = now; spawn(); spawn(); tick(now); });
}

/** Mimi bắt chuột: nghe từ tiếng Anh, đập đúng chuột đang cầm món đó. Đập trúng liên tiếp được combo, phô mai 🧀 được nhiều điểm. */
function huntGame(ctx, back) {
  const catName = ctx.store.state.pet.name;
  let ok = false;
  ctx.store.update((s) => { ok = P.startHunt(s); });
  if (!ok) return back();
  ctx.busy(true);
  const { state } = ctx.store;
  const withPic = ctx.words.filter((w) => w.emoji && !ABSTRACT.test(w.emoji));
  const seen = withPic.filter((w) => state.words[w.id]);
  const source = seen.length >= 8 ? seen : withPic.slice(0, 80);
  const TIME = 30;
  let left = TIME;
  let score = 0;
  let combo = 0;
  let stopped = false;
  let target = null;
  let targetAt = 0;
  const scoreEl = h('strong', {}, '0 điểm');
  const timeEl = h('strong', {}, `⏱ ${TIME}`);
  const comboEl = h('span', { class: 'combo-badge', hidden: true });
  const word = h('b', {}, '...');
  const cat = h('span', { class: 'hunt-cat', 'aria-hidden': 'true' });
  const mood = (tone) => { cat.innerHTML = catSvg(tone); };
  mood('ok');
  const prompt = h('div', { class: 'hunt-prompt' }, cat,
    h('div', {}, h('small', {}, 'Bắt chuột cầm:'), word),
    h('button', { class: 'btn soft', type: 'button', onclick: () => target && speak(target.en) }, '🔊'));
  const holes = Array.from({ length: 9 }, () => ({ busy: false, el: h('div', { class: 'hole' }, h('i', { class: 'hole-back' }), h('i', { class: 'hole-front' })) }));
  const grid = h('div', { class: 'hunt-grid' }, holes.map((x) => x.el));
  const stop = () => { stopped = true; clearInterval(clock); clearInterval(spawner); };
  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => { stop(); ctx.busy(false); back(); } }, '✕ Thoát'), h('strong', {}, `🐭 ${catName} bắt chuột`), timeEl),
    h('section', { class: 'card center' }, h('div', { class: 'row' }, scoreEl, comboEl), prompt, grid));

  const newTarget = () => {
    const pool = source.filter((w) => !target || w.id !== target.id);
    target = pool[Math.floor(Math.random() * pool.length)];
    targetAt = Date.now();
    word.textContent = target.en;
    speak(target.en);
  };
  const setCombo = (n) => {
    combo = n;
    const mult = 1 + Math.min(2, Math.floor(combo / 3));
    comboEl.hidden = combo < 2;
    comboEl.textContent = `🔥 Combo ${combo}${mult > 1 ? ` · x${mult}` : ''}`;
    return mult;
  };
  const finish = () => {
    if (stopped) return;
    stop();
    let fish = 0;
    ctx.store.update((s) => { fish = P.finishHunt(s, score); });
    ctx.busy(false);
    sfx(fish ? 'win' : 'tap');
    if (fish) confetti(80);
    ctx.root.replaceChildren(h('section', { class: 'card center pop' },
      h('p', { class: 'emoji bob' }, fish ? '🏆' : '🐭'),
      h('h2', {}, `Được ${score} điểm!`),
      h('p', { class: 'meaning' }, fish ? `+${fish} 🐟` : 'Chưa đủ 8 điểm để được cá, lần sau cố nhé!'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: back }, 'Về với mèo')));
  };
  const pop = (hole) => {
    const roll = Math.random();
    const kind = roll < 0.07 ? 'cheese' : roll < 0.52 ? 'target' : 'decoy';
    const item = kind === 'target' ? target
      : kind === 'decoy' ? (() => { const others = source.filter((w) => w.emoji !== target.emoji); return others[Math.floor(Math.random() * others.length)]; })() : null;
    if (kind !== 'cheese' && !item) return;
    hole.busy = true;
    const mouse = h('button', { class: `mouse ${kind}`, type: 'button', 'aria-label': kind === 'cheese' ? 'Phô mai' : 'Chuột' },
      h('span', { class: 'mouse-item' }, kind === 'cheese' ? '🧀' : item.emoji), h('span', { class: 'mouse-face' }, '🐭'));
    hole.el.insertBefore(mouse, hole.el.lastChild);
    requestAnimationFrame(() => mouse.classList.add('up'));
    let done = false;
    const leave = (ms = 260) => { mouse.classList.remove('up'); setTimeout(() => { mouse.remove(); hole.busy = false; }, ms); };
    mouse.addEventListener('pointerdown', () => {
      if (done || stopped) return;
      done = true;
      const rect = mouse.getBoundingClientRect();
      const box = grid.getBoundingClientRect();
      const note = (text) => {
        const el = h('i', { class: 'y2-pop' }, text);
        el.style.left = `${rect.left - box.left + 12}px`; el.style.top = `${rect.top - box.top}px`;
        grid.append(el); setTimeout(() => el.remove(), 800);
      };
      if (kind === 'cheese') { score += 5; note('+5 🧀'); setCombo(combo); mood('happy'); sfx('win'); }
      else if (kind === 'target') {
        const mult = setCombo(combo + 1);
        const gain = 2 * mult;
        score += gain; note(`+${gain}`); mood('happy'); sfx('good');
        mouse.classList.add('hit');
        setTimeout(newTarget, 350);
      } else { setCombo(0); score = Math.max(0, score - 1); note('-1'); mood('hungry'); sfx('bad'); mouse.classList.add('nope'); }
      scoreEl.textContent = `${score} điểm`;
      setTimeout(() => { if (!stopped) mood('ok'); }, 450);
      leave(300);
    });
    setTimeout(() => { if (!done) leave(); }, Math.max(850, 1600 - (TIME - left) * 22));
  };
  const spawn = () => {
    if (stopped || !grid.isConnected) return;
    if (Date.now() - targetAt > 8000) newTarget();
    const free = holes.filter((x) => !x.busy);
    if (free.length > 5) pop(free[Math.floor(Math.random() * free.length)]);
    else if (free.length > 2 && Math.random() < 0.7) pop(free[Math.floor(Math.random() * free.length)]);
  };
  const clock = setInterval(() => { left -= 1; timeEl.textContent = `⏱ ${Math.max(0, left)}`; if (left <= 0) finish(); }, 1000);
  const spawner = setInterval(spawn, 560);
  newTarget();
}
// Vật phẩm dưới biển. p = điểm, w = độ hay gặp (chỉ có ở màn từ lv trở lên).
const SEA = {
  fish: { e: '🐟', en: 'fish', p: 1, w: 5, lv: 1 }, tropical: { e: '🐠', en: 'tropical fish', p: 1, w: 4, lv: 1 }, puffer: { e: '🐡', en: 'puffer fish', p: 2, w: 2, lv: 2 },
  star: { e: '🌟', en: 'star', p: 5, w: 1, lv: 1 }, boot: { e: '🥾', en: 'boot', p: -1, w: 2, lv: 1 }, shark: { e: '🦈', en: 'shark', p: -3, w: 2, lv: 3 },
  diamond: { e: '💎', en: 'diamond', p: 10, w: 1, lv: 3, rare: true }, clock: { e: '⏰', en: 'clock', p: 0, w: 1, lv: 2, power: 'time' }, net: { e: '🥅', en: 'net', p: 0, w: 1, lv: 4, power: 'net' },
  crab: { e: '🦀', en: 'crab', p: 3, w: 2, lv: 6 }, octopus: { e: '🐙', en: 'octopus', p: 4, w: 2, lv: 6 },
  shrimp: { e: '🦐', en: 'shrimp', p: 3, w: 2, lv: 7 }, turtle: { e: '🐢', en: 'turtle', p: -2, w: 1, lv: 7 },
  whale: { e: '🐳', en: 'whale', p: 8, w: 1, lv: 8, rare: true }, dolphin: { e: '🐬', en: 'dolphin', p: 6, w: 1, lv: 9 },
  crown: { e: '👑', en: 'crown', p: 15, w: 0.6, lv: 10, rare: true },
};
// Từ màn 6: bắt đúng con mèo đòi (bằng tiếng Anh) thì được thêm điểm.
const HUNT_LEVEL = 6;
const HUNT_BONUS = 5;
const FISH_LEVELS = [
  { n: 1, name: 'Bãi cạn', icon: '🏖️', secs: [4.8, 6.4], spawn: 950, time: 30 },
  { n: 2, name: 'Rạn san hô', icon: '🪸', secs: [4.0, 5.4], spawn: 850, time: 30 },
  { n: 3, name: 'Biển sâu', icon: '🌊', secs: [3.4, 4.8], spawn: 780, time: 30 },
  { n: 4, name: 'Kho báu', icon: '🏴‍☠️', secs: [3.0, 4.4], spawn: 700, time: 30 },
  { n: 5, name: 'Vực thẳm', icon: '🌌', secs: [2.5, 3.8], spawn: 620, time: 35 },
  { n: 6, name: 'Đảo cua', icon: '🦀', secs: [2.8, 4.0], spawn: 640, time: 35 },
  { n: 7, name: 'Vịnh rùa', icon: '🐢', secs: [2.7, 3.9], spawn: 620, time: 35 },
  { n: 8, name: 'Biển cá voi', icon: '🐳', secs: [2.5, 3.7], spawn: 600, time: 40 },
  { n: 9, name: 'Vịnh cá heo', icon: '🐬', secs: [2.4, 3.6], spawn: 580, time: 40 },
  { n: 10, name: 'Cung điện biển', icon: '👑', secs: [2.3, 3.5], spawn: 560, time: 40 },
];
const SEA_NOTES = ['💎 Hộp kim cương: +10 điểm (từ màn 3)', '🥅 Lưới to: lần thả kế tiếp vớt cả đàn cá (từ màn 4)', '⏰ Đồng hồ: thêm 5 giây (từ màn 2)', '🦈 Cá mập: trừ 3 điểm (từ màn 3)', '🎯 Từ màn 6: mèo đòi con gì bằng tiếng Anh, bắt đúng được thêm 5 điểm', '🐢 Rùa: để bạn ấy bơi đi, bắt bị trừ 2 điểm (từ màn 7)'];

/** Chọn màn câu cá. Đủ điểm mục tiêu ở màn cao nhất thì mở màn kế tiếp. */
function fishingMenu(ctx, back) {
  const { state } = ctx.store;
  const unlocked = P.fishingLevel(state);
  const left = P.fishingLeft(state);
  const rows = FISH_LEVELS.map((lv) => {
    const open = lv.n <= unlocked;
    const goal = P.FISH_GOALS[lv.n - 1];
    return h('button', { class: `fish-level ${open ? '' : 'locked'}`, type: 'button', disabled: !open || !left, onclick: () => fishingGame(ctx, back, lv) },
      h('span', { class: 'fl-icon', 'aria-hidden': 'true' }, open ? lv.icon : '🔒'),
      h('b', {}, `Màn ${lv.n}: ${lv.name}`),
      h('small', {}, open ? (goal ? `Được ${goal} điểm để mở màn ${lv.n + 1}` : 'Màn khó nhất!') : `Qua màn ${lv.n - 1} để mở`));
  });
  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: back }, '‹ Về với mèo'), h('strong', {}, '🎣 Chọn màn câu cá'), h('span', {}, `${left}/${P.FISHING_PER_DAY} lượt`)),
    h('section', { class: 'card' }, h('div', { class: 'fish-levels' }, rows),
      h('details', { open: true }, h('summary', {}, 'Vật phẩm trong biển'), SEA_NOTES.map((n) => h('p', { class: 'muted' }, n)))));
}

/** Câu cá: mèo cầm cần câu trên cầu gỗ. Bé bấm vào chỗ có cá, dây câu thả xuống, trúng cá thì cuốn cá lên. */
function fishingGame(ctx, back, level = FISH_LEVELS[0]) {
  let ok = false;
  ctx.store.update((s) => { ok = P.startFishing(s); });
  if (!ok) return back();
  ctx.busy(true);
  const kinds = Object.values(SEA).filter((k) => k.lv <= level.n);
  const total = kinds.reduce((n, k) => n + k.w, 0);
  const byEmoji = Object.fromEntries(Object.values(SEA).map((k) => [k.e, k]));
  const startLv = P.fishingLevel(ctx.store.state);
  let left = level.time;
  let score = 0;
  let stopped = false;
  let casting = false;
  let netReady = false;
  const scoreEl = h('strong', {}, '0 điểm');
  const timeEl = h('strong', {}, `⏱ ${left}`);
  const netEl = h('span', { class: 'net-badge', hidden: true }, '🥅 Lưới to sẵn sàng!');
  const sea = h('div', { class: `sea-field rod-field sea-lv${level.n}` });
  const pierCat = h('span', { class: 'pier-cat', 'aria-hidden': 'true' });
  pierCat.innerHTML = catSvg('happy');
  const tip = { x: 0, y: 0 };
  const rest = { x: 0, y: 0 };
  const hook = { x: 0, y: 0 };
  const svgBox = h('div', { class: 'rod-layer', 'aria-hidden': 'true' });
  const hint = h('p', { class: 'rod-hint' }, '👆 Bấm vào chỗ có cá để thả câu!');
  sea.append(h('div', { class: 'pier' }), pierCat, svgBox, hint);
  const prey = kinds.filter((k) => k.p > 0);
  let wanted = null;
  const huntEl = h('button', { type: 'button', class: 'hunt', hidden: level.n < HUNT_LEVEL, onclick: () => wanted && speak(`Catch the ${wanted.en}!`) });
  const newHunt = () => {
    if (level.n < HUNT_LEVEL) return;
    const others = prey.filter((k) => k !== wanted);
    wanted = others[Math.floor(Math.random() * others.length)];
    huntEl.textContent = `🎯 🔊 Catch the ${wanted.en}!`;
    speak(`Catch the ${wanted.en}!`);
  };
  const stop = () => { stopped = true; clearInterval(clock); clearInterval(spawner); };
  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: () => { stop(); ctx.busy(false); back(); } }, '✕ Thoát'), h('strong', {}, `🎣 Màn ${level.n}: ${level.name}`), timeEl),
    h('section', { class: 'card center' }, h('div', { class: 'row' }, scoreEl, netEl), huntEl, sea));

  let draw = () => {};
  const layout = () => {
    const W = sea.clientWidth || 340;
    const H = sea.clientHeight || 340;
    tip.x = W * 0.36; tip.y = 20;
    rest.x = tip.x; rest.y = tip.y + 52;
    if (!casting) { hook.x = rest.x; hook.y = rest.y; }
    svgBox.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <path d="M${W * 0.2} 62 Q${W * 0.27} 34 ${tip.x} ${tip.y}" stroke="#7a4a22" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle class="netring" r="0" fill="#fff" fill-opacity=".18" stroke="#fff" stroke-width="3" stroke-dasharray="8 6"/>
      <path class="line" d="" stroke="#fff" stroke-width="1.8" fill="none" opacity=".9"/>
      <text class="hk" font-size="26" text-anchor="middle">🪝</text><text class="cg" font-size="34" text-anchor="middle"></text>
      <text class="pop" font-size="26" font-weight="900" text-anchor="middle" fill="#fff" stroke="#0007" stroke-width="3" paint-order="stroke"></text></svg>`;
    const line = svgBox.querySelector('.line');
    const hk = svgBox.querySelector('.hk');
    const cg = svgBox.querySelector('.cg');
    draw = (caught) => {
      line.setAttribute('d', `M${tip.x} ${tip.y} L${hook.x} ${hook.y - 12}`);
      hk.textContent = netReady ? '🥅' : '🪝';
      hk.setAttribute('font-size', netReady ? '40' : '26');
      hk.setAttribute('x', hook.x); hk.setAttribute('y', hook.y + 6);
      cg.setAttribute('x', hook.x); cg.setAttribute('y', hook.y + 36);
      if (caught !== undefined) cg.textContent = caught;
    };
    draw('');
  };
  const tween = (to, ms) => new Promise((done) => {
    const from = { x: hook.x, y: hook.y };
    const t0 = performance.now();
    const step = (now) => {
      if (stopped) return done();
      const k = Math.min(1, (now - t0) / ms);
      const e = k * k * (3 - 2 * k);
      hook.x = from.x + (to.x - from.x) * e;
      hook.y = from.y + (to.y - from.y) * e;
      draw();
      if (k < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  });
  const pop = (text, x, y) => {
    const el = svgBox.querySelector('.pop');
    if (!el) return;
    el.textContent = text;
    el.setAttribute('x', x); el.setAttribute('y', y);
    el.style.animation = 'none';
    void el.getBoundingClientRect();
    el.style.animation = 'rod-pop .9s forwards';
  };
  const setNet = (on) => { netReady = on; netEl.hidden = !on; draw(); };
  const cheer = () => { pierCat.classList.remove('cheer'); void pierCat.offsetWidth; pierCat.classList.add('cheer'); };

  const finish = () => {
    if (stopped) return;
    stop();
    let fish = 0;
    ctx.store.update((s) => { fish = P.finishFishing(s, score, level.n); });
    const nowLv = P.fishingLevel(ctx.store.state);
    const opened = nowLv > startLv ? FISH_LEVELS[nowLv - 1] : null;
    const goal = P.FISH_GOALS[level.n - 1];
    ctx.busy(false);
    sfx(fish ? 'win' : 'tap');
    if (fish || opened) confetti(opened ? 140 : 70);
    ctx.root.replaceChildren(h('section', { class: 'card center pop' },
      h('p', { class: 'emoji bob' }, opened ? '🔓' : fish ? '🎉' : '🎣'),
      h('h2', {}, `Được ${score} điểm!`),
      h('p', { class: 'meaning' }, fish ? `+${fish} 🐟` : 'Chưa đủ 5 điểm để được cá, lần sau cố nhé!'),
      opened ? h('p', { class: 'meaning' }, `🔓 Mở khóa Màn ${opened.n}: ${opened.name}!`)
        : (goal && level.n === startLv && score < goal) ? h('p', { class: 'muted' }, `Cần ${goal} điểm để mở màn ${level.n + 1}.`) : '',
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => fishingMenu(ctx, back) }, 'Chơi tiếp / chọn màn'),
      h('button', { class: 'btn soft wide', type: 'button', onclick: back }, 'Về với mèo')));
  };

  // Tính tất cả cá trong bán kính quanh điểm thả; lưới to thì bán kính lớn và vớt cả đàn.
  const fishAround = (x, y, radius) => {
    const box = sea.getBoundingClientRect();
    const found = [];
    sea.querySelectorAll('.swim').forEach((el) => {
      const r = el.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - box.left - x, r.top + r.height / 2 - box.top - y);
      if (d < radius) found.push({ el, d, kind: byEmoji[el.dataset.e] || SEA.fish });
    });
    return found.sort((p, q) => p.d - q.d);
  };
  const gain = (kind) => {
    if (kind.power === 'time') { left += 5; timeEl.textContent = `⏱ ${left}`; return '+5 giây'; }
    if (kind.power === 'net') { setNet(true); return 'Lưới to!'; }
    score = Math.max(0, score + kind.p);
    scoreEl.textContent = `${score} điểm`;
    return kind.p > 0 ? `+${kind.p}` : `${kind.p}`;
  };

  const cast = async (x, y) => {
    if (casting || stopped) return;
    casting = true;
    hint.remove();
    sfx('tap');
    const bigNet = netReady;
    await tween({ x, y }, 260);
    if (stopped) return;
    const hits = bigNet ? fishAround(x, y, 150) : fishAround(x, y, 52).slice(0, 1);
    if (bigNet) {
      const ring = svgBox.querySelector('.netring');
      ring.setAttribute('cx', x); ring.setAttribute('cy', y); ring.setAttribute('r', 150);
      ring.style.animation = 'none'; void ring.getBoundingClientRect(); ring.style.animation = 'net-ring .7s forwards';
      setNet(false);
    }
    if (hits.length) {
      const labels = [];
      hits.forEach((hit) => { hit.el.remove(); labels.push(hit.kind.e); });
      draw(bigNet ? labels.slice(0, 4).join('') : labels[0]);
      const best = hits.some((p) => p.kind.rare || p.kind.p >= 5);
      sfx(hits.every((p) => p.kind.p < 0) ? 'bad' : 'good');
      if (best) confetti(40);
      await tween(rest, 560);
      draw('');
      const texts = hits.map((p) => gain(p.kind));
      // Đọc tên con vừa câu được để bé nhớ từ; đúng con đang tìm thì thưởng và đổi con khác.
      const found = wanted && hits.some((p) => p.kind === wanted);
      if (found) { score += HUNT_BONUS; scoreEl.textContent = `${score} điểm`; confetti(40); }
      pop(found ? `Yes! +${HUNT_BONUS} 🎯` : bigNet ? `Lưới to: ${hits.length} con!` : texts[0], tip.x, tip.y + 34);
      cheer();
      if (found) newHunt();
      else if (!bigNet) speak(hits[0].kind.en);
    } else {
      await tween(rest, 380);
    }
    casting = false;
  };
  sea.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.rod-hint')) return;
    const box = sea.getBoundingClientRect();
    const x = Math.min(box.width - 18, Math.max(18, e.clientX - box.left));
    const y = Math.min(box.height - 18, Math.max(110, e.clientY - box.top));
    cast(x, y);
  });

  const spawn = () => {
    if (stopped || !sea.isConnected) return;
    let roll = Math.random() * total;
    const rolled = kinds.find((k) => (roll -= k.w) < 0) || kinds[0];
    // Cho con đang tìm hiện ra thường hơn, để bé không phải chờ mãi.
    const kind = wanted && Math.random() < 0.2 ? wanted : rolled;
    const dir = Math.random() < 0.5 ? 'l' : 'r';
    const [lo, hi] = level.secs;
    const secs = (kind.rare || kind.p >= 5 ? lo - 0.8 : lo) + Math.random() * (hi - lo);
    const fish = h('span', { class: `swim swim-${dir} ${kind.rare ? 'rare' : ''} ${kind.power ? 'power' : ''}`, 'data-e': kind.e, style: `top:${36 + Math.random() * 54}%;animation-duration:${secs}s` }, kind.e);
    fish.addEventListener('animationend', () => fish.remove());
    sea.append(fish);
  };
  const clock = setInterval(() => {
    left -= 1;
    timeEl.textContent = `⏱ ${Math.max(0, left)}`;
    if (left <= 0) finish();
  }, 1000);
  const spawner = setInterval(spawn, level.spawn);
  requestAnimationFrame(() => { layout(); newHunt(); spawn(); });
}
/** Tiệc trà cùng Mimi: mèo nói món muốn ăn bằng tiếng Anh, bé nghe và chọn đúng món cho mèo. */
function partyGame(ctx, back) {
  const catName = ctx.store.state.pet.name;
  let ok = false;
  ctx.store.update((s) => { ok = P.startParty(s); });
  if (!ok) return back();
  ctx.busy(true);
  const { state } = ctx.store;
  const withPic = ctx.words.filter((w) => w.emoji && !ABSTRACT.test(w.emoji));
  const seen = withPic.filter((w) => state.words[w.id]);
  const source = seen.length >= 6 ? seen : withPic.slice(0, 80);
  const ROUNDS = 8;
  const targets = shuffle([...source]).slice(0, ROUNDS);
  let at = 0;
  let correct = 0;
  let stopped = false;
  const cat = h('div', { class: 'party-cat' });
  const mood = (tone) => { cat.innerHTML = catSvg(tone); };
  const bubble = h('div', { class: 'party-bubble' });
  const choices = h('div', { class: 'party-choices' });
  const info = h('strong', {}, `1/${ROUNDS}`);
  const exit = () => { stopped = true; ctx.busy(false); back(); };
  ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: exit }, '✕ Thoát'), h('strong', {}, `🍰 Tiệc trà cùng ${catName}`), info),
    h('section', { class: 'card center party' }, h('div', { class: 'party-table' }, cat, bubble), choices));
  const finish = () => {
    if (stopped) return;
    stopped = true;
    let fish = 0;
    ctx.store.update((s) => { fish = P.finishParty(s, correct, ROUNDS); });
    ctx.busy(false);
    sfx(fish ? 'win' : 'tap');
    if (fish) confetti(80);
    speak(correct === ROUNDS ? 'Perfect! Thank you!' : 'Yummy! Thank you!');
    ctx.root.replaceChildren(h('section', { class: 'card center pop' },
      h('p', { class: 'emoji bob' }, correct === ROUNDS ? '🏆' : '🍰'),
      h('h2', {}, `${catName} ăn no rồi! ${correct}/${ROUNDS} món đúng`),
      h('p', { class: 'meaning' }, fish ? `+${fish} 🐟${correct === ROUNDS ? ' (đúng hết, thưởng thêm!)' : ''}` : 'Mình chơi lại để được cá nhé!'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: back }, 'Về với mèo')));
  };
  const round = () => {
    if (stopped) return;
    if (at >= targets.length) return finish();
    const word = targets[at];
    info.textContent = `${at + 1}/${ROUNDS}`;
    mood('ok');
    const options = shuffle([word, ...shuffle(source.filter((w) => w.id !== word.id && w.emoji !== word.emoji)).slice(0, 2)]);
    bubble.replaceChildren(
      h('small', {}, `${catName} muốn ăn:`),
      h('b', {}, word.en),
      h('button', { class: 'btn soft', type: 'button', onclick: () => speak(word.en) }, '🔊 Nghe'));
    speak(`I want ${word.en}, please!`);
    let done = false;
    choices.replaceChildren(...options.map((o) => h('button', { class: 'party-pick', type: 'button', 'aria-label': o.vi, onclick: (ev) => {
      if (done) return;
      done = true;
      const right = o.id === word.id;
      ev.currentTarget.classList.add(right ? 'right' : 'wrong');
      if (right) {
        correct += 1;
        mood('happy');
        sfx('good');
        speak(pick(YUM));
        bubble.replaceChildren(h('b', {}, '😋 Ngon quá!'));
      } else {
        mood('hungry');
        sfx('bad');
        bubble.replaceChildren(h('b', {}, `${catName} muốn ${word.en} (${word.vi})`));
        [...choices.children].forEach((c, k) => { if (options[k].id === word.id) c.classList.add('right'); });
      }
      at += 1;
      setTimeout(round, right ? 1300 : 2300);
    } }, h('span', {}, o.emoji))));
  };
  mood('ok');
  round();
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
