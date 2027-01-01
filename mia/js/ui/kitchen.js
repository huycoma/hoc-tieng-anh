// Bếp của Mimi: làm pizza, bánh kem, kem bằng thao tác chạm và vuốt, rồi cho mèo ăn.
// Mỗi bước có câu tiếng Anh ngắn để bé vừa làm vừa nghe.
import { h, speak, sfx, confetti } from './dom.js';
import * as P from '../core/pet.js';
import { catSvg } from './catart.js';

// kind: cut (vuốt xuống để cắt), stir (xoay tròn), roll (vuốt ngang), top (chọn rồi chạm lên món),
//       bake (bấm đúng lúc), pick (chọn 1), scoop (vuốt lên để múc).
export const SHOPS = [
  { id: 'pizza', icon: '🍕', name: 'Tiệm pizza', steps: [
    { kind: 'stir', icon: '🥣', en: 'Knead the dough', vi: 'Xoay ngón tay để nhào bột' },
    { kind: 'roll', icon: '🟡', en: 'Roll the dough', vi: 'Vuốt qua lại để cán bột' },
    { kind: 'cut', icon: '🍅', en: 'Cut the tomato', vi: 'Vuốt từ trên xuống để cắt cà chua' },
    { kind: 'cut', icon: '🍄', en: 'Cut the mushroom', vi: 'Cắt nấm nào' },
    { kind: 'top', base: 'pizza', items: ['🍅', '🍄', '🧀', '🌽', '🫑', '🍤', '🌿'], en: 'Add the toppings', vi: 'Chọn nhân rồi chạm lên bánh' },
    { kind: 'bake', en: 'Bake the pizza', vi: 'Bấm "Lấy ra" khi vạch ở vùng xanh' },
  ] },
  { id: 'cake', icon: '🎂', name: 'Tiệm bánh kem', steps: [
    { kind: 'cut', icon: '🥚', en: 'Crack the eggs', vi: 'Vuốt xuống để đập trứng' },
    { kind: 'stir', icon: '🥣', en: 'Mix the batter', vi: 'Xoay tròn để đánh bột' },
    { kind: 'bake', en: 'Bake the cake', vi: 'Bấm "Lấy ra" khi vạch ở vùng xanh' },
    { kind: 'pick', items: [['#ffc1dc', 'pink'], ['#8a5a3b', 'chocolate'], ['#fff7e6', 'vanilla'], ['#bdeccf', 'mint'], ['#d9c8ff', 'purple']], en: 'Choose the cream', vi: 'Chọn màu kem' },
    { kind: 'top', base: 'cake', items: ['🍓', '🍒', '🫐', '🌸', '⭐', '🎀', '🍫', '🕯️'], en: 'Decorate the cake', vi: 'Trang trí bánh theo ý bé' },
  ] },
  { id: 'ice', icon: '🍦', name: 'Cửa hàng kem', steps: [
    { kind: 'cut', icon: '🍌', en: 'Cut the banana', vi: 'Vuốt xuống để cắt chuối' },
    { kind: 'scoop', items: [['#ffb3cd', 'strawberry'], ['#9a6644', 'chocolate'], ['#fff1b8', 'banana'], ['#b9ecd0', 'mint'], ['#c9b8ff', 'blueberry']], en: 'Scoop the ice cream', vi: 'Chọn vị rồi vuốt lên để múc (tối đa 3 viên)' },
    { kind: 'top', base: 'ice', items: ['🍒', '🍓', '🍫', '⭐', '🌈', '🍪', '🍌'], en: 'Add the toppings', vi: 'Rắc đồ trang trí' },
  ] },
];

export function kitchenView(ctx, back) {
  ctx.busy(true);
  document.body.classList.add('gaming');
  const leave = () => { ctx.busy(false); back(); };
  const frame = (title, ...body) => ctx.root.replaceChildren(
    h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: leave }, '✕ Thoát'), h('strong', {}, title), h('span', {})),
    ...body);

  const menu = () => frame(`👩‍🍳 Bếp của ${ctx.store.state.pet?.name || 'Mimi'}`,
    h('div', { class: 'shops' }, SHOPS.map((shop) => h('button', { class: 'card shop', type: 'button', onclick: () => cook(shop) },
      h('span', { 'aria-hidden': 'true' }, shop.icon), h('b', {}, shop.name)))));

  function cook(shop) {
    const dish = { cream: '#ffc1dc', scoops: [], tops: [], marks: [] };
    let at = 0;

    const art = () => {
      const el = h('div', { class: `dish dish-${shop.id}` });
      if (shop.id === 'ice') {
        dish.scoops.forEach((c, i) => el.append(h('i', { class: 'scoop-ball', style: `background:${c};bottom:${96 + i * 46}px` })));
        el.append(h('i', { class: 'cone' }));
      } else {
        el.append(h('i', { class: shop.id === 'cake' ? 'cake-body' : 'pizza-body', style: shop.id === 'cake' ? `--cream:${dish.cream}` : '' }));
      }
      for (const t of dish.tops) el.append(h('b', { class: 'top-bit', style: `left:${t.x}%;top:${t.y}%` }, t.icon));
      return el;
    };

    const step = () => {
      const s = shop.steps[at];
      if (!s) return serve();
      let done = false;
      let timer;
      const bar = h('i', { style: 'width:0%' });
      const board = h('div', { class: `board board-${s.kind}` });
      const extra = h('div', { class: 'kitchen-extra' });
      const nextStep = (stars = 1) => {
        if (done) return;
        done = true;
        clearInterval(timer);
        dish.marks.push(stars);
        sfx('good');
        board.append(h('em', { class: 'great' }, stars > 0 ? 'Great! 👍' : 'OK!'));
        at += 1;
        setTimeout(() => { if (board.isConnected) step(); }, 900);
      };
      const progress = (p) => { bar.style.width = `${Math.min(100, p)}%`; if (p >= 100) nextStep(); };

      // Theo dõi ngón tay: trả về quãng kéo cho từng loại thao tác.
      const drag = (onMove, onUp) => {
        let last = null;
        board.addEventListener('pointerdown', (e) => {
          last = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
          try { board.setPointerCapture(e.pointerId); } catch { /* máy cũ */ }
        });
        board.addEventListener('pointermove', (e) => {
          if (!last || done) return;
          onMove?.(e.clientX - last.x, e.clientY - last.y, e);
          last.x = e.clientX;
          last.y = e.clientY;
        });
        const up = (e) => { if (last && !done) onUp?.(e.clientX - last.sx, e.clientY - last.sy, e); last = null; };
        board.addEventListener('pointerup', up);
        board.addEventListener('pointercancel', () => { last = null; });
      };

      if (s.kind === 'cut') {
        const food = h('span', { class: 'food-big' }, s.icon);
        const pieces = h('div', { class: 'pieces' });
        board.append(food, h('span', { class: 'knife' }, '🔪'), pieces);
        let cuts = 0;
        const cut = () => {
          if (done) return;
          cuts += 1;
          sfx('tap');
          food.classList.remove('chop');
          void food.offsetWidth;
          food.classList.add('chop');
          pieces.append(h('span', {}, s.icon));
          progress(cuts * 20);
        };
        drag(null, (dx, dy) => { if (dy > 30 || Math.hypot(dx, dy) < 10) cut(); });
      } else if (s.kind === 'stir' || s.kind === 'roll') {
        const tool = h('span', { class: 'food-big' }, s.icon);
        board.append(tool, h('span', { class: 'tool' }, s.kind === 'stir' ? '🥄' : '🥖'));
        let total = 0;
        let turn = 0;
        drag((dx, dy) => {
          total += s.kind === 'stir' ? Math.hypot(dx, dy) : Math.abs(dx);
          turn += dx + dy;
          tool.style.transform = s.kind === 'stir' ? `rotate(${turn}deg)` : `scale(${1 + Math.min(0.6, total / 2500)}, ${1 - Math.min(0.35, total / 4000)})`;
          progress(total / 14);
        });
      } else if (s.kind === 'bake') {
        let value = 0;
        const needle = h('i', { class: 'needle' });
        const out = h('button', { class: 'btn primary wide', type: 'button' }, '🧤 Lấy ra');
        board.append(h('span', { class: 'oven' }, h('span', {}, shop.icon)), h('div', { class: 'heat' }, h('i', { class: 'zone' }), needle));
        extra.append(out);
        timer = setInterval(() => {
          if (!board.isConnected) return clearInterval(timer);
          value = (value + 1.2) % 101;
          needle.style.left = `${value}%`;
        }, 50);
        out.onclick = () => {
          if (value < 55) { board.classList.add('nope'); setTimeout(() => board.classList.remove('nope'), 500); return speak('Not yet!'); }
          out.disabled = true;
          speak(value <= 82 ? 'Perfect!' : 'A little hot!');
          nextStep(value <= 82 ? 1 : 0);
        };
      } else if (s.kind === 'pick') {
        board.append(art());
        extra.append(h('div', { class: 'swatches' }, s.items.map(([color, name]) => h('button', { type: 'button', class: 'swatch', style: `background:${color}`, 'aria-label': name, onclick: () => {
          dish.cream = color;
          speak(name);
          board.querySelector('.cake-body').style.setProperty('--cream', color);
        } }))), h('button', { class: 'btn primary wide', type: 'button', onclick: () => nextStep() }, '✔ Xong'));
      } else if (s.kind === 'scoop') {
        let flavor = s.items[0];
        board.append(art());
        const row = h('div', { class: 'swatches' }, s.items.map((item, i) => h('button', { type: 'button', class: `swatch ${i ? '' : 'on'}`, style: `background:${item[0]}`, 'aria-label': item[1], onclick: (e) => {
          flavor = item;
          speak(item[1]);
          row.querySelectorAll('.swatch').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
        } })));
        const ok = h('button', { class: 'btn primary wide', type: 'button', disabled: true, onclick: () => nextStep() }, '✔ Xong');
        extra.append(row, ok);
        drag(null, (dx, dy) => {
          if (dy > -30 && Math.hypot(dx, dy) > 10) return;
          if (dish.scoops.length >= 3) return;
          dish.scoops.push(flavor[0]);
          sfx('tap');
          speak(flavor[1]);
          board.replaceChildren(art());
          ok.disabled = false;
        });
      } else if (s.kind === 'top') {
        let chosen = s.items[0];
        board.append(art());
        const row = h('div', { class: 'topping-row' }, s.items.map((icon, i) => h('button', { type: 'button', class: i ? '' : 'on', onclick: (e) => {
          chosen = icon;
          row.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
        } }, icon)));
        const ok = h('button', { class: 'btn primary wide', type: 'button', disabled: true, onclick: () => nextStep() }, '✔ Xong');
        extra.append(row, ok);
        board.addEventListener('pointerdown', (e) => {
          if (done || dish.tops.length >= 18) return;
          const rect = board.querySelector('.dish').getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 100;
          const y = ((e.clientY - rect.top) / rect.height) * 100;
          if (x < 0 || x > 100 || y < -5 || y > 100) return;
          dish.tops.push({ icon: chosen, x, y });
          board.querySelector('.dish').append(h('b', { class: 'top-bit', style: `left:${x}%;top:${y}%` }, chosen));
          sfx('tap');
          ok.disabled = false;
        });
      }

      frame(`${shop.icon} Bước ${at + 1}/${shop.steps.length}`,
        h('section', { class: 'card center kitchen' },
          h('button', { class: 'step-say', type: 'button', onclick: () => speak(s.en) }, `🔊 ${s.en}`),
          h('p', { class: 'muted' }, s.vi),
          h('span', { class: 'meter', hidden: !['cut', 'stir', 'roll'].includes(s.kind) }, bar),
          board, extra));
      speak(s.en);
    };

    function serve() {
      // 3 sao nếu nướng đúng lúc và trang trí đủ nhiều.
      const stars = 1 + (dish.marks.every((m) => m > 0) ? 1 : 0) + (dish.tops.length >= 4 ? 1 : 0);
      const cat = h('div', { class: 'serve-cat' });
      cat.innerHTML = catSvg('ok');
      const plate = art();
      const say = h('p', { class: 'serve-say' });
      const feed = h('button', { class: 'btn primary wide', type: 'button' }, `🍽️ Cho ${P.ensurePet(ctx.store.state).name} ăn`);
      const after = h('div', {});
      feed.onclick = () => {
        feed.remove();
        let fish = 0;
        ctx.store.update((s) => { fish = P.finishCook(s, stars); });
        plate.classList.add('eaten');
        cat.innerHTML = catSvg('happy');
        cat.classList.add('munch');
        sfx('win');
        confetti(70);
        speak('Yummy! Thank you!');
        say.textContent = `${'⭐'.repeat(stars)} Yummy!${fish ? ` +${fish} 🐟` : ''}`;
        after.append(h('button', { class: 'btn primary wide', type: 'button', onclick: () => cook(shop) }, '🔁 Làm món nữa'),
          h('button', { class: 'btn soft wide', type: 'button', onclick: menu }, 'Chọn tiệm khác'));
      };
      frame(`${shop.icon} Món của bé`, h('section', { class: 'card center kitchen' }, plate, cat, say, feed, after));
    }

    step();
  }

  menu();
}
