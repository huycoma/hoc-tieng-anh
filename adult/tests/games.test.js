import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/core/cafe.js';
import * as T from '../js/core/twins.js';

test('mỗi câu đúng được một món, đúng liên tiếp 3 câu được thêm một', () => {
  const s = {};
  assert.equal(C.answered(s, true), 1);
  assert.equal(C.answered(s, true), 1);
  assert.equal(C.answered(s, true), 2);
  assert.equal(C.answered(s, false), 0);
  assert.equal(s.cafe.picks, 4);
  assert.ok(C.take(s, 'phin'));
  assert.ok(!C.take(s, 'phin'), 'đồ nghề chỉ lấy một lần');
  assert.ok(C.take(s, 'coffee'));
  assert.equal(s.cafe.picks, 2);
});

test('công thức nào cũng pha được bằng đồ trên quầy', () => {
  for (const r of C.RECIPES) {
    const s = { cafe: { tools: [...r.tools] } };
    for (const id of r.add) {
      assert.ok(C.itemById(id), id);
      assert.equal(C.needTool(s, id), '', `${r.id}: ${id}`);
    }
  }
});

test('pha đúng công thức được 10, sai thì bị trừ, nguyên liệu bị dùng mất', () => {
  const r = C.RECIPES.find(x => x.id === 'suada');
  assert.equal(C.score(r, r.add, r.mix).total, 10);
  assert.ok(C.score(r, [...r.add].reverse(), r.mix).total < 10);
  assert.ok(C.score(r, ['condensed', 'coffee'], 'none').total < 7);
  assert.equal(C.score(r, [], 'none').total, 0);
  assert.equal(C.score(r, ['matcha'], 'stir').total, 0);
  const s = { cafe: { pantry: { condensed: 1, coffee: 2, ice: 1 } } };
  C.serve(s, r, r.add, r.mix);
  assert.deepEqual(s.cafe.pantry, { condensed: 0, coffee: 1, ice: 0 });
  assert.equal(s.cafe.served, 1);
  assert.equal(C.unlocked(s).length, 3);
});

test('hai bức tranh chỉ giống nhau đúng những hình đã chọn', () => {
  for (let level = 1; level <= 8; level++) {
    for (let n = 0; n < 30; n++) {
      const round = T.makeRound(level);
      const top = round.top.map(o => o.icon);
      const bottom = round.bottom.map(o => o.icon);
      assert.equal(new Set(top).size, 12);
      assert.equal(new Set(bottom).size, 12);
      assert.deepEqual(top.filter(i => bottom.includes(i)).sort(), [...round.shared].sort());
      assert.equal(round.shared.length, T.pairCount(level));
      for (const i of [...top, ...bottom]) assert.ok(T.nameOf(i), i);
    }
  }
});
