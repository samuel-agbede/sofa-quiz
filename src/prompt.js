// What the AI is told when it writes a quiz, with or without an API key.
import { formatQuiz, LEVELS, LIMITS, parseQuiz, THEMES } from './quiz.js';

export const brief = (topic, players, count) => `Write ${count} multiple-choice questions for a live quiz that people play together on a TV, using their phones to answer.

<topic>${topic}</topic>
<players>${players}</players>

- About 40% easy, 40% medium and 20% hard, judged for these players. Everyone should get some right.
- Only facts you are completely sure of and that will still be true in ten years. No current records, prices, leaders or latest winners.
- Exactly one right answer. The wrong ones are believable but clearly wrong.
- No question gives away the answer to another, and no two ask for the same thing.
- Suitable for everyone in the room, including children, unless the topic or players say otherwise.
- "fact" is one short, fun sentence shown after the answer. It must be true as well.
- Longest allowed, counting letters and spaces: title ${LIMITS.title}, question 110, each answer 32, fact 120. Shorter is better.
- Use the "christmas" theme only for a Christmas quiz.`;

// For pasting into any AI chat. The code block matters: without it, chats turn * and - into the same bullet.
export const chatPrompt = (topic, players, count) => `${brief(topic, players, count)}

Before you reply, answer every question again yourself and replace any you are not sure about.

Reply with one code block and nothing else, in exactly this format. "*" marks the right answer and "-" a wrong one. Every question has 1 right and 3 wrong answers.

\`\`\`
Title: (title)
Theme: (${THEMES.join(' or ')})

Q: (question)
* (right answer)
- (wrong answer)
- (wrong answer)
- (wrong answer)
Fact: (fact)
Level: (${LEVELS.join(', ')})
\`\`\``;

// Finds the quiz in whatever was copied from the chat. Questions with a mistake are left out and counted.
export function readReply(reply, topic) {
  const lines = reply.split(/\r?\n/).filter((l) => !/^\s*```/.test(l))
    .map((l) => l.trim().replace(/^\*\*(Title|Theme|Q|Fact|Level)(\s*\d+)?\s*:?\s*\*\*\s*:?/i, '$1:').replace(/^Q\s*\d+\s*[:.)]/i, 'Q:'));
  const header = (key) => lines.find((l) => new RegExp(`^${key}:`, 'i').test(l))?.replace(/^\w+:\s*/, '') || '';
  const parts = [];
  for (const line of lines) {
    if (/^Q:/i.test(line)) parts.push([]);
    if (/^(Q:|Fact:|Level:|[*-])/i.test(line)) parts.at(-1)?.push(line);
  }
  if (!parts.length) throw new Error('There is no quiz in what you copied.');

  let problem;
  const questions = parts.flatMap((part) => {
    try { return parseQuiz(part.join('\n')).questions; } catch (err) { problem ||= err.message.replace(/^Line \d+: /, ''); return []; }
  });
  if (!questions.length) throw new Error(`None of the questions could be used. The first problem: ${problem}`);
  const title = header('Title');
  const theme = header('Theme').toLowerCase();
  const quiz = { title: title && title.length <= LIMITS.title ? title : topic.slice(0, LIMITS.title), theme: THEMES.includes(theme) ? theme : 'party', questions };
  parseQuiz(formatQuiz(quiz));
  return { ...quiz, leftOut: parts.length - questions.length };
}
