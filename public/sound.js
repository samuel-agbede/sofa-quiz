// Small music-box synth, so there are no audio files to load.
let ctx, out, noise, loopTimer, on = true, held = false;
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => 440 * 2 ** ((NOTE[n[0]] + (n.includes('#') ? 1 : 0) + 12 * (Number(n.at(-1)) + 1) - 69) / 12);
const tune = (s) => s.trim().split(/\s+/).map((x) => { const [n, d] = x.split(':'); return [n, Number(d || 1)]; });

// All of these tunes are old enough to be in the public domain.
const DECK = `G5:1.5 F5:.5 E5 D5 C5 D5 E5 C5 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5 B4 C5:2`;
const TUNES = {
  party: {
    lobby: [
      // Ode to Joy
      { beat: 0.4, notes: tune(`E5 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 E5:1.5 D5:.5 D5:2 E5 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 D5:1.5 C5:.5 C5:2 D5 D5 E5 C5 D5 E5:.5 F5:.5 E5 C5 D5 E5:.5 F5:.5 E5 D5 C5 D5 G4:2 E5 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 D5:1.5 C5:.5 C5:2`) },
      // When the Saints Go Marching In
      { beat: 0.34, notes: tune(`C5 E5 F5 G5:5 C5 E5 F5 G5:5 C5 E5 F5 G5:2 E5:2 C5:2 E5:2 D5:5 E5 E5 D5 C5:3 C5 E5:2 G5:2 G5 F5:4 E5 F5 G5:2 E5:2 C5:2 D5:2 C5:4`) },
    ],
    // For He's a Jolly Good Fellow
    win: { beat: 0.2, notes: tune(`C5 E5:2 E5 E5 D5 E5 F5:3 E5:2 E5 D5:2 D5 D5 C5 D5 E5:3 C5:2 C5 E5:2 E5 E5 D5 E5 F5:3 A5:2 A5 G5 G5 G5 F5:2 D5 C5:5`) },
  },
  christmas: {
    // Deck the Halls, then Jingle Bells
    lobby: [
      { beat: 0.4, notes: tune(`${DECK} ${DECK} D5:1.5 E5:.5 F5 D5 E5:1.5 F5:.5 G5 D5 E5:.5 F#5:.5 G5 A5:.5 B5:.5 C6 B5 A5 G5:2 G5:1.5 F5:.5 E5 D5 C5 D5 E5 C5 A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 E5 D5 C5:2`) },
      { beat: 0.34, notes: tune(`E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 E5 D5 D5 E5 D5:2 G5:2 E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 G5 G5 F5 D5 C5:4`) },
    ],
    // We Wish You a Merry Christmas
    win: { beat: 0.34, notes: tune(`G4 C5 C5:.5 D5:.5 C5:.5 B4:.5 A4 A4 A4 D5 D5:.5 E5:.5 D5:.5 C5:.5 B4 G4 G4 E5 E5:.5 F5:.5 E5:.5 D5:.5 C5 A4 G4:.5 G4:.5 A4 D5 B4 C5:3`) },
  },
};
let tunes = TUNES.party;

function bell(freq, at, level = 0.16, long = 1.3) {
  for (const [mult, gain, len] of [[1, 1, long], [2, 0.35, long * 0.6], [4.02, 0.16, long * 0.3]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq * mult;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level * gain, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(out);
    o.start(at); o.stop(at + len + 0.05);
  }
}
function hiss(at, len, level) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  s.buffer = noise; f.type = 'highpass'; f.frequency.value = 5500;
  g.gain.setValueAtTime(level, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  s.connect(f).connect(g).connect(out); s.start(at, Math.random()); s.stop(at + len);
}
const ready = () => on && !held && ctx?.state === 'running';
// Swapping the output silences notes that are already scheduled.
function cut() {
  clearTimeout(loopTimer); loopTimer = null;
  const old = out;
  old.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  setTimeout(() => old.disconnect(), 1200);
  out = ctx.createGain(); out.gain.value = on ? 1 : 0; out.connect(ctx.destination);
}
function play({ beat, notes }, level, oct = 1) {
  let at = ctx.currentTime + 0.08;
  for (const [n, d] of notes) { bell(hz(n) * oct, at, level); at += d * beat; }
  return at - ctx.currentTime;
}

export const sound = {
  get on() { return on; },
  get blocked() { return !ctx || ctx.state !== 'running'; },
  async unlock() {
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    out.gain.value = on ? 1 : 0;
    await ctx.resume();
  },
  toggle() { on = !on; if (out) out.gain.value = on ? 1 : 0; },
  useTheme(name) {
    tunes = TUNES[name] || TUNES.party;
    if (loopTimer) { this.stopMusic(); this.startMusic(); }
  },
  startMusic() {
    if (loopTimer || !ready()) return;
    let i = 0;
    const go = () => { loopTimer = setTimeout(go, (play(tunes.lobby[i++ % tunes.lobby.length], 0.07) + 1) * 1000); };
    out.gain.cancelScheduledValues(0); out.gain.value = 1;
    go();
  },
  stopMusic() { if (loopTimer) cut(); },
  // Keeps the game silent while the surprise video plays.
  hold(yes) { held = yes; if (yes && ctx) cut(); },
  beep() { if (ready()) bell(hz('G5'), ctx.currentTime, 0.14, 0.5); },
  question() { if (ready()) ['C5', 'E5', 'G5'].forEach((n, i) => bell(hz(n), ctx.currentTime + i * 0.11, 0.15)); },
  tick(hurry) { if (ready()) { hiss(ctx.currentTime, 0.07, hurry ? 0.3 : 0.12); if (hurry) bell(hz('C6'), ctx.currentTime, 0.07, 0.25); } },
  joined() { if (ready()) { hiss(ctx.currentTime, 0.25, 0.14); bell(hz('E6'), ctx.currentTime, 0.1, 0.7); } },
  reveal() { if (ready()) ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, i) => { bell(hz(n), ctx.currentTime + i * 0.09, 0.15, 1.8); hiss(ctx.currentTime + i * 0.09, 0.12, 0.12); }); },
  news() { if (ready()) { this.reveal(); setTimeout(() => this.win(), 1500); } },
  drum(len) { if (ready()) for (let t = 0; t < len; t += 0.055) hiss(ctx.currentTime + t, 0.06, 0.04 + 0.12 * (t / len)); },
  win() { if (ready()) { play(tunes.win, 0.17); play(tunes.win, 0.06, 0.5); } },
};
