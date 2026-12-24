import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/core/pet.js';
import * as S from '../js/core/state.js';
import { defaultState } from '../js/core/state.js';
import { hasPalArt } from '../js/ui/pals.js';

const T = new Date(2026, 11, 23, 9).getTime();

test('bạn thú mới đều có hình vẽ và mã không trùng', () => {
  const ids = P.FRIENDS.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(P.FRIENDS.length, 39);
  for (const f of P.FRIENDS.slice(15)) assert.ok(hasPalArt(f.id), f.id);
});

test('tự chọn tối đa 8 bạn đã mở vào nhà', () => {
  const s = defaultState();
  P.ensurePet(s, T).friends = P.FRIENDS.slice(0, 10).map((f) => f.id);
  assert.equal(P.shownFriends(s).length, P.SHOW_MAX);
  const [hidden] = s.pet.friends;
  assert.equal(P.toggleShow(s, hidden), 'full');
  assert.equal(P.toggleShow(s, P.shownFriends(s)[0]), 'out');
  assert.equal(P.toggleShow(s, hidden), 'in');
  assert.ok(P.shownFriends(s).includes(hidden));
  assert.equal(P.toggleShow(s, 'dragon'), 'none');
});

test('nấu ăn thì mèo no thêm, 3 món đầu mỗi ngày được cá', () => {
  const s = defaultState();
  P.ensurePet(s, T).food = 10;
  s.pet.foodAt = T;
  assert.equal(P.finishCook(s, 3, T), 3);
  assert.equal(P.fullness(s, T), 40);
  P.finishCook(s, 1, T); P.finishCook(s, 2, T);
  assert.equal(P.finishCook(s, 3, T), 0);
  assert.equal(s.pet.fish, 6);
});

test('giám khảo chấm sao theo đồ, tạo dáng, cổ vũ; sao được cộng và giữ 6 bìa', () => {
  const { judge } = P;
  assert.deepEqual(judge({ match: 0, poses: 0, hearts: 0 }), { scores: [7, 7, 7], stars: 2 });
  assert.deepEqual(judge({ match: 7, poses: 5, hearts: 30 }), { scores: [10, 10, 10], stars: 5 });
  const s = defaultState();
  for (let i = 0; i < 8; i++) P.recordShow(s, { stars: 4 });
  assert.equal(s.pet.styleStars, 32);
  assert.equal(s.pet.covers.length, P.COVERS_MAX);
});

test('từ cấp 5 đến 10 mèo đổi hình; chọn lại được hình đã mở', () => {
  const s = defaultState();
  const p = P.ensurePet(s, T);
  for (const [fed, form] of [[0, 0], [19, 0], [20, 5], [25, 6], [30, 7], [35, 8], [40, 9], [45, 10], [90, 10]]) {
    p.fed = fed;
    assert.equal(P.catForm(s).form, form, String(fed));
  }
  assert.ok(P.chooseForm(s, 5));
  assert.equal(P.catForm(s).form, 5);
  p.fed = 0;
  assert.ok(!P.chooseForm(s, 6));
});

test('Vương Quốc Mây được mở lại đúng một lần', () => {
  const old = { ...defaultState(), worlds: { world8: { plays: 9, wins: 5 }, world1: { plays: 5, wins: 5 } } };
  delete old.cloudV;
  const s = S.normalize(old);
  assert.equal(S.worldLocked(s, 'world8'), false);
  assert.equal(S.worldLocked(s, 'world1'), true);
  s.worlds.world8.wins = 5;
  assert.equal(S.worldLocked(S.normalize(s), 'world8'), true);
});

test('thời trang thưởng 2 cá, 3 lần mỗi ngày', () => {
  const s = defaultState();
  assert.deepEqual([1, 2, 3, 4].map(() => P.finishStyle(s, T)), [2, 2, 2, 0]);
});
