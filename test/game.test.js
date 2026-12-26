import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { parseQuiz } from '../src/quiz.js';
import { connect, folder, ROOT, run, sleep, until } from './helpers.js';

const answers = new Map(parseQuiz(fs.readFileSync(path.join(ROOT, 'quizzes/general-knowledge.txt'), 'utf8')).questions.map((q) => [q.question, q.options[q.answer]]));
const right = (m) => m.options.indexOf(answers.get(m.question));
const answer = (player, delay, choose) => {
  player.on = (m) => {
    if (m.phase !== 'question' || player.done === m.number) return;
    player.done = m.number;
    setTimeout(() => choose(m).forEach((option) => player.send({ t: 'answer', option })), delay);
  };
};
const hurry = (tv) => { tv.on = (m) => { if (['reveal', 'leaderboard'].includes(m.phase)) tv.control('next'); }; };
const get = (port, url, headers = {}) => new Promise((resolve, reject) => {
  http.get({ port, path: url, headers, host: 'localhost' }, (res) => { let size = 0; res.on('data', (d) => { size += d.length; }); res.on('end', () => resolve({ status: res.statusCode, size })); }).on('error', reject);
});

test('a whole game: scoring, reconnecting, pausing and keeping answers secret', async (t) => {
  const app = run(folder(), ['--quiz', path.join(ROOT, 'quizzes/general-knowledge.txt')], { env: { SPEED: '12' } });
  t.after(app.stop);
  await app.started();
  const tv = connect(app.port, { t: 'screen' });
  await until(() => tv.state);
  tv.control('start');
  await sleep(50);
  assert.equal(tv.state.phase, 'lobby', 'needs at least one player');

  const players = ['Ada', 'Ben', 'Chi', 'Dee'].map((name) => connect(app.port, { t: 'join', name, avatar: 'cat' }));
  const [ada, ben, chi, dee] = players;
  await until(() => players.every((p) => p.state));
  const copy = connect(app.port, { t: 'join', name: 'ada' });
  await until(() => copy.error);
  ada.control('start');
  await sleep(50);
  assert.equal(tv.state.phase, 'lobby', 'a phone cannot start the game');
  const extra = connect(app.port, { t: 'join', name: 'Extra' });
  await until(() => tv.state.players.length === 5);
  tv.control('remove', { id: tv.state.players.find((p) => p.name === 'Extra').id });
  await until(() => extra.closed === 4002);

  answer(ada, 10, (m) => [right(m)]);
  answer(ben, 350, (m) => [right(m)]);
  answer(chi, 60, (m) => [(right(m) + 1) % m.options.length]);
  answer(dee, 60, (m) => [(right(m) + 1) % m.options.length, right(m)]);
  tv.control('start');
  await until(() => players.every((p) => p.state.phase === 'reveal'));
  assert.ok(ada.state.me.gained > ben.state.me.gained && ben.state.me.gained > 500, 'faster answers earn more');
  assert.equal(chi.state.me.gained, 0);
  assert.equal(dee.state.me.gained, 0, 'only the first tap counts');

  const score = ada.state.me.score;
  ada.ws.close();
  await until(() => !tv.state.players.find((p) => p.name === 'Ada').here);
  const back = connect(app.port, { t: 'hello', token: ada.token });
  await until(() => back.state);
  assert.equal(back.state.me.name, 'Ada');
  assert.ok((back.state.me.score ?? score) >= score, 'the score is kept');
  answer(back, 10, (m) => [right(m)]);

  await until(() => tv.state.number === 3 && tv.state.phase === 'reveal');
  tv.control('auto');
  await sleep(1300);
  assert.equal(tv.state.phase, 'reveal', 'pause holds the game');
  tv.control('auto');
  hurry(tv);
  await until(() => tv.state.phase === 'final');
  assert.equal(tv.state.total, 10);
  assert.deepEqual(tv.state.players.filter((p) => p.rank <= 2).map((p) => p.name).sort(), ['Ada', 'Ben']);
  assert.equal(new Set(tv.all.filter((m) => m.phase === 'question').map((m) => m.question)).size, 10, 'no repeats');
  for (const m of [tv, ...players, back].flatMap((c) => c.all)) {
    if (['starting', 'intro', 'question'].includes(m.phase)) assert.ok(!('correct' in m) && !('fact' in m), 'an answer was sent early');
  }
  tv.control('again');
  await until(() => tv.state.phase === 'lobby' && tv.state.players.length === 4);
});

test('picking quizzes on the TV, then the surprises', async (t) => {
  const cwd = folder();
  fs.mkdirSync(path.join(cwd, 'my-quizzes'));
  fs.mkdirSync(path.join(cwd, 'surprise'));
  fs.writeFileSync(path.join(cwd, 'my-quizzes/ours.txt'), 'Title: Ours\nQ: First?\n* a\n- b\nQ: Second?\n* a\n- b\n- c');
  fs.writeFileSync(path.join(cwd, 'my-quizzes/oops.txt'), 'Q: First?\n- b');
  fs.writeFileSync(path.join(cwd, 'surprise/video.mp4'), Buffer.alloc(5000, 1));
  fs.copyFileSync(path.join(ROOT, 'surprise/bonus.example.txt'), path.join(cwd, 'surprise/bonus.txt'));
  const app = run(cwd, ['--play']);
  t.after(app.stop);
  await app.started();
  assert.match(app.out, /Needs fixing: my-quizzes\/oops\.txt: Line 1/);

  const tv = connect(app.port, { t: 'screen' });
  const phone = connect(app.port, { t: 'join', name: 'Ada', avatar: '"><script>' });
  await until(() => tv.state?.players.length && phone.state);
  assert.equal(phone.state.me.avatar, '');
  assert.equal(phone.state.quizzes, undefined, 'phones are not sent the list');
  tv.control('quiz', { id: 'my-quizzes/oops.txt' });
  await until(() => /oops\.txt: Line 1/.test(tv.error));
  tv.control('quiz', { id: '../../package.json' });
  phone.control('quiz', { id: 'quizzes/bible-knowledge.txt' });
  tv.control('quiz', { id: 'my-quizzes/ours.txt' });
  await until(() => phone.state.title === 'Ours');
  assert.ok(!tv.state.bonusReady && !tv.state.videoReady, 'no surprises before a game');

  hurry(tv);
  phone.on = (m) => { if (m.phase === 'question' && m.me.pick === null) phone.send({ t: 'answer', option: 0 }); };
  tv.control('start');
  await until(() => tv.state.phase === 'final');
  assert.deepEqual([...new Set(tv.all.filter((m) => m.phase === 'question').map((m) => m.question))], ['First?', 'Second?'], 'a short quiz keeps its order');
  assert.ok(tv.state.bonusReady && tv.state.videoReady);
  const secret = /Italy|Guess where|video/i;
  assert.ok(!phone.all.some((m) => secret.test(JSON.stringify(m))), 'phones are told nothing');

  assert.deepEqual(await get(app.port, '/surprise-video', { Range: 'bytes=0-99' }), { status: 206, size: 100 });
  for (const headers of [{ 'X-Forwarded-For': '1.2.3.4' }, { Host: 'quiz.example.com' }]) {
    assert.equal((await get(app.port, '/surprise-video', headers)).status, 404, 'not through a tunnel');
    const visitor = connect(app.port, { t: 'screen' }, headers);
    await until(() => visitor.state);
    assert.equal(visitor.state.canControl, false);
  }
  for (const url of ['/surprise/video.mp4', '/my-quizzes/ours.txt', '/../quizzes/general-knowledge.txt', '/%2e%2e/package.json', '/src/server.js']) {
    assert.equal((await get(app.port, url)).status, 404, url);
  }

  tv.control('bonus');
  await until(() => phone.state.phase === 'news');
  assert.equal(phone.state.news.headline, "Guess where we're going!");
  assert.ok(!phone.all.some((m) => m.phase !== 'news' && /Guess where/.test(JSON.stringify(m))));
});
