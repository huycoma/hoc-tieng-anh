import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/core/pet.js';
import * as S from '../js/core/state.js';

const T = (d, h = 9) => new Date(2026, 11, d, h).getTime();

test('trứng: mỗi ngày 1 trứng miễn phí, sau đó tốn cá, trứng trùng thì hoàn cá', () => {
  const s = S.defaultState();
  const first = P.openEgg(s, () => 0, T(21));
  assert.ok(first.ok && first.free && first.isNew);
  assert.equal(s.pet.fish, 0);
  assert.equal(P.openEgg(s, () => 0, T(21)).ok, false);
  s.pet.fish = 10;
  const dup = P.openEgg(s, () => 0, T(21));
  assert.ok(dup.ok && !dup.free && !dup.isNew);
  assert.equal(s.pet.fish, 10 - P.EGG_COST + dup.refund);
  assert.equal(s.pet.friends.length, 1);
  assert.equal(P.openEgg(s, () => 0.99, T(21)).friend.tier, 0);
  assert.equal(P.openEgg(s, () => 0.01, T(22)).friend.tier, 2);
  assert.equal(P.openEgg(s, () => 0.2, T(23)).friend.tier, 1);
});

test('câu cá: 5 lượt mỗi ngày, 5 điểm được 1 cá, tối đa 6 cá', () => {
  const s = S.defaultState();
  for (let i = 0; i < 5; i++) assert.ok(P.startFishing(s, T(21)));
  assert.equal(P.startFishing(s, T(21)), false);
  assert.equal(P.finishFishing(s, 12, 1, T(21)), 2);
  assert.equal(P.finishFishing(s, 99, 1, T(21)), 6);
  assert.equal(P.finishFishing(s, -4, 1, T(21)), 0);
  assert.equal(s.pet.fishLv, 2);
  assert.equal(P.finishFishing(s, 99, 3, T(21)), 8);
  assert.equal(s.pet.fishLv, 2);
  assert.equal(P.finishFishing(s, P.FISH_GOALS[1], 2, T(21)), 2);
  assert.equal(s.pet.fishLv, 3);
  assert.ok(P.startFishing(s, T(22)));
});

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
  P.noteWin(s, T(18));
  for (let i = 0; i < 3; i++) P.noteRead(s, T(18));
  const before = s.pet.fish;
  P.feed(s, 'fish', T(18)); P.bathe(s, T(18));
  assert.equal(P.claimable(s, T(18)), 4);
  for (const m of P.MISSIONS) assert.equal(P.claimMission(s, m.id, T(18)), m.fish);
  assert.equal(P.claimMission(s, 'learn', T(18)), 0);
  assert.equal(P.claimBonus(s, T(18)), P.ALL_DONE_BONUS);
  assert.equal(P.claimBonus(s, T(18)), 0);
  assert.equal(s.pet.fish, before - 1 + 11 + P.ALL_DONE_BONUS);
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
  s.pet.fish = 0;
  assert.equal(P.feed(s, 'fish', T(18)), 'none');
  s.pet.fish = 5;
  assert.equal(P.feed(s, 'fish', T(18)), 'ok');
  assert.equal(P.feed(s, 'fish', T(18)), 'ok');
  assert.equal(P.feed(s, 'fish', T(18)), 'full');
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

test('món ăn khác nhau: sữa tốn 2 cá, bánh tốn 4 cá và no lâu hơn', () => {
  const s = S.defaultState();
  P.ensurePet(s, T(18)).fish = 6;
  s.pet.food = 0;
  assert.equal(P.feed(s, 'cake', T(18)), 'ok');
  assert.equal(s.pet.fish, 2);
  assert.equal(P.fullness(s, T(18)), 80);
  assert.equal(P.feed(s, 'cake', T(18)), 'none');
  assert.equal(P.feed(s, 'xyz', T(18)), 'none');
});

test('tắm: bẩn mới tắm được, tắm xong sạch và thêm yêu thương', () => {
  const s = S.defaultState();
  P.ensurePet(s, T(18, 8));
  assert.equal(P.bathe(s, T(18, 8)), 'ok');
  assert.equal(P.cleanliness(s, T(18, 8)), 100);
  assert.equal(P.bathe(s, T(18, 8)), 'clean');
  assert.ok(P.cleanliness(s, T(19, 8)) < 40);
  assert.equal(P.mood(s, T(21, 8)).dirty, true);
  assert.equal(s.daily.baths, 1);
});

test('vuốt ve: 10 cái được 1 cá, tối đa 3 cá mỗi ngày', () => {
  const s = S.defaultState();
  let fish = 0;
  for (let i = 0; i < 50; i++) fish += P.pat(s, T(18));
  assert.equal(fish, 3);
  assert.equal(s.pet.fish, 3);
  assert.equal(P.love(s, T(18)) <= 100, true);
});

test('bắt bóng len: mỗi ngày 3 lượt, cứ 4 quả được 1 cá, tối đa 3 cá', () => {
  const s = S.defaultState();
  assert.equal(P.yarnLeft(s, T(18)), 3);
  assert.ok(P.startYarn(s, T(18)));
  assert.ok(P.startYarn(s, T(18)));
  assert.ok(P.startYarn(s, T(18)));
  assert.equal(P.startYarn(s, T(18)), false);
  assert.equal(P.finishYarn(s, 3, T(18)), 0);
  assert.equal(P.finishYarn(s, 9, T(18)), 1);
  assert.equal(P.finishYarn(s, 20, T(18)), 3);
  assert.equal(P.finishYarn(s, 99, T(18)), 4);
  assert.equal(P.yarnLeft(s, T(19)), 3);
});

test('mèo hỏi bài: tối đa 5 câu mỗi ngày, đúng mới được cá', () => {
  const s = S.defaultState();
  assert.equal(P.answerQuiz(s, true, T(18)), 1);
  assert.equal(P.answerQuiz(s, false, T(18)), 0);
  for (let i = 0; i < 3; i++) P.answerQuiz(s, true, T(18));
  assert.equal(P.quizLeft(s, T(18)), 0);
  assert.equal(P.answerQuiz(s, true, T(18)), 0);
  assert.equal(s.pet.fish, 4);
  assert.equal(P.quizLeft(s, T(19)), 5);
});

test('phòng: mua bằng cá, có rồi thì chuyển miễn phí', () => {
  const s = S.defaultState();
  P.ensurePet(s, T(18)).fish = 15;
  assert.equal(P.chooseRoom(s, 'sea', T(18)), 'poor');
  assert.equal(P.chooseRoom(s, 'pink', T(18)), 'ok');
  assert.equal(s.pet.room, 'pink');
  assert.equal(s.pet.fish, 3);
  assert.equal(P.chooseRoom(s, 'home', T(18)), 'ok');
  assert.equal(P.chooseRoom(s, 'pink', T(18)), 'ok');
  assert.equal(s.pet.fish, 3);
  assert.equal(P.chooseRoom(s, 'nope', T(18)), 'none');
});

test('dữ liệu mèo cũ (bản trước) vẫn dùng được', () => {
  const s = S.defaultState();
  s.pet = { name: 'Mimi', fish: 7, crumbs: 2, fed: 3, food: 80, foodAt: T(18), owned: ['bow'], wear: { head: 'bow' }, streak: 2, best: 2, lastDay: '2026-12-17' };
  P.ensurePet(s, T(18));
  assert.equal(s.pet.room, 'home');
  assert.deepEqual(s.pet.rooms, ['home']);
  assert.equal(s.pet.fish, 7);
  P.ensureDaily(s, T(18));
  assert.equal(s.daily.pats, 0);
});
test('bản cũ: lượt câu cá và tiệc trà đã dùng được trả lại đúng một lần', () => {
  const s = S.defaultState();
  s.pet = { fish: 3 };
  s.daily = { day: P.dayKey(T(22)), fishing: 3, party: 3, yarn: 1, asked: 0, claimed: [], bonus: false };
  assert.equal(P.fishingLeft(s, T(22)), P.FISHING_PER_DAY);
  assert.equal(P.partyLeft(s, T(22)), P.PARTY_PER_DAY);
  P.startFishing(s, T(22));
  assert.equal(P.fishingLeft(s, T(22)), P.FISHING_PER_DAY - 1);
});
test('bắt chuột: 3 lượt mỗi ngày, 8 điểm được 1 cá, tối đa 5 cá', () => {
  const s = S.defaultState();
  for (let i = 0; i < 3; i++) assert.ok(P.startHunt(s, T(22)));
  assert.equal(P.startHunt(s, T(22)), false);
  assert.equal(P.finishHunt(s, 7, T(22)), 0);
  assert.equal(P.finishHunt(s, 17, T(22)), 2);
  assert.equal(P.finishHunt(s, 99, T(22)), 5);
  assert.equal(P.huntLeft(s, T(23)), 3);
});

test('hai bé mèo: cấp, tên, đồ đang mặc riêng; cá và đồ đã mua dùng chung', () => {
  const s = { pet: { name: 'Mimi', fish: 40, fed: 12, wear: { head: 'bow' }, owned: ['bow'], tv: 2, sv: 2 } };
  assert.ok(P.switchCat(s, 'bong'));
  assert.equal(s.pet.name, 'Bông');
  assert.equal(P.level(s), 1);
  assert.deepEqual(s.pet.wear, {});
  assert.equal(s.pet.fish, 40);
  assert.deepEqual(s.pet.owned, ['bow']);
  assert.equal(P.girlForm(s), 0);
  for (let i = 0; i < P.FED_PER_LEVEL * 9; i++) { s.pet.food = 0; s.pet.fish = 5; P.feed(s, 'fish'); }
  assert.equal(P.level(s), 10);
  assert.equal(P.catForm(s).form, 10);
  assert.ok(P.chooseForm(s, 2));
  assert.ok(P.switchCat(s, 'mimi'));
  assert.equal(s.pet.name, 'Mimi');
  assert.equal(s.pet.fed, 12);
  assert.deepEqual(s.pet.wear, { head: 'bow' });
  assert.equal(P.catInfo(s, 'bong').lv, 10);
  assert.equal(P.catInfo(s, 'bong').form, 2);
  assert.ok(!P.switchCat(s, 'mimi'));
});
