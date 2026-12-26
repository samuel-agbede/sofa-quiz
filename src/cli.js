#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { Writable } from 'node:stream';
import { parseArgs } from 'node:util';
import { copy, paste } from './clipboard.js';
import { chatPrompt, readReply } from './prompt.js';
import { formatQuiz, LIMITS, newFile, parseQuiz, THEMES } from './quiz.js';
import { allQuizzes, OWN_QUIZZES, startServer } from './server.js';

const HELP = `
  Sofa Quiz: a quiz for your TV, with everyone's phones as buzzers

  npm start                     open the menu
  npm start -- --play           skip the menu and start

  --quiz <file>       start with this quiz, for example my-quizzes/dads-60th.txt
  --questions <n>     questions in each game (10)
  --seconds <n>       seconds to answer each question (20)
  --port <n>          port to use (2512)
  --address <url>     address to put in the QR code, if the usual one is wrong
  --no-open           don't open the browser
  --help              show this
`;

const paint = (code) => (s) => (process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${code}m${s}\x1b[0m` : s);
const bold = paint(1), dim = paint(2), green = paint(32), yellow = paint(33);
const say = (s = '') => console.log(s && `  ${s}`);
const short = (file) => path.relative('.', file).replaceAll('\\', '/');

// ---------- Asking questions ----------
let hide = false; // true while an API key is typed or pasted
const screen = new Writable({ write(chunk, enc, done) { if (!hide) process.stdout.write(chunk, enc); done(); } });
let rl, lines;

async function ask(prompt, { fallback = '', max = 0, needed = false, secret = false } = {}) {
  if (!rl) {
    rl = readline.createInterface({ input: process.stdin, output: screen, terminal: Boolean(process.stdin.isTTY), historySize: 0 });
    lines = rl[Symbol.asyncIterator]();
    rl.on('SIGINT', () => { hide = false; say(); process.exit(130); }); // Ctrl+C, even while the AI is working
  }
  for (;;) {
    rl.setPrompt(`  ${bold(prompt)} `);
    if (!rl.closed) rl.prompt();
    hide = secret;
    const { value, done } = await lines.next();
    hide = false;
    if (secret) say();
    if (done) { say(); process.exit(0); } // Ctrl+D
    const typed = value.replace(/\s+/g, ' ').trim() || fallback;
    if (!typed && needed) say(yellow('Please type something.'));
    else if (max && typed.length > max) say(yellow(`That is ${typed.length} letters. The most that fits is ${max}.`));
    else return typed;
  }
}
const yes = async (prompt) => !/^n/i.test(await ask(`${prompt} [Y/n]`));
const number = async (prompt, fallback, most) => {
  for (;;) {
    const n = Number(await ask(`${prompt} [${fallback}]`, { fallback: String(fallback) }));
    if (Number.isInteger(n) && n >= 1 && n <= most) return n;
    say(yellow(`Type a number from 1 to ${most}.`));
  }
};

// ---------- Writing your own ----------
async function writeOwn() {
  say();
  const title = await ask('What is the quiz called?', { needed: true, max: LIMITS.title });
  const look = (await ask(`Which look: ${THEMES.join(' or ')}? [${THEMES[0]}]`)).toLowerCase();
  const theme = THEMES.find((t) => look && t.startsWith(look)) || THEMES[0];
  const file = newFile(OWN_QUIZZES, title);
  const questions = [];
  say();
  say(dim('Type each question and its answers. The game shuffles the answers.'));
  for (;;) {
    say();
    const question = await ask(`Question ${questions.length + 1}${questions.length ? ' (Enter to finish)' : ''}:`, { max: LIMITS.question, needed: !questions.length });
    if (!question) break;
    const options = [await ask('  Right answer:', { needed: true, max: LIMITS.option })];
    while (options.length < 4) {
      const n = options.length;
      const wrong = await ask(`  Wrong answer ${n}${n > 1 ? ' (Enter to skip)' : ''}:`, { needed: n === 1, max: LIMITS.option });
      if (!wrong) break;
      if (options.some((o) => o.toLowerCase() === wrong.toLowerCase())) say(yellow('You already have that answer.'));
      else options.push(wrong);
    }
    const fact = await ask('  Fun fact to show afterwards (Enter to skip):', { max: LIMITS.fact });
    questions.push({ question, options, answer: 0, fact });
    fs.writeFileSync(file, formatQuiz({ title, theme, questions })); // saved as you go
  }
  say();
  say(`${green('Saved')} ${short(file)}. You can change it in any text editor.`);
  return file;
}

// ---------- Writing one with AI ----------
const KEY_FILE = path.join(os.homedir(), '.sofa-quiz-key');
const savedKey = () => { try { return fs.readFileSync(KEY_FILE, 'utf8').trim(); } catch { return ''; } };

async function askAbout() {
  say();
  const topic = await ask('What should it be about?', { needed: true, max: 300 });
  const players = await ask('Who is playing? [a family, all ages]', { fallback: 'a family, all ages', max: 300 });
  return { topic, players, count: await number('How many questions?', 10, 30) };
}

async function writeWithAI() {
  const { writeQuiz, explain } = await import('./ai.js');
  let apiKey = process.env.ANTHROPIC_API_KEY || savedKey();
  let isNew = false;
  const { topic, players, count } = await askAbout();
  for (;;) {
    if (!apiKey && !process.env.ANTHROPIC_AUTH_TOKEN) {
      say();
      say('This uses Claude, and your account pays for it: roughly 10 US cents for 10 questions.');
      say(`Get an API key at ${bold('https://platform.claude.com')} and paste it here. It stays hidden.`);
      apiKey = await ask('API key (or Enter if you use `ant auth login`):', { secret: true });
      isNew = Boolean(apiKey);
    }
    say();
    try {
      const quiz = await writeQuiz({ apiKey, topic, players, count, model: process.env.SOFA_QUIZ_MODEL, onStep: (s) => say(dim(s)) });
      const file = newFile(OWN_QUIZZES, quiz.title);
      fs.writeFileSync(file, formatQuiz(quiz));
      say(`${green('Ready:')} ${bold(quiz.title)}, ${quiz.questions.length} questions, saved in ${short(file)}`);
      say(dim('Not shown here, so you can play too. AI can still get things wrong, so check the file if it matters.'));
      if (isNew && await yes('Remember this key on this computer?')) {
        fs.writeFileSync(KEY_FILE, `${apiKey}\n`, { mode: 0o600 });
        say(dim(`Saved in ${KEY_FILE}. Delete that file to forget it.`));
      }
      return file;
    } catch (err) {
      const why = explain(err);
      say(yellow(why.text));
      if (!await yes('Try again?')) return null;
      if (why.badKey || !apiKey) apiKey = '';
    }
  }
}

// ---------- Writing one with an AI chat, no key needed ----------
async function writeWithChat() {
  const { topic, players, count } = await askAbout();
  const prompt = chatPrompt(topic, players, count);
  const copied = copy(prompt);
  const reply = newFile(OWN_QUIZZES, topic); // only used when this computer can't copy and paste for us
  say();
  if (copied) {
    say(`${green('Copied:')} the instructions for the AI. Now:`);
  } else {
    console.log(`${dim('-'.repeat(60))}\n${prompt}\n${dim('-'.repeat(60))}`);
    say('Copy the text between the lines. Now:');
  }
  say();
  say(`${bold('1')}  Paste it into any AI chat, such as Claude or ChatGPT.`);
  say(`${bold('2')}  ${copied ? 'Copy the reply, using the chat’s Copy button.' : `Save the reply as ${short(reply)}`}`);
  say(`${bold('3')}  Come back here and press Enter.`);
  say();
  say(dim('You will see the questions, so if you want to play too, ask someone else to do this part.'));
  for (;;) {
    say();
    if (/^b/i.test(await ask('Press Enter when you have the reply, or type b to go back:'))) return null;
    try {
      if (!copied && !fs.existsSync(reply)) throw new Error(`${short(reply)} is not there yet.`);
      const text = copied ? paste() : fs.readFileSync(reply, 'utf8');
      if (text.trim() === prompt.trim()) throw new Error('That is still the instructions. Copy the AI’s reply first.');
      const quiz = readReply(text, topic);
      const file = copied ? newFile(OWN_QUIZZES, quiz.title) : reply;
      fs.writeFileSync(file, formatQuiz(quiz));
      say(`${green('Ready:')} ${bold(quiz.title)}, ${quiz.questions.length} question${quiz.questions.length === 1 ? '' : 's'}, saved in ${short(file)}`);
      if (quiz.leftOut) say(yellow(`${quiz.leftOut} left out, because of a mistake or because the text was too long for the screen.`));
      say(dim('AI can get things wrong, and these have not been double-checked.'));
      return file;
    } catch (err) {
      say(yellow(err.message));
    }
  }
}

// ---------- Starting ----------
async function pickQuiz() {
  const all = allQuizzes();
  const list = all.filter((q) => !q.problem);
  say();
  list.forEach((q, i) => {
    const about = `${q.questions.length} question${q.questions.length === 1 ? '' : 's'}${q.id.startsWith('my-quizzes/') ? ', yours' : ''}`;
    say(`${bold(String(i + 1).padStart(2))}  ${q.title} ${dim(`(${about})`)}`);
  });
  for (const q of all) if (q.problem) say(yellow(`Needs fixing: ${q.problem}`));
  say();
  return list[await number('Which quiz?', 1, list.length) - 1].id;
}

async function menu() {
  say();
  say(bold('SOFA QUIZ'));
  say(dim('A quiz for your TV, with everyone’s phones as buzzers.'));
  for (;;) {
    say();
    say(`${bold('1')}  Play now`);
    say(`${bold('2')}  Write my own questions`);
    say(`${bold('3')}  Make a quiz with AI ${dim('(needs an API key)')}`);
    say(`${bold('4')}  Make a quiz with an AI chat you already use ${dim('(no key)')}`);
    say();
    const choice = await ask('Choose 1 to 4 [1]:', { fallback: '1' });
    if (choice === '1') return pickQuiz();
    const write = { 2: writeOwn, 3: writeWithAI, 4: writeWithChat }[choice];
    const file = write ? await write() : null;
    if (file && await yes('Play it now?')) return `my-quizzes/${path.basename(file)}`;
  }
}

function openBrowser(url) {
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]]
    : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

async function main() {
  const { values: flags } = parseArgs({
    options: {
      play: { type: 'boolean' }, quiz: { type: 'string' }, questions: { type: 'string' }, seconds: { type: 'string' },
      port: { type: 'string' }, address: { type: 'string' }, 'no-open': { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
    },
  });
  if (flags.help) return console.log(HELP);
  const whole = (name, least, most) => {
    if (flags[name] === undefined) return undefined;
    const n = Number(flags[name]);
    if (!Number.isInteger(n) || n < least || n > most) throw new Error(`--${name} must be a number from ${least} to ${most}.`);
    return n;
  };
  const options = { questions: whole('questions', 1, 50), seconds: whole('seconds', 5, 120), port: whole('port', 0, 65535), address: flags.address };

  let quiz;
  if (flags.quiz) {
    if (!fs.existsSync(flags.quiz)) throw new Error(`There is no file called ${flags.quiz}.`);
    parseQuiz(fs.readFileSync(flags.quiz, 'utf8')); // says what is wrong before anything starts
    const file = path.resolve(flags.quiz);
    quiz = `${path.basename(path.dirname(file))}/${path.basename(file)}`;
    if (!/^(my-quizzes|quizzes)\//.test(quiz)) throw new Error('Put the file in the my-quizzes folder first.');
  } else if (!flags.play) {
    quiz = await menu();
  }
  rl?.close();

  const { screenUrl, joinUrl, problems } = await startServer({ ...options, quiz });
  say();
  say(green('The quiz is running.'));
  say();
  say(`On the TV:  ${bold(screenUrl)}`);
  say(`On phones:  scan the code on the TV, or open ${bold(joinUrl)}`);
  say();
  say(dim('Phones need to be on the same Wi-Fi. Keep this window open. Ctrl+C stops the quiz.'));
  for (const p of problems) say(yellow(`Needs fixing: ${p}`));
  say();
  if (!flags['no-open']) openBrowser(screenUrl);
}

main().catch((err) => {
  console.error(`\n  ${yellow(err.message)}\n`);
  process.exit(1);
});
