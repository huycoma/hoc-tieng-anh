// Vẽ biểu tượng thanh sô cô la (PNG) không cần thư viện. Chạy: node scripts/make-icons.js
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

function color(x, y) {
  // x, y trong khoảng 0..1: thanh sô cô la 2 x 3 ô trên nền hồng.
  if (x < 0.22 || x > 0.78 || y < 0.14 || y > 0.86) return [249, 196, 210];
  const u = ((x - 0.22) / 0.56) * 2;
  const v = ((y - 0.14) / 0.72) * 3;
  const fu = u % 1;
  const fv = v % 1;
  if (fu < 0.08 || fu > 0.92 || fv < 0.08 || fv > 0.92) return [90, 50, 30];
  if (fu < 0.2 || fv < 0.2) return [160, 104, 70];
  return [123, 74, 46];
}

for (const size of [180, 192, 512]) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) raw.set(color(x / size, y / size), y * (size * 3 + 1) + 1 + x * 3);
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8);
  writeFileSync(new URL(`../icons/icon-${size}.png`, import.meta.url), Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]));
}
