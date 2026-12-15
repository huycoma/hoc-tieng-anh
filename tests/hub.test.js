import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const file = path => new URL(path, root);
const text = path => readFileSync(file(path), 'utf8');

test('màn chọn trỏ đúng vào hai ứng dụng con', () => {
  const html = text('index.html');
  for (const target of ['mia/', 'adult/']) {
    assert.ok(html.includes(`href="${target}"`), target);
    assert.ok(existsSync(file(`${target}index.html`)), target);
  }
});

test('mọi tệp trong sw.js của màn chọn và manifest đều tồn tại', () => {
  const list = [...text('sw.js').match(/const FILES = \[(.*?)\];/s)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const f of list) if (f !== './') assert.ok(existsSync(file(f)), f);
  const manifest = JSON.parse(text('manifest.webmanifest'));
  for (const icon of manifest.icons) assert.ok(existsSync(file(icon.src)), icon.src);
});

test('hai ứng dụng con không tự cài riêng và có nút quay về', () => {
  for (const app of ['mia', 'adult']) {
    const html = text(`${app}/index.html`);
    assert.ok(!html.includes('rel="manifest"'), `${app} còn manifest riêng`);
    assert.ok(html.includes('class="hubback" href="../"'), `${app} thiếu nút quay về`);
    assert.ok(html.includes('../css/hubback.css'), `${app} thiếu css nút quay về`);
  }
  assert.ok(existsSync(file('css/hubback.css')));
});

test('đường dẫn trong mọi trang là đường dẫn tương đối để chạy được trong thư mục con', () => {
  for (const page of ['index.html', 'mia/index.html', 'adult/index.html']) {
    const refs = [...text(page).matchAll(/(?:href|src)="([^"]+)"/g)].map(m => m[1]);
    for (const r of refs) assert.ok(!r.startsWith('/'), `${page}: ${r}`);
  }
});
