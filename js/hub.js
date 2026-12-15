// Màn chọn Mia / Người lớn, hiện tiến độ nhanh và hướng dẫn cài lên điện thoại.
const read = key => {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
};
const $ = id => document.getElementById(id);

const day = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };

function showStats() {
  const mia = read('mia-adventure-v1');
  const passed = mia?.levels ? Object.values(mia.levels).filter(l => l?.passed).length : 0;
  if (passed) $('mia-stat').textContent = `${passed} cấp đã qua`;

  const adult = read('pho-tieng-anh-v1');
  if (adult?.done?.length) {
    const gap = adult.last === null ? 99 : day() - adult.last;
    const alive = gap <= 1 || (gap === 2 && adult.shields > 0);
    const streak = alive ? adult.streak : 0;
    $('adult-stat').textContent = `${adult.done.length} bài đã học${streak ? ` · 🔥 ${streak} ngày` : ''}`;
  }
}

const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ua = navigator.userAgent;
const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Trình duyệt nhúng trong Zalo, Facebook... không có nút Thêm vào MH chính.
const inApp = /FBAN|FBAV|Zalo|Instagram|Line\/|MessengerForiOS/i.test(ua);
const safariIos = ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);

let deferred = null;

function render() {
  const box = $('install');
  const body = $('install-body');
  if (standalone) { box.hidden = true; return; }
  box.hidden = false;

  const copy = '<button class="btn ghost" id="copy">🔗 Chép liên kết để gửi cho mình</button>';
  if (inApp) {
    body.innerHTML = `<p class="warn">Bạn đang mở trong ứng dụng khác (Zalo, Facebook...). Hãy bấm dấu ⋯ rồi chọn <b>Mở bằng Safari</b> (hoặc Chrome), sau đó cài.</p>${copy}`;
  } else if (ios) {
    body.innerHTML = `
      ${safariIos ? '' : '<p class="warn">Trên iPhone, hãy mở trang này bằng Safari để cài.</p>'}
      <ol>
        <li>Bấm nút <b>Chia sẻ</b> (hình ô vuông có mũi tên lên) ở thanh dưới của Safari.</li>
        <li>Kéo xuống và chọn <b>Thêm vào MH chính</b>.</li>
        <li>Bấm <b>Thêm</b>. Biểu tượng <b>Học Tiếng Anh</b> sẽ hiện ở màn hình chính, mở ra như một ứng dụng.</li>
      </ol>
      <p class="muted">Tiến độ lưu riêng trên từng thiết bị. Bản cài trên màn hình chính có bộ nhớ riêng, tách khỏi Safari, nên hãy chọn một nơi để học.</p>${copy}`;
  } else if (deferred) {
    body.innerHTML = '<p>Cài ứng dụng để mở nhanh từ màn hình chính hoặc menu Start, học được cả khi mất mạng.</p><button class="btn" id="add">⬇ Cài ứng dụng</button>';
  } else {
    body.innerHTML = `<p>Trên điện thoại Android: mở menu ⋮ của Chrome rồi chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>. Trên laptop (Chrome, Edge): bấm biểu tượng cài đặt ở cuối thanh địa chỉ.</p>${copy}`;
  }
  $('copy')?.addEventListener('click', async e => {
    try { await navigator.clipboard.writeText(location.href.split('#')[0]); e.target.textContent = '✓ Đã chép liên kết'; }
    catch { e.target.textContent = location.href.split('#')[0]; }
  });
  $('add')?.addEventListener('click', async () => {
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    render();
  });
}

addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; render(); });
addEventListener('appinstalled', () => { deferred = null; $('install').hidden = true; });

showStats();
render();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
