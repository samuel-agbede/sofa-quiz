import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes, randomInt } from 'node:crypto';
import { pipeline } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { LEVELS, listQuizzes, parseQuiz } from './quiz.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');
export const OWN_QUIZZES = path.resolve('my-quizzes');
const FOLDERS = [{ name: 'my-quizzes', dir: OWN_QUIZZES }, { name: 'quizzes', dir: path.join(ROOT, 'quizzes') }];
const BONUS_FILE = path.resolve('surprise', 'bonus.txt'); // both optional, see the README
const VIDEO_FILE = path.resolve('surprise', 'video.mp4');

// ---------- Settings ----------
const SPEED = Number(process.env.SPEED) || 1; // the tests run faster than real time
const seconds = (n) => (n * 1000) / SPEED;
const TIME = {
  starting: seconds(6),
  intro: seconds(4),
  question: seconds(20),
  reveal: seconds(10),
  leaderboard: seconds(7),
  bonusReveal: seconds(4.5),
};
const MIX = { easy: 0.4, medium: 0.4, hard: 0.2 }; // used when a quiz gives its questions levels
const GRACE_MS = 400; // allow for Wi-Fi delay on last-moment taps
const MAX_PLAYERS = 24;
const MAX_NAME = 14;
let perGame = 10;
let port = 2512;
let address = '';

// ---------- Questions ----------
let quizzes = [];
let quiz = null; // the one that plays next

// General Knowledge comes first, so it is the one that plays unless you pick another.
export function allQuizzes() {
  const list = listQuizzes(FOLDERS);
  const first = list.filter((q) => q.id === 'quizzes/general-knowledge.txt');
  return [...first, ...list.filter((q) => !first.includes(q))];
}

function loadQuizzes() {
  quizzes = allQuizzes();
  quiz = quizzes.find((q) => q.id === quiz?.id) || quizzes.find((q) => !q.problem) || null;
}

function chooseQuiz(id) {
  loadQuizzes(); // so edits to a file count without a restart
  const next = quizzes.find((q) => q.id === id);
  if (!next) return;
  if (next.problem) throw new Error(next.problem);
  quiz = next;
}

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const played = new Set(); // questions already used since the server started

function pickQuestions() {
  chooseQuiz(quiz?.id);
  if (!quiz) throw new Error('There are no quizzes to play.');
  const all = quiz.questions;
  const total = Math.min(perGame, all.length);
  if (all.filter((q) => !played.has(q.question)).length < total) all.forEach((q) => played.delete(q.question));
  const pool = shuffle(all.filter((q) => !played.has(q.question)));
  let chosen = [];
  if (all.every((q) => q.level)) {
    // Easy ones first, then harder.
    for (const level of LEVELS) chosen.push(...pool.filter((q) => q.level === level).slice(0, Math.round(total * MIX[level])));
    chosen.push(...pool.filter((q) => !chosen.includes(q)));
    chosen = chosen.slice(0, total).sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
  } else {
    // Without levels, keep the order they were written in.
    chosen = pool.slice(0, total).sort((a, b) => all.indexOf(a) - all.indexOf(b));
  }
  return chosen.map((q) => {
    const options = shuffle(q.options.map((text, i) => ({ text, right: i === q.answer })));
    return { text: q.question, fact: q.fact, options: options.map((o) => o.text), correct: options.findIndex((o) => o.right) };
  });
}

// ---------- Game ----------
const game = {
  phase: 'lobby', phaseStart: Date.now(), phaseMs: 0,
  auto: true, questions: [], index: -1, timer: null,
  bonus: null, finished: false,
};
const players = new Map(); // secret token -> player
const screens = new Set();
let nextPid = 1;

const current = () => game.bonus || game.questions[game.index];
const isLast = () => game.index >= game.questions.length - 1;

function enter(phase, ms = 0, then = null) {
  clearTimeout(game.timer);
  Object.assign(game, { phase, phaseStart: Date.now(), phaseMs: ms, timer: null, then });
  schedule();
  broadcast();
}

// Reveal and leaderboard only move on by themselves while auto is on.
function schedule() {
  clearTimeout(game.timer);
  const waits = game.phase === 'reveal' || game.phase === 'leaderboard';
  if (!game.then || (waits && !game.auto && !game.bonus)) return;
  const grace = game.phase === 'question' ? GRACE_MS : 0;
  const left = Math.max(0, game.phaseStart + game.phaseMs + grace - Date.now());
  game.timer = setTimeout(game.then, left);
}

function start() {
  if (game.phase !== 'lobby' || players.size === 0) return;
  const questions = pickQuestions();
  questions.forEach((q) => played.add(q.text));
  game.questions = questions;
  game.index = -1;
  game.bonus = null;
  for (const p of players.values()) Object.assign(p, { score: 0, prevScore: 0, gained: 0, streak: 0, pick: null, rank: 1, prevRank: 1 });
  enter('starting', TIME.starting, nextQuestion);
}

function nextQuestion() {
  game.index++;
  for (const p of players.values()) Object.assign(p, { pick: null, gained: 0 });
  enter('intro', TIME.intro, () => enter('question', TIME.question, reveal));
}

// The surprises are optional. Neither changes the scores, only the host's buttons
// start them, and nothing about them is sent to any screen before then.
const gameOver = () => game.phase === 'final' || (game.phase === 'lobby' && game.finished);
const videoReady = () => gameOver() && fs.existsSync(VIDEO_FILE);
const bonusReady = () => gameOver() && fs.existsSync(BONUS_FILE);

function startBonus() {
  if (!bonusReady()) return;
  let b;
  try { [b] = parseQuiz(fs.readFileSync(BONUS_FILE, 'utf8')).questions; } catch (err) { throw new Error(`surprise/bonus.txt: ${err.message}`); }
  game.bonus = {
    text: b.question, options: b.options, correct: b.answer,
    news: { headline: b.headline || 'Surprise!', message: b.message || '' },
  };
  for (const p of players.values()) Object.assign(p, { pick: null, gained: 0 });
  enter('intro', TIME.intro, () => enter('question', TIME.question, bonusReveal));
}

// Looks like any other answer for a few seconds, then the news takes over.
function bonusReveal() {
  if (game.phase === 'question') enter('reveal', TIME.bonusReveal, () => enter('news'));
}

function answer(player, option) {
  if (game.phase !== 'question' || player.pick !== null) return;
  if (!Number.isInteger(option) || option < 0 || option >= current().options.length) return;
  const used = Math.min(Date.now() - game.phaseStart, game.phaseMs);
  player.pick = option;
  // Right answers earn 500 points plus up to 500 more for speed.
  player.pending = option === current().correct ? Math.round(500 + 500 * (1 - used / game.phaseMs)) : 0;
  broadcast();
  revealIfAllIn();
}

function revealIfAllIn() {
  if (game.phase !== 'question') return;
  const here = [...players.values()].filter((p) => p.ws);
  if (here.length && here.every((p) => p.pick !== null)) {
    clearTimeout(game.timer);
    game.timer = setTimeout(game.then, 1100 / SPEED);
  }
}

function rank(key, into) {
  const list = [...players.values()].sort((a, b) => b[key] - a[key]);
  list.forEach((p, i) => {
    p[into] = i > 0 && list[i - 1][key] === p[key] ? list[i - 1][into] : i + 1;
  });
}

function reveal() {
  if (game.phase !== 'question') return;
  for (const p of players.values()) {
    p.prevScore = p.score;
    p.gained = p.pick === null ? 0 : p.pending;
    p.score += p.gained;
    p.streak = p.gained > 0 ? p.streak + 1 : 0;
  }
  rank('prevScore', 'prevRank');
  rank('score', 'rank');
  enter('reveal', TIME.reveal, afterReveal);
}

function afterReveal() {
  if (!isLast()) return enter('leaderboard', TIME.leaderboard, nextQuestion);
  game.finished = true;
  enter('final');
}

function backToLobby() {
  for (const p of players.values()) Object.assign(p, { score: 0, prevScore: 0, gained: 0, streak: 0, pick: null });
  game.questions = [];
  game.index = -1;
  game.bonus = null;
  loadQuizzes();
  enter('lobby');
}

// ---------- What each device is told ----------
// The right answer is only ever sent once the reveal starts.
function common() {
  const elapsed = Date.now() - game.phaseStart;
  const state = {
    t: 'state', phase: game.phase, elapsed,
    left: Math.max(0, game.phaseMs - elapsed), duration: game.phaseMs,
    number: game.index + 1, total: game.questions.length,
    title: quiz?.title || 'Sofa Quiz', theme: quiz?.theme || 'party',
  };
  const q = current();
  if (q && ['intro', 'question', 'reveal'].includes(game.phase)) {
    state.question = q.text;
    if (game.phase !== 'intro') state.options = q.options;
    if (game.phase === 'reveal') state.correct = q.correct;
    state.isBonus = Boolean(game.bonus);
  }
  if (game.phase === 'news') state.news = game.bonus.news;
  return state;
}

function screenState(ws) {
  const showScores = ['reveal', 'leaderboard', 'final'].includes(game.phase);
  const state = common();
  state.auto = game.auto;
  state.canControl = ws.canControl;
  state.joinUrl = joinUrl();
  if (ws.canControl && game.phase === 'lobby') {
    state.quizId = quiz?.id;
    state.quizzes = quizzes.map((q) => ({ id: q.id, title: q.title, count: q.questions.length, broken: Boolean(q.problem) }));
  }
  state.bonusReady = ws.canControl && bonusReady();
  state.videoReady = ws.canControl && videoReady();
  if (game.phase === 'reveal') state.fact = current().fact;
  state.players = [...players.values()].map((p) => ({
    id: p.pid, name: p.name, avatar: p.avatar, here: Boolean(p.ws),
    answered: p.pick !== null,
    ...(showScores && {
      pick: p.pick, score: p.score, prevScore: p.prevScore, gained: p.gained,
      rank: p.rank, prevRank: p.prevRank, streak: p.streak,
    }),
  }));
  return state;
}

function phoneState(p) {
  const state = common();
  state.me = { name: p.name, avatar: p.avatar, pick: p.pick };
  if (['reveal', 'leaderboard', 'final'].includes(game.phase)) {
    Object.assign(state.me, { score: p.score, gained: p.gained, rank: p.rank, streak: p.streak });
  }
  state.playerCount = players.size;
  return state;
}

function send(ws, data) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(data));
}

function broadcast() {
  for (const ws of screens) send(ws, screenState(ws));
  for (const p of players.values()) send(p.ws, phoneState(p));
}

// ---------- Messages from devices ----------
function attach(ws, player) {
  if (player.ws && player.ws !== ws) player.ws.close(4001, 'opened elsewhere');
  player.ws = ws;
  ws.player = player;
}

function join(ws, msg) {
  if (ws.player) return;
  const name = String(msg.name ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  if (!name) return send(ws, { t: 'joinError', text: 'Type a name first.' });
  const avatar = /^[a-z]{1,20}$/.test(msg.avatar) ? msg.avatar : '';

  const same = [...players.values()].find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (same?.ws) return send(ws, { t: 'joinError', text: `Someone is already playing as ${same.name}. Try another name.` });

  let player = same;
  if (player) {
    players.delete(player.token); // the same person coming back on a new browser
    player.avatar = avatar;
  } else {
    if (players.size >= MAX_PLAYERS) return send(ws, { t: 'joinError', text: `The game is full (${MAX_PLAYERS} players).` });
    player = { pid: nextPid++, name, avatar, score: 0, prevScore: 0, gained: 0, streak: 0, pick: null, pending: 0, rank: players.size + 1, prevRank: players.size + 1 };
  }
  player.token = randomBytes(16).toString('hex');
  players.set(player.token, player);
  attach(ws, player);
  send(ws, { t: 'joined', token: player.token });
  rank('score', 'rank');
  broadcast();
}

function control(msg) {
  switch (msg.action) {
    case 'start': return start();
    case 'next':
      if (game.phase === 'reveal' || game.phase === 'leaderboard') game.then();
      return;
    case 'auto':
      game.auto = !game.auto;
      schedule();
      revealIfAllIn();
      return broadcast();
    case 'again':
      if (game.phase === 'final' || game.phase === 'news') backToLobby();
      return;
    case 'bonus': return startBonus();
    case 'quiz':
      if (game.phase !== 'lobby') return;
      try { chooseQuiz(msg.id); } finally { broadcast(); }
      return;
    case 'remove': {
      if (game.phase !== 'lobby') return;
      const p = [...players.values()].find((x) => x.pid === msg.id);
      if (!p) return;
      players.delete(p.token);
      p.ws?.close(4002, 'removed');
      return broadcast();
    }
  }
}

function onMessage(ws, raw) {
  let msg;
  try { msg = JSON.parse(raw); } catch { return; }
  if (!msg || typeof msg !== 'object') return;
  if (msg.t === 'screen') {
    screens.add(ws);
    if (game.phase === 'lobby') loadQuizzes();
    send(ws, screenState(ws));
  } else if (msg.t === 'hello') {
    const player = players.get(String(msg.token));
    if (!player) return send(ws, { t: 'needJoin', title: quiz?.title, theme: quiz?.theme });
    attach(ws, player);
    broadcast();
  } else if (msg.t === 'join') {
    join(ws, msg);
  } else if (msg.t === 'answer' && ws.player) {
    answer(ws.player, msg.option);
  } else if (msg.t === 'control' && screens.has(ws) && ws.canControl) {
    try {
      control(msg);
    } catch (err) {
      console.error(err.message);
      send(ws, { t: 'problem', text: err.message });
    }
  }
}

// ---------- Network ----------
function localAddress() {
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list) {
      if (a.family !== 'IPv4' || a.internal) continue;
      const home = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address);
      // Real Wi-Fi and cable connections first, ahead of virtual ones like Docker or a VPN.
      if (home) found.push({ address: a.address, score: /^(en|eth|wl|wi-?fi)/i.test(name) ? 0 : 1 });
    }
  }
  return found.sort((a, b) => a.score - b.score)[0]?.address || 'localhost';
}
const joinUrl = () => address || `http://${localAddress()}:${port}`;

// Only a browser on this laptop may press Start or open the video. A tunnel or proxy
// also connects from this laptop, so its visitors are told apart by their headers.
const onLaptop = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
  && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '')
  && !['x-forwarded-for', 'x-forwarded-host', 'x-real-ip', 'forwarded', 'via'].some((h) => h in req.headers);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml',
};
// Sent in pieces, because browsers ask for parts of a video as they need them.
function sendVideo(req, res) {
  const { size } = fs.statSync(VIDEO_FILE);
  const [, from, to] = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '') || [];
  const start = Number(from || 0);
  const end = Math.min(to ? Number(to) : size - 1, size - 1);
  if (start > end) {
    res.writeHead(416, { 'Content-Range': `bytes */${size}` });
    return res.end();
  }
  res.writeHead(from ? 206 : 200, {
    'Content-Type': 'video/mp4', 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache',
    ...(from && { 'Content-Range': `bytes ${start}-${end}/${size}` }),
  });
  pipeline(fs.createReadStream(VIDEO_FILE, { start, end }), res, () => {});
}

const PAGES = { '/': '/index.html', '/screen': '/screen.html' };

const server = http.createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (url === '/qr.svg') {
      const svg = await QRCode.toString(joinUrl(), { type: 'svg', margin: 0, color: { dark: '#1a1230', light: '#0000' } });
      res.writeHead(200, { 'Content-Type': TYPES['.svg'], 'Cache-Control': 'no-store' });
      return res.end(svg);
    }
    // Only the laptop can open the video, so nobody finds it on their phone first.
    if (url === '/surprise-video' && onLaptop(req)) return sendVideo(req, res);
    const file = path.join(PUBLIC, PAGES[url] || url);
    if (!file.startsWith(PUBLIC + path.sep)) throw new Error('outside public');
    const body = await fs.promises.readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
});

const wss = new WebSocketServer({
  server,
  maxPayload: 2048,
  verifyClient: ({ req, origin }) => !origin || origin.replace(/^https?:\/\//, '') === req.headers.host,
});

wss.on('error', () => {}); // startServer deals with a port that is already in use
wss.on('connection', (ws, req) => {
  // Only the laptop running the game can press Start, Next and so on.
  ws.canControl = onLaptop(req);
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', (raw) => onMessage(ws, raw));
  ws.on('close', () => {
    screens.delete(ws);
    if (ws.player?.ws === ws) {
      ws.player.ws = null;
      broadcast();
      revealIfAllIn();
    }
  });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 5000).unref();

// Tries the next few ports if the usual one is taken.
export async function startServer(options = {}) {
  port = options.port ?? port;
  perGame = options.questions ?? perGame;
  address = options.address ?? '';
  if (options.seconds) TIME.question = seconds(options.seconds);
  loadQuizzes();
  if (options.quiz) chooseQuiz(options.quiz);
  for (let tries = 0; ; tries++) {
    try {
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, '0.0.0.0', () => { server.off('error', reject); resolve(); });
      });
      break;
    } catch (err) {
      if (err.code !== 'EADDRINUSE' || tries === 9) throw err;
      port++;
    }
  }
  port = server.address().port;
  return { screenUrl: `http://localhost:${port}/screen`, joinUrl: joinUrl(), problems: quizzes.filter((q) => q.problem).map((q) => q.problem) };
}
