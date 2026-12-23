// Quán cafe Mai Lisa: trả lời câu hỏi lấy đồ, tự pha, rồi mời Mia uống và chấm điểm.
import * as C from '../core/cafe.js';
import * as P from '../core/progress.js';
import { createCup } from './cup3d.js';
import { makeQuestion, questionHtml, speakQuestion, markAnswer } from './ask.js';
import { say, beep, stopSpeaking } from './speech.js';
import { getView, buildDoll } from '../../../mia/js/ui/doll3d.js';

const MIA = { dress: 'pink dress', hair: 'pigtails', shoes: 'pink shoes', neck: '', extra: '', wings: 'no wings', phones: '' };

export function startCafe(root, { state, day, onExit, onChange, playsLeft, usePlay }) {
  const cafe = C.ensure(state);
  let recipe = null;
  let q = null;
  let cup = null;
  let added = [];
  let mix = 'none';
  let screen = 'menu';
  let timer = 0;
  let memo = 0;
  let peeks = 0;

  const name = id => C.itemById(id);
  const chip = id => `<span class="chipitem">${name(id).icon} ${name(id).vi}</span>`;
  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  const head = title => `<div class="playbar"><button class="close" data-back aria-label="Quay lại">✕</button><h2>${title}</h2><span class="chip">⭐ ${P.starsLeft(state)}</span></div>`;
  const page = (title, body) => { root.innerHTML = `<div class="cafe">${head(title)}${body}</div>`; window.scrollTo(0, 0); };

  function menu() {
    screen = 'menu';
    const wish = C.craving(state, day);
    const left = playsLeft(state, 'cafe', day);
    const cards = C.RECIPES.map(r => {
      const open = r.open <= cafe.served;
      const medal = C.medals(cafe.best[r.id] || 0);
      return `<button class="drink ${r.id === wish.id ? 'wish' : ''}" data-recipe="${r.id}" ${open ? '' : 'disabled'}>
        <span>${open ? r.icon : '🔒'}</span><b>${r.vi}</b>
        <small>${open ? r.en : `Bán ${r.open} ly để mở`}</small>
        <i>${open ? '★'.repeat(medal) + '☆'.repeat(3 - medal) : ''}</i></button>`;
    }).join('');
    page('☕ Quán cafe Mai Lisa', `
      <section class="card order"><span class="who">👧</span>
        <div><b>Mia: “Can I have ${wish.en.toLowerCase()}, please?”</b>
        <small>Hôm nay Mia thèm ${wish.vi.toLowerCase()}. Pha đúng món này được thêm 5 ⭐.</small></div>
        <button class="speaker" data-say="Can I have ${wish.en.toLowerCase()}, please?" aria-label="Nghe Mia nói">🔊</button></section>
      <p class="muted center">Đã bán ${cafe.served} ly · ${left ? `còn ${left} ly được thưởng sao hôm nay` : 'hết lượt thưởng sao hôm nay, vẫn pha chơi được'}</p>
      <div class="menu">${cards}</div>`);
  }

  // Quầy nguyên liệu: mỗi câu đúng được lấy một món.
  function market() {
    screen = 'market';
    const need = C.missing(state, recipe);
    const shelf = list => list.map(x => {
      const owned = cafe.tools.includes(x.id);
      const count = cafe.pantry[x.id] || 0;
      return `<button class="ware ${need.includes(x.id) ? 'need' : ''}" data-take="${x.id}" ${cafe.picks && !owned ? '' : 'disabled'}>
        <span>${x.icon}</span><b>${x.vi}</b><small>${x.en}</small>${owned ? '<em>✓</em>' : count ? `<em>${count}</em>` : ''}</button>`;
    }).join('');
    const ask = cafe.picks
      ? `<section class="card stage pickme"><h2>🎉 Chọn ${cafe.picks} món trên kệ</h2><p class="muted">Món có viền vàng là món công thức đang cần.</p></section>`
      : `<section class="card stage" id="quiz">${questionHtml(q ||= makeQuestion())}</section>`;
    page(`${recipe.icon} ${recipe.vi}`, `
      <section class="card need-list">${need.length ? `<b>Còn thiếu:</b> ${need.map(chip).join('')}` : '<b>Đủ đồ rồi!</b>'}
        <button class="btn ${need.length ? 'ghost' : 'big'}" data-go="brew">Vào pha chế ▶</button></section>
      ${ask}
      <p class="muted center">Trả lời đúng ${C.COMBO} câu liên tiếp được thêm 1 món · chuỗi ${cafe.combo} 🔥</p>
      <h3>Nguyên liệu</h3><div class="shelf">${shelf(C.ITEMS)}</div>
      <h3>Đồ nghề (kiếm một lần, dùng mãi)</h3><div class="shelf">${shelf(C.TOOLS)}</div>`);
    if (!cafe.picks) speakQuestion(q, state.rate);
  }

  // Quầy pha chế: ly 3D ở giữa, chạm nguyên liệu để cho vào.
  function brew() {
    screen = 'brew';
    added = [];
    mix = 'none';
    peeks = 0;
    page(`Pha ${recipe.vi.toLowerCase()}`, `
      <section class="card recipe"><b>Nhớ công thức nhé!</b> ${recipe.add.map((id, i) => `<span class="chipitem">${i + 1}. ${name(id).icon} ${name(id).vi}</span>`).join('')}
        <span class="chipitem how">${recipe.mix === 'stir' ? '🥄 rồi khuấy đều' : recipe.mix === 'blend' ? '🌀 rồi xay' : '✋ không khuấy, giữ tầng'}</span>
        <button class="btn ghost peek" data-peek>👀 Xem lại (−1 điểm)</button></section>
      <section class="bench"><canvas class="cup" aria-label="Ly đang pha, kéo ngang để xoay"></canvas><p class="said" aria-live="polite">Chạm nguyên liệu bên dưới. Kéo ly để xoay.</p></section>
      <div class="tray"></div>
      <div class="row center">
        <button class="btn ghost" data-mix="stir">🥄 Khuấy</button>
        ${cafe.tools.includes('blender') ? '<button class="btn ghost" data-mix="blend">🌀 Xay</button>' : ''}
        <button class="btn ghost" data-dump>🗑️ Làm lại</button>
      </div>
      <div class="row center"><button class="btn big" data-serve disabled>Mời Mia uống 💝</button></div>`);
    cup = createCup(root.querySelector('canvas.cup'));
    tray();
    memorise();
  }

  // Công thức hiện vài giây rồi ẩn: pha theo trí nhớ.
  function memorise() {
    const card = root.querySelector('.recipe');
    if (!card) return;
    card.classList.remove('hide');
    clearTimeout(memo);
    memo = setTimeout(() => card.classList.add('hide'), 6000);
  }

  function tray() {
    const box = root.querySelector('.tray');
    const have = C.ITEMS.filter(x => cafe.pantry[x.id] > 0);
    box.innerHTML = have.length
      ? have.map(x => `<button class="ware ${added.includes(x.id) ? 'used' : ''}" data-add="${x.id}" ${added.includes(x.id) ? 'disabled' : ''}><span>${x.icon}</span><b>${x.vi}</b></button>`).join('')
      : '<p class="muted">Kho đang trống. Quay lại quầy để lấy nguyên liệu.</p>';
    root.querySelector('[data-serve]').disabled = !added.length;
  }

  const tell = text => { const el = root.querySelector('.said'); if (el) el.textContent = text; };

  const mixing = () => cup.mixing;

  function addItem(id) {
    if (mixing()) return tell('Đợi một chút cho xong đã nhé.');
    const tool = C.needTool(state, id);
    if (tool) return tell(`Cần ${name(tool).vi.toLowerCase()} trước. Lấy ở quầy đồ nghề nhé.`);
    added.push(id);
    cup.add(id, id !== 'coffee' ? '' : recipe.tools.includes('machine') && cafe.tools.includes('machine') ? 'machine' : cafe.tools.includes('phin') ? 'phin' : 'machine');
    if (state.sound) say(name(id).en, state.rate);
    tell(`${name(id).icon} ${name(id).en} · ${name(id).vi}`);
    tray();
  }

  function serve() {
    if (cup.busy) return tell('Đợi một chút cho xong đã nhé.');
    screen = 'taste';
    clearTimeout(memo);
    const result = C.serve(state, recipe, added, mix, peeks);
    let stars = C.starsFor(result.total);
    if (stars && recipe.id === C.craving(state, day).id) stars += 5;
    const paid = stars && usePlay(state, 'cafe', day) ? stars : 0;
    if (paid) P.finishSession(state, day, paid);
    onChange();
    const total = `⭐ ${P.starsLeft(state)}`;

    // Mia bước ra cạnh quầy.
    const bench = root.querySelector('.bench');
    root.querySelectorAll('.tray, .row, .recipe').forEach(el => el.remove());
    bench.classList.add('tasting');
    bench.insertAdjacentHTML('afterbegin', '<div class="mia"></div>');
    const view = getView();
    const holder = bench.querySelector('.mia');
    const face = mood => view?.set(buildDoll({ color: 0, mood }, MIA));
    if (view) {
      view.canvas.className = 'doll3d';
      view.yaw = 0;
      view.idle = true;
      view.still = false;
      view.view = [0, 60, 192];
      face('happy');
      holder.append(view.canvas);
      view.start();
    } else holder.textContent = '👧';
    tell('Mia đang uống… slurp slurp 🥤');
    window.scrollTo(0, 0);
    later(() => face('surprised'), 1700);
    cup.drink(() => {
      const mood = result.total >= 9 ? 'laugh' : result.total >= 7 ? 'wink' : result.total >= 5 ? 'happy' : 'sad';
      face(mood);
      root.querySelector('.playbar .chip').textContent = total;
      verdict(result, paid, stars);
    });
  }

  function verdict(result, paid, stars) {
    const [line, vi] = result.total >= 9 ? ['Wow! This is absolutely delicious!', 'Ngon tuyệt vời luôn!']
      : result.total >= 7 ? ['Mmm, this is really good.', 'Ngon lắm đó.']
        : result.total >= 5 ? ['Not bad, but something is missing.', 'Cũng được, mà còn thiếu gì đó.']
          : ['Hmm, this tastes a bit strange.', 'Vị hơi lạ à nha.'];
    const notes = [];
    if (peeks) notes.push(`Xem lại công thức ${peeks} lần: −${peeks} điểm`);
    if (result.lost.length) notes.push(`Thiếu: ${result.lost.map(i => name(i).vi).join(', ')}`);
    if (result.extra.length) notes.push(`Thừa: ${result.extra.map(i => name(i).vi).join(', ')}`);
    if (!result.order) notes.push('Thứ tự cho vào chưa đúng công thức');
    if (!result.mixed) notes.push(recipe.mix === 'none' ? 'Món này không nên khuấy' : recipe.mix === 'stir' ? 'Quên khuấy đều rồi' : 'Món này phải xay');
    tell('');
    say(line, state.rate);
    if (state.sound) beep(result.total >= 5);
    const medal = C.medals(result.total);
    const party = result.total >= 7 ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 30 }, (_, i) =>
      `<i style="left:${(i * 37) % 100}%;background:hsl(${(i * 47) % 360} 90% 60%);animation-delay:${(i % 8) * 0.12}s"></i>`).join('')}</div>` : '';
    root.querySelector('.cafe').insertAdjacentHTML('beforeend', `${party}
      <section class="card verdict">
        <p class="score10">${String(result.total).replace('.', ',')}<small>/10</small></p>
        <p class="medals">${'★'.repeat(medal)}${'☆'.repeat(3 - medal)}</p>
        <b>Mia: “${line}”</b><p class="muted">${vi}</p>
        ${notes.length ? `<ul>${notes.map(n => `<li>${n}</li>`).join('')}</ul>` : '<p class="bonus">Đúng công thức, không cần nhìn lại!</p>'}
        <p class="bonus">${paid ? `+${paid} ⭐` : stars ? 'Hôm nay đã hết lượt thưởng sao.' : 'Từ 5 điểm mới được sao.'}</p>
        <button class="btn big" data-go="menu">Pha ly khác</button>
      </section>`);
    root.querySelector('.verdict').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  root.onclick = e => {
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    const d = el.dataset;
    if ('back' in d) {
      clearTimeout(timer);
      clearTimeout(memo);
      stopSpeaking();
      if (screen === 'menu') return onExit();
      return menu();
    }
    if ('peek' in d) {
      if (el.closest('.recipe').classList.contains('hide')) { peeks += 1; memorise(); }
      return;
    }
    if (d.say) return say(d.say, state.rate);
    if (d.recipe) {
      recipe = C.RECIPES.find(r => r.id === d.recipe);
      return C.missing(state, recipe).length ? market() : brew();
    }
    if (d.go === 'menu') return menu();
    if (d.go === 'brew') return brew();
    if ('again' in d) return say(q.item.en, state.rate);
    if (el.classList.contains('choice') && screen === 'market') {
      const ok = markAnswer(root.querySelector('#quiz'), el);
      const gained = C.answered(state, ok);
      onChange();
      if (state.sound) beep(ok);
      if (gained > 1) el.textContent += ' · Combo +1 món!';
      return later(() => { q = null; if (screen === 'market') market(); }, ok ? 800 : 1800);
    }
    if (d.take) {
      if (!C.take(state, d.take)) return;
      onChange();
      if (state.sound) say(name(d.take).en, state.rate);
      return market();
    }
    if (d.add) return addItem(d.add);
    if (d.mix) {
      if (cup.busy) return tell('Đợi một chút cho xong đã nhé.');
      if (!added.length) return tell('Cho nguyên liệu vào trước đã.');
      mix = d.mix;
      if (mix === 'blend') cup.blend(); else cup.stir();
      return tell(mix === 'blend' ? '🌀 blending · đang xay' : '🥄 stirring · đang khuấy');
    }
    if ('dump' in d) {
      added = [];
      mix = 'none';
      cup.clear();
      tell('Đổ đi rồi, nguyên liệu trả lại kho.');
      return tray();
    }
    if ('serve' in d) return serve();
  };

  menu();
}
