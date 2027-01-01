// Ngôi sao thời trang: trang điểm bằng ngón tay, chọn đồ, diễn trên sàn (nghe lệnh tạo dáng, bắt tim),
// ba giám khảo chấm điểm, rồi lên bìa tạp chí. Càng nhiều sao càng mở thêm đồ mới.
import { h, speak, sfx, confetti, toast } from './dom.js';
import * as P from '../core/pet.js';
import { makeWishes, wishMet } from '../core/wish.js';
import { classroom } from './classroom.js';
import { catSvg, itemIconHtml } from './catart.js';
import { friendHtml, hasPalArt, palArt } from './pals.js';
import { buildDoll, getView, VIEWS, NECK, HEAD_SCALE } from './doll3d.js';

const THEMES = [
  { id: 'party', en: 'Party time', vi: 'Đi dự tiệc', bg: 'linear-gradient(#5a2d82,#ff8fc3)' },
  { id: 'beach', en: 'Beach day', vi: 'Đi biển', bg: 'linear-gradient(#7fd8ff,#ffe9a8)' },
  { id: 'princess', en: 'Princess ball', vi: 'Vũ hội công chúa', bg: 'linear-gradient(#ffd6ef,#c9b8ff)' },
  { id: 'school', en: 'School day', vi: 'Đi học', bg: 'linear-gradient(#d8f5c8,#fff6cf)' },
];
const SKIN = '#ffe3cb';

const star = (x, y, c, r = 7) => `<path d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y - r * 0.3} L${x + r * 0.45} ${y + r * 0.2} L${x + r * 0.7} ${y + r} L${x} ${y + r * 0.55} L${x - r * 0.7} ${y + r} L${x - r * 0.45} ${y + r * 0.2} L${x - r} ${y - r * 0.3} L${x - r * 0.3} ${y - r * 0.3}Z" fill="${c}"/>`;
const gown = (c, extra = '', hem = 92) => `<path d="M46 112 H94 L${70 + hem / 2} 196 Q70 210 ${70 - hem / 2} 196Z" fill="${c}"/>${extra}`;
const dots = (list, c, r = 5) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r / 3}" fill="#fff"/>`).join('');
const shoes = (c, ry = 8) => [56, 84].map((x) => `<ellipse cx="${x}" cy="244" rx="13" ry="${ry}" fill="${c}"/>`).join('');
const boots = (c) => [50, 76].map((x) => `<path d="M${x} 214 h14 v26 q6 2 6 10 h-20z" fill="${c}"/>`).join('');
const wing = (c, d) => `<path d="${d}" fill="${c}" opacity=".9"/><g transform="translate(140 0) scale(-1 1)"><path d="${d}" fill="${c}" opacity=".9"/></g>`;

const headphones = (c, ears = '') => `<path d="M30 66 Q28 12 70 12 Q112 12 110 66" stroke="${c}" stroke-width="7" fill="none"/>${ears}<rect x="22" y="52" width="18" height="32" rx="9" fill="${c}"/><rect x="100" y="52" width="18" height="32" rx="9" fill="${c}"/>`;

const cap = (c) => `<path d="M36 30 Q34 -2 70 -2 Q106 -2 104 30Z" fill="${c}"/>`;

// Mỗi món: [tên tiếng Anh, chủ đề hợp, hình SVG, số sao cần để mở (không ghi là có sẵn)].
// Phần tóc gợn sóng hai bên, dùng chung cho các kiểu mái.
const waves = (c) => `<path d="M32 50 Q10 74 28 94 Q8 112 30 138 M108 50 Q130 74 112 94 Q132 112 110 138" fill="none" stroke="${c}" stroke-width="18" stroke-linecap="round"/>`;

export const WARDROBE = {
  dress: { label: '👗', name: 'Váy', view: '10 100 120 115', items: [
    ['pink dress', ['party', 'princess'], () => gown('#ff7fb5', '<path d="M42 160 H98" stroke="#fff" stroke-width="4"/>')],
    ['swimsuit', ['beach'], () => '<path d="M50 112 H90 L94 160 Q70 176 46 160Z" fill="#33c9c0"/><path d="M50 134 H92" stroke="#fff" stroke-width="5"/>'],
    ['school uniform', ['school'], () => '<path d="M46 112 H94 L96 152 H44Z" fill="#fff" stroke="#d8d8e8"/><path d="M44 150 H96 L108 184 H32Z" fill="#3d5a99"/><path d="M70 114 L62 130 L70 126 L78 130Z" fill="#e23b4e"/>'],
    ['flower dress', ['beach', 'school'], () => gown('#ffe27a', dots([[56, 140], [84, 154], [62, 176], [90, 186], [44, 184]], '#ff6fa8', 6))],
    ['star dress', ['party'], () => gown('#3f2a7a', `${star(56, 150, '#ffe27a')}${star(84, 166, '#ffe27a')}${star(66, 182, '#ffe27a')}`), 10],
    ['princess gown', ['princess'], () => gown('#b79cff', `${star(58, 160, '#fff')}${star(86, 178, '#fff')}${star(70, 142, '#ffe27a')}`, 116), 20],
    ['ballet dress', ['party', 'princess'], () => '<path d="M48 112 H92 L90 150 H50Z" fill="#ffc1dc"/><path d="M50 148 L20 172 Q70 190 120 172 L90 148Z" fill="#ffd9ec" stroke="#ff9ec9" stroke-width="2"/>', 35],
    ['rainbow gown', ['party', 'princess', 'beach'], () => `${['#ff6b6b', '#ffb84d', '#ffe66d', '#6bd47c', '#5ec8ff', '#b388ff'].map((c, k) => `<path d="M${46 - k * 5} ${112 + k * 14} H${94 + k * 5} L${99 + k * 5} ${126 + k * 14} H${41 - k * 5}Z" fill="${c}"/>`).join('')}`, 60],
    // Bộ mới để ở cuối để số thứ tự váy đã lưu không lệch.
    ['ao dai', ['party', 'school', 'princess'], () => `<path d="M52 150 V208 M88 150 V208" stroke="#fdfdff" stroke-width="14"/><path d="M50 112 H90 L100 200 H74 L70 152 L66 200 H40Z" fill="#e8384f"/>${dots([[56, 170], [52, 186], [84, 176]], '#ffd54f', 5)}<path d="M60 112 H80" stroke="#ffd54f" stroke-width="5"/>`],
    ['strawberry dress', ['party', 'school'], () => gown('#ff4d6d', `${dots([[56, 146], [84, 158], [62, 176], [90, 180], [46, 180]], '#fff3bf', 3)}<path d="M62 124 Q70 116 78 124 Q76 138 70 142 Q64 138 62 124Z" fill="#ff8fa3"/>`)],
    ['denim overalls', ['school', 'beach'], () => '<path d="M48 112 H92 L94 150 H46Z" fill="#ffe066"/><path d="M52 132 H88 L94 150 L98 180 H74 L70 164 L66 180 H42 L46 150Z" fill="#4a78d6"/><path d="M56 132 L54 112 M84 132 L86 112" stroke="#3b62b8" stroke-width="5"/><circle cx="56" cy="134" r="3" fill="#ffd54f"/><circle cx="84" cy="134" r="3" fill="#ffd54f"/>'],
    ['snow dress', ['princess', 'party'], () => gown('#d0ebff', `${star(56, 160, '#fff')}${star(86, 180, '#fff')}${star(70, 142, '#74c0fc')}`, 116)],
    ['unicorn dress', ['princess', 'party', 'beach'],() => '<path d="M50 112 H90 L96 146 H44Z" fill="#eebefa"/><path d="M46 138 H94 L104 162 H36Z" fill="#ffc9de"/><path d="M38 160 H102 L112 184 H28Z" fill="#d0bfff"/><path d="M30 182 H110 L118 202 H22Z" fill="#a5d8ff"/>'],
    ['sunflower dress', ['beach', 'school'], () => gown('#69c36b', dots([[70, 150], [52, 176], [90, 174]], '#ffd43b', 10))],
    ['mermaid dress', ['beach', 'party'], () => '<path d="M50 112 H90 L84 170 Q96 190 110 196 L70 186 L30 196 Q44 190 56 170Z" fill="#20c9b0"/>'],
    ['pajamas', ['school'], () => `<path d="M46 112 H94 L96 196 H74 L70 160 L66 196 H44Z" fill="#a5d8ff"/>${dots([[56, 134], [82, 150], [58, 176]], '#ffffff', 4)}`],
    ['chef apron', ['school'], () => '<path d="M48 112 H92 L96 184 H44Z" fill="#ff922b"/><path d="M54 130 H86 L90 180 H50Z" fill="#fff"/>'],
    ['doctor coat', ['school'], () => '<path d="M46 112 H94 L100 190 H40Z" fill="#fff" stroke="#c5cbe0"/><path d="M70 132 V156 M58 144 H82" stroke="#e23b4e" stroke-width="7"/>'],
    ['police uniform', ['school'], () => '<path d="M46 112 H94 L96 150 H44Z" fill="#4c6ef5"/><path d="M44 150 H96 L100 188 H74 L70 166 L66 188 H40Z" fill="#1f2a5c"/><circle cx="56" cy="130" r="6" fill="#ffd43b"/>'],
    ['galaxy dress', ['party', 'princess'], () => gown('#1c1650', `${star(54, 154, '#74c0fc')}${star(88, 172, '#f783ac')}${star(68, 186, '#ffe27a')}${star(70, 132, '#fff', 5)}`, 116), 100],
    ['wedding dress', ['princess'], () => gown('#ffffff', dots([[54, 162], [86, 170], [70, 188]], '#ffd6e7', 6), 124), 130],
    ['cherry dress', ['party', 'school'], () => gown('#fff5f5', dots([[56, 146], [84, 158], [64, 178], [90, 182], [46, 182]], '#e03131', 5))],
    ['raincoat', ['school'], () => '<path d="M48 112 H92 L104 186 H36Z" fill="#ffd43b" stroke="#f08c00" stroke-width="2"/><path d="M70 114 V186" stroke="#f08c00" stroke-width="3"/>'],
    ['winter coat', ['school', 'princess'], () => '<path d="M46 112 H94 L100 178 H40Z" fill="#c92a2a"/><path d="M40 176 H100" stroke="#fff" stroke-width="9"/><path d="M70 114 V172" stroke="#fff" stroke-width="5"/>'],
    ['hoodie', ['school', 'beach'], () => '<path d="M44 112 H96 L98 158 H42Z" fill="#845ef7"/><path d="M48 158 H92 L94 198 H74 L70 170 L66 198 H46Z" fill="#364fc7"/><path d="M54 140 H86 V156 H54Z" fill="#b197fc"/>'],
    ['tennis outfit', ['beach', 'school'], () => '<path d="M48 112 H92 L90 148 H50Z" fill="#fff" stroke="#c5cbe0"/><path d="M50 146 H90 L104 170 H36Z" fill="#37b24d"/>'],
    ['hula skirt', ['beach', 'party'], () => '<path d="M52 112 H88 L86 132 H54Z" fill="#ff6fa8"/><path d="M50 148 L34 186 M60 148 L52 192 M70 148 V194 M80 148 L88 192 M90 148 L106 186" stroke="#82c91e" stroke-width="7" stroke-linecap="round"/>'],
    ['astronaut suit', ['school', 'party'], () => '<path d="M44 112 H96 L98 154 H92 L94 198 H74 L70 164 L66 198 H46 L48 154 H42Z" fill="#f1f3f5" stroke="#adb5bd" stroke-width="2"/><rect x="58" y="126" width="24" height="16" rx="3" fill="#4dabf7"/>'],
    ['pilot uniform', ['school'], () => '<path d="M46 112 H94 L96 152 H44Z" fill="#1c3d7a"/><path d="M46 152 H94 L96 198 H74 L70 166 L66 198 H44Z" fill="#14284f"/><path d="M70 114 V134" stroke="#fff" stroke-width="6"/><path d="M52 128 H64 M76 128 H88" stroke="#ffd43b" stroke-width="5"/>'],
    ['butterfly dress', ['party', 'princess'], () => gown('#15aabf', `<path d="M70 160 C50 140 42 172 66 170 C48 184 66 192 70 174 C74 192 92 184 74 170 C98 172 90 140 70 160Z" fill="#ffd8f0"/>`, 104)],
    ['ice cream dress', ['party', 'beach'], () => '<path d="M50 112 H90 L94 144 H46Z" fill="#ff8fc3"/><path d="M46 142 H94 L102 172 H38Z" fill="#fff3bf"/><path d="M38 170 H102 L112 200 H28Z" fill="#96f2d7"/>'],
  ] },
  hair: { label: '💇', name: 'Kiểu tóc', view: '6 0 128 140', items: [
    ['long hair', [], (c) => `<path d="M30 70 Q24 10 70 10 Q116 10 110 70 L116 134 Q100 140 98 100 L42 100 Q40 140 24 134Z" fill="${c}"/>`],
    ['two buns', ['party', 'princess'], (c) => `<circle cx="32" cy="28" r="18" fill="${c}"/><circle cx="108" cy="28" r="18" fill="${c}"/><path d="M32 72 Q28 14 70 14 Q112 14 108 72Z" fill="${c}"/>`],
    ['short hair', ['school', 'beach'], (c) => `<path d="M28 94 Q18 12 70 12 Q122 12 112 94 Q100 98 98 70 L42 70 Q40 98 28 94Z" fill="${c}"/>`],
    ['pigtails', ['school', 'beach'], (c) => `<ellipse cx="22" cy="92" rx="14" ry="30" fill="${c}"/><ellipse cx="118" cy="92" rx="14" ry="30" fill="${c}"/><path d="M32 72 Q28 14 70 14 Q112 14 108 72Z" fill="${c}"/>`],
    ['curly hair', ['party', 'princess'], (c) => [[34, 36], [52, 20], [76, 18], [98, 30], [110, 54], [112, 80], [104, 104], [30, 58], [28, 84], [38, 106]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="18" fill="${c}"/>`).join(''), 15],
    // Kiểu mới để ở cuối để số thứ tự tóc đã lưu không lệch.
    ['side bangs', ['party', 'princess'], (c) => `<path d="M28 74 Q18 10 72 10 Q118 14 112 78 L118 130 Q104 136 100 110 L96 62 Q80 34 54 46 Q42 52 32 76 L38 112 Q24 122 24 112Z" fill="${c}"/><circle cx="40" cy="40" r="7" fill="#ffd1e6"/><circle cx="40" cy="40" r="3" fill="#ff5fa2"/>`],
    ['ponytail', ['school', 'beach'], (c) => `<path d="M30 74 Q24 12 70 12 Q114 12 108 70 L100 40 L94 56 L86 38 L78 54 L70 37 L62 54 L54 38 L46 56 L40 42Z" fill="${c}"/><path d="M96 24 Q140 16 132 74 Q130 104 112 118 Q124 80 108 58 Q100 40 96 24Z" fill="${c}"/><circle cx="100" cy="26" r="8" fill="#ff5fa2"/>`],
    ['braids', ['school', 'party'], (c) => `<path d="M30 74 Q24 12 70 12 Q116 12 110 74 Q96 56 72 28 Q50 56 30 74Z" fill="${c}"/>${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="28" cy="${76 + i * 13}" rx="11" ry="9" fill="${c}"/><ellipse cx="112" cy="${76 + i * 13}" rx="11" ry="9" fill="${c}"/>`).join('')}<circle cx="28" cy="138" r="5" fill="#ff5fa2"/><circle cx="112" cy="138" r="5" fill="#ff5fa2"/>`],
    ['wavy hair', ['party', 'princess', 'beach'], (c) => `<path d="M30 76 Q22 10 70 10 Q118 10 110 76 Q96 56 72 28 Q50 56 30 76Z" fill="${c}"/><path d="M32 50 Q10 74 28 94 Q8 112 30 138 M108 50 Q130 74 112 94 Q132 112 110 138" fill="none" stroke="${c}" stroke-width="18" stroke-linecap="round"/>`],
    ['wavy straight bangs', ['school', 'princess'], (c) => `${waves(c)}<path d="M30 60 Q28 10 70 10 Q112 10 110 60 Q90 52 70 53 Q50 52 30 60Z" fill="${c}"/>`],
    ['wavy air bangs', ['party', 'school'], (c) => `${waves(c)}<path d="M30 62 Q24 10 70 10 Q116 10 110 62 L102 40 L96 58 L88 38 L80 57 L72 38 L64 57 L56 38 L48 58 L40 40Z" fill="${c}"/>`],
    ['wavy side bangs', ['party', 'princess', 'beach'], (c) => `${waves(c)}<path d="M30 80 Q18 10 72 10 Q114 14 110 62 Q84 30 56 46 Q42 54 30 80Z" fill="${c}"/>`],
  ] },
  color: { label: '🎨', name: 'Màu tóc', items: [
    ['brown', [], '#6b3d22'], ['black', ['school'], '#2b2230'], ['yellow', ['beach'], '#f2c14e'], ['pink', ['party'], '#ff7fb5'], ['purple', ['princess', 'party'], '#9b6bd6'], ['blue', ['beach', 'party'], '#4fa8e8'],
  ] },
  shoes: { label: '👠', name: 'Giày', view: '30 205 80 58', items: [
    ['pink shoes', ['party', 'princess'], () => shoes('#ff4f93')], ['sandals', ['beach'], () => shoes('#c98a5b', 5)], ['sneakers', ['school'], () => shoes('#4a78d6', 11)],
    ['gold shoes', ['princess', 'party'], () => shoes('#e8b21f'), 8], ['purple boots', ['party'], () => boots('#8d5bd0'), 25],
    ['red shoes', ['party', 'school'], () => shoes('#e23b4e')], ['ballet shoes', ['princess', 'party'], () => shoes('#ffb0d4', 6)],
    ['rain boots', ['school', 'beach'], () => boots('#ffd43b')], ['snow boots', ['princess', 'school'], () => boots('#c9855b')],
    ['roller skates', ['party', 'beach'], () => `${boots('#ff6fa8')}${dots([[52, 256], [66, 256], [78, 256], [92, 256]], '#3b2030', 5)}`, 90],
  ] },
  extra: { label: '👑', name: 'Phụ kiện', view: '24 -8 116 180', items: [
    ['nothing', [], () => ''],
    ['gone', [], () => ''], // chỗ của kính cũ (bé không thích): giữ để số thứ tự các món đã lưu không lệch
    ['backpack', ['school'], () => '<rect x="96" y="114" width="26" height="42" rx="10" fill="#ff8a3d"/><rect x="100" y="134" width="18" height="14" rx="4" fill="#ffd0a8"/>'],
    ['balloon', ['party'], () => '<path d="M112 148 Q128 100 118 62" stroke="#888" fill="none"/><ellipse cx="118" cy="44" rx="18" ry="22" fill="#ff5a70"/>'],
    ['crown', ['princess'], () => '<path d="M50 24 L52 2 L62 14 L70 -2 L78 14 L88 2 L90 24Z" fill="#ffd54f" stroke="#e0a800"/>', 12],
    ['magic wand', ['princess', 'party'], () => `<path d="M114 148 L128 100" stroke="#c98a5b" stroke-width="4" stroke-linecap="round"/>${star(129, 94, '#ffd54f', 11)}`, 30],
    ['teddy bear', ['school', 'party'], () => '<circle cx="104" cy="130" r="9" fill="#c98a5b"/><circle cx="128" cy="130" r="9" fill="#c98a5b"/><circle cx="116" cy="142" r="15" fill="#c98a5b"/><ellipse cx="116" cy="168" rx="14" ry="16" fill="#c98a5b"/><circle cx="111" cy="140" r="2" fill="#3b2030"/><circle cx="121" cy="140" r="2" fill="#3b2030"/><ellipse cx="116" cy="148" rx="6" ry="4" fill="#ffe3cb"/>'],
    ['ice cream', ['beach', 'party'], () => '<path d="M108 140 L124 140 L116 170Z" fill="#e0a458"/><circle cx="116" cy="132" r="11" fill="#ff8fc3"/><circle cx="116" cy="118" r="9" fill="#fff3bf"/>'],
    ['umbrella', ['school', 'beach'], () => '<path d="M116 150 V60" stroke="#8a8a99" stroke-width="3"/><path d="M84 66 Q116 22 138 66Z" fill="#5ec8ff"/>'],
    ['flowers', ['princess', 'party'], () => `<path d="M112 150 L118 112" stroke="#2f9e44" stroke-width="5"/>${dots([[106, 112], [122, 108], [114, 98]], '#ff6fa8', 9)}`],
    ['handbag', ['party', 'princess', 'school'], () => '<path d="M106 146 Q116 122 126 146" stroke="#a61e4d" stroke-width="3" fill="none"/><rect x="101" y="144" width="30" height="24" rx="7" fill="#e64980"/><circle cx="116" cy="154" r="4" fill="#ffd43b"/>'],
  ] },
  hat: { label: '🎩', name: 'Mũ nón', view: '14 -24 112 90', items: [
    ['no hat', [], () => ''],
    ['sun hat', ['beach'], () => `<ellipse cx="70" cy="28" rx="56" ry="10" fill="#f5cd6b"/>${cap('#f5cd6b')}<path d="M40 24 Q70 32 100 24" stroke="#ff6fa8" stroke-width="7" fill="none"/>`],
    ['pink cap', ['school', 'beach'], () => `${cap('#ff5fa2')}<ellipse cx="96" cy="30" rx="26" ry="6" fill="#e64980"/><circle cx="70" cy="2" r="5" fill="#fff"/>`],
    ['party hat', ['party'], () => '<path d="M52 22 L70 -20 L88 22Z" fill="#5ec8ff"/><circle cx="70" cy="-18" r="6" fill="#ff5fa2"/><circle cx="66" cy="6" r="4" fill="#ffd43b"/><circle cx="76" cy="14" r="4" fill="#fff"/>'],
    ['beanie', ['school'], () => `${cap('#7950f2')}<rect x="36" y="22" width="68" height="12" rx="6" fill="#b197fc"/><circle cx="70" cy="-2" r="9" fill="#fff"/>`],
    ['bunny ears', ['party', 'school'], () => '<ellipse cx="50" cy="0" rx="10" ry="24" fill="#fff" stroke="#e8c4d4"/><ellipse cx="90" cy="0" rx="10" ry="24" fill="#fff" stroke="#e8c4d4"/><ellipse cx="50" cy="0" rx="4" ry="17" fill="#ffb0d4"/><ellipse cx="90" cy="0" rx="4" ry="17" fill="#ffb0d4"/>'],
    ['flower crown', ['princess', 'beach'], () => dots([[34, 34], [46, 22], [58, 17], [70, 15], [82, 17], [94, 22], [106, 34]], '#ff6fa8', 7)],
    ['big bow', ['party', 'princess', 'school'], () => '<path d="M70 18 L40 2 V34Z M70 18 L100 2 V34Z" fill="#e23b4e"/><circle cx="70" cy="18" r="7" fill="#ff7a89"/>'],
    ['chef hat', ['school'], () => '<rect x="48" y="4" width="44" height="22" fill="#fff" stroke="#c5cbe0"/><circle cx="52" cy="2" r="13" fill="#fff" stroke="#c5cbe0"/><circle cx="88" cy="2" r="13" fill="#fff" stroke="#c5cbe0"/><circle cx="70" cy="-6" r="16" fill="#fff" stroke="#c5cbe0"/>'],
    ['police cap', ['school'], () => '<path d="M38 24 Q36 -4 70 -4 Q104 -4 102 24Z" fill="#1f2a5c"/><ellipse cx="70" cy="26" rx="34" ry="6" fill="#111a40"/><circle cx="70" cy="12" r="7" fill="#ffd43b"/>'],
    ['witch hat', ['party'], () => '<ellipse cx="70" cy="26" rx="52" ry="9" fill="#3b2a6b"/><path d="M46 26 L78 -22 L94 26Z" fill="#3b2a6b"/><path d="M50 20 H92" stroke="#ff922b" stroke-width="6"/>', 70],
    ['unicorn horn', ['princess', 'party'], () => '<path d="M62 18 L70 -22 L78 18Z" fill="#ffd54f" stroke="#e0a800"/><circle cx="52" cy="22" r="7" fill="#eebefa"/><circle cx="88" cy="22" r="7" fill="#a5d8ff"/>', 110],
    ['tiara', ['princess'], () => `<path d="M44 26 Q70 8 96 26" stroke="#e8b21f" stroke-width="4" fill="none"/>${star(70, 10, '#8fe3ff', 9)}${star(54, 17, '#ff8fc3', 5)}${star(86, 17, '#ff8fc3', 5)}`, 150],
  ] },
  phones: { label: '🎧', name: 'Tai nghe', view: '6 -8 128 140', items: [
    ['no headphones', [], () => ''],
    ['pink headphones', ['party', 'school'], () => headphones('#ff5fa2')],
    ['cat headphones', ['party', 'beach'], () => headphones('#b98cff', '<path d="M42 20 L40 -4 L60 12Z M98 20 L100 -4 L80 12Z" fill="#b98cff"/>')],
  ] },
  neck: { label: '📿', name: 'Vòng cổ', view: '40 92 60 46', items: [
    ['no necklace', [], () => ''],
    ['pearls', ['princess', 'party'], () => dots([[55, 112], [62, 119], [70, 121], [78, 119], [85, 112]], '#f4f4ff', 4)],
    ['flower lei', ['beach'], () => dots([[52, 112], [60, 121], [70, 124], [80, 121], [88, 112]], '#ff6fa8', 6)],
    ['red bow tie', ['school'], () => '<path d="M70 116 L56 108 V124Z M70 116 L84 108 V124Z" fill="#e23b4e"/><circle cx="70" cy="116" r="4" fill="#ff7a89"/>'],
    ['diamond', ['princess'], () => '<path d="M54 108 Q70 126 86 108" stroke="#e8b21f" stroke-width="2" fill="none"/><path d="M70 116 L78 124 L70 135 L62 124Z" fill="#8fe3ff" stroke="#3bb6e0"/>', 18],
    ['scarf', ['school'], () => '<rect x="52" y="106" width="36" height="12" rx="6" fill="#ff922b"/><rect x="74" y="112" width="11" height="26" rx="4" fill="#ff922b"/>'],
    ['heart necklace', ['party', 'princess'], () => '<path d="M54 108 Q70 126 86 108" stroke="#e8b21f" stroke-width="2" fill="none"/><path d="M70 134 C58 126 60 116 70 122 C80 116 82 126 70 134Z" fill="#ff4f93"/>'],
    ['medal', ['school', 'party'], () => '<path d="M56 108 L70 126 L84 108" stroke="#4c6ef5" stroke-width="5" fill="none"/><circle cx="70" cy="128" r="9" fill="#ffd43b" stroke="#e0a800"/>'],
  ] },
  wings: { label: '🦋', name: 'Cánh', view: '-12 70 164 120', items: [
    ['no wings', [], () => ''],
    ['fairy wings', ['party', 'princess'], () => wing('#bff0ff', 'M50 120 Q-10 70 4 120 Q10 150 50 140Z M50 140 Q6 150 22 176 Q42 180 52 150Z'), 22],
    ['angel wings', ['princess'], () => wing('#fff', 'M50 122 Q14 70 -6 88 Q10 96 -4 108 Q14 112 2 128 Q22 128 16 146 Q38 140 52 144Z'), 45],
    ['butterfly wings', ['party', 'beach'], () => wing('#ff9ecb', 'M52 122 Q0 66 -6 110 Q-4 140 50 136 Q2 146 14 174 Q40 188 54 148Z'), 80],
  ] },
};

const LIPS = ['#c2456b', '#ff2e63', '#ff7fb5', '#ff6b35', '#9b3fb5'];
const BLUSH = ['#ff8fb5', '#ff6f61', '#ffa94d', '#d78bff'];
const SHADOW = ['#7fd8ff', '#c9a0ff', '#ffd54f', '#7ed37a', '#ff8fc3'];
const STICKERS = ['💖', '⭐', '🌸', '🦋', '💎', '🍓'];
const POSES = [['spin', '🌀', 'Spin!'], ['jump', '🦘', 'Jump!'], ['wave', '👋', 'Wave!'], ['kiss', '😘', 'Kiss!']];
// Cảm xúc của bé: [mã, hình, từ tiếng Anh].
const MOODS = [['happy', '😊', 'happy'], ['laugh', '😆', 'funny'], ['sad', '😢', 'sad'], ['cry', '😭', 'crying'], ['surprised', '😮', 'surprised'], ['wink', '😉', 'wink']];

export const newLook = () => ({ dress: 0, hair: 3, color: 0, shoes: 0, extra: 0, hat: 0, phones: 0, neck: 0, wings: 0, lips: '#e0567a', blush: '', blushOn: 0, shadow: '', shadowOn: 0, stickers: [], mood: 'happy', pet: false, pal: 'fairy' });

// Bạn được dắt đi cùng: Tiên Hoa có sẵn, các bạn khác phải mở trứng được mới chọn được.
const FAIRY = P.FRIENDS.find((f) => f.id === 'fairy');
const palOf = (look) => P.FRIENDS.find((f) => f.id === look?.pal) || FAIRY;
// Bìa tạp chí cũ còn để tai nghe chung ngăn phụ kiện.
const upgrade = (l) => (l.phones === undefined && l.extra >= 6 ? { ...l, extra: 0, phones: l.extra - 5 } : l);

// Hình 3D cần điểm ảnh của bạn thú, vẽ sẵn một lần rồi dùng lại.
const SPRITE = 112;
const sprites = new Map();
function loadSprite(friend) {
  if (friend.id === 'fairy' || sprites.has(friend.id)) return Promise.resolve();
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE;
  canvas.height = SPRITE;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const keep = () => sprites.set(friend.id, { size: SPRITE, data: g.getImageData(0, 0, SPRITE, SPRITE).data });
  if (!hasPalArt(friend.id)) {
    g.font = `${SPRITE * 0.82}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(friend.icon, SPRITE / 2, SPRITE * 0.55);
    keep();
    return Promise.resolve();
  }
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => { g.drawImage(img, 0, 0, SPRITE, SPRITE); keep(); done(); };
    img.onerror = () => done();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(palArt(friend.id).replace('<svg ', `<svg width="${SPRITE}" height="${SPRITE}" `))}`;
  });
}
const dollOf = (l, names) => buildDoll(l, names, sprites.get(l.pal) || null);

let dollCount = 0;
const LIP = '#e0567a'; // son mặc định

// Mắt tròn đen long lanh, mi cong nhẹ: side = -1 mắt trái, 1 mắt phải.
const eye = (cx, side) => `
  <ellipse cx="${cx}" cy="67" rx="4.2" ry="5.2" fill="#3b2030"/>
  <circle cx="${cx + 2}" cy="64" r="1.6" fill="#fff"/><circle cx="${cx - 1.5}" cy="69" r="0.8" fill="#fff"/>
  <path d="M${cx - side * 4} 61 Q${cx} 59 ${cx + side * 4} 61 M${cx + side * 4} 61 l${side * 3.4} -2 M${cx + side * 2} 60 l${side * 2} -3" stroke="#3b2030" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
export function doll(look, view = '-12 -8 164 264') {
  const item = (g) => (WARDROBE[g].items[look[g]] || WARDROBE[g].items[0])[2];
  const color = item('color');
  const id = (dollCount += 1); // mỗi hình một bộ màu riêng để không đè nhau
  const lips = look.lips && look.lips !== '#c2456b' ? look.lips : LIP;
  const solid = (part) => `<g filter="url(#solid${id})">${part}</g>`;
  const blush = look.blush || '#ff7f9f';
  const blushOn = look.blush ? look.blushOn : 0.45;
  const stickers = look.stickers.map((s) => `<text x="${s.x}" y="${s.y}" font-size="12" text-anchor="middle" dominant-baseline="central">${s.icon}</text>`).join('');
  return `<svg viewBox="${view}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <filter id="solid${id}" filterUnits="userSpaceOnUse" x="-20" y="-20" width="180" height="290">
        <feOffset in="SourceAlpha" dx="-4" dy="-4"/><feGaussianBlur stdDeviation="3.5" result="a"/>
        <feComposite in="SourceAlpha" in2="a" operator="out" result="dark"/><feFlood flood-color="#4a1535" flood-opacity=".38"/><feComposite in2="dark" operator="in" result="shade"/>
        <feOffset in="SourceAlpha" dx="4" dy="4"/><feGaussianBlur stdDeviation="3" result="b"/>
        <feComposite in="SourceAlpha" in2="b" operator="out" result="light"/><feFlood flood-color="#ffd9c9" flood-opacity=".28"/><feComposite in2="light" operator="in" result="shine"/>
        <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="shade"/><feMergeNode in="shine"/></feMerge>
      </filter>
      <radialGradient id="skin${id}" cx=".42" cy=".38" r=".72"><stop offset="0" stop-color="#fff1e4"/><stop offset=".65" stop-color="${SKIN}"/><stop offset="1" stop-color="#f2bfa0"/></radialGradient>
      <radialGradient id="blush${id}"><stop offset="0" stop-color="${blush}"/><stop offset="1" stop-color="${blush}" stop-opacity="0"/></radialGradient>
    </defs>
    ${item('wings')()}${solid(item('hair')(color))}
    ${solid('<path d="M58 180 V242 M82 180 V242" stroke="#ffd9bd" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M48 118 Q34 136 26 158 M92 118 Q106 134 114 148" stroke="#ffd9bd" stroke-width="10" stroke-linecap="round" fill="none"/>')}
    <rect x="62" y="90" width="16" height="26" rx="6" fill="#f6c6a6"/>
    <path d="M34 58 Q34 22 70 22 Q106 22 106 58 Q106 82 92 92 Q81 101 70 101 Q59 101 48 92 Q34 82 34 58Z" fill="url(#skin${id})"/>
    <ellipse class="shadow-l" cx="55" cy="58" rx="12" ry="8" fill="${look.shadow || 'none'}" opacity="${look.shadowOn}"/><ellipse class="shadow-r" cx="85" cy="58" rx="12" ry="8" fill="${look.shadow || 'none'}" opacity="${look.shadowOn}"/>
    ${eye(56, -1)}${eye(84, 1)}
    <ellipse class="blush" cx="46" cy="80" rx="10" ry="7" fill="url(#blush${id})" opacity="${blushOn}"/><ellipse class="blush" cx="94" cy="80" rx="10" ry="7" fill="url(#blush${id})" opacity="${blushOn}"/>
    <path d="M64 83 Q70 90 76 83" stroke="${lips}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${solid(`<path d="M32 62 Q28 16 70 15 Q112 16 108 62 Q102 42 90 33 Q82 50 56 52 Q42 53 32 62Z" fill="${color}"/>`)}
    <path d="M46 34 Q62 20 88 24 M50 42 Q66 34 80 30" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".32"/>
    ${stickers}${solid(item('dress')())}${item('neck')()}${solid(item('shoes')())}${item('extra')()}${item('phones')()}${item('hat')()}
  </svg>`;
}
export const themeMatch = (look, theme) => ['dress', 'hair', 'color', 'shoes', 'extra', 'hat', 'phones', 'neck', 'wings']
  .filter((g) => WARDROBE[g].items[look[g] || 0][1].includes(theme)).length;

export function fashionView(ctx, back) {
  ctx.busy(true);
  document.body.classList.add('gaming');
  let alive = 0; // tăng mỗi lần đổi màn để dừng đồng hồ của màn cũ
  const leave = () => { alive += 1; ctx.busy(false); back(); };
  const pet = () => P.ensurePet(ctx.store.state);
  const total = () => pet().styleStars || 0;
  // Bé và mèo mỗi người một bộ trang điểm riêng.
  // Bé lớn lên cùng hình mèo đang chọn: tóc, váy và trang sức theo cấp.
  const form = P.girlForm(ctx.store.state);
  let looks = { girl: { ...newLook(), ...(form ? { form, gown: true, tint: true } : {}) }, cat: newLook() };
  let look = looks.girl;
  // Mèo chỉ mặc được đồ đã mua ở cửa hàng, vào sàn diễn với đúng bộ đang mặc ở nhà.
  const ownedItems = () => P.ITEMS.filter((x) => pet().owned.includes(x.id));
  const homeWear = () => Object.fromEntries(Object.entries(pet().wear).filter(([, id]) => pet().owned.includes(id)));
  let catWear = homeWear();
  let who = 'girl';
  const palList = () => [FAIRY, ...P.FRIENDS.filter((f) => f.id !== 'fairy' && pet().friends.includes(f.id))];
  const ready = Promise.all(palList().map(loadSprite));
  let theme = THEMES[Math.floor(Math.random() * THEMES.length)];

  const frame = (title, ...body) => {
    alive += 1;
    ctx.root.replaceChildren(
      h('header', { class: 'bar' }, h('button', { class: 'btn soft', type: 'button', onclick: leave }, '✕ Thoát'), h('strong', {}, title), h('span', {}, `⭐ ${total()}`)),
      h('section', { class: 'card center fashion' }, ...body));
  };
  const html = (tag, cls, markup) => { const el = h(tag, { class: cls }); el.innerHTML = markup; return el; };
  // Tên từng món đang mặc, để dựng hình 3D.
  const names = (l) => Object.fromEntries(Object.entries(WARDROBE).filter(([g]) => g !== 'color').map(([g, w]) => [g, (w.items[l[g]] || w.items[0])[0]]));
  // Bé gái 3D (máy không hỗ trợ thì dùng hình vẽ phẳng).
  const girl3d = (cls, view, turnable) => {
    const v = getView();
    if (!v) return html('div', cls, doll(look, view === VIEWS.face ? '24 12 92 96' : undefined));
    v.set(dollOf(look, names(look)));
    v.view = view;
    v.still = view === VIEWS.face; // đang trang điểm thì giữ yên mặt
    v.canvas.className = `doll3d ${turnable ? 'turnable' : ''}`;
    if (!turnable) { v.yaw = 0; v.idle = false; }
    const box = h('div', { class: cls }, v.canvas);
    requestAnimationFrame(() => v.start());
    return box;
  };
  // Ảnh chụp từ hình 3D (bìa tạp chí, thẻ chọn người mẫu).
  const snapshot = (l, width, height, yaw, view) => {
    const v = getView();
    if (!v) return doll(l);
    v.set(dollOf(l, names(l)));
    v.still = false;
    v.draw(width, height, yaw, view);
    return `<img alt="" src="${v.canvas.toDataURL()}">`;
  };
  const photo = (l) => snapshot(l, 360, 576, 0.18, l.pet ? [-24, 25, 312] : VIEWS.full);
  let catEl = null;
  const catArt = () => catSvg('happy', Object.values(catWear), look);
  const redress = () => {
    if (who === 'cat') { if (catEl) catEl.innerHTML = catArt(); return; }
    const v = getView();
    if (v) v.set(dollOf(look, names(look)));
  };
  const model = () => (who === 'girl' ? girl3d('model model-girl', VIEWS.full, true) : (catEl = html('div', 'model model-cat', catArt())));
  // Trên sân khấu: bé gái 3D tự dắt bạn đi; mèo thì có bạn đi bên cạnh, nối bằng dây hồng.
  const onStage = () => {
    const star3 = model();
    if (who === 'girl' || !look.pet) return { star3, nodes: [star3] };
    const friend = html('div', 'cat-pal', `<svg class="leash" viewBox="0 0 60 40" aria-hidden="true"><path d="M2 8 Q22 44 52 20" stroke="#ff4f93" stroke-width="3" fill="none" stroke-linecap="round"/></svg><div class="pal-art">${friendHtml(palOf(look))}</div>`);
    return { star3, nodes: [h('div', { class: 'cat-walk' }, star3, friend)] };
  };
  const setWho = (next) => { who = next; look = looks[next]; };
  const pill = (text, on, fn) => h('button', { type: 'button', class: `pill ${on ? 'on' : ''}`, onclick: fn }, text);
  const themeButton = () => h('button', { class: 'step-say', type: 'button', onclick: () => speak(theme.en) }, `🔊 ${theme.en} · ${theme.vi}`);
  const main = (text, fn) => h('button', { class: 'btn primary wide', type: 'button', onclick: fn }, text);

  // ---- Màn đầu: chọn người mẫu, xem tạp chí ----
  function home() {
    const covers = pet().covers || [];
    const shelf = h('div', { class: 'covers' }, covers.map((c) => cover(c, true)));
    // Bìa có dắt bạn phải đợi hình bạn vẽ xong mới chụp đúng.
    ready.then(() => { if (shelf.isConnected) shelf.replaceChildren(...covers.map((c) => cover(c, true))); });
    const locked = Object.values(WARDROBE).flatMap((g) => g.items).filter((i) => i[3] > total()).sort((a, b) => a[3] - b[3]);
    frame('👗 Ngôi sao thời trang', themeButton(),
      h('p', {}, 'Ai sẽ là ngôi sao hôm nay?'),
      h('div', { class: 'who' },
        h('button', { type: 'button', class: 'card', onclick: () => { setWho('girl'); const v = getView(); if (v) { v.yaw = 0; v.idle = true; } makeup(); } }, html('span', 'who-art who-girl', snapshot({ ...looks.girl, mood: 'happy', pet: false }, 330, 360, 0, [0, 70, 156])), h('b', {}, '👧 Bé')),
        h('button', { type: 'button', class: 'card', onclick: () => { setWho('cat'); makeup(); } }, html('span', 'who-art', catSvg('happy', Object.values(homeWear()))), h('b', {}, `🐱 ${pet().name}`))),
      h('button', { type: 'button', class: 'btn soft wide', onclick: () => classroom(ctx, () => { alive += 1; home(); }) }, '🏫 Mia làm cô giáo: Lớp siêu quậy'),
      h('p', { class: 'muted' }, locked.length ? `🔒 Còn ${locked.length} món bí mật. Thêm ${locked[0][3] - total()} ⭐ nữa là mở món mới!` : '🏆 Bé đã mở hết tủ đồ!'),
      covers.length ? h('h3', {}, '📚 Tạp chí của bé') : '',
      shelf);
    speak(theme.en);
  }

  // ---- Bước 1: trang điểm ----
  function makeup() {
    let tool = 'lips';
    const cat = who === 'cat';
    const face = cat ? h('div', { class: 'face-zoom cat-face' }) : girl3d('face-zoom', VIEWS.face, false);
    const v = cat ? null : getView();
    let waiting = false;
    const paint = () => {
      if (cat) { face.innerHTML = catArt(); return; }
      if (!v) { face.innerHTML = doll(look, '24 12 92 96'); return; }
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(() => { waiting = false; v.set(dollOf(look, names(look))); });
    };
    // Điểm chạm trên khung hình đổi sang toạ độ khuôn mặt.
    const spot = (e) => {
      if (!v) return new DOMPoint(e.clientX, e.clientY).matrixTransform(face.querySelector('svg').getScreenCTM().inverse());
      const r = v.canvas.getBoundingClientRect();
      const half = (VIEWS.face[2] / 2) * (1 - (32 * HEAD_SCALE) / 900);
      const X = (((e.clientX - r.left) / r.width) * 2 - 1) * half * (r.width / r.height);
      const Y = VIEWS.face[1] + (1 - ((e.clientY - r.top) / r.height) * 2) * half;
      return { x: 70 + X / HEAD_SCALE, y: 130 - (NECK + (Y - NECK) / HEAD_SCALE) };
    };
    const row = h('div', { class: 'pills' });
    const tools = h('div', { class: 'pills' });
    let sticker = STICKERS[0];
    const draw = () => {
      const set = tool === 'lips' ? LIPS : tool === 'blush' ? BLUSH : tool === 'shadow' ? SHADOW : STICKERS;
      const current = tool === 'sticker' ? sticker : look[tool];
      tools.replaceChildren(...[['lips', '💄 Son môi'], ['blush', '🌸 Má hồng'], ['shadow', '👁️ Phấn mắt'], ['sticker', '✨ Hình dán']]
        .map(([id, label]) => pill(label, tool === id, () => { tool = id; draw(); speak(id === 'lips' ? 'lipstick' : id === 'blush' ? 'blush' : id === 'shadow' ? 'eye shadow' : 'sticker'); })));
      row.replaceChildren(...set.map((value) => h('button', {
        type: 'button', class: `${tool === 'sticker' ? 'pill' : 'swatch'} ${current === value ? 'on' : ''}`,
        style: tool === 'sticker' ? '' : `background:${value}`, 'aria-label': value,
        onclick: () => {
          if (tool === 'sticker') sticker = value;
          else if (tool === 'lips') look.lips = value;
          else { look[tool] = value; look[`${tool}On`] = tool === 'shadow' ? 0.5 : 0.3; }
          sfx('tap'); paint(); draw();
        },
      }, tool === 'sticker' ? value : '')),
      h('button', { type: 'button', class: 'pill erase', onclick: () => {
        if (tool === 'sticker') look.stickers.pop();
        else if (tool === 'lips') look.lips = '#e0567a';
        else { look[tool] = ''; look[`${tool}On`] = 0; }
        sfx('tap'); speak('erase'); paint(); draw();
      } }, '🧽 Xoá'),
      tool === 'sticker' ? h('button', { type: 'button', class: 'pill erase', onclick: () => { look.stickers = []; sfx('tap'); paint(); } }, '🗑️ Xoá hết') : '');
    };
    let down = false;
    const touch = (e, first) => {
      const point = spot(e);
      if (tool === 'sticker') {
        if (!first) return;
        // Chạm đúng hình đã dán thì gỡ hình đó ra.
        const near = look.stickers.findIndex((s) => Math.hypot(s.x - point.x, s.y - point.y) < (cat ? 13 : 5.5));
        if (near >= 0) { look.stickers.splice(near, 1); sfx('tap'); paint(); return; }
        if (look.stickers.length >= 8) return;
        look.stickers.push({ icon: sticker, x: Math.round(point.x), y: Math.round(point.y) });
        sfx('good'); paint();
      } else if (tool !== 'lips' && look[tool]) {
        look[`${tool}On`] = Math.min(0.85, look[`${tool}On`] + 0.03);
        paint();
      }
    };
    face.addEventListener('pointerdown', (e) => { down = true; try { face.setPointerCapture(e.pointerId); } catch { /* máy cũ */ } touch(e, true); });
    face.addEventListener('pointermove', (e) => { if (down) touch(e, false); });
    face.addEventListener('pointerup', () => { down = false; });
    face.addEventListener('pointercancel', () => { down = false; });
    frame(cat ? `💄 Trang điểm cho ${pet().name}` : '💄 Bước 1: Trang điểm', themeButton(),
      h('p', { class: 'muted' }, 'Chọn màu, rồi xoa ngón tay lên mặt. Hình dán: chạm để dán, chạm lại vào hình để gỡ.'),
      face, tools, row, main('👗 Đi chọn đồ', dressing));
    paint();
    draw();
  }

  // ---- Bước 2: chọn đồ (bấm vào hình) ----
  let group = 'dress';
  const CAT_GROUPS = [['head', '🎀', 'Đội đầu'], ['neck', '🧣', 'Cổ, tai nghe'], ['side', '🌸', 'Cài thêm']];
  const moodRow = (pick) => h('div', { class: 'pills moods' }, MOODS.map((m) => h('button', { type: 'button', class: `pill ${look.mood === m[0] ? 'on' : ''}`, 'aria-label': m[2], onclick: () => pick(m) }, m[1])));
  // Dắt bạn đi cùng: bật lên rồi chọn trong những bạn đã có ở sổ sưu tập.
  function companion() {
    const friend = palOf(look);
    const toggle = h('button', { type: 'button', class: `pill walk-cat ${look.pet ? 'on' : ''}`, onclick: () => { look.pet = !look.pet; sfx('tap'); speak(`${look.pet ? 'Hello' : 'Bye bye'}, ${friend.en}`); dressing(); } }, look.pet ? `🐾 Đang dắt ${friend.name} ✓` : '🐾 Dắt bạn đi cùng');
    if (!look.pet) return [toggle];
    const list = palList();
    return [toggle,
      h('div', { class: 'pal-row' }, list.map((f) => h('button', { type: 'button', class: `tile ${f.id === friend.id ? 'on' : ''}`, onclick: () => {
        look.pal = f.id; sfx('tap'); speak(`Hello, ${f.en}`);
        loadSprite(f).then(dressing);
      } }, html('span', 'pal-pic', friendHtml(f)), h('small', {}, f.name)))),
      list.length === 1 ? h('p', { class: 'muted' }, '🥚 Ấp trứng ở mục Bạn bè để có thêm bạn đi cùng nhé!') : ''];
  }
  // Ban giám khảo: bé mời 3 bạn mình thích ngồi chấm.
  let picking = false;
  const friendOf = (id) => P.FRIENDS.find((f) => f.id === id);
  const judgeFace = (id, cls = 'judge-face') => html('span', cls, friendHtml(friendOf(id)));
  function judgePicker() {
    const chosen = P.judgesOf(ctx.store.state);
    const toggle = h('button', { type: 'button', class: `pill judge-toggle ${picking ? 'on' : ''}`, onclick: () => { picking = !picking; sfx('tap'); speak('Judges'); dressing(); } },
      'Chọn ban giám khảo', chosen.map((id) => judgeFace(id)));
    if (!picking) return [toggle];
    return [toggle,
      h('p', { class: 'muted' }, 'Bấm vào bạn muốn mời. Bạn được mời lâu nhất sẽ nghỉ.'),
      h('div', { class: 'pal-row' }, P.judgePool(ctx.store.state).map((id) => {
        const f = friendOf(id);
        const on = chosen.includes(id);
        return h('button', { type: 'button', class: `tile ${on ? 'on' : ''}`, 'aria-pressed': String(on), onclick: () => {
          ctx.store.update((s) => { P.pickJudge(s, id); });
          sfx('tap'); speak(`Hello, ${f.en}`); dressing();
        } }, judgeFace(id, 'pal-pic'), h('small', {}, f.name));
      }))];
  }
  // Điều giám khảo thích hôm nay; chỉ bé gái mới có (mèo mặc đồ cửa hàng).
  let wishes = null;
  function wishList() {
    if (who !== 'girl') return '';
    wishes ||= makeWishes(WARDROBE, total());
    const chosen = P.judgesOf(ctx.store.state);
    return h('div', { class: 'wishes' },
      h('p', { class: 'muted' }, 'Giám khảo thích gì? Bấm để nghe, rồi chọn cho đúng nhé!'),
      wishes.map((w, k) => h('button', { type: 'button', class: 'wish', onclick: () => { speak(w.en); } },
        judgeFace(chosen[k]), h('b', {}, `🔊 ${w.en}`))),
      h('button', { type: 'button', class: 'pill', onclick: () => toast(wishes.map((w) => w.vi).join(' · ')) }, '❓ Gợi ý tiếng Việt'));
  }
  function dressing() {
    const groups = who === 'girl' ? Object.entries(WARDROBE).map(([id, g]) => [id, g.label, g.name]) : CAT_GROUPS;
    if (!groups.some(([id]) => id === group)) group = groups[0][0];
    const stage = h('div', { class: 'runway closet', style: `background:${theme.bg}` }, onStage().nodes,who === 'girl' ? h('small', { class: 'turn-hint' }, '👆 Kéo ngang để xoay') : '');
    let tiles;
    if (who === 'cat') {
      tiles = ownedItems().filter((x) => x.slot === group).map((x) => h('button', { type: 'button', class: `tile ${catWear[group] === x.id ? 'on' : ''}`, onclick: () => {
        if (catWear[group] === x.id) delete catWear[group]; else catWear[group] = x.id;
        sfx('tap'); dressing();
      } }, html('span', 'tile-emo', itemIconHtml(x)), h('small', {}, x.name)));
    } else {
      const g = WARDROBE[group];
      tiles = g.items.map(([name, , draw, need = 0], i) => {
        if (name === 'gone') return null;
        const locked = need > total();
        const art = group === 'color'
          ? h('span', { class: 'tile-color', style: `background:${draw}` })
          : html('span', 'tile-art', locked ? '' : `<svg viewBox="${g.view}">${draw(WARDROBE.color.items[look.color][2])}</svg>`);
        if (locked) art.textContent = '🔒';
        const byForm = (group === 'dress' && look.gown) || (group === 'color' && look.tint);
        return h('button', { type: 'button', class: `tile ${(look[group] || 0) === i && !byForm ? 'on' : ''} ${locked ? 'locked' : ''}`, onclick: () => {
          if (locked) return toast(`Cần ${need} ⭐ mới mở được. Đi diễn thêm để gom sao nhé!`);
          look[group] = i; speak(name); sfx('tap');
          // Mũ và vương miện không đội chồng lên nhau.
          if (group === 'hat' && i && WARDROBE.extra.items[look.extra][0] === 'crown') look.extra = 0;
          if (group === 'extra' && name === 'crown') look.hat = 0;
          if (group === 'dress') look.gown = false;
          if (group === 'color') look.tint = false;
          dressing();
        } }, art, h('small', {}, locked ? `${need} ⭐` : name));
      }).filter(Boolean);
      // Ô đầu tiên: quay lại váy hoặc màu tóc của hình đã lớn.
      const own = group === 'dress' ? 'gown' : group === 'color' ? 'tint' : '';
      if (look.form && own) tiles.unshift(h('button', { type: 'button', class: `tile ${look[own] ? 'on' : ''}`, onclick: () => { look[own] = true; sfx('tap'); dressing(); } }, html('span', 'tile-emo', '✨'), h('small', {}, `Cấp ${look.form}`)));
    }
    const y = window.scrollY;
    frame(who === 'girl' ? '👗 Bước 2: Chọn đồ' : `👗 Chọn đồ cho ${pet().name}`, themeButton(), wishList(), stage,
      h('div', { class: 'closet-tabs' }, groups.map(([id, icon, label]) => h('button', { type: 'button', class: `pill ${id === group ? 'on' : ''}`, onclick: () => { group = id; dressing(); } }, h('span', {}, icon), label))),
      tiles.length ? h('div', { class: 'tiles' }, tiles) : h('p', { class: 'muted' }, `🛍️ Chưa có món nào ở ngăn này. Mua ở Cửa hàng thì món đó sẽ hiện ở đây.`),
      moodRow(([id, , word]) => { look.mood = id; sfx('tap'); speak(word); dressing(); }),
      ...companion(),
      ...judgePicker(),
      main('✨ Lên sàn diễn', runway));
    window.scrollTo(0, y);
  }
  // ---- Bước 3: diễn 20 giây, nghe lệnh tạo dáng và bắt tim ----
  function runway() {
    const { star3, nodes } = onStage();
    const stage = h('div', { class: 'runway show', style: `background:${theme.bg}` }, h('i', { class: 'spot' }), h('i', { class: 'spot two' }), nodes);
    const order = h('div', { class: 'order' }, 'Get ready!');
    const score = h('strong', {}, '💖 0');
    let hearts = 0;
    let poses = 0;
    let wanted = null;
    let left = 40; // nửa giây một nhịp
    const pose = ([id, , word]) => {
      star3.classList.remove('spin', 'jump', 'wave', 'kiss');
      void star3.offsetWidth;
      if (id === 'spin' && who === 'girl' && getView()) getView().spin();
      else star3.classList.add(id);
      react(id, word);
    };
    const emote = ([id, , word]) => { look.mood = id; redress(); react(id, word); };
    const react = (id, word) => {
      if (wanted === id) {
        wanted = null; poses += 1; hearts += 2; sfx('good'); order.textContent = '👏 Great!'; confetti(20);
        score.textContent = `💖 ${hearts}`;
      } else { sfx('tap'); speak(word); }
    };
    frame('✨ Bước 3: Sàn diễn', h('div', { class: 'row' }, order, score),
      h('div', { class: 'judge-bench', 'aria-label': 'Ban giám khảo' }, P.judgesOf(ctx.store.state).map((id) => judgeFace(id))),
      stage,
      h('p', { class: 'muted' }, 'Nghe giám khảo gọi rồi bấm đúng dáng. Chạm vào tim bay lên để được cổ vũ!'),
      h('div', { class: 'poses' }, POSES.map((p) => h('button', { type: 'button', onclick: () => pose(p) }, h('span', {}, p[1]), p[2].replace('!', '')))),
      h('div', { class: 'pills moods' }, MOODS.map((m) => h('button', { type: 'button', class: 'pill', 'aria-label': m[2], onclick: () => emote(m) }, `${m[1]} ${m[2]}`))));
    const mine = alive;
    const tick = () => {
      if (mine !== alive) return;
      left -= 1;
      if (left <= 0) return results(poses, hearts);
      if (left % 8 === 6) {
        // Giám khảo gọi dáng, thỉnh thoảng gọi cả cảm xúc ("Be sad!").
        const calls = [...POSES, ...MOODS.map(([id, icon, word]) => [id, icon, id === 'wink' ? 'Wink!' : `Be ${word}!`])];
        const p = calls[Math.floor(Math.random() * calls.length)];
        wanted = p[0];
        order.textContent = `📣 ${p[2]}`;
        speak(p[2]);
      }
      const bit = h('button', { type: 'button', class: 'fan', style: `left:${5 + Math.random() * 80}%`, 'aria-label': 'tim' }, ['💖', '💗', '📸', '🌟'][Math.floor(Math.random() * 4)]);
      bit.addEventListener('pointerdown', () => { hearts += 1; score.textContent = `💖 ${hearts}`; sfx('tap'); bit.remove(); });
      stage.append(bit);
      setTimeout(() => bit.remove(), 2600);
      setTimeout(tick, 500);
    };
    setTimeout(tick, 500);
  }

  // ---- Bước 4: giám khảo chấm, lên bìa tạp chí ----
  function cover(data, small) {
    const t = THEMES.find((x) => x.id === data.theme) || THEMES[0];
    return h('div', { class: `magazine ${small ? 'small' : ''}`, style: `background:${t.bg}` },
      h('b', {}, 'MIA STAR'),
      data.who === 'cat'
        ? html('div', 'mag-cat', `${catSvg('happy', data.wear, data.face ? data.look : null, undefined, data.kind || 'mimi')}${data.face && data.look.pet ? `<div class="mag-pal">${friendHtml(palOf(data.look))}</div>` : ''}`)
        : html('div', 'mag-girl', photo(upgrade(data.look))),
      h('small', {}, `${t.en} ${'⭐'.repeat(data.stars)}`));
  }

  function results(poses, hearts) {
    const match = who === 'girl' ? themeMatch(look, theme.id) : Object.keys(catWear).length;
    const met = who === 'girl' && wishes ? wishes.map((w) => wishMet(look, w)) : null;
    const { scores, stars } = P.judge({ match, poses, hearts, met });
    const data = { who, kind: P.catKind(ctx.store.state), theme: theme.id, stars, look: structuredClone(look), wear: Object.values(catWear), face: who === 'cat' };
    const before = total();
    let fish = 0;
    ctx.store.update((s) => { fish = P.finishStyle(s); P.recordShow(s, data); });
    const fresh = Object.values(WARDROBE).flatMap((g) => g.items).filter((i) => i[3] > before && i[3] <= total());
    const chosen = P.judgesOf(ctx.store.state);
    const judges = ['Đẹp hợp chủ đề', 'Tạo dáng', 'Khán giả'].map((label, k) => {
      const board = h('b', { class: 'score-card' }, '?');
      const mine = alive;
      setTimeout(() => { if (alive !== mine + 1) return; board.textContent = scores[k]; board.classList.add('open'); sfx('good'); speak(String(scores[k])); }, 900 + k * 1100);
      return h('div', { class: 'judge' }, board, judgeFace(chosen[k], ''), h('small', {}, label),
        met ? h('small', { class: `wish-result ${met[k] ? 'ok' : ''}` }, `${met[k] ? '✅' : '❌'} ${wishes[k].name}${wishes[k].group === 'color' ? ' hair' : ''}`) : '');
    });
    const reveal = h('div', { hidden: true });
    frame('🏆 Giám khảo chấm điểm', h('div', { class: 'judges' }, judges), reveal);
    const mine = alive;
    setTimeout(() => {
      if (mine !== alive) return;
      const words = stars >= 5 ? 'Amazing! You are a super star!' : stars === 4 ? 'So beautiful!' : 'Very cute!';
      reveal.hidden = false;
      reveal.append(cover(data),
        h('p', { class: 'serve-say' }, `${'⭐'.repeat(stars)} ${words}${fish ? ` +${fish} 🐟` : ''}`),
        fresh.length ? h('p', { class: 'unlock' }, `🎁 Mở món mới: ${fresh.map((i) => i[0]).join(', ')}!`) : '',
        h('button', { class: 'btn soft wide', type: 'button', onclick: () => praise('mom') }, '👩 Mẹ chấm điểm'),
        main('🔁 Diễn chủ đề mới', () => {
          theme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
          looks = { girl: newLook(), cat: newLook() }; look = looks.girl; catWear = homeWear(); group = 'dress'; wishes = null;
          home();
        }));
      sfx('win'); confetti(stars >= 5 ? 160 : 90); speak(words);
    }, 4400);
  }

  // ---- Mẹ chơi cùng: mẹ chấm Mia, rồi đổi vai mẹ diễn Mia chấm ----
  const PRAISES = [['Beautiful!', 'Đẹp quá!'], ['Great job!', 'Giỏi lắm!'], ['I love your dress!', 'Thích cái váy quá!'], ['You are a star!', 'Đúng là ngôi sao!'], ['Try again!', 'Thử lại nhé!']];
  function praise(judgeIs) {
    const mom = judgeIs === 'mom';
    let score = 0;
    let words = '';
    const board = h('b', { class: 'score-card big' }, '?');
    const said = h('p', { class: 'serve-say' }, '');
    const next = h('div', { hidden: true });
    const update = () => {
      board.textContent = score || '?';
      said.textContent = words;
      if (!score || !words) return;
      board.classList.add('open');
      next.hidden = false;
    };
    const scoreRow = h('div', { class: 'pills' }, [5, 6, 7, 8, 9, 10].map((n) => h('button', { type: 'button', class: 'pill', onclick: () => { score = n; sfx('good'); speak(String(n)); update(); } }, String(n))));
    const wordRow = h('div', { class: 'pills' }, PRAISES.map(([en, vi]) => h('button', { type: 'button', class: 'pill', onclick: () => { words = en; speak(en); update(); } }, `${en} · ${vi}`)));
    if (mom) next.append(h('p', {}, 'Mia trả lời: "Thank you, Mum!"'), main('🔄 Đổi vai: Mẹ diễn, Mia chấm', momPerforms));
    else next.append(h('p', {}, 'Mẹ trả lời: "Thank you, Mia!"'), main('✔ Xong, chơi tiếp', home));
    frame(mom ? '👩 Mẹ là giám khảo' : '👧 Mia là giám khảo',
      h('p', { class: 'muted' }, mom ? 'Mẹ chọn điểm và một lời khen, đọc to cho Mia nghe.' : 'Mia chọn điểm, rồi đọc to lời nhận xét cho mẹ nghe.'),
      board, said, scoreRow, wordRow, next);
  }

  // ---- Đổi vai: Mia đọc lệnh, mẹ đứng lên diễn thật ----
  const COMMANDS = [...POSES.map(([id, icon, word]) => ({ id, icon, en: word })),
    { id: 'happy', icon: '😊', en: 'Be happy!' }, { id: 'sad', icon: '😢', en: 'Be sad!' }];
  function momPerforms() {
    const done = new Set();
    const order = h('div', { class: 'order' }, 'Your turn, teacher!');
    const finish = h('div', { hidden: true }, main('🏅 Mia chấm điểm cho mẹ', () => praise('mia')));
    const cards = COMMANDS.map((c) => h('button', { type: 'button', class: 'tile', onclick: (e) => {
      speak(c.en); sfx('good');
      done.add(c.id); e.currentTarget.classList.add('on');
      order.textContent = `👏 ${c.en}`;
      document.dispatchEvent(new Event('mia-read'));
      if (done.size >= 3) finish.hidden = false;
    } }, h('span', { class: 'tile-emo' }, c.icon), h('small', {}, c.en)));
    frame('🎤 Mia ra lệnh cho mẹ', order,
      h('p', { class: 'mom-stage' }, '💃 Mẹ đứng lên, nghe Mia ra lệnh rồi làm theo!'),
      h('p', { class: 'muted' }, 'Bấm vào thẻ để nghe, rồi đọc to lại. Đủ 3 lệnh là xong.'),
      h('div', { class: 'tiles' }, cards), finish);
  }

  home();
}
