import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/core/pet.js';
import * as S from '../js/core/state.js';

const T = (d, h = 9) => new Date(2026, 11, d, h).getTime();

test('cứ 3 câu đúng được 1 cá, câu sai không được', () => {
  const s = S.defaultState();
  for (let i = 0; i < 7; i++) S.recordAnswer(s, `w${i}`, true, T(18));
  S.recordAnswer(s, 'x', false, T(18));
  assert.equal(s.pet.fish, 2);
  assert.equal(s.daily.correct, 7);
});

test('nhiệm vụ: chỉ nhận khi đủ, mỗi nhiệm vụ nhận 1 lần, đủ 3 thì có thưởng', () => {
  const s = S.defaultState();
  assert.equal(P.claimMission(s, 'learn', T(18)), 0);
  for (let i = 0; i < 10; i++) S.recordAnswer(s, `w${i}`, true, T(18));
  S.winGame(s, 'balloons');
  for (let i = 0; i < 3; i++) P.noteRead(s, T(18));
  const before = s.pet.fish;
  assert.equal(P.claimable(s, T(18)), 3);
  for (const m of P.MISSIONS) assert.equal(P.claimMission(s, m.id, T(18)), m.fish);
  assert.equal(P.claimMission(s, 'learn', T(18)), 0);
  assert.equal(P.claimBonus(s, T(18)), P.ALL_DONE_BONUS);
  assert.equal(P.claimBonus(s, T(18)), 0);
  assert.equal(s.pet.fish, before + 9 + P.ALL_DONE_BONUS);
});

test('sang ngày mới thì nhiệm vụ làm lại', () => {
  const s = S.defaultState();
  for (let i = 0; i < 10; i++) S.recordAnswer(s, `w${i}`, true, T(18));
  assert.equal(P.missionStatus(s, T(18))[0].done, true);
  assert.equal(P.missionStatus(s, T(19))[0].done, false);
});

test('chuỗi ngày: liền thì tăng, bỏ ngày thì về 1', () => {
  const s = S.defaultState();
  S.recordAnswer(s, 'a', true, T(16));
  S.recordAnswer(s, 'a', true, T(17));
  S.recordAnswer(s, 'a', true, T(17, 20));
  assert.equal(s.pet.streak, 2);
  assert.equal(P.liveStreak(s, T(18)), 2);
  assert.equal(P.liveStreak(s, T(25)), 0);
  S.recordAnswer(s, 'a', true, T(25));
  assert.equal(s.pet.streak, 1);
  assert.equal(s.pet.best, 2);
});

test('cho ăn tốn 1 cá, no rồi thì không ăn, hết cá thì báo', () => {
  const s = S.defaultState();
  P.ensurePet(s, T(18));
  assert.equal(P.feed(s, T(18)), 'none');
  s.pet.fish = 5;
  assert.equal(P.feed(s, T(18)), 'ok');
  assert.equal(P.feed(s, T(18)), 'ok');
  assert.equal(P.feed(s, T(18)), 'full');
  assert.equal(s.pet.fish, 3);
  assert.equal(s.pet.fed, 2);
});

test('mèo đói dần theo giờ nhưng không bao giờ âm', () => {
  const s = S.defaultState();
  P.ensurePet(s, T(18, 8));
  const now = P.fullness(s, T(18, 8));
  assert.ok(P.fullness(s, T(18, 12)) < now);
  assert.equal(P.fullness(s, T(30)), 0);
  assert.equal(P.mood(s, T(30)).tone, 'hungry');
});

test('lớn lên sau mỗi 5 lần ăn', () => {
  const s = S.defaultState();
  P.ensurePet(s).fed = 4;
  assert.equal(P.level(s), 1);
  s.pet.fed = 5;
  assert.equal(P.level(s), 2);
});

test('mua đồ: đủ cá mới mua, mặc ngay, mỗi chỗ 1 món, bấm lại để cởi', () => {
  const s = S.defaultState();
  P.ensurePet(s).fish = 29;
  assert.equal(P.buy(s, 'crown', T(18)), 'poor');
  assert.equal(P.buy(s, 'bow', T(18)), 'ok');
  assert.equal(P.buy(s, 'bow', T(18)), 'owned');
  assert.equal(s.pet.wear.head, 'bow');
  assert.equal(P.buy(s, 'hat', T(18)), 'ok');
  assert.equal(s.pet.wear.head, 'hat');
  P.toggleWear(s, 'bow');
  assert.equal(s.pet.wear.head, 'bow');
  P.toggleWear(s, 'bow');
  assert.equal(s.pet.wear.head, undefined);
  assert.equal(s.pet.fish, 29 - 8 - 16);
});

test('đặt tên mèo, bỏ khoảng trắng và cắt bớt', () => {
  const s = S.defaultState();
  assert.equal(P.rename(s, '  Bông  '), 'Bông');
  assert.equal(P.rename(s, '   '), '');
  assert.equal(s.pet.name, 'Bông');
  assert.equal(P.rename(s, 'a'.repeat(30)).length, 14);
});
