import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CORE_WORDS, LEVEL_TITLES } from '../js/data/index.js';
import { GRAMMAR, grammarQuestions } from '../js/data/cambridge.js';
import { buildLevels } from '../js/core/levels.js';
import * as Q from '../js/core/quiz.js';
import * as S from '../js/core/state.js';
import { encodeText, decodeText } from '../js/core/codec.js';
import { decide, randomCode, validCode, syncOnce } from '../js/core/sync.js';
import { validate } from '../scripts/validate-data.js';
import { matchSpeech, letterPuzzle, memoryDeck } from '../js/core/play.js';
import { levelProgress, currentLevel } from '../js/core/progress.js';
import { catalogue, removeGift } from '../js/core/gifts.js';
import { WORLDS, worldUnlocked, worldWords, makeRounds as makeWorldRounds } from '../js/core/worlds.js';
import { ARCADE, makeRounds, makeTrueFalse, fallingSpots } from '../js/core/arcade.js';

const memory = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

test('dữ liệu bài học hợp lệ', () => assert.deepEqual(validate(), []));

test('100 cấp; cấp ôn dựng từ chính 1000 từ, mỗi từ một lần', () => {
  const levels = buildLevels(LEVEL_TITLES, CORE_WORDS);
  assert.equal(levels.length, 100);
  assert.ok(levels.every((l) => l.words.length === 20));
  assert.equal(new Set(levels.slice(50).flatMap((l) => l.words.map((w) => w.id))).size, 1000);
});

test('từ của mẹ thành cấp mới, bỏ cấp chưa đủ 5 từ', () => {
  const custom = Array.from({ length: 24 }, (_, i) => ({ id: `x${i}`, en: `x${i}` }));
  assert.equal(buildLevels(LEVEL_TITLES, CORE_WORDS, custom).length, 101);
  assert.equal(buildLevels(LEVEL_TITLES, CORE_WORDS, custom.concat({ id: 'y' })).length, 102);
});

test('thử thách: 10 câu, đúng 2 điền từ, 2 thiếu chữ, 6 chọn', () => {
  const unique = Q.uniqueEmojiIds(CORE_WORDS);
  for (const level of buildLevels(LEVEL_TITLES, CORE_WORDS)) {
    const qs = Q.makeChallenge(level.words, CORE_WORDS, unique);
    const count = (t) => qs.filter((q) => q.type === t).length;
    assert.deepEqual([qs.length, count('cloze'), count('missing'), count('choice')], [10, 2, 2, 6]);
    for (const q of qs) {
      if (q.options) assert.equal(new Set(q.options).size, 4);
      if (q.kind === 'picture') assert.ok(unique.has(q.word.id));
    }
  }
});

test('thiếu chữ cái: love -> l_ve, gõ "o"', () => {
  const q = Q.missingQuestion({ en: 'love' }, () => 0);
  assert.equal(q.masked, 'l_ve');
  assert.ok(Q.checkAnswer(q, 'O'));
  assert.ok(Q.checkAnswer(q, 'love'));
  assert.ok(!Q.checkAnswer(q, 'i'));
});

test('ngữ pháp: mỗi mẫu 5 câu, chấp nhận nhiều đáp án', () => {
  for (const g of GRAMMAR) assert.equal(grammarQuestions(g).length, 5);
  const q = grammarQuestions(GRAMMAR.find((g) => g.id === 'Flyers-g-future'))[3];
  assert.ok(Q.checkAnswer(q, 'won’t'));
  assert.ok(Q.checkAnswer(q, 'will not'));
});

test('mở cấp và Sao Vàng', () => {
  const s = S.defaultState();
  assert.ok(S.isUnlocked(s, 1));
  assert.ok(!S.isUnlocked(s, 2));
  S.finishLevel(s, 1, 7, 8);
  assert.ok(!S.isUnlocked(s, 2));
  for (let n = 1; n <= 5; n++) S.finishLevel(s, n, 8, 8);
  assert.ok(S.isUnlocked(s, 6));
  assert.equal(S.starsAvailable(s), 1);
  s.gifts.push({ id: 'g', name: 'Kem', cost: 1 });
  assert.ok(S.requestGift(s, 'g'));
  assert.equal(S.starsAvailable(s), 0);
  S.decideRequest(s, s.requests[0].id, false);
  assert.equal(S.starsAvailable(s), 1);
});

test('từ hay sai và đến hạn được ôn trước', () => {
  const s = S.defaultState();
  const words = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  S.recordAnswer(s, 'a', true, 0);
  S.recordAnswer(s, 'b', false, 0);
  assert.deepEqual(S.reviewOrder(s, words, 1000).map((w) => w.id), ['b', 'a']);
});

test('tiến độ cũ được giữ, cấp của mẹ dời khi thêm cấp', () => {
  const old = { base: 100, xp: 5, levels: { 3: { passed: true }, 101: { passed: true } }, extra: 1 };
  const next = S.normalize(old, 120);
  assert.deepEqual(Object.keys(next.levels), ['3', '121']);
  assert.equal(next.extra, 1);
  assert.equal(next.xp, 5);
});

test('lưu đúng khóa; dữ liệu hỏng được giữ lại và khôi phục bản tốt', () => {
  const storage = memory();
  const store = S.createStore(storage);
  store.update((s) => { s.xp = 50; });
  assert.ok(storage.getItem('mia-adventure-v1'));
  S.createStore(storage);
  storage.setItem('mia-adventure-v1', '{hỏng');
  const again = S.createStore(storage);
  assert.equal(again.state.xp, 50);
  assert.ok(again.backups().some((b) => b.data === '{hỏng'));
});

test('sao lưu không chứa PIN và nhập giữ PIN máy này', async () => {
  const s = { ...S.defaultState(), pin: '1234', xp: 9 };
  const json = S.exportJson(s);
  assert.ok(!json.includes('1234'));
  const text = await decodeText(await encodeText(json));
  assert.deepEqual([S.parseImport(text, '0000').pin, S.parseImport(text).xp], ['0000', 9]);
  assert.throws(() => S.parseImport('{"a":1}'));
});

test('nhập từ của mẹ: báo trùng và thiếu', () => {
  const { added, errors } = S.parseCustomLines('unicorn horn | sừng kỳ lân\ncat | mèo\nabc', ['cat']);
  assert.equal(added.length, 1);
  assert.equal(errors.length, 2);
  assert.ok(Q.clozeParts(added[0]));
});

test('đồng bộ: bản sau cùng thắng, máy mới ghép nối lấy bản trên mạng', async () => {
  const fresh = S.defaultState();
  const played = { ...S.defaultState(), xp: 10, updatedAt: 100 };
  assert.equal(decide(fresh, null), 'none');
  assert.equal(decide(played, null), 'push');
  assert.equal(decide(played, { updatedAt: 200 }), 'pull');
  assert.equal(decide(played, { updatedAt: 50 }), 'push');
  assert.equal(decide(played, { updatedAt: 50 }, true), 'pull');
  assert.ok(validCode(randomCode()));

  const store = S.createStore(memory());
  store.state.pin = '1111';
  const remote = { fields: { updatedAt: { integerValue: '200' }, data: { stringValue: JSON.stringify({ levels: {}, words: {}, xp: 77, updatedAt: 200 }) } } };
  const fetcher = async () => ({ ok: true, status: 200, json: async () => remote });
  assert.equal(await syncOnce(store, { projectId: 'p', apiKey: 'k', code: randomCode() }, { fetcher }), 'pull');
  assert.deepEqual([store.state.xp, store.state.pin, store.state.updatedAt], [77, '1111', 200]);
});

test('service worker lưu đủ mọi tệp của app', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const dir of ['js', 'js/core', 'js/data', 'js/ui', 'css', 'icons']) {
    for (const f of readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true })) {
      if (f.isFile()) assert.ok(sw.includes(`'${dir}/${f.name}'`), `${dir}/${f.name}`);
    }
  }
});

test('đọc to: nhận đúng từ, từ đồng âm và chữ số', () => {
  assert.ok(matchSpeech('family', ['Family.']));
  assert.ok(matchSpeech('two', ['to']));
  assert.ok(matchSpeech('ice cream', ['icecream']));
  assert.ok(!matchSpeech('cat', ['category', 'cut']));
});

test('ghép chữ và lật thẻ giữ đủ chữ, đủ cặp', () => {
  const { slots, tiles } = letterPuzzle('ice cream');
  assert.equal(slots.join(''), 'ice cream');
  assert.deepEqual([...tiles].sort(), [...'icecream'].sort());
  assert.equal(memoryDeck(CORE_WORDS.slice(0, 5)).length, 10);
});
test('tiến độ: học dở thì biết học tiếp chỗ nào', () => {
  const levels = buildLevels(LEVEL_TITLES, CORE_WORDS);
  const s = S.defaultState();
  assert.equal(levelProgress(s, levels[0]).label, 'Chưa học');
  s.levels[1] = { stage: 1, part: { s: 1, p: 'say', i: 2 } };
  const p = levelProgress(s, levels[0]);
  assert.deepEqual([p.done, p.total, p.stage], [1, 4, 1]);
  assert.ok(p.percent > 20 && p.percent < 40);
  assert.equal(currentLevel(s, levels).n, 1);
  s.levels[1] = { stage: 4, passed: true };
  assert.equal(currentLevel(s, levels).n, 2);
});

test('5 vòng thắng mới được 1 sao', () => {
  const s = S.defaultState();
  for (let i = 1; i <= 4; i++) assert.equal(S.winGame(s, 'road'), false);
  assert.equal(S.starsAvailable(s), 0);
  assert.equal(S.winGame(s, 'memory'), true);
  assert.equal(S.starsAvailable(s), 1);
  assert.deepEqual([s.games.road, s.winCount], [4, 0]);
});

test('10 thế giới: mỗi nơi một kiểu chơi, mở theo mốc 10 cấp', () => {
  const levels = buildLevels(LEVEL_TITLES, CORE_WORDS);
  assert.equal(new Set(WORLDS.map((w) => w.game)).size, 10);
  assert.ok(!worldUnlocked(WORLDS[0], 9) && worldUnlocked(WORLDS[0], 10) && !worldUnlocked(WORLDS[9], 99));
  assert.equal(worldWords(WORLDS[0], levels).length, 200);
  assert.equal(worldWords(WORLDS[9], levels).length, 1000);
  for (const world of WORLDS) {
    for (let run = 0; run < 30; run++) {
      const rounds = makeWorldRounds(world, worldWords(world, levels), CORE_WORDS);
      assert.equal(rounds.length, world.rounds, world.name);
      for (const r of rounds) {
        if (r.type === 'road') assert.ok(new Set(r.lanes).size === 3 && r.lanes[r.answer] === r.word.en);
        if (['fish', 'dragon', 'cloud'].includes(r.type)) assert.ok(r.options.includes(r.word.en) && new Set(r.options).size === { fish: 4, dragon: 3, cloud: 3 }[r.type], `${r.type} ${r.options}`);
        if (r.type === 'butterfly') assert.equal(new Set(r.words.map((w) => w.vi)).size, 4);
        if (r.type === 'ice') assert.ok(r.options.includes(r.letter) && r.masked.includes('_'));
        if (r.type === 'caravan') assert.deepEqual([...r.mixed].sort(), [...r.tokens].sort());
        if (r.type === 'rocket') assert.ok(r.keys.length === 10 && [...r.word.en.toLowerCase()].every((c) => r.keys.includes(c)));
        if (r.type === 'lights') assert.ok(r.sequence.every((w) => r.windows.includes(w)));
      }
    }
  }
});
test('kho trò chơi: 10 trò khác nhau, càng về sau càng nhanh', () => {
  assert.equal(new Set(ARCADE.map((g) => g.key)).size, 10);
  const timed = ['balloons', 'bubbles', 'belt', 'rain', 'truefalse'].map((k) => ARCADE.find((g) => g.key === k).seconds);
  assert.deepEqual(timed, [...timed].sort((a, b) => b - a));
  for (const r of makeRounds(CORE_WORDS.slice(0, 20), CORE_WORDS, 4)) assert.ok(r.options.includes(r.word.en) && new Set(r.options).size === 4);
  for (const r of makeTrueFalse(CORE_WORDS.slice(0, 20), CORE_WORDS)) assert.equal(r.truth, r.shown.vi === r.word.vi);
});
test('50 sao nhanh đổi thành 1 Sao Vàng; đổi quà thì trừ sao', () => {
  const s = S.defaultState();
  for (let i = 0; i < 49; i++) S.addFast(s);
  assert.deepEqual([S.starsAvailable(s), S.fastToNextStar(s)], [0, 1]);
  for (let i = 0; i < 201; i++) S.addFast(s);
  assert.equal(S.starsAvailable(s), 5);
  assert.ok(!S.requestGift(s, 'd10-book'));
  assert.ok(S.requestGift(s, 'd5-toy'));
  assert.equal(S.starsAvailable(s), 0);
  removeGift(s, 'd5-art');
  assert.ok(!catalogue(s).some((g) => g.id === 'd5-art'));
  for (const cost of [5, 10, 20]) assert.ok(catalogue(s).filter((g) => g.cost === cost).length >= 3);
});
test('ô chữ rơi không bao giờ che nhau', () => {
  for (const width of [290, 340, 565]) {
    for (let count = 2; count <= 14; count++) {
      const spots = fallingSpots(count, width);
      for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
          if (Math.abs(spots[i].x - spots[j].x) >= 54) continue;
          const gap = Math.abs(spots[i].phase - spots[j].phase);
          assert.ok(Math.min(gap, 1 - gap) * (340 - 118) >= 54, `${count} chữ, rộng ${width}`);
        }
      }
    }
  }
});