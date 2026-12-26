import { avatar, avatars, connect, esc, long, ordinal, symbol, theme, useTheme, weather } from '/shared.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');
weather($('#weather'), 28);

// Private browsing can refuse storage. The game still works, but a refresh means joining again.
const memory = {};
const store = {
  get: (k) => { try { return localStorage.getItem(`quiz-${k}`); } catch { return memory[k]; } },
  set: (k, v) => { memory[k] = v; try { localStorage.setItem(`quiz-${k}`, v); } catch { /* see above */ } },
};

let state = null;
let title = 'Sofa Quiz';
let shownTheme;
function dress(m) {
  title = m.title || title;
  if (m.theme === shownTheme) return;
  shownTheme = m.theme;
  useTheme(shownTheme);
  $('#scene').innerHTML = theme.scene('xMaxYMax');
}
let shown = '';
let endsAt = 0;
let finalTimer;

const symbolTile = (i, text) => `<div class="answerwas tile t${i}">${symbol(i)}<span class="${long(text, 32)}">${esc(text)}</span></div>`;
const shade = (kind = '') => `<div class="shade ${kind}"></div>`;
const mid = (cls, html, kind) => `${shade(kind)}<div class="mid ${cls}" style="position:relative">${html}</div>`;
const points = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'point' : 'points'}`;

function joinForm(error = '') {
  shown = 'join';
  state = null;
  const typed = $('#name')?.value ?? store.get('name') ?? '';
  const faces = avatars();
  const wanted = $('input[name=face]:checked')?.value ?? store.get('avatar');
  const chosen = (faces.find((a) => a.id === wanted) || faces[Math.floor(Math.random() * faces.length)]).id;
  app.innerHTML = `<form class="join"><h1>${esc(title)}</h1>
    <div class="card"><label for="name">Your name or team name</label>
      <input id="name" type="text" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${esc(typed)}">
      <p class="error" role="alert" ${error ? '' : 'hidden'}>${esc(error)}</p>
      <fieldset><legend>Pick your character</legend><div class="faces">${faces.map((a) => `<label><input type="radio" name="face" value="${a.id}" aria-label="${a.label}" ${a.id === chosen ? 'checked' : ''}>${avatar(a.id)}</label>`).join('')}</div></fieldset></div>
    <button class="main">Join the quiz</button></form>`;
  $('form').onsubmit = (e) => {
    e.preventDefault();
    const name = $('#name').value.trim();
    const face = $('input[name=face]:checked').value;
    if (!name) { $('.error').textContent = 'Type a name first.'; $('.error').hidden = false; return $('#name').focus(); }
    store.set('name', name);
    store.set('avatar', face);
    link.send({ t: 'join', name, avatar: face });
  };
}

const views = {
  lobby: () => mid('lobby', `${avatar(state.me.avatar)}<h1>${esc(state.me.name)}</h1><p>You’re in! Keep this page open and watch the big screen.</p>`),
  starting: () => mid('', `${avatar(state.me.avatar)}<h1>Get ready!</h1><p>The answers will appear here. Tap one as fast as you can.</p>`),
  intro: () => `${shade()}<div class="ask" style="position:relative;justify-content:center"><p class="status">${state.isBonus ? 'Bonus question!' : `Question ${state.number} of ${state.total}`}</p><div class="card ${long(state.question, 100)}">${esc(state.question)}</div><p class="status">Answers coming up…</p></div>`,
  question: () => `${shade()}<div class="ask" style="position:relative"><div class="bar"><div class="track"><div class="fill"></div></div><b></b></div>
    <div class="card ${long(state.question, 100)}">${esc(state.question)}</div>
    <div class="choices" style="--rows:${state.options.length}">${state.options.map((o, i) => `<button class="tile t${i}" data-i="${i}">${theme.cap}${symbol(i)}<span class="${long(o, 32)}">${esc(o)}</span></button>`).join('')}</div>
    <p class="status" role="status"></p></div>`,
  reveal() {
    const { me } = state;
    if (state.isBonus && me.pick === state.correct) return mid('result', `${avatar(me.avatar)}<h1>Correct!</h1>${symbolTile(state.correct, state.options[state.correct])}`, 'good');
    const place = state.isBonus ? '' : me.score ? `You’re ${ordinal(me.rank)} with ${points(me.score)}` : 'No points yet';
    if (me.gained > 0) {
      return mid('result', `${avatar(me.avatar)}<h1>${me.streak > 2 ? `${me.streak} in a row!` : 'Correct!'}</h1><div class="big points">+${me.gained}</div><p>${place}</p>`, 'good');
    }
    return mid('result', `${avatar(me.avatar)}<h1>${me.pick === null ? 'No answer!' : 'Not this time'}</h1><p>The right answer was</p>${symbolTile(state.correct, state.options[state.correct])}<p>${place}</p>`, 'bad');
  },
  leaderboard: () => mid('', `${avatar(state.me.avatar)}<div class="panel"><div class="big">${ordinal(state.me.rank)}</div><p>${points(state.me.score)}</p></div><p>Next question coming up…</p>`),
  news: () => mid('news', `${avatar(state.me.avatar)}<h1>${esc(state.news.headline)}</h1>${state.news.message ? `<div class="panel"><p>${esc(state.news.message)}</p></div>` : ''}`),
  final() {
    // Don't give the result away before the big screen does.
    const left = 7600 - state.elapsed;
    clearTimeout(finalTimer);
    if (left > 0) {
      finalTimer = setTimeout(() => { if (state?.phase === 'final') { state.elapsed = 1e9; app.innerHTML = views.final(); } }, left);
      return mid('', `${avatar(state.me.avatar)}<h1>That’s it!</h1><p>Look at the big screen to see who won.</p>`);
    }
    const { me } = state;
    return mid('', `${avatar(me.avatar)}<h1>${me.rank === 1 ? 'You won!' : me.rank <= 3 ? 'On the podium!' : 'Well played!'}</h1><div class="panel"><div class="big">${ordinal(me.rank)}</div><p>${points(me.score)}, out of ${state.playerCount} ${state.playerCount === 1 ? 'player' : 'players'}</p></div><p>Thanks for playing, ${esc(me.name)}!</p>`, me.rank <= 3 ? 'good' : '');
  },
};

function lock(pick) {
  $('.choices').classList.add('locked');
  document.querySelectorAll('.choices .tile').forEach((b, i) => { b.disabled = true; b.classList.toggle('mine', i === pick); });
  $('.ask .status').textContent = 'Locked in! Waiting for the others…';
}

function show(next) {
  state = next;
  endsAt = performance.now() + state.left;
  const key = `${state.phase}:${state.number}`;
  if (key !== shown) {
    shown = key;
    app.innerHTML = views[state.phase]();
    scrollTo(0, 0);
    if (state.phase === 'question') {
      $('.choices').onclick = (e) => {
        const b = e.target.closest('.tile');
        if (!b || b.disabled || state.me.pick !== null) return;
        // Only shown as locked in once the message has really gone out.
        if (link.send({ t: 'answer', option: Number(b.dataset.i) }) === false) return;
        lock(Number(b.dataset.i));
      };
    }
  }
  if (state.phase === 'question' && state.me.pick !== null) lock(state.me.pick);
}

(function frame() {
  if (state?.phase === 'question' && $('.bar')) {
    const left = Math.max(0, endsAt - performance.now());
    $('.fill').style.transform = `scaleX(${left / state.duration})`;
    $('.bar b').textContent = Math.ceil(left / 1000);
    $('.bar').classList.toggle('hurry', left < 5000);
  }
  requestAnimationFrame(frame);
})();

const notice = (text) => { $('#notice').textContent = text; $('#notice').hidden = !text; };
const link = connect({
  onOpen: () => link.send({ t: 'hello', token: store.get('token') || '' }),
  onMessage: (m) => {
    if (m.t === 'state' || m.t === 'needJoin') dress(m);
    if (m.t === 'state') show(m);
    else if (m.t === 'joined') store.set('token', m.token);
    else if (m.t === 'needJoin') { if (shown !== 'join') joinForm(); }
    else if (m.t === 'joinError') joinForm(m.text);
  },
  onStatus: (ok) => notice(ok ? '' : 'Reconnecting… Check you’re on the home Wi-Fi.'),
  onEnd: (code) => {
    if (code === 4002) { store.set('token', ''); joinForm('The host removed you from the game. You can join again.'); return link.restart(); }
    shown = 'elsewhere';
    state = null;
    app.innerHTML = mid('', '<h1>Open in another tab</h1><p>You’re playing in a different tab or window.</p><button class="main">Play here instead</button>');
    $('.main').onclick = () => { shown = ''; link.restart(); };
  },
});
