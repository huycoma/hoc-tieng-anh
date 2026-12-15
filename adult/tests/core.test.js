import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS } from '../js/data/lessons.js';
import { LESSONS, PHRASES, options, lessonSession, matchScore } from '../js/core/course.js';
import * as P from '../js/core/progress.js';
import { scoreReading } from '../js/core/reading.js';
import { itemsOf } from '../js/core/library.js';

test('dữ liệu đủ: 16 chủ đề, 32 bài, 160 câu, 80 từ', () => {
  assert.equal(TOPICS.length, 16);
  assert.equal(LESSONS.length, 32);
  assert.equal(PHRASES.length, 160);
  assert.equal(TOPICS.reduce((n, t) => n + itemsOf(t.id, 'words').length, 0), 80);
  for (const t of TOPICS) {
    assert.equal(t.phrases.length, 10, t.id);
    assert.equal(t.talk.length, 4, t.id);
    for (const turn of t.talk) assert.equal(new Set(turn.slice(2)).size, 3, turn[0]);
  }
  assert.equal(new Set(PHRASES.map(p => p.en)).size, 160);
});

test('bốn đáp án khác nhau và có đáp án đúng', () => {
  for (const p of PHRASES) {
    const list = options(p);
    assert.equal(new Set(list.map(o => o.id)).size, 4);
    assert.ok(list.includes(p));
  }
});

test('buổi học có đủ phần và kèm câu ôn', () => {
  const steps = lessonSession(LESSONS[1], ['hello-0']);
  assert.equal(steps.filter(s => s.type === 'learn').length, 5);
  assert.equal(steps.filter(s => s.review).length, 1);
  assert.equal(steps.filter(s => s.type === 'talk').length, 2);
});

test('chấm phát âm bỏ qua dấu câu và dạng viết tắt', () => {
  assert.equal(matchScore("I'm working on it.", 'i am working on it'), 1);
  assert.ok(matchScore('Can I pay by card?', 'hello there') < 0.5);
});

test('chuỗi ngày: nối tiếp, dùng khiên, đứt', () => {
  const s = P.fresh();
  P.finishSession(s, 100, 10);
  P.finishSession(s, 100, 10);
  assert.equal(s.streak, 1);
  P.finishSession(s, 101, 10);
  assert.equal(s.streak, 2);
  P.finishSession(s, 103, 10);
  assert.deepEqual([s.streak, s.shields], [3, 0]);
  assert.equal(P.liveStreak(s, 106), 0);
  P.finishSession(s, 106, 10);
  assert.equal(s.streak, 1);
});

test('lịch ôn: đúng thì giãn ra, sai thì hỏi lại hôm sau', () => {
  const s = P.fresh();
  P.completeLesson(s, LESSONS[0], 10);
  assert.equal(P.dueIds(s, 10).length, 0);
  assert.equal(P.dueIds(s, 11).length, 5);
  P.answer(s, 'hello-0', true, 11);
  assert.deepEqual(s.cards['hello-0'], { box: 2, due: 13 });
  P.answer(s, 'hello-0', true, 11);
  assert.equal(s.cards['hello-0'].box, 2);
  P.answer(s, 'hello-0', false, 13);
  assert.deepEqual(s.cards['hello-0'], { box: 1, due: 14 });
});

test('mã sao lưu sai bị từ chối', () => {
  assert.throws(() => P.parseBackup('{"a":1}'));
  assert.equal(P.parseBackup(JSON.stringify(P.fresh())).xp, 0);
});

const said = (transcript, confidence = 0.9) => [{ transcript, confidence }];

test('chấm đọc: đọc đúng được điểm cao, tô xanh hết', () => {
  const r = scoreReading("Can I get a latte, please?", said('can I get a latte please', 0.95));
  assert.ok(r.score >= 95, String(r.score));
  assert.ok(r.tokens.every(t => t.status === 'ok'));
});

test('chấm đọc: thiếu từ thì tô đỏ đúng từ đó và điểm giảm', () => {
  const r = scoreReading('Where is the nearest pharmacy?', said('where is the pharmacy'));
  assert.deepEqual(r.tokens.filter(t => t.status === 'miss').map(t => t.text), ['nearest']);
  assert.ok(r.score > 50 && r.score < 85, String(r.score));
});

test('chấm đọc: từ nghe gần giống được nửa điểm, im lặng là 0', () => {
  const near = scoreReading('Two tickets, please.', said('two ticket please'));
  assert.equal(near.tokens[1].status, 'near');
  assert.equal(scoreReading('Two tickets, please.', []).score, 0);
});

test('chấm đọc: chọn cách nghe tốt nhất, hiểu chữ số và dạng viết tắt', () => {
  const r = scoreReading("I'm staying for five days.", [
    { transcript: 'hello world', confidence: 0.9 },
    { transcript: 'I am staying for 5 days', confidence: 0.9 },
  ]);
  assert.ok(r.score >= 90, String(r.score));
});

test('điểm đọc: lần đầu đạt 80 được thưởng, đọc lại thì không', () => {
  const s = P.fresh();
  assert.equal(P.recordRead(s, 'hello-0', 60, 100), 0);
  assert.equal(P.recordRead(s, 'hello-0', 85, 100), 5);
  assert.equal(P.recordRead(s, 'hello-0', 95, 100), 0);
  assert.deepEqual([s.reads['hello-0'].best, s.reads['hello-0'].tries, s.xp, s.streak], [95, 3, 5, 1]);
  assert.deepEqual(P.readSummary(s, ['hello-0', 'hello-1']), { tried: 1, good: 1, avg: 95 });
});