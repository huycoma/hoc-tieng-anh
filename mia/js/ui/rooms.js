// Các căn phòng 3D của mèo, vẽ bằng SVG: tường phía sau, sàn có đường chạy về phía xa, đồ vật to nhỏ khác nhau cho có chiều sâu.
// Mỗi phòng có hiệu ứng động riêng (bướm bay, sao lấp lánh, cá heo nhảy...).
let uid = 0;
const W = 360;
const H = 240;
const HORIZON = 150;

const t = (x, y, size, emoji, cls = '', extra = '') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" class="${cls}" ${extra}>${emoji}</text>`;

/** Sàn nhìn từ trên xuống: các đường chạy tụ về phía xa. */
function floor(fill, line, opacity = 0.32) {
  const verticals = [];
  for (let k = -7; k <= 7; k++) verticals.push(`M${180 + k * 15} ${HORIZON} L${180 + k * 62} ${H}`);
  const rows = [0.16, 0.36, 0.6, 0.86].map((p) => HORIZON + (H - HORIZON) * p ** 1.7).map((y) => `M0 ${y.toFixed(1)} L${W} ${y.toFixed(1)}`);
  return `<rect x="0" y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="${fill}"/>
    <path d="${verticals.join(' ')} ${rows.join(' ')}" stroke="${line}" stroke-width="1.6" opacity="${opacity}" fill="none"/>
    <rect x="0" y="${HORIZON}" width="${W}" height="30" fill="url(#fade)"/>`;
}

function stars(count, seed) {
  let s = seed;
  const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  return Array.from({ length: count }, (_, k) => {
    const r = 0.7 + rand() * 1.6;
    return `<circle cx="${(rand() * W).toFixed(0)}" cy="${(rand() * 120).toFixed(0)}" r="${r.toFixed(1)}" fill="#fff" class="rf-twinkle" style="animation-delay:${(k % 7) * 0.4}s"/>`;
  }).join('');
}

const THEMES = {
  home: () => `
    <rect width="${W}" height="${HORIZON}" fill="url(#wall)"/>
    ${Array.from({ length: 20 }, (_, k) => `<rect x="${k * 18}" y="0" width="9" height="${HORIZON}" fill="#fff" opacity=".28"/>`).join('')}
    <rect x="30" y="22" width="92" height="80" rx="8" fill="url(#sky)" stroke="#fff" stroke-width="7"/>
    <path d="M76 22 V102 M30 62 H122" stroke="#fff" stroke-width="5"/>
    ${t(98, 60, 26, '☁️', 'rf-drift')}${t(52, 92, 18, '🌤️')}
    <path d="M18 14 Q40 60 22 112 L36 112 Q52 60 38 14 Z" fill="#ff9ec4"/><path d="M134 14 Q112 60 130 112 L116 112 Q100 60 114 14 Z" fill="#ff9ec4"/>
    ${t(262, 72, 38, '🖼️')}
    <rect x="224" y="98" width="110" height="8" rx="3" fill="#a9703d"/>
    ${t(244, 96, 26, '🪴')}${t(280, 96, 26, '📚')}${t(316, 96, 26, '🧸')}
    ${floor('url(#flr)', '#7a4a22')}
    <rect x="0" y="144" width="${W}" height="9" fill="#fff" opacity=".7"/>
    <ellipse cx="180" cy="208" rx="128" ry="24" fill="#ff8fbf" opacity=".6"/><ellipse cx="180" cy="208" rx="96" ry="16" fill="#fff" opacity=".4"/>
    ${t(54, 214, 30, '🧶', 'rf-float')}${t(322, 204, 52, '🪴')}${t(30, 178, 34, '🛋️')}`,
  pink: () => `
    <rect width="${W}" height="${HORIZON}" fill="url(#wall)"/>
    ${[40, 110, 200, 290, 330, 70, 250].map((x, k) => t(x, 30 + (k * 23) % 80, 14 + (k % 3) * 4, '⭐', 'rf-twinkle', `opacity=".6" style="animation-delay:${k * 0.3}s"`)).join('')}
    <path d="M0 0 Q70 52 140 6 Q210 52 280 6 Q330 40 360 0" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>
    ${[18, 90, 160, 232, 304].map((x) => t(x, 40, 22, '🎀')).join('')}
    <path d="M0 0 Q36 60 18 150 L58 150 Q64 70 40 0 Z" fill="#fff" opacity=".55"/><path d="M360 0 Q324 60 342 150 L302 150 Q296 70 320 0 Z" fill="#fff" opacity=".55"/>
    <rect x="236" y="46" width="76" height="70" rx="10" fill="#fff" stroke="#ff7eb3" stroke-width="5"/>${t(274, 98, 46, '🏰')}
    <ellipse cx="82" cy="86" rx="26" ry="34" fill="#e8f6ff" stroke="#ff7eb3" stroke-width="5"/>${t(82, 98, 30, '🪞', '', 'opacity=".0"')}${t(82, 92, 20, '✨', 'rf-twinkle')}
    ${floor('url(#flr)', '#c2417f')}
    <rect x="0" y="144" width="${W}" height="9" fill="#fff" opacity=".8"/>
    <ellipse cx="180" cy="208" rx="130" ry="24" fill="#fff" opacity=".5"/>${t(180, 222, 86, '💖', '', 'opacity=".35"')}
    ${t(38, 130, 40, '🎈', 'rf-float')}${t(326, 116, 40, '🎈', 'rf-float', 'style="animation-delay:-1.2s"')}${t(318, 214, 46, '🧸')}${t(48, 214, 30, '👑')}`,
  garden: () => `
    <rect width="${W}" height="${HORIZON}" fill="url(#sky)"/>
    ${t(308, 44, 46, '☀️', 'rf-float')}${t(70, 44, 44, '☁️', 'rf-drift')}${t(200, 30, 30, '☁️', 'rf-drift', 'style="animation-delay:-3s"')}
    <ellipse cx="50" cy="152" rx="160" ry="52" fill="#9be37a"/><ellipse cx="310" cy="154" rx="150" ry="42" fill="#79d56f"/>
    ${t(46, 138, 70, '🌳')}${t(318, 134, 58, '🌳')}
    ${Array.from({ length: 24 }, (_, k) => `<rect x="${k * 15.5}" y="116" width="10" height="34" rx="3" fill="#fff"/>`).join('')}
    <rect x="0" y="126" width="${W}" height="6" fill="#fff"/><rect x="0" y="140" width="${W}" height="6" fill="#fff"/>
    ${floor('url(#flr)', '#2f8f3a', 0.4)}
    ${t(34, 226, 34, '🌷')}${t(92, 234, 30, '🌻')}${t(262, 230, 30, '🌼')}${t(326, 222, 34, '🌸')}${t(186, 238, 24, '🌷')}${t(150, 176, 18, '🍄')}
    ${t(120, 96, 24, '🦋', 'rf-fly')}${t(250, 84, 20, '🐝', 'rf-fly', 'style="animation-delay:-2.5s"')}${t(60, 190, 20, '🐞', 'rf-walk')}`,
  sea: () => `
    <rect width="${W}" height="${HORIZON}" fill="url(#sky)"/>
    ${t(306, 44, 46, '☀️', 'rf-float')}${t(80, 40, 40, '☁️', 'rf-drift')}
    <rect x="0" y="86" width="${W}" height="64" fill="url(#sea)"/>
    <path d="M0 104 Q30 96 60 104 T120 104 T180 104 T240 104 T300 104 T360 104 M0 126 Q30 118 60 126 T120 126 T180 126 T240 126 T300 126 T360 126" stroke="#fff" stroke-width="3" fill="none" opacity=".6" class="rf-wave"/>
    ${t(80, 100, 34, '⛵', 'rf-float')}${t(250, 112, 30, '🐬', 'rf-jump')}
    <rect x="0" y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="url(#flr)"/>
    <path d="M0 154 Q90 140 180 154 T360 152 V164 Q270 150 180 166 T0 162 Z" fill="#fff" opacity=".7"/>
    <path d="M${[-6, -3, 0, 3, 6].map((k) => `${180 + k * 15} ${HORIZON} L${180 + k * 62} ${H}`).join(' M')}" stroke="#d6a24a" stroke-width="1.4" opacity=".35" fill="none"/>
    ${t(40, 168, 80, '🌴')}${t(322, 180, 58, '⛱️')}${t(110, 230, 26, '🐚')}${t(268, 236, 26, '🦀', 'rf-walk')}${t(62, 234, 24, '🪣')}${t(200, 240, 18, '⭐')}`,
  night: () => `
    <rect width="${W}" height="${HORIZON}" fill="url(#sky)"/>
    ${stars(34, 7)}
    ${t(304, 52, 52, '🌙', 'rf-float')}${t(58, 58, 38, '🪐', 'rf-float', 'style="animation-delay:-2s"')}${t(150, 70, 24, '🚀', 'rf-fly')}
    <path d="M0 150 L40 110 L84 150 L130 98 L176 150 L226 118 L270 150 L316 104 L360 150 Z" fill="#1b1750" opacity=".9"/>
    ${floor('url(#flr)', '#a99bff', 0.5)}
    <ellipse cx="180" cy="208" rx="126" ry="22" fill="#8e7dff" opacity=".4"/><ellipse cx="180" cy="208" rx="84" ry="13" fill="#c9bfff" opacity=".35"/>
    ${t(322, 190, 52, '🔭')}${t(40, 206, 30, '🔮', 'rf-float')}
    ${[[70, 170], [290, 150], [120, 130], [240, 190]].map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff59d" class="rf-twinkle" style="animation-delay:${k * 0.6}s"/>`).join('')}`,
  candy: () => `
    <rect width="${W}" height="${HORIZON}" fill="url(#wall)"/>
    <rect width="${W}" height="30" fill="url(#stripe)"/>
    ${t(110, 74, 44, '☁️', 'rf-drift', 'style="filter:hue-rotate(300deg) saturate(2)"')}${t(250, 60, 40, '🍬', 'rf-float')}${t(180, 96, 30, '🍩', 'rf-float', 'style="animation-delay:-1.4s"')}
    ${floor('url(#flr)', '#d46fb0', 0.4)}
    ${Array.from({ length: 28 }, (_, k) => `<rect x="${(k * 53) % W}" y="${HORIZON + 8 + ((k * 37) % 84)}" width="7" height="3" rx="1.5" fill="${['#ff5c8a', '#ffd43b', '#4dabf7', '#69db7c'][k % 4]}" transform="rotate(${(k * 41) % 180} ${(k * 53) % W} ${HORIZON + 8 + ((k * 37) % 84)})"/>`).join('')}
    ${t(34, 150, 74, '🍭')}${t(330, 148, 74, '🍭')}${t(70, 224, 36, '🍩')}${t(306, 216, 40, '🧁')}${t(250, 238, 28, '🍰')}${t(112, 238, 22, '🍬')}`,
};

const DEFS = {
  home: '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1df"/><stop offset="1" stop-color="#ffd7ad"/></linearGradient><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe6ff"/><stop offset="1" stop-color="#eaf8ff"/></linearGradient><linearGradient id="flr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9a066"/><stop offset="1" stop-color="#b37238"/></linearGradient>',
  pink: '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3f1"/><stop offset="1" stop-color="#ffb8dc"/></linearGradient><linearGradient id="flr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd0ea"/><stop offset="1" stop-color="#f58bc0"/></linearGradient>',
  garden: '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdcff"/><stop offset="1" stop-color="#e9f9ff"/></linearGradient><linearGradient id="flr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fe06a"/><stop offset="1" stop-color="#4fb447"/></linearGradient>',
  sea: '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd8ff"/><stop offset="1" stop-color="#e2f6ff"/></linearGradient><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd6ff"/><stop offset="1" stop-color="#2f9fe8"/></linearGradient><linearGradient id="flr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeab0"/><stop offset="1" stop-color="#eebd62"/></linearGradient>',
  night: '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f0d36"/><stop offset="1" stop-color="#43308f"/></linearGradient><linearGradient id="flr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2d86"/><stop offset="1" stop-color="#21195a"/></linearGradient>',
  candy: '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0f3"/><stop offset="1" stop-color="#d9f1ff"/></linearGradient><pattern id="stripe" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="24" fill="#ff7eb3"/><rect x="12" width="12" height="24" fill="#fff"/></pattern><linearGradient id="flr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd6ee"/><stop offset="1" stop-color="#e3a6ff"/></linearGradient>',
};

/** Trả về chuỗi SVG của phòng. Mỗi lần gọi đổi id để nhiều hình cùng lúc không đè nhau. */
export function roomSvg(id = 'home') {
  const key = THEMES[id] ? id : 'home';
  const n = ++uid;
  const defs = `${DEFS[key]}<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>`;
  const body = `<defs>${defs}</defs>${THEMES[key]()}<rect width="${W}" height="${H}" fill="url(#vig)"/>`;
  const vignette = '<radialGradient id="vig" cx="50%" cy="55%" r="75%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>';
  const unique = (svg) => svg.replace(/id="([a-z]+)"/g, (_, name) => `id="${name}${n}"`).replace(/url\(#([a-z]+)\)/g, (_, name) => `url(#${name}${n})`);
  return unique(`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">${body.replace('</defs>', `${vignette}</defs>`)}</svg>`);
}
