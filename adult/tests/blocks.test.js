import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/core/blocks.js';

test('đặt khối, xóa hàng, chuỗi nhân điểm', () => {
  const g = B.newGame();
  g.hand = [{ s: 0, c: 1 }, { s: 0, c: 2 }, { s: 0, c: 3 }];
  g.board.fill(1, 0, 7);
  const r = B.place(g, 0, 7, 0);
  assert.equal(r.lines, 1);
  assert.equal(g.score, 11);
  assert.ok(g.board.slice(0, 8).every(c => c === 0));
  assert.equal(B.place(g, 0, 0, 0), null, 'khối đã dùng');
  B.place(g, 1, 0, 0);
  assert.equal(B.place(g, 2, 0, 0), null, 'ô đã có');
  B.place(g, 2, 1, 0);
  assert.equal(g.hand.filter(Boolean).length, 3, 'hết khối thì chia mới');
});

test('ba khối mới luôn có khối đặt được, cứu ván tối đa 2 lần', () => {
  const g = B.newGame();
  g.board.fill(1);
  g.board[0] = 0;
  for (let i = 0; i < 100; i++) assert.ok(B.deal(g.board).some(p => B.anyFit(g.board, B.SHAPES[p.s])));
  assert.ok(B.revive(g) && B.revive(g));
  assert.ok(!B.revive(g));
  assert.ok(!B.stuck(g));
});

test('bom xóa 3x3 và hết thì thôi', () => {
  const g = B.newGame();
  g.board.fill(1);
  assert.ok(B.bomb(g, 0, 0));
  assert.equal(g.board.filter(c => !c).length, 4);
  assert.ok(!B.bomb(g, 4, 4));
});

test('sao theo mốc điểm, có trần mỗi ngày', () => {
  const g = B.newGame();
  g.score = 1100;
  assert.equal(B.starsDue(g, 0), 20);
  assert.equal(B.starsDue(g, 20), 0);
  g.score = 9000;
  assert.equal(B.starsDue(g, 20), B.DAY_CAP - 20);
});