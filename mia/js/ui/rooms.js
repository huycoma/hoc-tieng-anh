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
    <rect x="0" y="118" width="${W}" height="32" fill="#f3c18c" opacity=".55"/>
    <rect x="34" y="20" width="118" height="92" rx="10" fill="url(#sky)" stroke="#fff" stroke-width="8"/>
    <path d="M93 20 V112 M34 66 H152" stroke="#fff" stroke-width="5"/>
    ${t(112, 70, 32, '☁️', 'rf-drift')}
    <path d="M14 12 Q40 62 20 116 L38 116 Q56 62 40 12 Z" fill="#ff9ec4"/><path d="M172 12 Q146 62 166 116 L148 116 Q130 62 146 12 Z" fill="#ff9ec4"/>
    <rect x="240" y="34" width="74" height="62" rx="6" fill="#fff" stroke="#c98a4b" stroke-width="6"/>${t(277, 78, 38, '🌅')}
    ${floor('url(#flr)', '#7a4a22')}
    <ellipse cx="180" cy="206" rx="116" ry="26" fill="#ff8fbf" opacity=".7"/><ellipse cx="180" cy="206" rx="80" ry="16" fill="#fff" opacity=".45"/>
    ${t(318, 214, 56, '🪴')}${t(40, 220, 34, '🧶', 'rf-float')}`,
  pink: () => `
    <rect width="${W}" height="${HORIZON}" fill="url(#wall)"/>
    <path d="M0 26 Q90 64 180 26 Q270 64 360 26" fill="none" stroke="#fff" stroke-width="5" opacity=".85"/>
    ${[40, 120, 200, 280].map((x) => t(x, 46, 22, '🎀')).join('')}
    <rect x="132" y="56" width="96" height="76" rx="12" fill="#fff" stroke="#ff7eb3" stroke-width="6"/>${t(180, 114, 56, '🏰')}
    <path d="M0 0 Q30 70 14 150 L52 150 Q56 70 34 0 Z" fill="#fff" opacity=".6"/><path d="M360 0 Q330 70 346 150 L308 150 Q304 70 326 0 Z" fill="#fff" opacity=".6"/>
    ${floor('url(#flr)', '#c2417f')}
    <ellipse cx="180" cy="208" rx="120" ry="24" fill="#fff" opacity=".55"/>${t(180, 224, 80, '💖', '', 'opacity=".4"')}
    ${t(44, 140, 44, '🎈', 'rf-float')}${t(320, 218, 52, '🧸')}`,
  garden: () => `
    <rect width="${W}" height="${HORIZON}" fill="url(#sky)"/>
    ${t(300, 48, 52, '☀️', 'rf-float')}${t(90, 50, 46, '☁️', 'rf-drift')}
    <ellipse cx="60" cy="156" rx="170" ry="54" fill="#9be37a"/><ellipse cx="320" cy="158" rx="150" ry="42" fill="#79d56f"/>
    ${t(48, 142, 84, '🌳')}
    ${Array.from({ length: 12 }, (_, k) => `<rect x="${130 + k * 19}" y="118" width="12" height="32" rx="4" fill="#fff"/>`).join('')}
    <rect x="124" y="128" width="236" height="6" fill="#fff"/>
    ${floor('url(#flr)', '#2f8f3a', 0.35)}
    ${t(38, 230, 40, '🌷')}${t(322, 232, 40, '🌻')}${t(180, 240, 26, '🌼')}
    ${t(220, 100, 26, '🦋', 'rf-fly')}`,
  sea: () => `
    <rect width="${W}" height="${HORIZON}" fill="url(#sky)"/>
    ${t(300, 46, 50, '☀️', 'rf-float')}
    <rect x="0" y="86" width="${W}" height="64" fill="url(#sea)"/>
    <path d="M0 108 Q30 100 60 108 T120 108 T180 108 T240 108 T300 108 T360 108" stroke="#fff" stroke-width="3" fill="none" opacity=".6" class="rf-wave"/>
    ${t(90, 104, 38, '⛵', 'rf-float')}${t(262, 116, 32, '🐬', 'rf-jump')}
    <rect x="0" y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="url(#flr)"/>
    <path d="M0 154 Q90 140 180 154 T360 152 V166 Q270 150 180 168 T0 164 Z" fill="#fff" opacity=".75"/>
    ${t(44, 176, 92, '🌴')}${t(322, 196, 60, '⛱️')}${t(120, 236, 26, '🐚')}`,
  night: () => `
    <rect width="${W}" height="${HORIZON}" fill="url(#sky)"/>
    ${stars(22, 7)}
    ${t(296, 62, 58, '🌙', 'rf-float')}${t(66, 70, 40, '🪐', 'rf-float', 'style="animation-delay:-2s"')}
    <path d="M0 150 L50 106 L100 150 L156 96 L212 150 L268 114 L320 150 L360 126 V150 Z" fill="#1b1750" opacity=".9"/>
    ${floor('url(#flr)', '#a99bff', 0.45)}
    <ellipse cx="180" cy="208" rx="120" ry="22" fill="#8e7dff" opacity=".4"/>
    ${t(322, 200, 56, '🔭')}`,
  candy: () => `
    <rect width="${W}" height="${HORIZON}" fill="url(#wall)"/>
    <rect width="${W}" height="30" fill="url(#stripe)"/>
    ${t(180, 94, 40, '🍩', 'rf-float')}
    ${floor('url(#flr)', '#d46fb0', 0.38)}
    ${Array.from({ length: 10 }, (_, k) => `<rect x="${(k * 83) % W}" y="${HORIZON + 14 + ((k * 37) % 74)}" width="8" height="3.5" rx="1.7" fill="${['#ff5c8a', '#ffd43b', '#4dabf7', '#69db7c'][k % 4]}" transform="rotate(${(k * 41) % 180} ${(k * 83) % W} ${HORIZON + 14 + ((k * 37) % 74)})"/>`).join('')}
    ${t(36, 150, 80, '🍭')}${t(330, 148, 80, '🍭')}${t(318, 222, 44, '🧁')}`,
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
