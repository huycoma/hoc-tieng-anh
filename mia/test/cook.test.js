import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/core/pet.js';
import { defaultState } from '../js/core/state.js';
import { hasPalArt } from '../js/ui/pals.js';

const T = new Date(2026, 11, 23, 9).getTime();

test('bạn thú mới đều có hình vẽ và mã không trùng', () => {
  const ids = P.FRIENDS.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(P.FRIENDS.length, 39);
  for (const f of P.FRIENDS.slice(15)) assert.ok(hasPalArt(f.id), f.id);
});

test('tự chọn tối đa 5 bạn đã mở vào nhà', () => {
  const s = defaultState();
  P.ensurePet(s, T).friends = P.FRIENDS.slice(0, 7).map((f) => f.id);
  assert.equal(P.shownFriends(s).length, 5);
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

test('thời trang thưởng 2 cá, 3 lần mỗi ngày', () => {
  const s = defaultState();
  assert.deepEqual([1, 2, 3, 4].map(() => P.finishStyle(s, T)), [2, 2, 2, 0]);
});
