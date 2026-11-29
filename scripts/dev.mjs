/**
 * `npm run dev`: the API and the site together, one command, one Ctrl+C.
 * The site runs on http://localhost:3000 and proxies /api to the API on
 * :8787 (see vite.config.js), so the browser only ever talks to one origin.
 */
import { spawn } from 'node:child_process';

const children = [
  ['api', 'npm', ['run', 'dev:api']],
  ['web', 'npm', ['run', 'dev:web']]
].map(([name, command, args]) => {
  const child = spawn(command, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32'
  });
  const tag = `[${name}] `;
  const pipe = (stream, out) => {
    let rest = '';
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      const lines = (rest + chunk).split('\n');
      rest = lines.pop() ?? '';
      for (const line of lines) out.write(`${tag}${line}\n`);
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => {
    if (stopping) return;
    console.error(`${tag}đã dừng (mã ${code ?? 0}). Dừng cả hai.`);
    stop(code ?? 1);
  });
  return child;
});

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill('SIGTERM');
  setTimeout(() => process.exit(code), 400);
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
