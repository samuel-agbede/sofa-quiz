// Writes a quiz with Claude, then has it answer its own questions without seeing the
// answers. Any question where the two disagree is thrown away.
import Anthropic from '@anthropic-ai/sdk';
import { brief } from './prompt.js';
import { formatQuiz, LEVELS, LIMITS, parseQuiz, THEMES } from './quiz.js';

const MODEL = 'claude-opus-5-6';
const SPARE = 4; // written on top of what was asked for, to replace any that get thrown away

const text = { type: 'string' };
const object = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const QUIZ = object({
  title: text,
  theme: { type: 'string', enum: THEMES },
  questions: {
    type: 'array',
    items: object({ level: { type: 'string', enum: LEVELS }, question: text, right: text, wrong1: text, wrong2: text, wrong3: text, fact: text }),
  },
});
const ANSWERS = object({
  answers: {
    type: 'array',
    items: object({ number: { type: 'integer' }, choice: { type: 'string', enum: ['A', 'B', 'C', 'D', 'none'] }, problem: { type: 'boolean' } }),
  },
});

const check = (list) => `Here are some quiz questions. Answer each one from your own knowledge.

Choose "none" if no option is right. Set "problem" to true if more than one option could be defended, or if the question is wrong, misleading or out of date.

${list.map((q, i) => `${i + 1}. ${q.question}\n${q.options.map((o, k) => `   ${'ABCD'[k]}) ${o}`).join('\n')}`).join('\n\n')}`;

async function ask(client, model, prompt, schema) {
  for (let tries = 0; ; tries++) {
    const message = await client.beta.messages.create({
      model,
      max_tokens: 16000,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
      // If this model declines a harmless question by mistake, another one answers instead.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages: [{ role: 'user', content: prompt }],
    });
    if (message.stop_reason === 'refusal') throw new Error('The AI would not write about that. Try a different topic.');
    const reply = message.content.filter((b) => b.type === 'text').at(-1);
    if (message.stop_reason === 'end_turn' && reply) return JSON.parse(reply.text);
    if (tries) throw new Error('The AI’s reply was not complete. Please try again.');
  }
}

export async function writeQuiz({ apiKey, topic, players, count, model = MODEL, onStep = () => {} }) {
  const client = apiKey ? new Anthropic({ apiKey }) : new Anthropic(); // without a key, uses the environment or `ant auth login`
  onStep(`Writing questions about ${topic}…`);
  const draft = await ask(client, model, brief(topic, players, count + SPARE), QUIZ);

  // Goes through the same checks as a quiz typed by hand, one question at a time.
  const title = draft.title.length <= LIMITS.title ? draft.title : topic.slice(0, LIMITS.title);
  const usable = draft.questions.flatMap((q, i) => {
    const options = [q.wrong1, q.wrong2, q.wrong3];
    options.splice(i % 4, 0, q.right);
    try {
      return parseQuiz(formatQuiz({ title: 'x', questions: [{ question: q.question, options, answer: i % 4, fact: q.fact, level: q.level }] })).questions;
    } catch { return []; }
  });

  onStep('Checking every answer…');
  const { answers } = await ask(client, model, check(usable), ANSWERS);
  const agreed = usable.filter((q, i) => {
    const a = answers.find((x) => x.number === i + 1);
    return a && !a.problem && 'ABCD'.indexOf(a.choice) === q.answer;
  });
  if (agreed.length < Math.min(count, 4)) throw new Error('Too few questions passed the check. Try again, or try a broader topic.');

  // Keep a spread of levels when there are more than enough.
  while (agreed.length > count) {
    const most = LEVELS.map((l) => [l, agreed.filter((q) => q.level === l).length / (l === 'hard' ? 1 : 2)]).sort((a, b) => b[1] - a[1])[0][0];
    agreed.splice(agreed.findLastIndex((q) => q.level === most), 1);
  }
  return { title, theme: draft.theme, questions: agreed };
}

// Turns an API error into something a person can act on.
export function explain(err) {
  if (err instanceof Anthropic.CredentialsError) return { badKey: true, text: 'No API key or `ant auth login` sign-in was found.' };
  if (err instanceof Anthropic.AuthenticationError) return { badKey: true, text: 'That key was not accepted. Check that you copied all of it.' };
  if (err instanceof Anthropic.PermissionDeniedError) return { badKey: true, text: 'That key is not allowed to do this.' };
  if (err instanceof Anthropic.RateLimitError) return { text: 'Too many requests just now. Wait a minute and try again.' };
  if (err instanceof Anthropic.APIConnectionError) return { text: 'Could not reach the AI. Check your internet connection.' };
  if (err instanceof Anthropic.APIError) return { text: `The AI service said: ${err.error?.error?.message || err.message}` };
  return { text: err.message };
}
