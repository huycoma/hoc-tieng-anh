import * as S from './core.js';

const $ = (id) => document.getElementById(id);
const out = $('out');
let timer;
let stream;

function stop() {
  clearInterval(timer);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}

function show(html) {
  stop();
  out.innerHTML = html;
}

async function make() {
  const data = S.collect(localStorage);
  if (S.isEmpty(data)) return show('<p class="box">Máy này chưa có tiến độ nào. Hãy tạo mã trên máy vừa học.</p>');
  const frames = await S.pack(data);
  show(`<div class="box"><div id="qr"></div><p id="count"></p>
    <p>Trên máy kia, mở trang này và bấm <b>Quét mã QR</b>.</p></div>`);
  let i = 0;
  const draw = () => {
    const qr = qrcode(0, 'L');
    qr.addData(frames[i]);
    qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
    $('count').textContent = frames.length > 1 ? `Hình ${i + 1}/${frames.length} (tự đổi, cứ giữ camera)` : '';
    i = (i + 1) % frames.length;
  };
  draw();
  if (frames.length > 1) timer = setInterval(draw, 600);
}

function confirmApply(data) {
  show(`<div class="box"><h3>Đã quét xong ✅</h3><p id="lines"></p>
    <p>Tiến độ trên <b>máy này</b> sẽ được thay bằng tiến độ trên.</p>
    <button id="yes" class="main">Nhận tiến độ này</button><button id="no">Hủy</button></div>`);
  for (const line of S.summary(data)) $('lines').append(line, document.createElement('br'));
  $('yes').onclick = () => {
    S.apply(localStorage, data);
    show('<div class="box"><h3>Xong! 🎉</h3><p>Máy này đã có tiến độ mới.</p><p><a href="../">Về trang chính</a></p></div>');
    $('undo').hidden = false;
  };
  $('no').onclick = () => show('');
}

async function scan() {
  show('<div class="box"><video id="video" playsinline muted></video><p id="status">Đang mở camera...</p><button id="cancel">Hủy</button></div>');
  $('cancel').onclick = () => show('');
  const video = $('video');
  try {
    const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
    if (!video.isConnected) return media.getTracks().forEach((t) => t.stop());
    stream = media;
    video.srcObject = media;
    await video.play();
  } catch {
    if (video.isConnected) $('status').textContent = 'Không mở được camera. Hãy cho phép trang này dùng camera rồi thử lại.';
    return;
  }
  $('status').textContent = 'Đưa camera vào mã QR trên máy kia.';
  const canvas = document.createElement('canvas');
  const paint = canvas.getContext('2d', { willReadFrequently: true });
  const parts = S.collector();
  timer = setInterval(async () => {
    if (!video.videoWidth) return;
    const scale = Math.min(1, 900 / video.videoWidth);
    canvas.width = video.videoWidth * scale;
    canvas.height = video.videoHeight * scale;
    paint.drawImage(video, 0, 0, canvas.width, canvas.height);
    const image = paint.getImageData(0, 0, canvas.width, canvas.height);
    const found = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' });
    const progress = found && parts.add(found.data);
    if (!progress) return;
    $('status').textContent = `Đã đọc ${progress.got}/${progress.total} hình`;
    if (!progress.done) return;
    stop();
    try {
      confirmApply(await parts.read());
    } catch {
      show('<p class="box">Mã chưa đọc được. Hãy tạo mã mới và quét lại.</p>');
    }
  }, 120);
}

$('make').onclick = make;
$('scan').onclick = scan;
$('undo').hidden = !localStorage.getItem(S.UNDO_KEY);
$('undo').onclick = () => {
  if (!confirm('Trả máy này về tiến độ trước lần quét vừa rồi?')) return;
  S.undo(localStorage);
  $('undo').hidden = true;
  show('<p class="box">Đã trả lại tiến độ cũ.</p>');
};
window.addEventListener('pagehide', stop);
