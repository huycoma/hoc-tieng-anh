import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/core/state.js';

test('thế giới: chơi không giới hạn lượt, thắng đủ 5 vòng thì khóa', () => {
  const s = S.defaultState();
  for (let i = 0; i < 30; i++) assert.ok(S.playWorldOnce(s, 'world1'));
  for (let i = 0; i < 4; i++) S.winWorld(s, 'world1');
  assert.equal(S.worldLocked(s, 'world1'), false);
  assert.ok(S.playWorldOnce(s, 'world1'));
  S.winWorld(s, 'world1');
  assert.equal(S.worldLocked(s, 'world1'), true);
  assert.equal(S.playWorldOnce(s, 'world1'), false);
  assert.equal(S.worldLocked(s, 'world2'), false);
  assert.ok(S.playWorldOnce(s, 'world2'));
});

test('thế giới: cộng dồn mọi thế giới, đủ 3 lần thắng được 1 sao', () => {
  const s = S.defaultState();
  const stars = ['world1', 'world2', 'world3', 'world1', 'world2', 'world3'].map((k) => S.winWorld(s, k));
  assert.deepEqual(stars, [false, false, true, false, false, true]);
  assert.equal(s.bonusStars, 2);
});

test('dữ liệu bản cũ: thế giới làm lại từ đầu một lần, sao đã có vẫn giữ', () => {
  const old = { levels: {}, words: {}, bonusStars: 3, worldWins: 7, worlds: { world1: { plays: 6, wins: 6 } } };
  const s = S.normalize(old);
  assert.deepEqual(s.worlds, {});
  assert.equal(s.worldWins, 0);
  assert.equal(s.bonusStars, 3);
  assert.equal(s.worldsV, 2);
  S.winWorld(s, 'world1');
  const again = S.normalize(JSON.parse(JSON.stringify(s)));
  assert.equal(again.worlds.world1.wins, 1);
});
