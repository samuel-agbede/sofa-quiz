import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { readReply } from '../src/prompt.js';
import { formatQuiz, listQuizzes, parseQuiz } from '../src/quiz.js';
import { folder, ROOT } from './helpers.js';

test('reads a quiz however it is spaced', () => {
  const quiz = parseQuiz('\uFEFF# a note\r\nTITLE: Dad  is 60\r\ntheme: Christmas\r\n\r\nq:  First car?\r\n-Mini\r\n*  Ford   Fiesta\r\nFACT: Vroom: it went.\r\nlevel: Easy\r\nQ: Two?\r\n* yes\r\n- no');
  assert.equal(quiz.title, 'Dad is 60');
  assert.equal(quiz.theme, 'christmas');
  assert.deepEqual(quiz.questions[0], { question: 'First car?', options: ['Mini', 'Ford Fiesta'], answer: 1, fact: 'Vroom: it went.', level: 'easy' });
  assert.equal(quiz.questions.length, 2);
  assert.deepEqual(parseQuiz(formatQuiz(quiz)), quiz);
});

test('mistakes are explained with a line number', () => {
  for (const [text, message] of [
    ['', /no questions/],
    ['Q: One?\n- a\n- b', /Line 1: .*one right answer.*It has 0/],
    ['Q: One?\n* a\n* b', /It has 2/],
    ['Q: One?\n* a', /2 to 4 answers/],
    ['Q: One?\n* a\n- b\n- c\n- d\n- e', /2 to 4 answers/],
    ['Q: One?\n* a\n- A', /the same/],
    ['* a', /Line 1: .*no question above/],
    ['\nhello', /Line 2: start this line/],
    ['Theme: space\nQ: One?\n* a\n- b', /party or christmas/],
    [`Q: One?\n* a\n- b\nHeadline: ${'x'.repeat(41)}`, /Line 4: this headline is too long/],
    [`Q: ${'x'.repeat(141)}\n* a\n- b`, /141 letters, the most is 140/],
  ]) assert.throws(() => parseQuiz(text), message);
});

test('every quiz in the box works', () => {
  const list = listQuizzes(['quizzes', 'quizzes/extras'].map((name) => ({ name, dir: path.join(ROOT, name) })));
  assert.ok(list.length >= 5);
  for (const quiz of list) {
    assert.equal(quiz.problem, undefined);
    assert.ok(quiz.questions.length >= 10, quiz.id);
    assert.equal(new Set(quiz.questions.map((q) => q.question)).size, quiz.questions.length, `${quiz.id} repeats a question`);
  }
  assert.ok(parseQuiz(fs.readFileSync(path.join(ROOT, 'surprise/bonus.example.txt'), 'utf8')).questions[0].headline);
});

test('reads what an AI chat sends back', () => {
  const quiz = readReply('Sure! Here it is:\n\n**Title:** Owls\n**Theme:** space\n\n**Q1:** What is 2**3?\n* 8\n- 6\n**Fact:** Maths!\n\n2) lost line\nQ2. Second?\n- a\n* b\nLet me know!', 'birds');
  assert.equal(quiz.title, 'Owls');
  assert.equal(quiz.theme, 'party');
  assert.deepEqual(quiz.questions.map((q) => [q.question, q.options[q.answer], q.fact]), [['What is 2**3?', '8', 'Maths!'], ['Second?', 'b', '']]);
  assert.equal(readReply(`Title: ${'long '.repeat(9)}\nQ: One?\n* a\n- b`, 'birds').title, 'birds');
  assert.throws(() => readReply('hello', 'birds'), /no quiz/);
  assert.throws(() => readReply('Q: One?\n• a\n• b', 'birds'), /None of the questions[^]*one right answer/);
});

test('a broken quiz is listed with the reason', () => {
  const dir = folder();
  fs.writeFileSync(path.join(dir, 'my-quiz.txt'), 'Q: One?\n- a\n- b');
  const [quiz] = listQuizzes([{ name: 'my-quizzes', dir }, { name: 'none', dir: path.join(dir, 'missing') }]);
  assert.match(quiz.problem, /^my-quizzes\/my-quiz\.txt: Line 1/);
});
