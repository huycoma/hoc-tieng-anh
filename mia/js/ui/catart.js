// Mèo con vẽ bằng SVG theo hình bé Mia vẽ: thân tròn như chiếc bánh, tai nhọn nhỏ,
// tóc vàng có mái, má hồng, mũi chấm, hai chân nhỏ. Thêm mắt long lanh, râu, đuôi và đổ bóng cho giống 3D.
let uid = 0;
const INK = '#4a3126';
let current = 0;
/** Chọn hình mèo dùng cho mọi màn (0, 5, 6, 7). */
export const setCatForm = (form) => { current = form; };

const BASE = { fur: ['#ffffff', '#fbf3e6', '#dcc7a8'], hair: ['#fff0a0', '#ffd23f', '#eaa800'], strand: '#c88a00', back: () => '', front: () => '' };

const flap = (x, y, deg) => `<animateTransform attributeName="transform" type="rotate" values="0 ${x} ${y};${deg} ${x} ${y};0 ${x} ${y}" dur="1.6s" repeatCount="indefinite"/>`;
const sparkle = (x, y, r, c, delay = 0) => `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z" fill="${c}"><animate attributeName="opacity" values="1;.25;1" dur="1.8s" begin="${delay}s" repeatCount="indefinite"/></path>`;
const heart = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 8 C-14 -2 -8 -13 0 -6 C8 -13 14 -2 0 8Z" fill="${c}"/>`;
const tufts = (c) => `<g fill="${c}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"><path d="M45 20 L36 2 L47 9 L51 -4 L55 16Z"/><path d="M155 20 L164 2 L153 9 L149 -4 L145 16Z"/></g>`;

// Cánh lông vũ: từng chiếc lông [góc độ, dài, rộng] mọc từ vai, lớp ngắn phủ lên lớp dài.
const plumes = (layers) => layers.map(([fill, line, list]) => list.map(([deg, len, w]) => `<path transform="translate(54 102) rotate(${deg})" d="M0 ${-w / 2} C${len * 0.4} ${-w} ${len * 0.8} ${-w * 0.8} ${len} 0 C${len * 0.8} ${w * 0.7} ${len * 0.4} ${w * 0.8} 0 ${w / 2}Z" fill="${fill}" stroke="${line}" stroke-width="2" stroke-linejoin="round"/><path transform="translate(54 102) rotate(${deg})" d="M8 0 Q${len * 0.5} -2 ${len * 0.82} 0" fill="none" stroke="${line}" stroke-width="1.2" opacity=".55"/>`).join('')).join('');

const butterfly = (side) => {
  const m = side < 0 ? '' : 'translate(200 0) scale(-1 1)';
  return `<g transform="${m}"><g>${flap(46, 92, -9)}
    <path d="M54 92 C20 86 -14 62 -16 30 C-18 4 -2 -8 14 2 C36 14 54 48 62 80Z" fill="#845ef7" stroke="#5f3dc4" stroke-width="3" stroke-linejoin="round"/>
    <path d="M50 86 C24 78 -4 58 -6 34 C-8 14 4 8 16 16 C32 28 46 54 54 78Z" fill="#b197fc"/><path d="M46 80 C30 70 12 52 10 36 C10 28 18 26 24 34 C34 46 42 62 48 76Z" fill="#e5dbff"/>
    <path d="M52 96 C22 90 -10 104 -8 128 C-6 148 16 150 30 138 C44 126 52 112 58 102Z" fill="#f783ac" stroke="#c2255c" stroke-width="3" stroke-linejoin="round"/><path d="M48 101 C26 100 6 112 6 126 C8 138 20 136 30 128 C40 118 44 110 50 104Z" fill="#ffc9de"/>
    <path d="M54 86 Q30 60 6 20 M52 82 Q26 70 0 46 M52 100 Q30 112 6 132" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>
    ${[[-6, 20, 4.5], [-8, 36, 3], [2, 7, 3], [0, 133, 4], [12, 143, 2.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('')}</g></g>`;
};
const angel = (side) => {
  const m = side < 0 ? '' : 'translate(200 0) scale(-1 1)';
  return `<g transform="${m}"><g>${flap(48, 100, -11)}
    ${plumes([['#ffe8a3', '#e8a317', [[232, 92, 12], [217, 88, 12], [201, 82, 12], [186, 74, 11], [170, 64, 11], [154, 52, 10]]], ['#fff6d5', '#f0b429', [[228, 64, 10], [209, 62, 10], [190, 56, 10], [171, 46, 9]]], ['#ffffff', '#ffd8a8', [[222, 40, 9], [198, 38, 9], [176, 32, 8]]]])}</g></g>`;
};
const fluffTail = (d, a, b) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${a}" stroke-width="19" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${b}" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 17"/>`;

const fin = (side) => `<g transform="${side < 0 ? '' : 'translate(200 0) scale(-1 1)'}"><g>${flap(40, 110, -10)}
  <path d="M52 96 C36 64 8 46 -14 46 C-2 58 -4 68 -16 76 C0 82 -2 94 -16 104 C0 108 0 120 -10 132 C8 130 12 140 8 150 C30 146 46 130 50 116Z" fill="#63e6be" stroke="#0ca678" stroke-width="3" stroke-linejoin="round"/>
  <path d="M48 98 C34 76 16 64 2 60 C8 70 6 76 2 82 C12 88 10 98 2 106 C12 112 12 120 8 126 C20 128 22 132 22 136 C34 130 44 122 46 114Z" fill="#c3fae8"/>
  <path d="M50 100 Q22 66 -10 50 M48 104 Q22 86 -12 78 M48 108 Q22 104 -12 104 M48 112 Q26 122 -4 130 M50 114 Q34 132 12 146" fill="none" stroke="#0ca678" stroke-width="2" stroke-linecap="round" opacity=".7"/></g></g>`;
const bubble = (x, y, r, delay = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e3fafc" fill-opacity=".55" stroke="#22b8cf" stroke-width="2"><animate attributeName="cy" values="${y};${y - 12};${y}" dur="2.6s" begin="${delay}s" repeatCount="indefinite"/></circle>`;
const flame = (side) => `<g transform="${side < 0 ? '' : 'translate(200 0) scale(-1 1)'}"><g>${flap(52, 104, -12)}
  ${plumes([['#f03e3e', '#a61e1e', [[236, 112, 12], [224, 110, 12], [210, 100, 12], [195, 88, 11], [179, 76, 11], [163, 62, 10]]], ['#ff922b', '#e8590c', [[231, 82, 10], [214, 76, 10], [196, 66, 10], [177, 56, 9]]], ['#ffd43b', '#f08c00', [[225, 50, 9], [202, 46, 9], [180, 40, 8]]]])}</g></g>`;

/** Sáu hình lớn lên: màu lông, màu tóc, phần phía sau (cánh, đuôi) và trang sức phía trước. Mặt giữ nguyên chỗ để đồ đeo vẫn khớp. */
const FORM = {
  5: {
    fur: ['#ffffff', '#ffe6f0', '#ffb3cf'], hair: ['#ffd0e4', '#ff86bb', '#e8519a'], strand: '#c2306f',
    back: () => fluffTail('M168 160 C214 158 216 96 182 76', '#ff86bb', '#fff'),
    front: () => `${tufts('#ff86bb')}${heart(100, 169, 1.25, '#ff4f93')}${sparkle(8, 40, 10, '#ff86bb')}${sparkle(196, 56, 8, '#ff86bb', 0.7)}`,
  },
  6: {
    fur: ['#ffffff', '#efe8ff', '#c3adfa'], hair: ['#dccbff', '#9d7bff', '#6a48d7'], strand: '#4c2fb3',
    back: () => `${butterfly(-1)}${butterfly(1)}${fluffTail('M168 162 C208 168 214 128 190 118', '#9d7bff', '#ff9ecb')}`,
    front: () => `${tufts('#9d7bff')}<path d="M100 160 l5 9 10 2 -7 7 2 10 -10 -5 -10 5 2 -10 -7 -7 10 -2z" fill="#ffd43b" stroke="#e0a800" stroke-width="2" stroke-linejoin="round"/>${sparkle(100, -10, 11, '#9d7bff')}${sparkle(196, 150, 8, '#ff86bb', 0.6)}${sparkle(4, 160, 7, '#ffd43b', 1.1)}`,
  },
  7: {
    fur: ['#ffffff', '#fff6dc', '#f5d58a'], hair: 'rainbow', strand: '#ffffff',
    back: () => `${angel(-1)}${angel(1)}${fluffTail('M166 164 C212 176 220 138 196 126', '#69db7c', '#fff')}${fluffTail('M170 154 C216 140 214 108 190 100', '#4dabf7', '#fff')}${fluffTail('M164 144 C200 110 196 80 176 70', '#ff86bb', '#fff')}`,
    front: (headwear) => `${headwear ? '' : '<ellipse cx="100" cy="6" rx="42" ry="11" fill="none" stroke="#ffd43b" stroke-width="7"/><ellipse cx="100" cy="4" rx="42" ry="11" fill="none" stroke="#fff3bf" stroke-width="2"/>'}
      <path d="M100 68 L109 80 L100 94 L91 80Z" fill="#74c0fc" stroke="#f0b429" stroke-width="3" stroke-linejoin="round"/><circle cx="97" cy="77" r="2.4" fill="#fff"/>
      <path d="M52 160 Q100 182 148 160" fill="none" stroke="#ffd43b" stroke-width="6" stroke-linecap="round"/>${[66, 83, 100, 117, 134].map((x, i) => `<circle cx="${x}" cy="${i === 2 ? 173 : i % 2 ? 171 : 167}" r="${i === 2 ? 7 : 4.5}" fill="${i === 2 ? '#ff4f93' : '#fff'}" stroke="#e0a800" stroke-width="1.5"/>`).join('')}
      ${sparkle(4, 130, 10, '#ffd43b')}${sparkle(198, 30, 11, '#ffd43b', 0.5)}${sparkle(28, -8, 8, '#ff86bb', 0.9)}${sparkle(176, 162, 8, '#4dabf7', 1.3)}`,
  },
  // Tiên cá: vây hai bên, đuôi cá, bong bóng và vỏ sò.
  8: {
    fur: ['#ffffff', '#e0fbff', '#9fe3ec'], hair: ['#b6fff0', '#38d9c4', '#1098ad'], strand: '#0b7285',
    back: () => `${fin(-1)}${fin(1)}<path d="M160 164 C206 172 216 132 196 108 C184 130 170 128 166 112 C192 112 190 70 212 66 C214 90 208 100 196 108" fill="#38d9c4" stroke="#0b7285" stroke-width="3.5" stroke-linejoin="round"/>`,
    front: () => `${tufts('#38d9c4')}<g fill="#ffc2d9" stroke="#d6336c" stroke-width="2" stroke-linejoin="round"><path d="M100 178 C84 176 82 164 86 160 L93 165 L96 156 L100 164 L104 156 L107 165 L114 160 C118 164 116 176 100 178Z"/></g>${bubble(2, 46, 9)}${bubble(14, 22, 5, 0.6)}${bubble(196, 34, 7, 1.1)}${bubble(188, 8, 4, 0.3)}${bubble(4, 156, 6, 0.9)}`,
  },
  // Phù thủy ngân hà: tóc đêm sao, trăng khuyết, vòng hành tinh.
  9: {
    fur: ['#ffffff', '#e5e9ff', '#a5b4fc'], hair: ['#5c4bd6', '#3b2a8c', '#1b1452'], strand: '#8c7bff',
    back: () => `<circle cx="100" cy="92" r="88" fill="#4c3bb0" opacity=".22"/><ellipse cx="100" cy="112" rx="114" ry="34" fill="none" stroke="#ffd43b" stroke-width="5" opacity=".85" transform="rotate(-14 100 112)"/>${fluffTail('M168 160 C214 156 214 104 184 88', '#3b2a8c', '#ffd43b')}`,
    front: (headwear) => `${tufts('#5c4bd6')}${headwear ? '' : '<path d="M112 -14 C84 -22 72 14 96 26 C74 30 62 4 74 -10 C84 -22 102 -22 112 -14Z" fill="#ffe066" stroke="#f08c00" stroke-width="2.5" stroke-linejoin="round"/>'}
      ${[[52, 66, 6], [76, 54, 4], [128, 58, 5], [150, 78, 4]].map(([x, y, r], i) => sparkle(x, y, r, '#fff3bf', i * 0.4)).join('')}
      <path d="M100 161 l5 9 10 2 -7 7 2 10 -10 -5 -10 5 2 -10 -7 -7 10 -2z" fill="#74c0fc" stroke="#1c7ed6" stroke-width="2" stroke-linejoin="round"/>${sparkle(2, 36, 12, '#ffd43b')}${sparkle(198, 54, 9, '#b197fc', 0.7)}${sparkle(8, 162, 9, '#74c0fc', 1.2)}`,
  },
  // Nữ hoàng phượng hoàng: cánh lửa, đuôi phượng, vương miện lửa. Hình cao nhất.
  10: {
    fur: ['#ffffff', '#fff1d6', '#ffc078'], hair: ['#ffe066', '#ff922b', '#e03131'], strand: '#c92a2a',
    back: () => `<circle cx="100" cy="96" r="86" fill="#ffd43b" opacity=".25"><animate attributeName="r" values="80;90;80" dur="2.4s" repeatCount="indefinite"/></circle>${flame(-1)}${flame(1)}${fluffTail('M166 166 C214 180 224 134 198 116', '#e03131', '#ffd43b')}${fluffTail('M170 154 C220 136 210 100 190 92', '#ff922b', '#ffe066')}${fluffTail('M164 144 C202 108 194 76 174 66', '#ffd43b', '#fff')}`,
    front: (headwear) => `${headwear ? '' : '<path d="M70 30 L66 -4 L84 12 L100 -22 L116 12 L134 -4 L130 30 Q100 20 70 30Z" fill="#ffd43b" stroke="#e8590c" stroke-width="3.5" stroke-linejoin="round"/><circle cx="100" cy="12" r="6" fill="#e03131"/><circle cx="83" cy="20" r="3.6" fill="#4dabf7"/><circle cx="117" cy="20" r="3.6" fill="#4dabf7"/>'}
      <path d="M100 66 C110 78 108 90 100 94 C92 90 90 78 100 66Z" fill="#ff6b6b" stroke="#ffd43b" stroke-width="3"/>
      <path d="M50 160 Q100 186 150 160" fill="none" stroke="#e03131" stroke-width="10" stroke-linecap="round"/><path d="M50 160 Q100 186 150 160" fill="none" stroke="#ffd43b" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/><circle cx="100" cy="175" r="9" fill="#ffd43b" stroke="#e8590c" stroke-width="2.5"/>
      ${sparkle(0, 20, 12, '#ffd43b')}${sparkle(202, 44, 10, '#ff922b', 0.4)}${sparkle(10, 150, 10, '#ff6b6b', 0.8)}${sparkle(190, 166, 9, '#ffd43b', 1.2)}`,
  },
};
const HEADWEAR = ['bow', 'cap', 'hat', 'crown', 'unicorn'];
const RAINBOW = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'];

const EYES = {
  // nhắm mắt cười, hình bé vẽ
  happy: () => `<path d="M56 122 Q71 98 88 120" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M112 120 Q129 98 144 122" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`,
  // mắt tròn to long lanh
  ok: () => `<ellipse cx="72" cy="118" rx="12.5" ry="14.5" fill="${INK}"/><ellipse cx="128" cy="118" rx="12.5" ry="14.5" fill="${INK}"/>
    <ellipse cx="72" cy="120" rx="9" ry="10" fill="#7a4a35" opacity=".55"/><ellipse cx="128" cy="120" rx="9" ry="10" fill="#7a4a35" opacity=".55"/>
    <circle cx="77" cy="112" r="5.2" fill="#fff"/><circle cx="133" cy="112" r="5.2" fill="#fff"/>
    <circle cx="67" cy="124" r="2.6" fill="#fff" opacity=".9"/><circle cx="123" cy="124" r="2.6" fill="#fff" opacity=".9"/>
    <path d="M58 106 Q52 102 49 105 M142 106 Q148 102 151 105" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`,
  // mắt rưng rưng
  hungry: () => `<ellipse cx="72" cy="120" rx="12.5" ry="14" fill="${INK}"/><ellipse cx="128" cy="120" rx="12.5" ry="14" fill="${INK}"/>
    <circle cx="77" cy="114" r="6" fill="#fff"/><circle cx="133" cy="114" r="6" fill="#fff"/>
    <circle cx="67" cy="126" r="3" fill="#cfeaff"/><circle cx="123" cy="126" r="3" fill="#cfeaff"/>
    <path d="M56 102 L86 108 M144 102 L114 108" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`,
};

const MOUTH = {
  happy: () => `<path d="M89 136 Q100 156 111 136 Z" fill="#ff7f9f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M95 145 Q100 150 105 145" fill="none" stroke="#e0426e" stroke-width="2.4" stroke-linecap="round"/>`,
  ok: () => `<path d="M90 137 Q95 144 100 137 Q105 144 110 137" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  hungry: () => `<path d="M91 145 Q100 134 109 145" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`,
};

const starPath = (x, y, r) => `M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y - r * 0.2} L${x + r * 0.45} ${y + r * 0.25} L${x + r * 0.62} ${y + r} L${x} ${y + r * 0.55} L${x - r * 0.62} ${y + r} L${x - r * 0.45} ${y + r * 0.25} L${x - r} ${y - r * 0.2} L${x - r * 0.3} ${y - r * 0.3} Z`;
const petal = (cx, cy, r, c) => [0, 72, 144, 216, 288].map((a) => `<circle cx="${cx + Math.cos((a * Math.PI) / 180) * r}" cy="${cy + Math.sin((a * Math.PI) / 180) * r}" r="${r * 0.9}" fill="${c}"/>`).join('');

/** Đồ đeo vẽ thẳng vào hình mèo, đúng chỗ tai, đầu, mặt, cổ nên đi cùng mèo. */
const WEAR = {
  star: () => `<path d="${starPath(150, 56, 14)}" fill="#ffd54f" stroke="#e0a800" stroke-width="2.5" stroke-linejoin="round"/>`,
  flower: () => `${petal(150, 56, 8, '#ff8fc3')}<circle cx="150" cy="56" r="6" fill="#ffe27a" stroke="#e0a800" stroke-width="1.5"/>`,
  bow: () => `<path d="M112 40 L84 24 L84 56 Z M112 40 L140 24 L140 56 Z" fill="#ff4f93" stroke="#c2185b" stroke-width="2.5" stroke-linejoin="round"/><circle cx="112" cy="40" r="9" fill="#ff86b8" stroke="#c2185b" stroke-width="2.5"/>`,
  bell: () => `<path d="M44 158 Q100 180 156 158" fill="none" stroke="#e53935" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="176" r="10" fill="#ffd54f" stroke="#e0a800" stroke-width="2.5"/><path d="M94 178 H106" stroke="#a87800" stroke-width="2.5" stroke-linecap="round"/>`,
  scarf: () => `<path d="M40 156 Q100 184 160 156" fill="none" stroke="#ef5350" stroke-width="17" stroke-linecap="round"/><path d="M40 156 Q100 184 160 156" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="7 9" stroke-linecap="round"/><path d="M128 172 L142 196 L120 194 Z" fill="#ef5350" stroke="#c62828" stroke-width="2" stroke-linejoin="round"/>`,
  cap: () => `<path d="M48 62 Q52 14 100 14 Q148 14 152 62 Z" fill="#ff8fc3" stroke="#d6336c" stroke-width="3.5" stroke-linejoin="round"/><path d="M130 58 Q176 58 184 74 Q150 76 120 68 Z" fill="#ff6fa8" stroke="#d6336c" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="14" r="5" fill="#d6336c"/>`,
  hat: () => `<ellipse cx="100" cy="46" rx="62" ry="11" fill="#3a2a5a" stroke="#241838" stroke-width="3"/><path d="M68 46 L100 -18 L132 46 Z" fill="#5b3fa8" stroke="#241838" stroke-width="3" stroke-linejoin="round"/><path d="M72 38 Q100 48 128 38" fill="none" stroke="#ffd54f" stroke-width="6"/><path d="${starPath(100, 14, 8)}" fill="#ffd54f"/>`,
  phones: () => `<path d="M24 112 Q100 -26 176 112" fill="none" stroke="#3b3b4f" stroke-width="9" stroke-linecap="round"/><rect x="8" y="94" width="26" height="46" rx="12" fill="#ff6fa8" stroke="#c2185b" stroke-width="3"/><rect x="166" y="94" width="26" height="46" rx="12" fill="#ff6fa8" stroke="#c2185b" stroke-width="3"/>`,
  wings: () => `<g transform="translate(142 44) rotate(14)"><ellipse cx="-12" cy="-6" rx="14" ry="10" fill="#ffa94d" stroke="#e8590c" stroke-width="2" transform="rotate(-25 -12 -6)"/><ellipse cx="12" cy="-6" rx="14" ry="10" fill="#b197fc" stroke="#7048e8" stroke-width="2" transform="rotate(25 12 -6)"/><ellipse cx="-8" cy="8" rx="9" ry="7" fill="#ffd8a8" stroke="#e8590c" stroke-width="2"/><ellipse cx="8" cy="8" rx="9" ry="7" fill="#d0bfff" stroke="#7048e8" stroke-width="2"/><path d="M0 -12 V14" stroke="#3b2a1a" stroke-width="3" stroke-linecap="round"/></g>`,
  rainbow: () => `<g fill="none" stroke-linecap="round" stroke-width="5"><path d="M20 64 A30 30 0 0 1 80 64" stroke="#ff6b6b"/><path d="M27 64 A23 23 0 0 1 73 64" stroke="#ffd43b"/><path d="M34 64 A16 16 0 0 1 66 64" stroke="#4dabf7"/></g>`,
  crown: () => `<path d="M62 50 L66 12 L84 32 L100 4 L116 32 L134 12 L138 50 Z" fill="#ffd54f" stroke="#e0a800" stroke-width="3.5" stroke-linejoin="round"/><rect x="62" y="44" width="76" height="9" rx="3" fill="#ffc107" stroke="#e0a800" stroke-width="2.5"/><circle cx="100" cy="30" r="4.5" fill="#ff4f93"/><circle cx="82" cy="40" r="3.4" fill="#4dabf7"/><circle cx="118" cy="40" r="3.4" fill="#69db7c"/>`,
  unicorn: () => `<path d="M88 44 L100 -18 L112 44 Z" fill="#fff3bf" stroke="#e0a800" stroke-width="3" stroke-linejoin="round"/><path d="M91 30 L109 26 M94 14 L106 11" stroke="#ff8fc3" stroke-width="3.5"/>${petal(70, 46, 6, '#ff8fc3')}${petal(130, 46, 6, '#b197fc')}`,
};

/** Hình nhỏ của món đồ trong cửa hàng và tủ đồ: mũ lưỡi trai tự vẽ màu hồng (emoji 🧢 có màu xanh). */
const ICON_VIEW = { cap: '42 4 148 80' };
export const itemIconHtml = (item) => (ICON_VIEW[item.id]
  ? `<svg class="ico-cap" viewBox="${ICON_VIEW[item.id]}" aria-hidden="true">${WEAR[item.id]()}</svg>`
  : item.icon);

// Cảm xúc khi đi diễn. 'happy' giữ mắt cười như bé vẽ.
const tear = (x) => `<path d="M${x} 134 q9 13 0 19 q-9 -6 0 -19z" fill="#74c0fc" stroke="#339af0" stroke-width="1.5"/>`;
const oneEye = (cx) => `<ellipse cx="${cx}" cy="118" rx="12.5" ry="14.5" fill="${INK}"/><circle cx="${cx + 5}" cy="112" r="5.2" fill="#fff"/><circle cx="${cx - 5}" cy="124" r="2.6" fill="#fff"/>`;
const MOODS = {
  laugh: [EYES.happy, () => `<path d="M84 133 Q100 170 116 133 Z" fill="#ff7f9f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`],
  sad: [() => `${EYES.ok()}<path d="M56 102 L86 96 M144 102 L114 96" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`, MOUTH.hungry],
  cry: [() => `${EYES.hungry()}${tear(60)}${tear(140)}`, MOUTH.hungry],
  surprised: [EYES.ok, () => `<ellipse cx="100" cy="143" rx="8" ry="10" fill="#c2425f" stroke="${INK}" stroke-width="3"/>`],
  wink: [() => `${oneEye(72)}<path d="M112 120 Q129 98 144 122" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`, MOUTH.happy],
};
const PLAIN_LIPS = '#e0567a';

/**
 * tone: happy | ok | hungry. wear: danh sách mã đồ đang đeo. Trả về chuỗi SVG.
 * look (khi đi diễn): cảm xúc, son môi, má hồng, phấn mắt, hình dán.
 */
export function catSvg(tone = 'ok', wear = [], look = null, form = current) {
  const n = ++uid;
  const F = FORM[form] || BASE;
  const stops = (list) => list.map((c, i) => `<stop offset="${i / (list.length - 1)}" stop-color="${c}"/>`).join('');
  const hairFill = F.hair === 'rainbow'
    ? `<linearGradient id="h${n}" x1="0" y1="0" x2="1" y2="0">${stops(RAINBOW)}</linearGradient>`
    : `<linearGradient id="h${n}" x1="0" y1="0" x2="0" y2="1">${stops(F.hair)}</linearGradient>`;
  const [eyes, mouth] = (look && MOODS[look.mood]) || [EYES[tone] || EYES.ok, MOUTH[tone] || MOUTH.ok];
  const lips = look && look.lips !== PLAIN_LIPS ? look.lips : '';
  const lipArt = lips ? `<path d="M84 138 Q92 129 100 135 Q108 129 116 138 Q100 162 84 138Z" fill="${lips}" opacity=".85"/>` : '';
  const shadow = look?.shadow ? [72, 128].map((x) => `<ellipse cx="${x}" cy="106" rx="19" ry="11" fill="${look.shadow}" opacity="${look.shadowOn}"/>`).join('') : '';
  const blush = look?.blush ? [42, 158].map((x) => `<ellipse cx="${x}" cy="138" rx="21" ry="16" fill="${look.blush}" opacity="${look.blushOn}"/>`).join('') : '';
  const stickers = (look?.stickers || []).map((s) => `<text x="${s.x}" y="${s.y}" font-size="24" text-anchor="middle" dominant-baseline="central">${s.icon}</text>`).join('');
  return `<svg viewBox="-10 -24 220 220" overflow="visible" style="overflow:visible" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
  <defs>
    <radialGradient id="b${n}" cx="34%" cy="26%" r="90%">${stops(F.fur)}</radialGradient>
    ${hairFill}
    <radialGradient id="c${n}" cx="42%" cy="38%" r="62%"><stop offset="0" stop-color="#ffb3d1"/><stop offset=".65" stop-color="#ff7eb3"/><stop offset="1" stop-color="#ff7eb3" stop-opacity=".2"/></radialGradient>
    <radialGradient id="e${n}" cx="50%" cy="60%" r="60%"><stop offset="0" stop-color="#ffc2d4"/><stop offset="1" stop-color="#ff8fb0"/></radialGradient>
    <radialGradient id="s${n}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#2d1b3a" stop-opacity=".4"/><stop offset="1" stop-color="#2d1b3a" stop-opacity="0"/></radialGradient>
    <linearGradient id="r${n}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".85"/></linearGradient>
  </defs>
  <ellipse cx="100" cy="184" rx="84" ry="9" fill="url(#s${n})"/>
  ${F.back()}
  <!-- đuôi -->
  <path d="M170 156 C204 150 210 108 186 98" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/>
  <path d="M170 156 C204 150 210 108 186 98" fill="none" stroke="url(#h${n})" stroke-width="10" stroke-linecap="round"/>
  <!-- chân -->
  <path d="M50 168 Q50 156 62 156 L80 156 Q90 156 90 168 Q90 183 70 183 Q50 183 50 168 Z" fill="url(#b${n})" stroke="${INK}" stroke-width="3.5"/>
  <path d="M110 168 Q110 156 120 156 L138 156 Q150 156 150 168 Q150 183 130 183 Q110 183 110 168 Z" fill="url(#b${n})" stroke="${INK}" stroke-width="3.5"/>
  <path d="M64 170 L64 178 M76 170 L76 178 M124 170 L124 178 M136 170 L136 178" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".45"/>
  <!-- tai -->
  <path d="M38 80 L45 18 L88 48 Z" fill="url(#b${n})" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M162 80 L155 18 L112 48 Z" fill="url(#b${n})" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M49 58 L51 31 L73 46 Z" fill="url(#e${n})"/>
  <path d="M151 58 L149 31 L127 46 Z" fill="url(#e${n})"/>
  <!-- thân bánh -->
  <path d="M18 162 C6 88 42 36 100 36 C158 36 194 88 182 162 C152 172 48 172 18 162 Z" fill="url(#b${n})" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <ellipse cx="100" cy="158" rx="52" ry="10" fill="#fff" opacity=".7"/>
  <path d="M176 100 C184 124 184 146 178 162" fill="none" stroke="url(#r${n})" stroke-width="6" stroke-linecap="round" opacity=".8"/>
  <!-- tóc vàng có mái -->
  <path d="M24 114 C16 64 52 38 100 38 C148 38 184 64 176 114 L164 98 L152 118 L138 96 L122 114 L106 94 L90 114 L72 96 L58 118 L44 98 Z" fill="url(#h${n})" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <g fill="none" stroke="${F.strand}" stroke-width="2.3" stroke-linecap="round" opacity=".7">
    <path d="M52 50 Q40 74 44 98"/><path d="M68 44 Q60 70 64 94"/><path d="M86 40 Q82 66 86 92"/><path d="M104 40 Q108 66 106 92"/><path d="M122 42 Q130 68 122 92"/><path d="M140 46 Q152 72 148 96"/><path d="M156 54 Q168 76 160 98"/>
  </g>
  <path d="M48 62 Q62 44 90 44" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/>
  <path d="M142 56 Q152 60 158 70" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/>
  <!-- má hồng bóng -->
  <circle cx="42" cy="138" r="18" fill="url(#c${n})"/>
  <circle cx="158" cy="138" r="18" fill="url(#c${n})"/>
  <circle cx="36" cy="132" r="4" fill="#fff" opacity=".75"/><circle cx="152" cy="132" r="4" fill="#fff" opacity=".75"/>
  <g stroke="#c2417f" stroke-width="2" stroke-linecap="round" opacity=".55"><path d="M33 140 L48 136 M34 146 L49 142"/><path d="M151 136 L166 140 M150 142 L165 146"/></g>
  <!-- râu -->
  <g stroke="#9c7f69" stroke-width="2" stroke-linecap="round" opacity=".85"><path d="M24 128 L4 122 M24 136 L2 138 M25 144 L6 154"/><path d="M176 128 L196 122 M176 136 L198 138 M175 144 L194 154"/></g>
  ${blush}${shadow}
  ${eyes()}
  <ellipse cx="100" cy="127" rx="4" ry="3" fill="#ff7f9f" stroke="${INK}" stroke-width="2"/>
  ${lipArt}
  ${mouth()}
  ${stickers}
  ${F.front(wear.some((id) => HEADWEAR.includes(id)))}
  ${wear.map((id) => (WEAR[id] ? `<g class="wear-${id}">${WEAR[id]()}</g>` : '')).join('')}
  ${tone === 'hungry' ? '<path d="M178 82 Q186 96 178 104 Q170 96 178 82 Z" fill="#74c0fc" stroke="#339af0" stroke-width="1.5"/>' : ''}
  ${tone === 'happy' ? '<g fill="#ffd43b" stroke="#f59f00" stroke-width="1"><path d="M10 50 l3.5 8 8 3.5 -8 3.5 -3.5 8 -3.5 -8 -8 -3.5 8 -3.5z"/><path d="M188 36 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z"/></g>' : ''}
</svg>`;
}
