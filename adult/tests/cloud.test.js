import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/core/cloud.js';
import * as P from '../js/core/progress.js';

/** Máy chủ giả giống Firestore REST: lưu theo địa chỉ, chưa có thì 404. */
function server() {
  const docs = new Map();
  return async (url, options = {}) => {
    if (options.method === 'PATCH') { docs.set(url, JSON.parse(options.body)); return { ok: true, status: 200 }; }
    return docs.has(url) ? { ok: true, status: 200, json: async () => docs.get(url) } : { ok: false, status: 404 };
  };
}
const cfg = { projectId: 'p', apiKey: 'k', code: 'ABCDEFGHJKLM' };

test('mã gia đình: tạo ra hợp lệ, gõ có gạch hay chữ thường vẫn nhận', () => {
  assert.ok(C.validCode(C.randomCode()));
  assert.equal(C.cleanCode('abcd-efgh jklm'), 'ABCDEFGHJKLM');
  assert.equal(C.prettyCode('ABCDEFGHJKLM'), 'ABCD-EFGH-JKLM');
  assert.equal(C.validCode('ABC'), false);
});

test('điện thoại đẩy tiến độ lên, máy tính nhập mã thì nhận đúng tiến độ đó', async () => {
  const fetcher = server();
  const phone = { ...P.fresh(), xp: 120, voice: 'giong-iphone' };
  assert.equal((await C.syncAdult(phone, cfg, { joining: true, fetcher })).action, 'push');
  const laptop = { ...P.fresh(), updatedAt: Date.now() + 99999 };
  const got = await C.syncAdult(laptop, cfg, { joining: true, fetcher });
  assert.equal(got.action, 'pull');
  const data = P.parseBackup(got.data);
  assert.equal(data.xp, 120);
  assert.equal(data.voice, '');
});

test('sau khi đã nối, bản học sau cùng thắng; đang học dở thì chờ', async () => {
  const fetcher = server();
  const phone = { ...P.fresh(), xp: 10, updatedAt: 100 };
  await C.syncAdult(phone, cfg, { fetcher });
  const laptop = { ...P.fresh(), xp: 50, updatedAt: 200 };
  assert.equal((await C.syncAdult(laptop, cfg, { fetcher })).action, 'push');
  assert.equal((await C.syncAdult(phone, cfg, { fetcher, canApply: () => false })).action, 'later');
  assert.equal(P.parseBackup((await C.syncAdult(phone, cfg, { fetcher })).data).xp, 50);
});

test('máy chủ lỗi thì báo lỗi, không đổi gì', async () => {
  const fetcher = async () => ({ ok: false, status: 403 });
  await assert.rejects(C.syncAdult({ ...P.fresh(), xp: 1 }, cfg, { fetcher }), /403/);
});
