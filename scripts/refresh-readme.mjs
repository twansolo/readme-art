import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const check = process.argv.includes('--check');
const start = '<!-- ART:BEGIN -->';
const end = '<!-- ART:END -->';
const scratch = await mkdtemp(join(tmpdir(), 'readme-art-dogfood-'));
try {
  execFileSync(process.execPath, ['dist/cli.cjs', 'build', 'README.art', '--hosted', '--out', scratch], {
    cwd: root, stdio: 'inherit'
  });
  const current = await readFile(join(root, 'README.md'), 'utf8');
  const a = current.indexOf(start), b = current.indexOf(end);
  if (a !== 0 || b < a || current.lastIndexOf(start) !== a || current.lastIndexOf(end) !== b) {
    throw new Error('Expected a unique ART block at the beginning of README.md');
  }
  const generated = await readFile(join(scratch, 'README.md'), 'utf8');
  const svg = await readFile(join(scratch, 'art.svg'), 'utf8');
  const next = start + '\n' + generated.trimEnd() + '\n' + end + current.slice(b + end.length);
  const oldSvg = await readFile(join(root, 'art.svg'), 'utf8').catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (check) {
    if (current !== next || oldSvg !== svg) throw new Error('Generated ART is stale. Run node scripts/refresh-readme.mjs');
  } else {
    if (current !== next) await writeFile(join(root, 'README.md'), next);
    if (oldSvg !== svg) await writeFile(join(root, 'art.svg'), svg);
  }
} finally {
  await rm(scratch, { recursive: true, force: true });
}
