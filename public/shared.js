import christmas from './themes/christmas.js';
import party from './themes/party.js';

// Artwork and helpers used by both the big screen and the phones.

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Longer text gets smaller type. What fits is set by LIMITS in src/quiz.js.
export const long = (s, most) => (s.length > most ? 'long' : '');
export const ordinal = (n) => {
  const tail = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
  return `${n}${tail}`;
};

// ---------- Themes ----------
// To add one, copy a file in themes/, list it here and in THEMES in src/quiz.js, and give it colours in base.css.
const THEMES = { party, christmas };
export let theme = party;
export function useTheme(name) {
  theme = THEMES[name] || party;
  document.documentElement.dataset.theme = name;
}

const FACES = Object.assign({}, ...Object.values(THEMES).map((t) => t.faces));
export const avatars = () => Object.entries(theme.faces).map(([id, [label]]) => ({ id, label }));
let clip = 0;
export function avatar(id) {
  const [, bg, art] = FACES[id] || Object.values(theme.faces)[0];
  const c = `av${clip++}`;
  return `<svg class="avatar" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="${c}"><circle cx="50" cy="50" r="50"/></clipPath>
    <g clip-path="url(#${c})"><rect width="100" height="100" fill="${bg}"/>${art}</g></svg>`;
}

export const symbol = (i) => `<svg class="symbol" viewBox="0 0 40 40" aria-hidden="true">${theme.symbols[i]}</svg>`;

// ---------- Fairy lights ----------
export const BULBS = 20;
const BULB_COLOURS = ['#ff4a5f', '#ffc53d', '#3ddc97', '#5cc8ff', '#ff9a4a'];
export function lights() {
  const swag = 400;
  const drop = (x) => { const t = (x % swag) / swag; return 6 + 46 * 4 * t * (1 - t); };
  let wire = 'M0 6';
  for (let i = 0; i < 4; i++) wire += `Q${i * swag + 200} 98 ${(i + 1) * swag} 6`;
  let bulbs = '';
  for (let i = 0; i < BULBS; i++) {
    const x = 40 + i * 80;
    const t = (x % swag) / swag;
    const tilt = (Math.atan((184 * (1 - 2 * t)) / swag) * 180) / Math.PI;
    const c = BULB_COLOURS[i % BULB_COLOURS.length];
    bulbs += `<g class="bulb" style="--c:${c};--d:${((i * 7) % 11) * 0.23}s" transform="translate(${x} ${drop(x)}) rotate(${tilt * 0.5})">
      <circle class="glow" cy="24" r="44" fill="url(#g${i % 5})"/>
      <rect x="-5.500" y="-3" width="11" height="12" rx="2.500" fill="var(--pine)"/>
      <path class="glass" d="M-6 9h12q8 9 6 18-2 9-12 17-10-8-12-17-2-9 6-18z"/><path class="shine" d="M-6 16q-3 6-1 12" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/></g>`;
  }
  const glows = BULB_COLOURS.map((c, i) => `<radialGradient id="g${i}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('');
  return `<svg class="lights" viewBox="0 0 1600 120" aria-hidden="true"><defs>${glows}</defs><path d="${wire}" fill="none" stroke="var(--ice)" stroke-opacity=".5" stroke-width="4"/>${bulbs}</svg>`;
}

// ---------- Falling snow and confetti ----------
export function weather(canvas, flakes) {
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paper = ['#ff4a5f', '#ffc53d', '#3ddc97', '#5cc8ff', '#fff'];
  let w = 0, h = 0, snow = [], bits = [], last = performance.now();
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  addEventListener('resize', size);
  for (let i = 0; i < flakes; i++) snow.push({ x: Math.random(), y: Math.random(), z: 0.35 + Math.random() * 0.65, s: Math.random() * 6 });
  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    const unit = Math.max(w, h) / 900;
    for (const f of theme.snow ? snow : []) {
      if (!calm) { f.y += dt * 0.055 * f.z * 1.4; f.s += dt; }
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      ctx.globalAlpha = 0.35 + f.z * 0.5;
      ctx.beginPath();
      ctx.arc(f.x * w + Math.sin(f.s) * 14 * f.z, f.y * h, 3.4 * f.z * unit, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    bits = bits.filter((b) => b.y < h + 30);
    for (const b of bits) {
      b.vy += dt * 520; b.vx *= 0.992; b.vy = Math.min(b.vy, 230 + b.r * 9);
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.scale(1, Math.cos(b.a * 1.7));
      ctx.fillStyle = b.c; ctx.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2); ctx.restore();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
  return {
    confetti(n = 160) {
      if (calm) return;
      for (let i = 0; i < n; i++) {
        const left = i % 2 === 0;
        bits.push({ x: left ? -10 : w + 10, y: h * (0.55 + Math.random() * 0.2), vx: (left ? 1 : -1) * w * (0.15 + Math.random() * 0.75), vy: -h * (0.5 + Math.random() * 0.75), a: Math.random() * 6, va: -6 + Math.random() * 12, r: 5 + Math.random() * 6, c: paper[i % paper.length] });
      }
    },
  };
}

// ---------- Connection that repairs itself ----------
export function connect({ onOpen, onMessage, onStatus, onEnd }) {
  let ws, retry, stopped = false, hiddenAt = 0;
  function open() {
    clearTimeout(retry);
    if (stopped) return;
    const mine = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
    ws = mine;
    mine.onopen = () => { onStatus(true); onOpen(); };
    mine.onmessage = (e) => { if (ws === mine) onMessage(JSON.parse(e.data)); };
    mine.onclose = (e) => {
      if (ws !== mine) return;
      if (e.code === 4001 || e.code === 4002) { stopped = true; return onEnd?.(e.code); }
      onStatus(false);
      retry = setTimeout(open, 1000);
    };
  }
  // A locked phone can wake up with a dead connection that still looks open.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 1500 && !stopped) { const old = ws; ws = null; old?.close(); open(); }
  });
  open();
  return {
    send: (data) => ws?.readyState === 1 && ws.send(JSON.stringify(data)),
    restart: () => { stopped = false; open(); },
  };
}
