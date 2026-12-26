import { avatar, connect, esc, lights, long, ordinal, symbol, theme, useTheme, weather, BULBS } from '/shared.js';
import { sound } from '/sound.js';

const $ = (s, root = document) => root.querySelector(s);
const stage = $('#stage');
$('#lights').innerHTML = lights();
const bulbs = [...document.querySelectorAll('.bulb')];
const sky = weather($('#weather'), 110);

let state = null;
let shownTheme;
let shown = ''; // which view is on the stage
let endsAt = 0;
let later = [];
const wait = (ms, fn) => later.push(setTimeout(fn, ms));
const act = (action, extra) => link.send({ t: 'control', action, ...extra });

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const candy = (inside, cls = '') => `<div class="candy ${cls}"><div class="inside">${inside}</div></div>`;

const heading = () => (state.isBonus ? 'Bonus question!' : `Question ${state.number} of ${state.total}`);

// ---------- Views ----------
const views = {
  lobby: {
    build: () => `<h1><span>Quiz time!</span><b></b></h1>
      <div class="joincard">${candy(`<img src="/qr.svg" alt="QR code to join the game"><div><h2>Scan to play</h2><p>Point your phone’s camera at the code, then tap the link.</p></div><p class="url">Or type <b>${esc(state.joinUrl.replace('http://', ''))}</b></p>`)}</div>
      <section class="guests"><h2></h2><div class="hang"></div><p class="waiting">Nobody has joined yet</p></section>
      <button class="go" hidden>Start the quiz</button>`,
    ready() { $('.go').onclick = () => act('start'); sound.startMusic(); },
    update() {
      const { players } = state;
      const title = $('.lobby h1 b');
      title.textContent = state.title;
      shrink(title);
      picker();
      const hang = $('.hang');
      $('.guests h2').textContent = players.length ? `${count(players.length, 'player')} in` : '';
      $('.waiting').hidden = players.length > 0;
      $('.go').hidden = !players.length || !state.canControl;
      hang.classList.toggle('some', players.length > 8 && players.length <= 15);
      hang.classList.toggle('many', players.length > 15);
      for (const el of [...hang.children]) if (!players.some((p) => String(p.id) === el.dataset.id)) el.remove();
      for (const p of players) {
        let el = $(`[data-id="${p.id}"]`, hang);
        if (!el) {
          el = document.createElement('button');
          el.className = 'guest';
          el.dataset.id = p.id;
          el.style.setProperty('--d', `${-(p.id % 7) * 0.7}s`);
          el.style.setProperty('--len', Math.max(4, p.name.length));
          el.title = state.canControl ? 'Click to remove this player' : '';
          el.innerHTML = `<span class="bauble">${avatar(p.avatar)}</span><span class="name">${esc(p.name)}</span>`;
          el.onclick = () => act('remove', { id: p.id });
          hang.append(el);
          sound.joined();
        }
        el.classList.toggle('away', !p.here);
      }
    },
  },

  starting: {
    build: () => `<div class="view center starting"><p>${count(state.total, 'question')}. Faster right answers score more.</p><div class="big"></div><p>Phones at the ready!</p></div>`,
    ready() { sound.stopMusic(); },
    second(n) { const el = $('.big'); el.textContent = Math.max(1, n); el.classList.remove('beat'); void el.offsetWidth; el.classList.add('beat'); sound.beep(); },
  },

  intro: {
    build: () => `<div class="count">${heading()}</div>${candy(esc(state.question), `qcard ${long(state.question, 100)}`)}`,
    ready() { sound.question(); },
  },

  question: {
    build: () => `<div class="count">${heading()}</div>${candy(esc(state.question), `qcard ${long(state.question, 100)}`)}
      <div class="tiles">${state.options.map((o, i) => tile(o, i)).join('')}</div>
      <div class="clock"><b></b><span></span></div>`,
    update() {
      const here = state.players.filter((p) => p.here);
      const done = here.filter((p) => p.answered).length;
      $('.clock span').textContent = here.length && done === here.length ? 'Everyone has answered!' : `${done} of ${here.length} answered`;
    },
    second(n) { $('.clock b').textContent = n; if (n > 0 && n < state.duration / 1000) sound.tick(n <= 5); },
  },

  reveal: {
    build: () => `<div class="count">${heading()}</div>${candy(esc(state.question), `qcard ${long(state.question, 100)}`)}
      <div class="tiles">${state.options.map((o, i) => tile(o, i, true)).join('')}</div>
      ${state.fact ? `<div class="fact ${long(state.fact, 110)}"><p>${esc(state.fact)}</p></div>` : ''}`,
    ready() { sound.reveal(); if (!state.isBonus && state.players.some((p) => p.gained > 0)) sky.confetti(70); },
  },

  leaderboard: {
    build() {
      const n = state.players.length;
      const cols = n > 16 ? 3 : n > 8 ? 2 : 1;
      const per = Math.ceil(n / cols);
      const h = cols === 3 ? 3.3 : 3.9;
      const cw = cols === 1 ? 58 : cols === 2 ? 44 : 30.5;
      this.spot = (i) => [Math.floor(i / per) * (cw + 1.6), (i % per) * (h + 0.85)];
      const before = [...state.players].sort((a, b) => a.prevRank - b.prevRank || a.id - b.id);
      return `<h2>Leaderboard</h2><div class="rows cols${cols}" style="--w:${cols * cw + (cols - 1) * 1.6}rem;--cw:${cw}rem;--h:${h}rem">${before.map((p, i) => {
        const [x, y] = this.spot(i);
        return `<div class="row" data-id="${p.id}" style="--x:${x}rem;--y:${y}rem"><span class="place">${p.prevRank}</span>${avatar(p.avatar)}<span class="who">${esc(p.name)}</span><span class="gain">${p.gained ? `+${p.gained}` : ''}</span><span class="points">${p.prevScore.toLocaleString('en')}</span></div>`;
      }).join('')}</div>`;
    },
    ready() {
      const after = [...state.players].sort((a, b) => a.rank - b.rank || a.prevRank - b.prevRank || a.id - b.id);
      wait(900, () => after.forEach((p, i) => {
        const row = $(`.row[data-id="${p.id}"]`);
        const [x, y] = views.leaderboard.spot(i);
        row.style.setProperty('--x', `${x}rem`);
        row.style.setProperty('--y', `${y}rem`);
        row.classList.toggle('first', p.rank === 1 && p.score > 0);
        $('.place', row).textContent = p.rank;
        climb($('.points', row), p.prevScore, p.score);
      }));
    },
  },

  final: {
    build() {
      const list = [...state.players].sort((a, b) => a.rank - b.rank || a.id - b.id);
      const top = list.slice(0, 3);
      const rest = list.slice(3);
      const late = state.elapsed > 9000; // page was reloaded after the big moment
      const at = (s) => `--at:${late ? 0 : s}s`;
      const bow = `<svg class="bow" viewBox="0 0 90 42" aria-hidden="true"><path d="M45 34Q10 44 6 20 8-2 45 30 82-2 84 20 80 44 45 34z" fill="var(--ribbon)"/><path d="M45 32Q22 34 18 22q8-8 27 10 19-18 27-10-4 12-27 10z" fill="#04121d" opacity=".22"/><circle cx="45" cy="32" r="8" fill="var(--ribbon)" stroke="#04121d33" stroke-width="2"/></svg>`;
      const step = (p, i) => p && `<div class="step p${i + 1}" style="${at([6.6, 3.6, 1.2][i])}">${avatar(p.avatar)}<div class="who">${esc(p.name)}</div>${bow}<div class="box"><div><span class="big">${ordinal(p.rank)}</span><small>${p.score.toLocaleString('en')}</small></div></div></div>`;
      this.late = late;
      return `<h2>${late ? 'Well played, everyone!' : 'And the winners are…'}</h2><div class="podium">${[step(top[1], 1), step(top[0], 0), step(top[2], 2)].filter(Boolean).join('')}</div>
        <div class="others ${rest.length > 10 ? 'many' : ''}" style="${at(8.4)}">${rest.map((p) => `<span>${avatar(p.avatar)}${p.rank}. ${esc(p.name)} · ${p.score.toLocaleString('en')}</span>`).join('')}</div>`;
    },
    ready() {
      partyOver = this.late;
      if (this.late) return;
      wait(9500, () => { partyOver = true; buttons(); });
      const winners = state.players.filter((p) => p.rank === 1).map((p) => p.name);
      sound.drum(6.6);
      wait(7300, () => {
        $('.final h2').textContent = winners.length === 1 ? `${winners[0]} wins!` : 'It’s a tie!';
        sound.win();
        sky.confetti(260);
        wait(1300, () => sky.confetti(200));
      });
    },
  },
};

// Shown with the news from surprise/bonus.txt.
const GIFT = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="var(--gold)"/><path d="M50 40Q24 12 20 28q0 12 30 12 30 0 30-12-4-16-30 12z" fill="none" stroke="var(--berry)" stroke-width="6" stroke-linejoin="round"/><path d="M22 52h56v32H22z" fill="#fff"/><path d="M18 39h64v14H18z" fill="#fff"/><path d="M18 53h64" stroke="#0003" stroke-width="2"/><path d="M44 39h12v45H44z" fill="var(--berry)"/></svg>`;
views.news = {
  build() {
    const n = state.news;
    return `<div class="newsart">${GIFT}</div><h2><span>${esc(n.headline)}</span></h2>${n.message ? candy(`<p>${esc(n.message)}</p>`, 'newscard') : ''}`;
  },
  ready() {
    shrink($('.news h2 span'));
    sound.news();
    for (const ms of [150, 1300, 2600, 4400, 6500, 9000]) wait(ms, () => sky.confetti(ms < 1000 ? 260 : 150));
  },
};

// Makes one line of big lettering small enough for the space it has.
function shrink(el) {
  el.style.fontSize = '';
  const { width } = getComputedStyle(el.parentElement);
  const wide = el.scrollWidth / parseFloat(width);
  if (wide > 1) el.style.fontSize = `${Math.floor(98 / wide) / 100 * parseFloat(getComputedStyle(el).fontSize)}px`;
}

function tile(text, i, reveal = false) {
  let extra = '';
  let cls = '';
  if (reveal) {
    const right = i === state.correct;
    cls = right ? 'right' : 'wrong';
    if (right) extra = `<svg class="tick" viewBox="0 0 40 40" role="img" aria-label="Right answer"><circle cx="20" cy="20" r="19" fill="#fff"/><path d="M11 21l6.500 6.500L30 14" fill="none" stroke="#147a57" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const picked = state.players.filter((p) => p.pick === i);
    const faces = picked.slice(0, 8).map((p, k) => avatar(p.avatar).replace('class="avatar"', `class="avatar" style="--i:${k}"`)).join('');
    if (picked.length) extra += `<div class="pickers">${faces}<i>${picked.length}</i></div>`;
  }
  return `<div class="tile t${i} ${cls}" style="--i:${i}">${theme.cap}${symbol(i)}<span class="${long(text, 32)}">${esc(text)}</span>${extra}</div>`;
}

function climb(el, from, to) {
  const t0 = performance.now();
  (function step(now) {
    const t = Math.min(1, Math.max(0, (now - t0) / 900));
    el.textContent = Math.round(from + (to - from) * t).toLocaleString('en');
    if (t < 1 && el.isConnected) requestAnimationFrame(step);
  })(t0);
}

// ---------- The surprise video ----------
const film = $('#film');
let partyOver = false; // the winner gets a moment before the video button appears
const watching = () => document.body.classList.contains('watching');
function openFilm() {
  sound.hold(true);
  document.body.classList.add('watching');
  if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
  film.currentTime = 0;
  film.play().catch(() => {
    if (!watching()) return; // closed before it started
    closeFilm();
    notice('This video could not play. Try saving it again as an MP4 (H.264).');
    setTimeout(() => notice(''), 8000);
  });
}
function closeFilm() {
  document.body.classList.remove('watching');
  film.pause();
  sound.hold(false);
  if (state?.phase === 'lobby') sound.startMusic();
}
// The video fades to black, so go back a moment and keep its last picture up.
film.onended = () => { film.currentTime = Math.max(0, film.duration - 2.5); };

// ---------- Drawing ----------
function show(next) {
  state = next;
  if (state.theme !== shownTheme) {
    shownTheme = state.theme;
    useTheme(shownTheme);
    sound.useTheme(shownTheme);
    $('#scene').innerHTML = theme.scene('xMidYMax');
  }
  endsAt = performance.now() + state.left;
  const view = views[state.phase];
  const key = `${state.phase}:${state.number}`;
  if (key !== shown) {
    shown = key;
    later.forEach(clearTimeout);
    later = [];
    lastSecond = null;
    stage.innerHTML = `<div class="view ${state.phase} ${state.phase === 'leaderboard' ? 'board' : ''}">${view.build()}</div>`;
    view.ready?.();
    if (state.phase === 'lobby' || state.phase === 'starting') showButtons();
  }
  view.update?.();
  buttons();
}

function buttons() {
  const c = state.canControl;
  const waits = state.phase === 'reveal' || state.phase === 'leaderboard';
  const over = state.phase === 'final' || state.phase === 'news';
  $('#pick').hidden = !c || state.phase !== 'lobby';
  $('#next').hidden = !c || !(waits || over);
  $('#next').textContent = over ? 'Play again' : 'Next';
  $('#bonus').hidden = !state.bonusReady;
  $('#watch').hidden = !state.videoReady || (state.phase === 'final' && !partyOver);
  if (state.videoReady && !film.src) film.src = '/surprise-video'; // starts loading, so it plays at once
  $('#auto').hidden = !c || over || state.isBonus || state.phase === 'lobby';
  $('#auto').textContent = state.auto ? 'Pause after this' : 'Resume';
}

let lastSecond = null;
function frame() {
  if (state) {
    const left = Math.max(0, endsAt - performance.now());
    const timed = state.phase === 'question';
    const lit = timed ? Math.ceil((left / state.duration) * BULBS) : BULBS;
    bulbs.forEach((b, i) => b.classList.toggle('off', i >= lit));
    $('.lights').classList.toggle('hurry', (timed && left < 5000) || state.phase === 'news');
    const second = Math.ceil(left / 1000);
    if (second !== lastSecond) { lastSecond = second; views[state.phase].second?.(second); }
  }
  requestAnimationFrame(frame);
}

// ---------- Host buttons ----------
function picker() {
  const box = $('#quiz');
  const list = state.quizzes || [];
  const key = JSON.stringify(list);
  if (box.dataset.list !== key) {
    box.dataset.list = key;
    box.innerHTML = list.map((q) => `<option value="${esc(q.id)}">${esc(q.title)}${q.broken ? ' (needs fixing)' : ` (${q.count})`}</option>`).join('');
  }
  box.value = state.quizId;
}
$('#quiz').onchange = (e) => { act('quiz', { id: e.target.value }); e.target.blur(); };
const next = () => {
  if (!state?.canControl) return;
  if (state.phase === 'lobby') act('start');
  else act('next');
};
let quiet;
function showButtons() {
  $('#controls').classList.remove('quiet');
  clearTimeout(quiet);
  quiet = setTimeout(() => { if (state?.phase !== 'lobby') $('#controls').classList.add('quiet'); }, 3000);
}
addEventListener('mousemove', showButtons);

// Stops the laptop going to sleep in the middle of a game.
const stayAwake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); };
document.addEventListener('visibilitychange', stayAwake);
stayAwake();

const label = () => { $('#sound').textContent = !sound.on ? 'Sound off' : sound.blocked ? 'Turn on sound' : 'Sound on'; };
async function wake() {
  if (!sound.blocked) return false;
  await sound.unlock();
  label();
  if (state?.phase === 'lobby') sound.startMusic();
  return true;
}
$('#next').onclick = () => (['final', 'news'].includes(state.phase) ? act('again') : next());
$('#bonus').onclick = () => act('bonus');
$('#watch').onclick = openFilm;
$('#closefilm').onclick = closeFilm;
// Otherwise the space bar would press the last clicked button again.
$('#controls').addEventListener('click', () => document.activeElement?.blur());
$('#auto').onclick = () => act('auto');
$('#sound').onclick = async (e) => {
  e.stopPropagation();
  if (await wake()) return;
  sound.toggle();
  label();
  if (sound.on && state?.phase === 'lobby') sound.startMusic();
};
$('#full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
document.addEventListener('fullscreenchange', () => { $('#full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
addEventListener('click', wake);
addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey) return;
  wake();
  if (watching()) {
    if (e.key === 'Escape') closeFilm();
    return; // no other key can interrupt the video
  }
  if ((e.key === ' ' || e.key === 'ArrowRight') && !['BUTTON', 'SELECT'].includes(e.target.tagName)) { e.preventDefault(); next(); }
});
label();

const notice = (text) => { $('#notice').textContent = text; $('#notice').hidden = !text; };
const link = connect({
  onOpen: () => link.send({ t: 'screen' }),
  onMessage: (m) => {
    if (m.t === 'state') show(m);
    if (m.t === 'problem') { notice(m.text); setTimeout(() => notice(''), 8000); }
  },
  onStatus: (ok) => notice(ok ? '' : 'Lost the connection to the game. Trying again…'),
});
requestAnimationFrame(frame);
