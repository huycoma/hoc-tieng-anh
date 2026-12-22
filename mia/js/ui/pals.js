// Các bạn thú dễ thương (kiểu kawaii) tự vẽ bằng SVG cho trứng bất ngờ: thỏ nơ, gấu dâu, trà sữa, bánh kem,
// mèo sao, kỳ lân cầu vồng, tiên hoa, công chúa, tiên cá, thiên thần mây.
const eye = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="4.4" fill="#3a2540"/><circle cx="${x + 1.2}" cy="${y - 1.6}" r="1.4" fill="#fff"/>`;
const face = (cx, cy, gap = 13) => `${eye(cx - gap, cy)}${eye(cx + gap, cy)}
  <ellipse cx="${cx - gap - 6}" cy="${cy + 7}" rx="5" ry="3.2" fill="#ff8fb5" opacity=".75"/><ellipse cx="${cx + gap + 6}" cy="${cy + 7}" rx="5" ry="3.2" fill="#ff8fb5" opacity=".75"/>
  <path d="M${cx - 4} ${cy + 6} Q${cx} ${cy + 11} ${cx + 4} ${cy + 6}" stroke="#3a2540" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const bow = (x, y, c = '#ff4f93') => `<path d="M${x} ${y} L${x - 14} ${y - 9} L${x - 14} ${y + 9} Z M${x} ${y} L${x + 14} ${y - 9} L${x + 14} ${y + 9} Z" fill="${c}"/><circle cx="${x}" cy="${y}" r="4.5" fill="#ff86b8"/>`;
const star = (x, y, r, c) => `<path d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y - r * 0.2} L${x + r * 0.45} ${y + r * 0.25} L${x + r * 0.62} ${y + r} L${x} ${y + r * 0.55} L${x - r * 0.62} ${y + r} L${x - r * 0.45} ${y + r * 0.25} L${x - r} ${y - r * 0.2} L${x - r * 0.3} ${y - r * 0.3} Z" fill="${c}"/>`;

const ART = {
  'bunny-bow': () => `<ellipse cx="33" cy="26" rx="9" ry="22" fill="#fff" stroke="#f3d7e6" stroke-width="2"/><ellipse cx="33" cy="28" rx="4.5" ry="14" fill="#ffc1dc"/>
    <ellipse cx="67" cy="26" rx="9" ry="22" fill="#fff" stroke="#f3d7e6" stroke-width="2"/><ellipse cx="67" cy="28" rx="4.5" ry="14" fill="#ffc1dc"/>
    <circle cx="50" cy="62" r="30" fill="#fff" stroke="#f3d7e6" stroke-width="2"/>${bow(68, 36)}${face(50, 64)}`,
  'bear-berry': () => `<circle cx="24" cy="36" r="11" fill="#c98a5b"/><circle cx="24" cy="36" r="5" fill="#ffb3c7"/><circle cx="76" cy="36" r="11" fill="#c98a5b"/><circle cx="76" cy="36" r="5" fill="#ffb3c7"/>
    <circle cx="50" cy="62" r="30" fill="#e2a877"/><ellipse cx="50" cy="38" rx="27" ry="19" fill="#ff4d5e"/>
    ${[[38, 34], [50, 28], [62, 34], [44, 44], [56, 44], [32, 42], [68, 42]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.6" ry="2.4" fill="#ffe27a"/>`).join('')}
    <path d="M40 22 L50 8 L60 22 L52 24 L50 30 L48 24Z" fill="#4cc360"/>${face(50, 66)}<ellipse cx="50" cy="72" rx="6" ry="4" fill="#fff0e0" opacity=".0"/>`,
  boba: () => `<path d="M26 34 Q50 6 74 34Z" fill="#fff" opacity=".85" stroke="#ffd6ea" stroke-width="2"/><rect x="52" y="4" width="6" height="36" rx="3" fill="#ff6fa8" transform="rotate(12 55 22)"/>
    <path d="M26 34 H74 L68 90 Q50 97 32 90 Z" fill="#ffd9b0" stroke="#fff" stroke-width="2"/><path d="M28 48 H72 L68 90 Q50 97 32 90Z" fill="#e8b98a" opacity=".6"/>
    ${[[38, 84], [46, 88], [54, 87], [62, 83], [42, 79], [58, 78], [50, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#4a2c2a"/>`).join('')}${face(50, 58, 11)}`,
  cupcake: () => `<path d="M24 62 H76 L70 92 H30Z" fill="#ffb3d1"/><path d="M34 64 L36 92 M44 64 L45 92 M55 64 L55 92 M66 64 L64 92" stroke="#ff8fbc" stroke-width="2"/>
    <ellipse cx="50" cy="60" rx="30" ry="11" fill="#fff3f8"/><ellipse cx="50" cy="46" rx="25" ry="12" fill="#ffd6ea"/><ellipse cx="50" cy="33" rx="16" ry="10" fill="#ff9ec4"/>
    <circle cx="50" cy="21" r="7" fill="#ff3b5c"/><path d="M50 15 Q54 8 60 8" stroke="#4cc360" stroke-width="2.4" fill="none"/>${face(50, 48, 11)}`,
  'star-cat': () => `<path d="M20 46 L24 10 L46 32Z" fill="#cdb6ff"/><path d="M26 38 L27 20 L38 31Z" fill="#ffb3d9"/><path d="M80 46 L76 10 L54 32Z" fill="#cdb6ff"/><path d="M74 38 L73 20 L62 31Z" fill="#ffb3d9"/>
    <circle cx="50" cy="62" r="30" fill="#d9c8ff"/>${star(70, 38, 9, '#ffd54f')}
    <path d="M14 62 L28 64 M14 70 L28 68 M86 62 L72 64 M86 70 L72 68" stroke="#8d78c9" stroke-width="2" stroke-linecap="round"/>${face(50, 64)}`,
  'rainbow-corn': () => `${['#ff6b6b', '#ffb84d', '#ffe66d', '#6bd47c', '#5ec8ff', '#b388ff'].map((c, k) => `<path d="M${24 - k * 2} ${46 + k * 3} Q${6 - k * 2} ${70} ${20 - k} ${94 - k * 2}" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}
    <circle cx="50" cy="62" r="30" fill="#fff" stroke="#e8def8" stroke-width="2"/><ellipse cx="30" cy="38" rx="6" ry="9" fill="#fff" stroke="#e8def8" stroke-width="2" transform="rotate(-20 30 38)"/><ellipse cx="70" cy="38" rx="6" ry="9" fill="#fff" stroke="#e8def8" stroke-width="2" transform="rotate(20 70 38)"/>
    <path d="M44 36 L50 4 L56 36Z" fill="#ffd54f"/><path d="M45 28 H55 M46 20 H54" stroke="#ffb300" stroke-width="2"/>${face(50, 64)}`,
  fairy: () => `<ellipse cx="16" cy="50" rx="13" ry="24" fill="#bff0ff" opacity=".85" transform="rotate(-22 16 50)"/><ellipse cx="84" cy="50" rx="13" ry="24" fill="#bff0ff" opacity=".85" transform="rotate(22 84 50)"/>
    <circle cx="50" cy="62" r="29" fill="#ffe0ec"/>${[[26, 42], [36, 34], [50, 30], [64, 34], [74, 42]].map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="6" fill="${['#ff8fc3', '#ffe27a', '#ff6fa8', '#ffe27a', '#ff8fc3'][k]}"/><circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join('')}
    <path d="M82 92 L90 70" stroke="#c98a5b" stroke-width="3" stroke-linecap="round"/>${star(91, 66, 8, '#ffd54f')}${face(50, 64)}`,
  princess: () => `<circle cx="20" cy="50" r="11" fill="#8a4b2b"/><circle cx="80" cy="50" r="11" fill="#8a4b2b"/><circle cx="50" cy="64" r="28" fill="#ffdcc2"/>
    <path d="M22 58 Q26 32 50 32 Q74 32 78 58 Q60 46 50 48 Q40 46 22 58Z" fill="#8a4b2b"/>
    <path d="M32 32 L35 14 L43 25 L50 10 L57 25 L65 14 L68 32Z" fill="#ffd54f" stroke="#e0a800" stroke-width="1.5"/><circle cx="50" cy="26" r="3" fill="#ff4f93"/>${face(50, 66, 12)}`,
  mermaid: () => `<path d="M24 46 Q14 84 34 90 L40 60Z M76 46 Q86 84 66 90 L60 60Z" fill="#33d1c6"/>
    <path d="M38 66 Q50 74 62 66 L68 90 Q58 84 50 98 Q42 84 32 90Z" fill="#9be8a5" stroke="#6fd18a" stroke-width="1.5"/><path d="M42 80 Q50 84 58 80" stroke="#6fd18a" stroke-width="2" fill="none"/>
    <circle cx="50" cy="46" r="24" fill="#ffdcc2"/><path d="M24 48 Q26 18 50 18 Q74 18 76 48 Q60 36 50 38 Q40 36 24 48Z" fill="#33d1c6"/>
    <path d="M60 22 Q66 14 72 22 Q66 28 60 22Z" fill="#ffb3d1"/>${face(50, 50, 10)}`,
  'angel-cloud': () => `<ellipse cx="50" cy="18" rx="14" ry="5" fill="none" stroke="#ffd54f" stroke-width="4"/>
    <ellipse cx="14" cy="52" rx="9" ry="14" fill="#ffd9ec" transform="rotate(-25 14 52)"/><ellipse cx="86" cy="52" rx="9" ry="14" fill="#ffd9ec" transform="rotate(25 86 52)"/>
    <path d="M22 76 Q8 76 12 60 Q14 44 32 48 Q36 28 54 32 Q70 30 74 46 Q92 44 88 62 Q90 78 76 78Z" fill="#fff" stroke="#cfe8ff" stroke-width="2"/>${face(50, 58, 12)}`,
};

export const palArt = (id) => (ART[id] ? `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${ART[id]()}</svg>` : '');
export const hasPalArt = (id) => Boolean(ART[id]);

/** HTML của bạn thú: hình tự vẽ nếu có, không thì emoji. */
export const friendHtml = (friend) => (hasPalArt(friend.id) ? palArt(friend.id) : `<span class="emo">${friend.icon}</span>`);
