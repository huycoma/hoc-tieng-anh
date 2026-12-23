// Mèo con vẽ bằng SVG theo hình bé Mia vẽ: thân tròn như chiếc bánh, tai nhọn nhỏ,
// tóc vàng có mái, má hồng, mũi chấm, hai chân nhỏ. Thêm mắt long lanh, râu, đuôi và đổ bóng cho giống 3D.
let uid = 0;
const INK = '#4a3126';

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
  glasses: () => `<g stroke="#1b1b1b" stroke-width="4"><rect x="44" y="102" width="46" height="34" rx="14" fill="#222" fill-opacity=".88"/><rect x="110" y="102" width="46" height="34" rx="14" fill="#222" fill-opacity=".88"/><path d="M90 114 H110" fill="none"/></g><path d="M52 110 L66 108 M118 110 L132 108" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
  cap: () => `<path d="M48 62 Q52 14 100 14 Q148 14 152 62 Z" fill="#ff8fc3" stroke="#d6336c" stroke-width="3.5" stroke-linejoin="round"/><path d="M130 58 Q176 58 184 74 Q150 76 120 68 Z" fill="#ff6fa8" stroke="#d6336c" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="14" r="5" fill="#d6336c"/>`,
  hat: () => `<ellipse cx="100" cy="46" rx="62" ry="11" fill="#3a2a5a" stroke="#241838" stroke-width="3"/><path d="M68 46 L100 -18 L132 46 Z" fill="#5b3fa8" stroke="#241838" stroke-width="3" stroke-linejoin="round"/><path d="M72 38 Q100 48 128 38" fill="none" stroke="#ffd54f" stroke-width="6"/><path d="${starPath(100, 14, 8)}" fill="#ffd54f"/>`,
  phones: () => `<path d="M24 112 Q100 -26 176 112" fill="none" stroke="#3b3b4f" stroke-width="9" stroke-linecap="round"/><rect x="8" y="94" width="26" height="46" rx="12" fill="#ff6fa8" stroke="#c2185b" stroke-width="3"/><rect x="166" y="94" width="26" height="46" rx="12" fill="#ff6fa8" stroke="#c2185b" stroke-width="3"/>`,
  wings: () => `<g transform="translate(142 44) rotate(14)"><ellipse cx="-12" cy="-6" rx="14" ry="10" fill="#ffa94d" stroke="#e8590c" stroke-width="2" transform="rotate(-25 -12 -6)"/><ellipse cx="12" cy="-6" rx="14" ry="10" fill="#b197fc" stroke="#7048e8" stroke-width="2" transform="rotate(25 12 -6)"/><ellipse cx="-8" cy="8" rx="9" ry="7" fill="#ffd8a8" stroke="#e8590c" stroke-width="2"/><ellipse cx="8" cy="8" rx="9" ry="7" fill="#d0bfff" stroke="#7048e8" stroke-width="2"/><path d="M0 -12 V14" stroke="#3b2a1a" stroke-width="3" stroke-linecap="round"/></g>`,
  rainbow: () => `<g fill="none" stroke-linecap="round" stroke-width="5"><path d="M20 64 A30 30 0 0 1 80 64" stroke="#ff6b6b"/><path d="M27 64 A23 23 0 0 1 73 64" stroke="#ffd43b"/><path d="M34 64 A16 16 0 0 1 66 64" stroke="#4dabf7"/></g>`,
  crown: () => `<path d="M62 50 L66 12 L84 32 L100 4 L116 32 L134 12 L138 50 Z" fill="#ffd54f" stroke="#e0a800" stroke-width="3.5" stroke-linejoin="round"/><rect x="62" y="44" width="76" height="9" rx="3" fill="#ffc107" stroke="#e0a800" stroke-width="2.5"/><circle cx="100" cy="30" r="4.5" fill="#ff4f93"/><circle cx="82" cy="40" r="3.4" fill="#4dabf7"/><circle cx="118" cy="40" r="3.4" fill="#69db7c"/>`,
  unicorn: () => `<path d="M88 44 L100 -18 L112 44 Z" fill="#fff3bf" stroke="#e0a800" stroke-width="3" stroke-linejoin="round"/><path d="M91 30 L109 26 M94 14 L106 11" stroke="#ff8fc3" stroke-width="3.5"/>${petal(70, 46, 6, '#ff8fc3')}${petal(130, 46, 6, '#b197fc')}`,
};

/** Hình nhỏ của món đồ trong cửa hàng và tủ đồ: mũ lưỡi trai tự vẽ màu hồng (emoji 🧢 có màu xanh). */
export const itemIconHtml = (item) => (item.id === 'cap'
  ? `<svg class="ico-cap" viewBox="42 4 148 80" aria-hidden="true">${WEAR.cap()}</svg>`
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
export function catSvg(tone = 'ok', wear = [], look = null) {
  const n = ++uid;
  const [eyes, mouth] = (look && MOODS[look.mood]) || [EYES[tone] || EYES.ok, MOUTH[tone] || MOUTH.ok];
  const lips = look && look.lips !== PLAIN_LIPS ? look.lips : '';
  const lipArt = lips ? `<path d="M84 138 Q92 129 100 135 Q108 129 116 138 Q100 162 84 138Z" fill="${lips}" opacity=".85"/>` : '';
  const shadow = look?.shadow ? [72, 128].map((x) => `<ellipse cx="${x}" cy="106" rx="19" ry="11" fill="${look.shadow}" opacity="${look.shadowOn}"/>`).join('') : '';
  const blush = look?.blush ? [42, 158].map((x) => `<ellipse cx="${x}" cy="138" rx="21" ry="16" fill="${look.blush}" opacity="${look.blushOn}"/>`).join('') : '';
  const stickers = (look?.stickers || []).map((s) => `<text x="${s.x}" y="${s.y}" font-size="24" text-anchor="middle" dominant-baseline="central">${s.icon}</text>`).join('');
  return `<svg viewBox="-10 -24 220 220" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
  <defs>
    <radialGradient id="b${n}" cx="34%" cy="26%" r="90%"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#fbf3e6"/><stop offset="1" stop-color="#dcc7a8"/></radialGradient>
    <linearGradient id="h${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".55" stop-color="#ffd23f"/><stop offset="1" stop-color="#eaa800"/></linearGradient>
    <radialGradient id="c${n}" cx="42%" cy="38%" r="62%"><stop offset="0" stop-color="#ffb3d1"/><stop offset=".65" stop-color="#ff7eb3"/><stop offset="1" stop-color="#ff7eb3" stop-opacity=".2"/></radialGradient>
    <radialGradient id="e${n}" cx="50%" cy="60%" r="60%"><stop offset="0" stop-color="#ffc2d4"/><stop offset="1" stop-color="#ff8fb0"/></radialGradient>
    <radialGradient id="s${n}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#2d1b3a" stop-opacity=".4"/><stop offset="1" stop-color="#2d1b3a" stop-opacity="0"/></radialGradient>
    <linearGradient id="r${n}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".85"/></linearGradient>
  </defs>
  <ellipse cx="100" cy="184" rx="84" ry="9" fill="url(#s${n})"/>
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
  <g fill="none" stroke="#c88a00" stroke-width="2.3" stroke-linecap="round" opacity=".7">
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
  ${wear.map((id) => (WEAR[id] ? `<g class="wear-${id}">${WEAR[id]()}</g>` : '')).join('')}
  ${tone === 'hungry' ? '<path d="M178 82 Q186 96 178 104 Q170 96 178 82 Z" fill="#74c0fc" stroke="#339af0" stroke-width="1.5"/>' : ''}
  ${tone === 'happy' ? '<g fill="#ffd43b" stroke="#f59f00" stroke-width="1"><path d="M10 50 l3.5 8 8 3.5 -8 3.5 -3.5 8 -3.5 -8 -8 -3.5 8 -3.5z"/><path d="M188 36 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z"/></g>' : ''}
</svg>`;
}
