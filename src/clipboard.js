// Copy and paste, using what each kind of computer already has.
import { spawnSync } from 'node:child_process';

const powershell = (script) => ['powershell', ['-NoProfile', '-Command', `[Console]::InputEncoding = [Console]::OutputEncoding = [Text.Encoding]::UTF8; ${script}`]];
const TOOLS = {
  darwin: [{ copy: ['pbcopy', []], paste: ['pbpaste', []] }],
  win32: [{ copy: powershell('Set-Clipboard -Value ([Console]::In.ReadToEnd())'), paste: powershell('Get-Clipboard -Raw') }],
  linux: [
    ...(process.env.WAYLAND_DISPLAY ? [{ copy: ['wl-copy', []], paste: ['wl-paste', []] }] : []),
    { copy: ['xclip', ['-selection', 'clipboard']], paste: ['xclip', ['-selection', 'clipboard', '-o']] },
    { copy: ['xsel', ['-ib']], paste: ['xsel', ['-ob']] },
  ],
}[process.platform] || [];

// macOS mangles accents unless it is told the text is UTF-8.
const options = { env: { ...process.env, LC_CTYPE: 'UTF-8' }, encoding: 'utf8', timeout: 8000 };

export const copy = (text) => TOOLS.some(({ copy: [cmd, args] }) => spawnSync(cmd, args, { ...options, input: text, stdio: ['pipe', 'ignore', 'ignore'] }).status === 0);

export function paste() {
  for (const { paste: [cmd, args] } of TOOLS) {
    const { status, stdout } = spawnSync(cmd, args, options);
    if (status === 0) return stdout;
  }
  return '';
}
