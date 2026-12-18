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

/** tone: happy | ok | hungry. Trả về chuỗi SVG. */
export function catSvg(tone = 'ok') {
  const n = ++uid;
  const eyes = EYES[tone] || EYES.ok;
  const mouth = MOUTH[tone] || MOUTH.ok;
  return `<svg viewBox="-10 0 220 196" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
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
  ${eyes()}
  <ellipse cx="100" cy="127" rx="4" ry="3" fill="#ff7f9f" stroke="${INK}" stroke-width="2"/>
  ${mouth()}
  ${tone === 'hungry' ? '<path d="M178 82 Q186 96 178 104 Q170 96 178 82 Z" fill="#74c0fc" stroke="#339af0" stroke-width="1.5"/>' : ''}
  ${tone === 'happy' ? '<g fill="#ffd43b" stroke="#f59f00" stroke-width="1"><path d="M10 50 l3.5 8 8 3.5 -8 3.5 -3.5 8 -3.5 -8 -8 -3.5 8 -3.5z"/><path d="M188 36 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z"/></g>' : ''}
</svg>`;
}
