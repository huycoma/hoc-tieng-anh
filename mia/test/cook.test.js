import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/core/pet.js';
import * as S from '../js/core/state.js';
import { defaultState } from '../js/core/state.js';
import { hasPalArt } from '../js/ui/pals.js';
import { makeWishes, wishMet } from '../js/core/wish.js';
import { matchCommand } from '../js/core/reading.js';
import { planClass, LEVELS, ACTIONS } from '../js/core/classroom.js';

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

test('chọn giám khảo: luôn đủ 3 bạn, chỉ mời được bạn đã có', () => {
  const s = defaultState();
  assert.deepEqual(P.judgesOf(s), P.JUDGES_DEFAULT);
  assert.ok(!P.pickJudge(s, 'dragon'));
  s.pet.friends.push('dragon');
  assert.ok(P.pickJudge(s, 'dragon'));
  assert.deepEqual(P.judgesOf(s), ['ballerina', 'frog-prince', 'dragon']);
  assert.ok(!P.pickJudge(s, 'dragon'));
  assert.deepEqual(P.judgesOf(S.normalize(s)), ['ballerina', 'frog-prince', 'dragon']);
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

test('giám khảo có sở thích: đòi món đã mở, làm đúng thì điểm cao hẳn', () => {
  const item = (name, need) => [name, [], null, need];
  const wardrobe = Object.fromEntries(['color', 'dress', 'hair', 'shoes', 'neck', 'phones', 'extra', 'hat']
    .map((g) => [g, { items: [item('nothing'), item('gone'), item('pearls'), item('sandals'), item('crown', 12)] }]));
  const wishes = makeWishes(wardrobe, 0);
  assert.equal(new Set(wishes.map((w) => w.group)).size, 3);
  for (const w of wishes) assert.ok(!['nothing', 'gone', 'crown'].includes(w.name), w.name);
  assert.ok(wishMet({ [wishes[0].group]: wishes[0].index }, wishes[0]));
  assert.ok(!wishMet({ dress: 2, gown: true }, { group: 'dress', index: 2 }));
  assert.deepEqual(P.judge({ match: 0, poses: 0, hearts: 0, met: [false, false, false] }), { scores: [5, 5, 5], stars: 1 });
  assert.deepEqual(P.judge({ match: 7, poses: 5, hearts: 30, met: [true, true, true] }), { scores: [10, 10, 10], stars: 5 });
});

test('Mia đọc lệnh: nhận đúng lệnh, nói lung tung thì không', () => {
  const commands = ['spin', 'jump', 'wave'].map((key) => ({ key }));
  assert.equal(matchCommand([{ transcript: 'Jump!' }], commands).key, 'jump');
  assert.equal(matchCommand([{ transcript: 'wafe' }], commands).key, 'wave');
  assert.equal(matchCommand([{ transcript: 'banana' }], commands), null);
  assert.equal(matchCommand([], commands), null);
});

test('lớp học: đủ số lệnh, đúng số bạn nghịch, lệnh không lặp liền, càng lên càng khó', () => {
  assert.equal(LEVELS.length, 10);
  for (const level of LEVELS) {
    assert.ok(level.words <= ACTIONS.length && level.bad < level.pupils);
    for (let n = 0; n < 20; n++) {
      const plan = planClass(level);
      assert.equal(plan.length, level.rounds);
      assert.equal(plan.filter((r) => r.naughty.length).length, Math.round(level.rounds * 0.65));
      plan.forEach((r, i) => {
        assert.ok(r.naughty.length <= level.bad);
        assert.equal(new Set(r.naughty).size, r.naughty.length);
        assert.ok(r.naughty.every((k) => k < level.pupils));
        assert.ok(r.wrong.every((a) => a !== r.action));
        if (i) assert.notEqual(r.action, plan[i - 1].action);
      });
    }
  }
});
test('thời trang thưởng 2 cá, 3 lần mỗi ngày', () => {
  const s = defaultState();
  assert.deepEqual([1, 2, 3, 4].map(() => P.finishStyle(s, T)), [2, 2, 2, 0]);
});
