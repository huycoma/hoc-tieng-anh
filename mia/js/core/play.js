// Logic thuần cho bước đọc to, viết đúng và trò chơi.
import { shuffle, norm } from './util.js';

const lettersOnly = (s) => norm(s).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

// Máy nghe hay viết từ đồng âm hoặc chữ số thay vì đúng từ bé đọc.
const SOUNDS_LIKE = {
  one: ['won', '1'], two: ['to', 'too', '2'], three: ['3'], four: ['for', 'fore', '4'], five: ['5'], six: ['6'], seven: ['7'],
  eight: ['ate', '8'], nine: ['9'], ten: ['10'], eleven: ['11'], twelve: ['12'], thirteen: ['13'], fifteen: ['15'],
  twenty: ['20'], thirty: ['30'], fifty: ['50'], hundred: ['100', '1 hundred'], zero: ['0'],
  i: ['eye'], eye: ['i'], you: ['u'], sea: ['see'], see: ['sea', 'c'], bee: ['be', 'b'], pea: ['p'], tea: ['t', 'tee'],
  son: ['sun'], sun: ['son'], flower: ['flour'], meat: ['meet'], pear: ['pair'], right: ['write'], write: ['right'],
  know: ['no'], week: ['weak'], weak: ['week'], wood: ['would'], hear: ['here'], here: ['hear'], there: ['their'],
  buy: ['by', 'bye'], knight: ['night'], night: ['knight'], tail: ['tale'], whale: ['wail'], road: ['rode'],
};

/** Bé đọc đúng nếu một trong các phương án máy nghe được chứa đúng từ đó. */
export function matchSpeech(target, heard) {
  const want = lettersOnly(target);
  const accepted = [want, ...(SOUNDS_LIKE[want] || [])];
  const squeezed = want.replace(/ /g, '');
  return heard.some((h) => {
    const got = ` ${lettersOnly(h)} `;
    return accepted.some((a) => got.includes(` ${a} `)) || got.replace(/ /g, '') === squeezed;
  });
}

/** Tách từ thành ô chữ; dấu cách và gạch nối được điền sẵn. */
export function letterPuzzle(en, rng = Math.random) {
  const slots = [...en];
  const letters = slots.filter((c) => /[a-z]/i.test(c));
  let tiles = shuffle(letters, rng);
  if (tiles.join('') === letters.join('') && new Set(letters).size > 1) tiles = [...tiles.slice(1), tiles[0]];
  return { slots, tiles };
}

/** Cặp thẻ cho trò lật thẻ: một thẻ tiếng Anh, một thẻ hình và nghĩa. */
export const memoryDeck = (words, rng = Math.random) =>
  shuffle(words.flatMap((w) => [
    { id: w.id, kind: 'en', text: w.en, word: w },
    { id: w.id, kind: 'vi', text: `${w.emoji} ${w.vi}`, word: w },
  ]), rng);
