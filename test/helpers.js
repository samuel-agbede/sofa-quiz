import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function until(check, ms = 20000) {
  for (const t = Date.now(); !check();) {
    if (Date.now() - t > ms) throw new Error(`Timed out waiting for ${check}`);
    await sleep(5);
  }
}

export const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'sofa-quiz-'));

// Starts the real program in its own folder, answering the menu with `typed`.
export function run(cwd, args = [], { typed = '', env = {} } = {}) {
  const child = spawn(process.execPath, [path.join(ROOT, 'src/cli.js'), '--no-open', '--port', '0', ...args], {
    cwd, env: { ...process.env, HOME: cwd, USERPROFILE: cwd, ANTHROPIC_API_KEY: '', ANTHROPIC_AUTH_TOKEN: '', SPEED: '25', ...env },
  });
  const app = { out: '', port: 0, code: undefined, stop: () => child.kill() };
  const read = (d) => { app.out += d; app.port ||= Number(/localhost:(\d+)\/screen/.exec(app.out)?.[1] || 0); };
  child.stdout.on('data', read);
  child.stderr.on('data', read);
  child.on('close', (code) => { app.code = code ?? 'stopped'; });
  child.stdin.on('error', () => {});
  if (typed === null) app.type = (line) => child.stdin.write(`${line}\n`); // answer one question at a time
  else child.stdin.end(typed);
  app.started = () => until(() => app.port || app.code !== undefined);
  return app;
}

export function connect(port, first, headers = {}) {
  const c = { state: null, all: [], closed: null };
  c.ws = new WebSocket(`ws://localhost:${port}`, { headers });
  c.send = (d) => c.ws.send(JSON.stringify(d));
  c.ws.on('open', () => c.send(first));
  c.ws.on('error', () => {});
  c.ws.on('close', (code) => { c.closed = code; });
  c.ws.on('message', (raw) => {
    const m = JSON.parse(raw);
    c.all.push(m);
    if (m.t === 'joined') c.token = m.token;
    if (m.t === 'joinError' || m.t === 'problem') c.error = m.text;
    if (m.t === 'state') { c.state = m; c.on?.(m); }
  });
  c.control = (action, more) => c.send({ t: 'control', action, ...more });
  return c;
}
