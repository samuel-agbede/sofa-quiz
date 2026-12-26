import { cheeks, eyes, smile } from './draw.js';

const nose = (y, c = '#1d1a26') => `<path d="M45 ${y}h10l-5 6z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
const mouth = (y) => `<path d="M40 ${y}q5 6 10 0 5 6 10 0" fill="none" stroke="#1d1a26" stroke-width="2.800" stroke-linecap="round"/>`;

// ---------- Characters: id: [name, background colour, drawing] ----------
const faces = {
  cat: ['Cat', '#ffb84d', `
    <path d="M20 46L17 13l27 15zM80 46l3-33-27 15z" fill="#5a5680"/><path d="M25 36l-2-15 13 8zM75 36l2-15-13 8z" fill="#ff9bb0"/>
    <ellipse cx="50" cy="57" rx="34" ry="30" fill="#736fa0"/><path d="M50 27l-6 13h12zM36 30l-3 9 8-2zM64 30l3 9-8-2z" fill="#5a5680"/>
    ${eyes(54, 14, 4.4)}${cheeks(65, 24)}${nose(61, '#ff9bb0')}${mouth(70)}
    <path d="M12 60l15 3M12 71l15-2M88 60l-15 3M88 71l-15-2" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".75"/>`],
  dog: ['Dog', '#5cc0e8', `
    <ellipse cx="50" cy="55" rx="31" ry="32" fill="#f2d3a4"/><path d="M50 23q30 0 31 30-14 4-20-9-3-10-11-21z" fill="#a8683a"/>
    <path d="M24 28q-18 4-15 34 2 12 11 8 8-16 9-36zM76 28q18 4 15 34-2 12-11 8-8-16-9-36z" fill="#8b5229"/>
    <ellipse cx="50" cy="70" rx="18" ry="14" fill="#fff6e8"/>${eyes(51, 13, 4)}<ellipse cx="50" cy="63" rx="7.500" ry="5.500" fill="#1d1a26"/>${mouth(71)}
    <path d="M45 77q5 14 10 0z" fill="#ff7d8d"/>`],
  fox: ['Fox', '#2f8f7a', `
    <path d="M18 48L14 10l30 20zM82 48l4-38-30 20z" fill="#d95f1e"/><path d="M23 36l-3-16 14 10zM77 36l3-16-14 10z" fill="#4a2318"/>
    <path d="M12 50Q24 26 50 26t38 24Q78 82 50 92 22 82 12 50z" fill="#f47b2a"/><path d="M12 50q26 0 38 26 12-26 38-26-8 32-38 42Q20 82 12 50z" fill="#fff6ea"/>
    ${eyes(52, 15, 4)}${cheeks(64, 25)}<circle cx="50" cy="78" r="5.500" fill="#1d1a26"/>`],
  panda: ['Panda', '#ff8fa8', `
    <circle cx="23" cy="28" r="13" fill="#26233a"/><circle cx="77" cy="28" r="13" fill="#26233a"/><ellipse cx="50" cy="56" rx="36" ry="32" fill="#fff"/>
    <ellipse cx="35" cy="53" rx="10" ry="12" fill="#26233a" transform="rotate(25 35 53)"/><ellipse cx="65" cy="53" rx="10" ry="12" fill="#26233a" transform="rotate(-25 65 53)"/>
    <circle cx="37" cy="52" r="4.500" fill="#fff"/><circle cx="63" cy="52" r="4.500" fill="#fff"/><circle cx="38" cy="52" r="2.400" fill="#1d1a26"/><circle cx="62" cy="52" r="2.400" fill="#1d1a26"/>
    ${nose(64)}${mouth(73)}${cheeks(70, 26)}`],
  frog: ['Frog', '#f7d154', `
    <circle cx="28" cy="30" r="15" fill="#4fae4a"/><circle cx="72" cy="30" r="15" fill="#4fae4a"/><ellipse cx="50" cy="60" rx="39" ry="31" fill="#5fc258"/>
    <circle cx="28" cy="29" r="9.500" fill="#fff"/><circle cx="72" cy="29" r="9.500" fill="#fff"/><circle cx="30" cy="30" r="5" fill="#1d1a26"/><circle cx="70" cy="30" r="5" fill="#1d1a26"/>
    <ellipse cx="50" cy="76" rx="25" ry="13" fill="#a9e59a"/><path d="M24 60q26 24 52 0" fill="none" stroke="#1d5c2c" stroke-width="3.600" stroke-linecap="round"/>${cheeks(59, 31)}
    <circle cx="46" cy="50" r="1.600" fill="#1d5c2c"/><circle cx="54" cy="50" r="1.600" fill="#1d5c2c"/>`],
  lion: ['Lion', '#7a5bd6', `
    <g fill="#c9621b">${[...Array(12)].map((_, i) => `<circle cx="50" cy="16" r="13" transform="rotate(${i * 30} 50 53)"/>`).join('')}</g><circle cx="50" cy="53" r="36" fill="#d97324"/>
    <circle cx="27" cy="33" r="8" fill="#ffc65c"/><circle cx="73" cy="33" r="8" fill="#ffc65c"/><circle cx="50" cy="55" r="28" fill="#ffc65c"/>
    ${eyes(51, 11, 4)}${cheeks(61, 19)}<ellipse cx="50" cy="67" rx="13" ry="9" fill="#fff0cf"/>${nose(59, '#7a3b1a')}${mouth(68)}`],
  owl: ['Owl', '#f08a4b', `
    <path d="M18 14q14 4 20 12h24q6-8 20-12 4 20 2 40 0 38-34 38T16 54q-2-20 2-40z" fill="#6a4a8c"/><path d="M30 66q20-8 40 0 0 26-20 26T30 66z" fill="#c9b3e6"/>
    <circle cx="35" cy="46" r="16" fill="#fff"/><circle cx="65" cy="46" r="16" fill="#fff"/><circle cx="37" cy="47" r="7.500" fill="#1d1a26"/><circle cx="63" cy="47" r="7.500" fill="#1d1a26"/><circle cx="39" cy="44" r="2.600" fill="#fff"/><circle cx="65" cy="44" r="2.600" fill="#fff"/>
    <path d="M44 55h12l-6 12z" fill="#ffc53d"/><path d="M38 76q3 4 6 0 3 4 6 0 3 4 6 0 3 4 6 0" fill="none" stroke="#6a4a8c" stroke-width="2.400" stroke-linecap="round"/>`],
  unicorn: ['Unicorn', '#8edbd3', `
    <path d="M44 28L52 0l8 28z" fill="#ffc53d"/><path d="M47 19l10-3M46 25l13-3" stroke="#e39a12" stroke-width="2"/>
    <path d="M24 40l-2-20 16 10zM76 40l2-20-16 10z" fill="#fff"/><path d="M26 48q0-24 24-24t24 24q0 14-6 24-4 20-18 20T32 72q-6-10-6-24z" fill="#fff"/>
    <path d="M50 22q-22-6-32 14-10 22-4 48 8 4 12-4-4-24 6-36 14-4 18-22z" fill="#ff7db0"/><path d="M30 30q-14 14-10 48l7-4q-3-26 11-42z" fill="#a06be0"/>
    <ellipse cx="51" cy="77" rx="16" ry="13" fill="#ffd9e4"/>${eyes(54, 13, 4.200)}${cheeks(65, 20)}<circle cx="45" cy="75" r="1.800" fill="#c46a86"/><circle cx="57" cy="75" r="1.800" fill="#c46a86"/>${smile(80, 6)}`],
  robot: ['Robot', '#ffcf5c', `
    <path d="M50 24V11" stroke="#5a6b86" stroke-width="4"/><circle cx="50" cy="9" r="6" fill="#ff5a70"/><rect x="8" y="44" width="12" height="24" rx="5" fill="#5a6b86"/><rect x="80" y="44" width="12" height="24" rx="5" fill="#5a6b86"/>
    <rect x="17" y="23" width="66" height="62" rx="15" fill="#a9bdd6"/><rect x="25" y="33" width="50" height="27" rx="11" fill="#1e2b45"/>
    <circle cx="38" cy="46" r="6" fill="#5cf0d0"/><circle cx="62" cy="46" r="6" fill="#5cf0d0"/><rect x="33" y="67" width="34" height="10" rx="5" fill="#fff"/><path d="M41.500 67v10M50 67v10M58.500 67v10" stroke="#5a6b86" stroke-width="2.400"/>`],
  pirate: ['Pirate', '#3f7fd6', `
    <circle cx="50" cy="60" r="28" fill="#c98a5e"/><path d="M18 44Q50 4 82 44q-32-12-64 0z" fill="#262238"/><path d="M12 47q38-20 76 0l-4 7q-34-15-68 0z" fill="#d8324c"/>
    <circle cx="50" cy="30" r="5" fill="#fff"/><path d="M44 38l12-4M44 34l12 4" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/>
    <circle cx="39" cy="60" r="8" fill="#262238"/><path d="M24 50l10 6M46 57l28-6" stroke="#262238" stroke-width="3"/><circle cx="61" cy="60" r="3.800" fill="#1d1a26"/><circle cx="62" cy="59" r="1.200" fill="#fff"/>
    <path d="M27 72q23 22 46 0-3 22-23 22T27 72z" fill="#4a2a1c"/><path d="M41 74q9 7 18 0" fill="none" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/>`],
  chick: ['Chick', '#e8618c', `
    <path d="M44 20q-4-12 4-14 2 6 3 10 4-9 11-7-2 8-8 12z" fill="#ff9c2b"/><circle cx="50" cy="56" r="35" fill="#ffd84d"/><path d="M15 58q-8 10-2 20 10-2 12-14zM85 58q8 10 2 20-10-2-12-14z" fill="#f2b92e"/>
    ${eyes(50, 14, 4.800)}${cheeks(61, 25, '#ff8a5c')}<path d="M39 60q11-9 22 0-11 14-22 0z" fill="#ff8a1f"/><path d="M39 60q11 4 22 0" fill="none" stroke="#d9660a" stroke-width="2"/>`],
  koala: ['Koala', '#7ccf8a', `
    <circle cx="19" cy="38" r="17" fill="#8d98ad"/><circle cx="81" cy="38" r="17" fill="#8d98ad"/><circle cx="19" cy="39" r="9.500" fill="#ffc9d3"/><circle cx="81" cy="39" r="9.500" fill="#ffc9d3"/>
    <ellipse cx="50" cy="56" rx="33" ry="32" fill="#a7b1c4"/>${eyes(50, 16, 4)}<ellipse cx="50" cy="60" rx="8.500" ry="13" fill="#2f3346"/><ellipse cx="47" cy="54" rx="2.400" ry="4" fill="#fff" opacity=".45"/>${cheeks(67, 24)}${smile(76, 7)}`],
};

// ---------- Answer symbols ----------
const symbols = [
  '<circle cx="20" cy="20" r="16" fill="currentColor"/>',
  '<path d="M20 5L37 34H3z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
  '<path d="M20 2l5.400 11.600 12.600 1.700-9.300 8.700 2.400 12.600L20 30.400 8.900 36.600l2.400-12.600L2 15.300l12.600-1.700z" fill="currentColor"/>',
  '<path d="M20 2l16 18-16 18L4 20z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
];

// ---------- Town at dusk ----------
const balloon = (x, y, s, c, toX, toY) => `<path d="M${x} ${y + 62 * s}Q${(x + toX) / 2 + 24} ${(y + toY) / 2} ${toX} ${toY}" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>
  <g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 60h14l-7-9z" fill="${c}"/><path d="M0-56c34 0 48 26 48 52 0 34-30 58-48 58S-48 30-48-4c0-26 14-52 48-52z" fill="${c}"/><path d="M-28-14q2-20 18-26" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/></g>`;

function house(x, y, w, h, wall, roof, seed) {
  let windows = '';
  const cols = Math.floor(w / 34);
  const rows = Math.floor(h / 44);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = (seed + r * 3 + c * 5) % 4 !== 0;
      windows += `<rect x="${x + (w - cols * 34) / 2 + c * 34 + 8}" y="${y - h + 16 + r * 44}" width="18" height="24" rx="3" fill="${lit ? '#ffd98a' : '#3a2560'}"/>`;
    }
  }
  return `<path d="M${x - 9} ${y - h}L${x + w / 2} ${y - h - w * 0.42}L${x + w + 9} ${y - h}z" fill="${roof}"/><rect x="${x}" y="${y - h - 1}" width="${w}" height="${h + 60}" fill="${wall}"/>${windows}`;
}

const gift = (x, y, w, h, paper, ribbon) => `<g transform="translate(${x} ${y})"><path d="M${w / 2} ${-h}q-34-34-40-10 4 14 40 10 36 4 40-10-6-24-40 10z" fill="none" stroke="${ribbon}" stroke-width="9" stroke-linejoin="round"/>
  <rect y="${-h}" width="${w}" height="${h}" rx="5" fill="${paper}"/><rect x="${w / 2 - 9}" y="${-h}" width="18" height="${h}" fill="${ribbon}"/><rect x="-6" y="${-h}" width="${w + 12}" height="22" rx="5" fill="${paper}"/><path d="M-6 ${-h + 22}h${w + 12}" stroke="#1a0f3a" stroke-width="3" opacity=".25"/><rect x="${w / 2 - 9}" y="${-h}" width="18" height="22" fill="${ribbon}"/></g>`;

function scene(align) {
  let stars = '';
  for (let i = 0; i < 90; i++) {
    stars += `<circle cx="${((i * 397.3) % 1600).toFixed(0)}" cy="${((i * 151.7) % 430).toFixed(0)}" r="${(0.9 + ((i * 7) % 5) * 0.35).toFixed(2)}" ${i % 6 === 0 ? `class="twinkle" style="--d:${(i % 9) * 0.5}s"` : ''}/>`;
  }
  const walls = ['#5b3a8c', '#6d3f8f', '#4c3384', '#7a4590'];
  const roofs = ['#3a2468', '#442a70', '#33205f'];
  let town = '';
  for (let i = 0; i < 13; i++) {
    const w = 78 + ((i * 37) % 5) * 9;
    const h = 92 + ((i * 53) % 7) * 17;
    town += house(i * 126 - 12, 700 + ((i * 29) % 3) * 8, w, h, walls[i % 4], roofs[i % 3], i);
  }
  return `<svg class="scene" viewBox="0 0 1600 900" preserveAspectRatio="${align} slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#150b36"/><stop offset=".36" stop-color="#3b1d70"/><stop offset=".6" stop-color="#99417f"/><stop offset=".78" stop-color="#ffb074"/></linearGradient>
      <linearGradient id="hillA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d4a97"/><stop offset="1" stop-color="#472b7d"/></linearGradient>
      <linearGradient id="hillB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2c80"/><stop offset="1" stop-color="#231450"/></linearGradient>
      <radialGradient id="halo"><stop offset="0" stop-color="#ffe9c4" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9c4" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#sky)"/><g fill="#fff">${stars}</g>
    <circle cx="1290" cy="215" r="190" fill="url(#halo)"/><circle cx="1290" cy="215" r="66" fill="#ffeccb"/><g fill="#f0d2a4"><circle cx="1268" cy="198" r="12"/><circle cx="1310" cy="232" r="17"/><circle cx="1306" cy="186" r="7"/></g>
    <path d="M0 610Q220 520 470 600t460-30 380 20 290-30v400H0z" fill="url(#hillA)"/>${town}
    <path d="M0 760q240-80 560-20t560-20 480 10v200H0z" fill="url(#hillB)"/>
    ${balloon(120, 470, 1.05, '#ff5a86', 176, 800)}${balloon(235, 420, 1.15, '#ffc53d', 176, 800)}${balloon(70, 590, 0.85, '#5cc8ff', 176, 800)}${balloon(300, 560, 0.9, '#3ddc97', 176, 800)}
    ${balloon(1530, 520, 1, '#ff9a4a', 1500, 806)}${balloon(1440, 580, 0.85, '#b78bff', 1500, 806)}
    ${gift(120, 850, 112, 74, '#e0357a', '#ffc53d')}${gift(1396, 852, 96, 88, '#2f6fd6', '#fff')}${gift(1478, 862, 84, 58, '#19966a', '#ffd1dd')}
  </svg>`;
}

export default { faces, symbols, cap: '', scene, snow: false };
