import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quickSession, PHRASES } from '../js/core/course.js';
import { MISSIONS } from '../js/data/missions.js';
import { finishMission, pickRun } from '../js/core/mission.js';
import { miaDaysHere, weekScore, weekStart } from '../js/core/race.js';
import { dayNumber, fresh } from '../js/core/progress.js';

test('học nhanh: người mới 7 bước, người đã học 8 bước có ôn câu yếu', () => {
  const first = quickSession({});
  assert.equal(first.steps.length, 7);
  assert.equal(first.fresh.length, 3);
  const ids = PHRASES.slice(0, 8).map(p => p.id);
  const next = quickSession({ weak: ids, done: Object.fromEntries(ids.map(id => [id, {}])) });
  assert.equal(next.steps.length, 8);
  assert.equal(next.steps.filter(s => s.review).length, 3);
  assert.ok(next.fresh.every(p => !ids.includes(p.id)));
});

test('tình huống: mỗi lượt đủ 3 câu đáp khác nhau, thắng lần đầu trong ngày được thưởng', () => {
  for (const m of MISSIONS) {
    for (const turn of m.stages.flat()) assert.equal(new Set(turn.slice(2)).size, 3, turn[0]);
    assert.equal(pickRun(m).length, m.stages.length);
  }
  const s = fresh();
  assert.equal(finishMission(s, 'airport', { right: 6, won: true }, 100), 32);
  assert.equal(finishMission(s, 'airport', { right: 6, won: true }, 100), 12);
  assert.equal(finishMission(s, 'airport', { right: 0, won: false }, 100), 1);
});

test('thi đua: tuần tính từ thứ Hai, gộp ngày Mia tự ghi và đánh dấu tay', () => {
  const friday = dayNumber(new Date(2027, 0, 1));
  assert.equal(weekStart(friday), dayNumber(new Date(2026, 11, 28)));
  const here = miaDaysHere({ getItem: () => JSON.stringify({ pet: { days: ['2026-12-27', '2026-12-29'], lastDay: '2026-12-29' } }) });
  const s = { ...fresh(), days: { [friday]: 5, [friday - 7]: 5 }, miaDays: { [friday]: true } };
  assert.deepEqual(weekScore(s, friday, here), { me: 1, mia: 2 });
  assert.deepEqual(miaDaysHere({ getItem: () => null }), []);
});
