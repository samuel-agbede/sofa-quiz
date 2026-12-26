// Reads and writes quiz files. The format is described in the README.
import fs from 'node:fs';
import path from 'node:path';

export const LEVELS = ['easy', 'medium', 'hard'];
export const THEMES = ['party', 'christmas'];
export const LIMITS = { title: 28, question: 140, option: 50, fact: 160, headline: 40, message: 140 }; // what fits on the TV

const clean = (s) => s.replace(/\s+/g, ' ').trim();

export function parseQuiz(text) {
  const quiz = { title: '', theme: 'party', questions: [] };
  let q = null;
  const fail = (line, why) => { throw new Error(`Line ${line}: ${why}`); };
  const fits = (value, kind, line) => {
    if (!value) fail(line, `the ${kind} is empty.`);
    if (value.length > LIMITS[kind]) fail(line, `this ${kind} is too long for the screen (${value.length} letters, the most is ${LIMITS[kind]}).`);
    return value;
  };
  const finish = () => {
    if (!q) return;
    const right = q.options.filter((o) => o.right).length;
    if (right !== 1) fail(q.line, `this question needs one right answer, on a line starting with *. It has ${right}.`);
    if (q.options.length < 2 || q.options.length > 4) fail(q.line, `this question needs 2 to 4 answers. It has ${q.options.length}.`);
    if (new Set(q.options.map((o) => o.text.toLowerCase())).size < q.options.length) fail(q.line, 'two of the answers are the same.');
    const { line, options, ...rest } = q;
    quiz.questions.push({ ...rest, options: options.map((o) => o.text), answer: options.findIndex((o) => o.right) });
    q = null;
  };

  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    const s = clean(raw);
    if (!s || s.startsWith('#')) return;
    const answer = /^([*-])\s*(.*)$/.exec(s);
    const [, key = '', value = ''] = /^([a-z]+)\s*:\s*(.*)$/i.exec(s) || [];
    if (answer) {
      if (!q) fail(line, 'this answer has no question above it.');
      q.options.push({ text: fits(answer[2], 'option', line), right: answer[1] === '*' });
    } else if (/^q$/i.test(key)) {
      finish();
      q = { line, question: fits(value, 'question', line), options: [], fact: '', level: '' };
    } else if (/^title$/i.test(key) && !q) {
      quiz.title = fits(value, 'title', line);
    } else if (/^theme$/i.test(key) && !q) {
      quiz.theme = value.toLowerCase();
      if (!THEMES.includes(quiz.theme)) fail(line, `the theme can be ${THEMES.join(' or ')}.`);
    } else if (/^fact$/i.test(key) && q) {
      q.fact = fits(value, 'fact', line);
    } else if (/^level$/i.test(key) && q) {
      q.level = value.toLowerCase();
      if (!LEVELS.includes(q.level)) fail(line, `the level can be ${LEVELS.join(', ')}.`);
    } else if (/^(headline|message)$/i.test(key) && q) {
      q[key.toLowerCase()] = fits(value, key.toLowerCase(), line); // only used by surprise/bonus.txt
    } else {
      fail(line, 'start this line with "Q:", "*" for the right answer, "-" for a wrong one, or "Fact:".');
    }
  });
  finish();
  if (!quiz.questions.length) throw new Error('There are no questions in it yet.');
  return quiz;
}

export function formatQuiz({ title, theme = 'party', questions }) {
  return [`Title: ${clean(title)}`, `Theme: ${theme}`, ...questions.map((q) => [
    '', `Q: ${clean(q.question)}`,
    ...q.options.map((o, i) => `${i === q.answer ? '*' : '-'} ${clean(o)}`),
    ...(q.fact ? [`Fact: ${clean(q.fact)}`] : []),
    ...(q.level ? [`Level: ${q.level}`] : []),
  ].join('\n'))].join('\n') + '\n';
}

// A quiz with a mistake in it stays in the list, with the reason, so people can find and fix it.
export function listQuizzes(folders) {
  const list = [];
  for (const { name, dir } of folders) {
    let files = [];
    try { files = fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).sort(); } catch { /* no such folder yet */ }
    for (const f of files) {
      const id = `${name}/${f}`;
      const plain = path.basename(f, '.txt').replace(/-/g, ' ');
      try {
        const quiz = parseQuiz(fs.readFileSync(path.join(dir, f), 'utf8'));
        list.push({ id, ...quiz, title: quiz.title || plain.slice(0, LIMITS.title) });
      } catch (err) {
        list.push({ id, title: plain, theme: 'party', questions: [], problem: `${id}: ${err.message}` });
      }
    }
  }
  return list;
}

export function newFile(dir, title) {
  fs.mkdirSync(dir, { recursive: true });
  const slug = title.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'quiz';
  for (let n = 1; ; n++) {
    const file = path.join(dir, `${slug}${n > 1 ? `-${n}` : ''}.txt`);
    if (!fs.existsSync(file)) return file;
  }
}
