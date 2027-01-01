// Sở thích của giám khảo: mỗi bạn đòi một màu tóc hay món đồ bằng tiếng Anh, bé nghe hiểu rồi chọn cho đúng.
const GROUPS = ['color', 'dress', 'hair', 'shoes', 'neck', 'phones', 'extra'];
// Món bé mặc sẵn từ đầu thì không đòi, vì không cần chọn cũng đúng.
const START = { color: 0, dress: 0, hair: 3, shoes: 0 };

const VI = {
  black: 'tóc đen', yellow: 'tóc vàng', pink: 'tóc hồng', purple: 'tóc tím', blue: 'tóc xanh dương',
  swimsuit: 'đồ bơi', 'school uniform': 'đồng phục', 'flower dress': 'váy hoa', 'star dress': 'váy ngôi sao', 'princess gown': 'váy công chúa', 'ballet dress': 'váy múa', 'rainbow gown': 'váy cầu vồng', 'ao dai': 'áo dài', 'strawberry dress': 'váy dâu tây', 'denim overalls': 'quần yếm bò', 'snow dress': 'váy tuyết', 'unicorn dress': 'váy kỳ lân',
  'long hair': 'tóc dài', 'two buns': 'hai búi tóc', 'short hair': 'tóc ngắn', 'curly hair': 'tóc xoăn', 'side bangs': 'mái lệch', ponytail: 'tóc đuôi ngựa', braids: 'tóc tết', 'wavy hair': 'tóc gợn sóng', 'wavy straight bangs': 'tóc sóng mái bằng', 'wavy air bangs': 'tóc sóng mái thưa', 'wavy side bangs': 'tóc sóng mái lệch',
  sandals: 'dép xăng đan', sneakers: 'giày thể thao', 'gold shoes': 'giày vàng', 'purple boots': 'bốt tím',
  pearls: 'vòng ngọc trai', 'flower lei': 'vòng hoa', 'red bow tie': 'nơ đỏ', diamond: 'mặt dây kim cương',
  'pink headphones': 'tai nghe hồng', 'cat headphones': 'tai nghe tai mèo',
  backpack: 'ba lô', balloon: 'bóng bay', crown: 'vương miện', 'magic wand': 'đũa phép',
};

const article = (name) => (/(s|hair)$/.test(name) ? '' : /^[aeiou]/.test(name) ? 'an ' : 'a ');

function sentence(group, name) {
  if (group === 'color') return `I like ${name} hair!`;
  if (group === 'hair' || group === 'shoes') return `I like ${article(name)}${name}!`;
  return `${group === 'extra' && name !== 'crown' ? 'Take' : 'Wear'} ${article(name)}${name}!`;
}

const shuffle = (list, rand) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Ba điều ước ở ba ngăn tủ khác nhau (nên làm được cả ba), chỉ đòi món đã mở. */
export function makeWishes(wardrobe, stars = 0, rand = Math.random) {
  return shuffle(GROUPS, rand).slice(0, 3).map((group) => {
    const open = wardrobe[group].items
      .map(([name, , , need = 0], index) => ({ name, index, need }))
      .filter((x) => x.need <= stars && x.index !== START[group] && !/^(nothing|gone|no )/.test(x.name));
    const { name, index } = open[Math.floor(rand() * open.length)];
    return { group, index, name, en: sentence(group, name), vi: VI[name] || name };
  });
}

// Váy và màu tóc của hình "đã lớn" che mất món chọn trong tủ, nên lúc đó chưa tính là đúng.
export const wishMet = (look, { group, index }) => look[group] === index
  && !(group === 'dress' && look.gown) && !(group === 'color' && look.tint);
