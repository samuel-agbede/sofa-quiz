import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { parseQuiz } from '../src/quiz.js';
import { connect, folder, run, until } from './helpers.js';

const onlyQuiz = (cwd) => {
  const files = fs.readdirSync(path.join(cwd, 'my-quizzes'));
  assert.equal(files.length, 1);
  return { file: files[0], ...parseQuiz(fs.readFileSync(path.join(cwd, 'my-quizzes', files[0]), 'utf8')) };
};

test('pressing Enter twice starts a quiz, and a busy port is no problem', async (t) => {
  const first = run(folder(), [], { typed: '\n\n' });
  t.after(() => first.stop());
  await first.started();
  assert.ok(first.port, first.out);
  const second = run(folder(), ['--play', '--port', String(first.port)]);
  t.after(() => second.stop());
  await second.started();
  assert.ok(second.port > first.port, second.out);
});

test('choosing a quiz from the list', async (t) => {
  const cwd = folder();
  fs.mkdirSync(path.join(cwd, 'my-quizzes'));
  fs.writeFileSync(path.join(cwd, 'my-quizzes/a.txt'), 'Title: Ours\nQ: First?\n* a\n- b');
  fs.writeFileSync(path.join(cwd, 'my-quizzes/oops.txt'), 'Q: First?\n- b');
  for (const [typed, title] of [['1\n\n', 'General Knowledge'], ['1\n9\n2\n', 'Ours']]) {
    const app = run(cwd, [], { typed });
    t.after(app.stop);
    await app.started();
    assert.ok(app.port, app.out);
    assert.match(app.out, / 1  General Knowledge \(24 questions\)\n +2  Ours \(1 question, yours\)/);
    assert.match(app.out, /Needs fixing: my-quizzes\/oops\.txt/);
    const tv = connect(app.port, { t: 'screen' });
    await until(() => tv.state);
    assert.equal(tv.state.title, title);
  }
});

test('writing a quiz by hand', async (t) => {
  const cwd = folder();
  const app = run(cwd, [], { typed: ['2', 'Dad is 60!', 'c', 'First car?', 'Ford', 'Mini', 'mini', 'Beetle', '', 'Vroom', 'He can swim', 'True', 'False', '', '', '', 'y', ''].join('\n') });
  t.after(app.stop);
  await app.started();
  assert.ok(app.port, app.out);
  const quiz = onlyQuiz(cwd);
  assert.equal(quiz.file, 'dad-is-60.txt');
  assert.equal(quiz.theme, 'christmas');
  assert.deepEqual(quiz.questions.map((q) => q.options), [['Ford', 'Mini', 'Beetle'], ['True', 'False']]);
});

test('mistakes in the options are explained', async () => {
  for (const [args, message] of [[['--play', '--seconds', 'x'], /--seconds must be a number/], [['--quiz', 'nope.txt'], /no file called nope\.txt/]]) {
    const app = run(folder(), args);
    await until(() => app.code !== undefined);
    assert.equal(app.code, 1);
    assert.match(app.out, message);
  }
});

// Stands in for the computer's own copy and paste, so the tests leave the real clipboard alone.
function pretendClipboard(cwd) {
  const file = path.join(cwd, 'clipboard');
  const bin = path.join(cwd, 'bin');
  fs.mkdirSync(bin);
  const add = (name, script) => fs.writeFileSync(path.join(bin, name), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  add('pbcopy', `cat > "${file}"`);
  add('pbpaste', `cat "${file}"`);
  add('xclip', `case "$*" in *-o*) cat "${file}";; *) cat > "${file}";; esac`);
  return { file, env: { PATH: `${bin}${path.delimiter}${process.env.PATH}`, WAYLAND_DISPLAY: '' } };
}

test('making a quiz with an AI chat', { skip: process.platform === 'win32' && 'the stand-in clipboard needs a Unix shell' }, async (t) => {
  const cwd = folder();
  const clipboard = pretendClipboard(cwd);
  const app = run(cwd, [], { typed: null, env: clipboard.env });
  t.after(app.stop);
  const step = async (text, answer) => { await until(() => app.out.includes(text) || app.code !== undefined); app.out = ''; app.type(answer); };
  await step('Choose 1 to 4', '4');
  await step('about?', 'café culture');
  await step('playing?', '');
  await step('How many', '3');
  await step('press Enter', ''); // too early: nothing new has been copied
  await until(() => /still the instructions/.test(app.out));
  const prompt = fs.readFileSync(clipboard.file, 'utf8');
  assert.match(prompt, /^Write 3 multiple-choice[^]*café culture[^]*all ages[^]*Q: \(question\)/);
  fs.writeFileSync(clipboard.file, 'my secret password');
  await step('go back', '');
  await until(() => /no quiz in what you copied/.test(app.out));
  assert.ok(!app.out.includes('secret'), 'what was copied is never shown');
  fs.writeFileSync(clipboard.file, `Here you go!\n\`\`\`\nTitle: Café Time\nTheme: party\n\nQ: One?\n* yes\n- no\nQ: ${'x'.repeat(200)}?\n* yes\n- no\nQ: Three?\n- no\n* yes\nLevel: hard\n\`\`\`\nEnjoy!`);
  await step('go back', '');
  await until(() => /Ready: Café Time, 2 questions[^]*1 left out/.test(app.out));
  await step('Play it now?', 'y');
  await app.started();
  assert.ok(app.port, app.out);
  assert.deepEqual(onlyQuiz(cwd).questions.map((q) => q.question), ['One?', 'Three?']);
});

// A pretend AI service: it writes questions, then gets one wrong on purpose when checking them.
function pretendAI() {
  const seen = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      const r = JSON.parse(body);
      const key = req.headers.authorization?.replace('Bearer ', '') || req.headers['x-api-key'];
      seen.push({ key, ...r });
      const reply = (status, data) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
      if (key !== 'good-key') return reply(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } });
      const prompt = r.messages[0].content;
      const count = Number(/^Write (\d+)/.exec(prompt)?.[1]);
      const data = count
        ? { title: 'All About Owls', theme: 'party', questions: Array.from({ length: count }, (_, i) => ({ level: ['easy', 'medium', 'easy', 'medium', 'hard'][i % 5], question: `Owl question ${i}?`, right: `yes ${i}`, wrong1: 'no', wrong2: 'never', wrong3: i === 5 ? 'x'.repeat(80) : 'nope', fact: 'Owls hoot.' })) }
        : { answers: prompt.split(/\n\n(?=\d+\. )/).slice(1).map((q, i) => ({ number: i + 1, choice: i === 2 ? 'none' : /([A-D])\) yes/.exec(q)[1], problem: i === 3 })) };
      reply(200, { id: 'msg_1', type: 'message', role: 'assistant', model: r.model, stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: JSON.stringify(data) }] });
    });
  });
  return new Promise((resolve) => server.listen(0, () => resolve({ url: `http://localhost:${server.address().port}`, seen, close: () => server.close() })));
}

test('making a quiz with AI, after no key and then a mistyped one', async (t) => {
  const ai = await pretendAI();
  t.after(ai.close);
  const cwd = folder();
  const app = run(cwd, [], { typed: ['3', 'owls', 'ages 5 to 80', '6', '', 'y', 'bad-key', 'y', 'good-key', 'y', 'y', ''].join('\n'), env: { ANTHROPIC_BASE_URL: ai.url } });
  t.after(app.stop);
  await app.started();
  assert.ok(app.port, app.out);
  assert.match(app.out, /No API key[^]*key was not accepted/);
  assert.ok(!app.out.includes('good-key'), 'the key is never shown');
  assert.ok(!app.out.includes('Owl question'), 'the questions are not shown');

  const quiz = onlyQuiz(cwd);
  const asked = quiz.questions.map((q) => q.question);
  assert.equal(asked.length, 6);
  for (const n of [2, 3, 5]) assert.ok(!asked.includes(`Owl question ${n}?`), 'questions that fail a check are dropped');
  for (const q of quiz.questions) assert.match(q.options[q.answer], /^yes/);
  assert.deepEqual(ai.seen.map((r) => r.key), ['bad-key', 'good-key', 'good-key']);
  const [, write, check] = ai.seen;
  assert.match(write.messages[0].content, /owls[^]*ages 5 to 80/);
  assert.ok(!/right|fact/i.test(check.messages[0].content.split('\n\n').slice(2).join()), 'the check does not include the answers');

  const key = path.join(cwd, '.sofa-quiz-key');
  assert.equal(fs.readFileSync(key, 'utf8'), 'good-key\n');
  if (process.platform !== 'win32') assert.equal(fs.statSync(key).mode & 0o777, 0o600, 'only you can read it');
});
