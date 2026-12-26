import { cheeks, eyes, scarf, smile } from './draw.js';

// ---------- Characters: id: [name, background colour, drawing] ----------
const faces = {
  santa: ['Santa', '#8ed1dc', `
    <path d="M18 54q-4 44 32 44t32-44z" fill="#fff"/>
    <ellipse cx="50" cy="52" rx="25" ry="20" fill="#f3bd98"/>
    <path d="M22 42Q28 8 58 12q22 4 27 34-8-14-17-14l2 10z" fill="#d5233f"/>
    <rect x="18" y="35" width="60" height="13" rx="6.5" fill="#fff"/><circle cx="85" cy="48" r="7.5" fill="#fff"/>
    ${eyes(55, 10)}${cheeks(62, 17)}
    <path d="M50 66q-9-7-20 1 6 9 20 5 14 4 20-5-11-8-20-1z" fill="#fff"/>
    <circle cx="50" cy="62" r="4.4" fill="#e58f6d"/><path d="M45 76q5 5 10 0" fill="none" stroke="#c4475a" stroke-width="2.6" stroke-linecap="round"/>`],
  snowman: ['Snowman', '#2f79c4', `
    <circle cx="50" cy="60" r="31" fill="#fbfeff"/><path d="M72 39a31 31 0 0 1-34 50 31 31 0 0 0 34-50z" fill="#d6ebf4"/>
    <rect x="31" y="8" width="38" height="25" rx="3" fill="#25303f"/><rect x="31" y="24" width="38" height="8" fill="#d5233f"/>
    <rect x="21" y="31" width="58" height="7" rx="3.5" fill="#25303f"/>
    ${eyes(53, 11)}${cheeks(63, 20)}
    <path d="M48 58l25 6-24 5q-4-6-1-11z" fill="#f58a2c"/>
    <g fill="#25303f"><circle cx="36" cy="72" r="2"/><circle cx="42" cy="77" r="2"/><circle cx="50" cy="79" r="2"/><circle cx="58" cy="77" r="2"/></g>`],
  reindeer: ['Reindeer', '#f4c768', `
    <g fill="none" stroke="#6d4326" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M38 34Q28 24 27 8M31 23L17 17M28 15l8-8"/><path d="M62 34Q72 24 73 8M69 23l14-6M72 15l-8-8"/></g>
    <ellipse cx="22" cy="44" rx="11" ry="6.5" fill="#8d5732" transform="rotate(20 22 44)"/><ellipse cx="78" cy="44" rx="11" ry="6.5" fill="#8d5732" transform="rotate(-20 78 44)"/>
    <path d="M27 48q0-20 23-20t23 20q0 12-6 22-3 23-17 23T33 70q-6-10-6-22z" fill="#a96b3f"/>
    <ellipse cx="50" cy="75" rx="18" ry="16" fill="#dcae80"/>${eyes(51, 12, 4)}
    <circle cx="50" cy="67" r="9" fill="#e02a3f"/><circle cx="47" cy="64" r="2.6" fill="#fff" opacity=".8"/>${smile(81, 7)}`],
  elf: ['Elf', '#d5455a', `
    <path d="M27 54L6 44q2 20 20 22zM73 54l21-10q-2 20-20 22z" fill="#e6a27c"/>
    <circle cx="50" cy="60" r="27" fill="#f5c4a0"/>
    <path d="M21 48Q30 12 74 7q-9 7-5 13 9 12 11 28z" fill="#178257"/><circle cx="74" cy="8" r="6" fill="#ffc53d"/>
    <path d="M18 45l8 9 8-7 8 8 8-8 8 8 8-8 8 7 8-9q-32-12-64 0z" fill="#ffc53d"/>
    ${eyes(63, 10)}${cheeks(71, 17)}<circle cx="50" cy="69" r="3.2" fill="#e6a27c"/>${smile(75, 8)}`],
  penguin: ['Penguin', '#9fdbe6', `
    <path d="M18 100Q12 22 50 22t32 78z" fill="#22304a"/>
    <path d="M50 48q-6-13-17-9-12 6-7 24 4 20 6 37h36q2-17 6-37 5-18-7-24-11-4-17 9z" fill="#fff"/>
    ${eyes(54, 11, 3.8)}<path d="M42 62q8-5 16 0-3 9-8 9t-8-9z" fill="#ff9c2b"/>${cheeks(65, 19)}${scarf('#d5233f', '#b3152f')}
    <path d="M26 36Q50 2 74 36" fill="none" stroke="#d5233f" stroke-width="5"/><circle cx="24" cy="41" r="8.5" fill="#d5233f"/><circle cx="76" cy="41" r="8.5" fill="#d5233f"/>`],
  gingerbread: ['Gingerbread', '#157a5c', `
    <circle cx="50" cy="52" r="34" fill="#c47a3c"/><circle cx="50" cy="52" r="34" fill="none" stroke="#a96128" stroke-width="3"/>
    <path d="M24 38q5-7 9 0t9-3 8 1 8-1 9 3 9 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="39" cy="50" r="5" fill="#fff"/><circle cx="61" cy="50" r="5" fill="#fff"/>${eyes(50, 11, 3)}
    <path d="M36 63q14 15 28 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>${cheeks(61, 23, '#ff7b6b')}
    <path d="M50 88l-15-7v15zM50 88l15-7v15z" fill="#d5233f"/><circle cx="50" cy="88" r="4.5" fill="#ff5a70"/>`],
  robin: ['Robin', '#e3eef0', `
    <path d="M16 62q0-38 34-38t34 38-34 38-34-38z" fill="#8a6243"/>
    <path d="M24 60q0-20 14-20 9 0 12 8 3-8 12-8 14 0 14 20 0 34-26 34T24 60z" fill="#e5502d"/>
    <path d="M31 82q19 12 38 0-6 16-19 16T31 82z" fill="#fbf1e4"/>
    ${eyes(52, 12, 4)}<path d="M43 57h14l-7 12z" fill="#ffb52e"/>
    <path d="M30 30Q36 6 62 10q10 3 14 14-8-6-13-2l4 8z" fill="#178257"/><rect x="26" y="26" width="46" height="8" rx="4" fill="#fff"/><circle cx="77" cy="25" r="5" fill="#fff"/>`],
  bear: ['Polar bear', '#3b5fa8', `
    <circle cx="25" cy="33" r="11" fill="#eaf4f8"/><circle cx="75" cy="33" r="11" fill="#eaf4f8"/><circle cx="25" cy="33" r="5.5" fill="#f3b7bd"/><circle cx="75" cy="33" r="5.5" fill="#f3b7bd"/>
    <ellipse cx="50" cy="55" rx="33" ry="30" fill="#fbfeff"/><ellipse cx="50" cy="66" rx="15" ry="12" fill="#dcebf2"/>
    ${eyes(51, 13)}<ellipse cx="50" cy="60" rx="6" ry="4.4" fill="#1d1a26"/>${smile(67, 6)}${cheeks(62, 23)}${scarf('#ffc53d', '#e9a416')}`],
  pudding: ['Pudding', '#f0a8ac', `
    <circle cx="50" cy="57" r="33" fill="#5b3022"/>
    <g fill="#3e1e14"><circle cx="30" cy="72" r="2.6"/><circle cx="68" cy="76" r="2.6"/><circle cx="50" cy="84" r="2.6"/><circle cx="75" cy="62" r="2.2"/></g>
    <path d="M17 54Q17 23 50 23t33 31q-1 7-6 5t-7 4q-3 8-8 1-4-7-9-3t-8 2q-5-6-9 2-4 7-8-1-3-7-10-5-10 3-11-5z" fill="#fff6e6"/>
    ${eyes(47, 11)}${cheeks(54, 19)}${smile(52, 7)}
    <path d="M49 24Q34 26 26 14q14-7 23 10zM51 24q15 2 23-10-14-7-23 10z" fill="#178257"/><circle cx="46" cy="21" r="5" fill="#d5233f"/><circle cx="55" cy="21" r="5" fill="#d5233f"/><circle cx="50" cy="14" r="5" fill="#e8485c"/>`],
  tree: ['Tree', '#c9364c', `
    <rect x="43" y="82" width="14" height="14" fill="#7a4a2a"/>
    <path d="M50 14L27 44h10L18 66h11L12 87h76L71 66h11L63 44h10z" fill="#17805a"/>
    <path d="M50 14L27 44q23 8 46 0zM37 44L18 66q32 9 64 0L63 44q-13 4-26 0z" fill="#219a6d"/>
    <path d="M50 3l3.6 7.6 8.4 1-6.2 5.7 1.7 8.2L50 21.400l-7.500 4.100 1.700-8.200-6.200-5.700 8.400-1z" fill="#ffc53d"/>
    ${eyes(57, 10)}${cheeks(64, 17)}${smile(63, 7)}
    <circle cx="30" cy="80" r="4" fill="#ffc53d"/><circle cx="50" cy="82" r="4" fill="#ff7d8d"/><circle cx="70" cy="80" r="4" fill="#7fd3ea"/>`],
  star: ['Star', '#173f63', `
    <path d="M50 8l12.500 25.800 28.400 3.900-20.700 19.800 5.100 28.200L50 72.200 24.700 85.700l5.100-28.200L9.100 37.700l28.400-3.900z" fill="#ffc53d" stroke="#ffc53d" stroke-width="7" stroke-linejoin="round"/>
    <path d="M50 8l12.500 25.800 28.400 3.900L50 50z" fill="#ffdc7d"/>${eyes(48, 10, 3.8)}${cheeks(56, 17, '#ff7b4d')}${smile(55, 8)}`],
  nutcracker: ['Nutcracker', '#f1d9a8', `
    <rect x="27" y="6" width="46" height="32" rx="6" fill="#23365e"/><rect x="27" y="28" width="46" height="6" fill="#ffc53d"/><circle cx="50" cy="19" r="6" fill="#ffc53d"/>
    <path d="M24 38h52v8H24z" fill="#16233f"/><path d="M22 46h8v26h-8zM70 46h8v26h-8z" fill="#fff"/>
    <rect x="29" y="44" width="42" height="42" rx="8" fill="#f5c4a0"/>${eyes(54, 10)}${cheeks(61, 15)}
    <path d="M50 64q-9-6-19 3 11 3 19 0 8 3 19 0-10-9-19-3z" fill="#3b2418"/>
    <rect x="39" y="70" width="22" height="9" rx="2" fill="#fff"/><path d="M46.300 70v9M53.700 70v9" stroke="#b9a58f" stroke-width="1.500"/>
    <path d="M36 82h28l-6 16H42z" fill="#fff"/><path d="M12 100q4-14 24-14l6 14zM88 100q-4-14-24-14l-6 14z" fill="#d5233f"/>`],
};

// ---------- Answer symbols ----------
const arm = '<path d="M20 20V3M20 9l-5-4M20 9l5-4"/>';
const symbols = [
  `<circle cx="20" cy="23" r="14" fill="currentColor"/><rect x="15.500" y="5" width="9" height="6" rx="1.500" fill="currentColor"/><path d="M7 21q13 7 26 0M8 28q12 6 24 0" fill="none" stroke="var(--tile)" stroke-width="2.400"/>`,
  `<path d="M20 2L9 15h5L5 26h6L3 35h34l-8-9h6l-9-11h5z" fill="currentColor"/><rect x="17" y="34" width="6" height="5" fill="currentColor"/>`,
  `<path d="M20 2l5.400 11.600 12.600 1.700-9.300 8.700 2.400 12.600L20 30.400 8.900 36.600l2.400-12.600L2 15.300l12.600-1.700z" fill="currentColor"/>`,
  `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${[0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a} 20 20)">${arm}</g>`).join('')}</g>`,
];


// Snow along the top of each answer
const DRIPS = [[44, 13], [30, 7], [52, 15], [36, 9], [48, 14], [28, 6], [50, 12], [34, 16], [50, 10]];
const cap = `<svg class="snowcap" viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden="true">
  <path d="M2 14Q2 5 20 5 70 0 130 5t130-1 120 1q18 0 18 9 0 7-12 7${DRIPS.map(([w, d]) => `q${-w / 2} ${d} ${-w} 0`).join('')}Q2 21 2 14z" fill="#fff"/></svg>`;

// ---------- Winter scene ----------
function pine(x, y, s, body, snow) {
  const tier = (w, top, h) => `<path d="M0 ${top}L${-w} ${top + h}Q0 ${top + h + 9} ${w} ${top + h}z" fill="${body}"/><path d="M0 ${top}L${-w * 0.52} ${top + h * 0.52}q${w * 0.13} 7 ${w * 0.26} 0t${w * 0.26} 1 ${w * 0.26}-1 ${w * 0.26} 0z" fill="${snow}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-5" y="-12" width="10" height="16" fill="#4a3226"/>${tier(46, -66, 56)}${tier(36, -98, 52)}${tier(25, -126, 46)}</g>`;
}

function bigTree(x, y, s) {
  const colours = ['#e5364d', '#ffc53d', '#5cc8ff', '#ff8fa0', '#fff3cf'];
  const tiers = [[150, -170, 150], [122, -260, 140], [92, -340, 125], [60, -405, 100]];
  let out = '<rect x="-17" y="-26" width="34" height="34" fill="#5a3524"/>';
  tiers.forEach(([w, top, h], i) => {
    out += `<path d="M0 ${top}Q${-w * 0.4} ${top + h * 0.7} ${-w} ${top + h}Q0 ${top + h + 34} ${w} ${top + h}Q${w * 0.4} ${top + h * 0.7} 0 ${top}z" fill="${i % 2 ? '#1a7a58' : '#136a4c'}"/>
      <path d="M${-w * 0.62} ${top + h * 0.77}Q0 ${top + h * 1.08} ${w * 0.62} ${top + h * 0.77}" fill="none" stroke="#ffd98a" stroke-width="4" opacity=".85"/>`;
    const n = 5 - i;
    for (let k = 0; k < n; k++) {
      const f = n === 1 ? 0 : (k / (n - 1)) * 2 - 1;
      const bx = f * w * 0.78;
      out += `<circle cx="${bx}" cy="${top + h + 12 - Math.abs(f) * 12}" r="9.500" fill="${colours[(k + i * 2) % 5]}"/><circle cx="${bx - 3}" cy="${top + h + 8 - Math.abs(f) * 12}" r="2.600" fill="#fff" opacity=".75"/>`;
    }
  });
  out += `<circle cx="0" cy="-410" r="90" fill="url(#warm)"/><path transform="translate(-34 -448) scale(1.700)" d="M20 2l5.400 11.600 12.600 1.700-9.300 8.700 2.400 12.600L20 30.400 8.900 36.600l2.400-12.600L2 15.300l12.600-1.700z" fill="#ffd154"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">${out}</g>`;
}

function cabin(x, y, s) {
  const window = (wx, wy) => `<circle cx="${wx + 24}" cy="${wy + 24}" r="66" fill="url(#warm)"/><rect x="${wx - 4}" y="${wy - 4}" width="56" height="56" rx="4" fill="#4a2318"/><rect x="${wx}" y="${wy}" width="48" height="48" fill="#ffd36b"/><path d="M${wx + 24} ${wy}v48M${wx} ${wy + 24}h48" stroke="#4a2318" stroke-width="4"/><path d="M${wx - 8} ${wy + 50}q32-9 64 0v7h-64z" fill="#fff"/>`;
  const logs = [0, 1, 2, 3, 4].map((i) => `<path d="M0 ${-22 - i * 24}h280" stroke="#6b3324" stroke-width="3"/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <g class="smoke" fill="#eaf6f8"><circle cx="226" cy="-262" r="13"/><circle cx="238" cy="-292" r="18"/><circle cx="224" cy="-330" r="23"/></g>
    <rect x="206" y="-238" width="40" height="80" fill="#8b3c31"/><path d="M200-242q26-13 52 0v10h-52z" fill="#fff"/>
    <rect x="0" y="-130" width="280" height="134" fill="#8d4630"/>${logs}
    <path d="M140-262L-34-118h348z" fill="#6b3324"/><path d="M140-280L-52-122q-3 17 16 15 12-1 18-11L140-244l158 126q6 10 18 11 19 2 16-15z" fill="#fff"/>
    <circle cx="140" cy="-166" r="17" fill="#ffd36b" stroke="#4a2318" stroke-width="5"/>
    ${window(26, -84)}${window(206, -84)}
    <path d="M110 4v-78q0-28 30-28t30 28V4z" fill="#b71f38"/><circle cx="140" cy="-58" r="13" fill="none" stroke="#1f8a62" stroke-width="7"/><path d="M140-46l-8 9h16z" fill="#ffc53d"/><circle cx="160" cy="-32" r="3" fill="#ffc53d"/>
    <path d="M-20 6q160-16 320 0l10 14H-30z" fill="#fff"/></g>`;
}

const deer = (x) => `<g transform="translate(${x} 0)"><path d="M0 12q10-5 22-2l6-8q5-3 9 1l-5 5-4 10q-2 5-8 5l7 9-3 1-9-9H7l-7 9-3-2 6-9q-6-4-3-10z"/><path d="M30 2q-3-6 1-10M29-4l-5-4M33 1q3-5 9-6" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/></g>`;
const SLEIGH = `<g class="sleigh" color="#c4e3e9" fill="currentColor"><g transform="translate(-260 175) rotate(-6)">
  <path d="M0 12h44q12 0 16-12l5 1q-1 21-17 26v5h14q8 0 9-6l3 1q-1 9-12 9H-4v-4h12v-5Q-3 26-6 0l7-1z"/><path d="M4 11Q0-8 12-13q12-2 13 9l5 15z"/><path d="M29 10q-4-18 6-19 10 2 8 19z"/><circle cx="35" cy="-13" r="6"/><path d="M30-16q4-9 13-5l-2 5z"/>
  <path d="M62 8q60-6 160 2" fill="none" stroke="currentColor" stroke-width="1.500"/>${deer(92)}${deer(142)}${deer(192)}</g></g>`;

function scene(align) {
  let stars = '';
  for (let i = 0; i < 90; i++) {
    const x = (i * 397.3) % 1600;
    const y = (i * 151.7) % 460;
    stars += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.9 + ((i * 7) % 5) * 0.35).toFixed(2)}" ${i % 6 === 0 ? `class="twinkle" style="--d:${(i % 9) * 0.5}s"` : ''}/>`;
  }
  const far = [[60, 640, .55], [130, 652, .7], [420, 640, .6], [486, 632, .8], [560, 640, .55], [700, 628, .6], [760, 622, .45], [930, 622, .55], [1000, 630, .75], [1070, 634, .55], [1180, 640, .7], [1560, 640, .8]]
    .map(([x, y, s]) => pine(x, y, s, '#1c5c66', '#a9d6de')).join('');
  const near = [[330, 742, 1.05], [1130, 734, 1], [1205, 752, 1.3], [1545, 770, 1.45]].map(([x, y, s]) => pine(x, y, s, '#11493f', '#f2fbfd')).join('');
  return `<svg class="scene" viewBox="0 0 1600 900" preserveAspectRatio="${align} slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071a2b"/><stop offset=".34" stop-color="#0c3a4d"/><stop offset=".56" stop-color="#2b7580"/><stop offset=".72" stop-color="#f0c48c"/></linearGradient>
      <linearGradient id="hillA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8dde4"/><stop offset="1" stop-color="#7fb6c4"/></linearGradient>
      <linearGradient id="hillB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2f2f6"/><stop offset="1" stop-color="#a5cfdb"/></linearGradient>
      <linearGradient id="hillC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c6e2ea"/></linearGradient>
      <radialGradient id="warm"><stop offset="0" stop-color="#ffd36b" stop-opacity=".7"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
      <radialGradient id="halo"><stop offset="0" stop-color="#fdf1cc" stop-opacity=".5"/><stop offset="1" stop-color="#fdf1cc" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#sky)"/>
    <g fill="#fff">${stars}</g>
    <circle cx="1290" cy="215" r="190" fill="url(#halo)"/><circle cx="1290" cy="215" r="66" fill="#fdf1cc"/><g fill="#efdcae"><circle cx="1268" cy="198" r="12"/><circle cx="1310" cy="232" r="17"/><circle cx="1306" cy="186" r="7"/></g>
    ${SLEIGH}
    <path d="M0 600l150-150 110 100 150-170 170 190 130-110 160 130 170-190 150 160 120-90 290 200v260H0z" fill="#2c7180"/>
    <path d="M410 380l-62 70 34-10 22 24 26-26 42 14zM1040 400l-54 60 30-8 24 22 22-26 36 12zM150 450l-44 44 26-6 20 16 20-18 28 4z" fill="#d7edf1"/>
    <path d="M0 640Q220 560 470 625T930 605t380 30 290-30v300H0z" fill="url(#hillA)"/>${far}
    <path d="M0 740q240-90 560-20t560-10 480 10v180H0z" fill="url(#hillB)"/>${near}
    ${cabin(1270, 770, 0.86)}
    <path d="M0 800q300-70 700 0t900-30v130H0z" fill="url(#hillC)"/>
    ${bigTree(170, 828, 0.93)}
    <g transform="translate(352 800)"><ellipse cx="0" cy="40" rx="62" ry="9" fill="#a5cfdb" opacity=".7"/><circle cx="0" cy="4" r="40" fill="#fff"/><circle cx="0" cy="-52" r="28" fill="#fff"/><path d="M26-14A40 40 0 0 1-10 43 46 46 0 0 0 26-14z" fill="#cfe6ee"/><rect x="-18" y="-104" width="36" height="28" rx="3" fill="#1f2c3a"/><rect x="-27" y="-80" width="54" height="7" rx="3" fill="#1f2c3a"/><rect x="-18" y="-89" width="36" height="8" fill="#d5233f"/><circle cx="-9" cy="-57" r="3.400"/><circle cx="9" cy="-57" r="3.400"/><path d="M0-51l24 5-24 5z" fill="#f58a2c"/><path d="M-26-32q26 12 52 0l2 10q-28 13-56 0z" fill="#d5233f"/><path d="M10-25l12-2 5 28H15z" fill="#b3152f"/><circle cy="-4" r="3.400"/><circle cy="12" r="3.400"/><path d="M-38-4l-34-22M-60-18l-4-14M38-4l32-26M58-20l12 0" stroke="#5a3524" stroke-width="5" stroke-linecap="round"/></g>
  </svg>`;
}

export default { faces, symbols, cap, scene, snow: true };
