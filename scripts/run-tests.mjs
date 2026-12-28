/** Runs every test file, a few at a time. Usage: npm test [-- name-filter] */
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { createRequire } from 'node:module';

const tsx = createRequire(import.meta.url).resolve('tsx/cli');
const filter = process.argv[2] ?? '';
const files = [
  ...readdirSync('tests/unit').filter((name) => name.endsWith('.test.ts')).map((name) => `tests/unit/${name}`),
  ...readdirSync('tests').filter((name) => name.endsWith('.ts')).map((name) => `tests/${name}`),
].filter((file) => file.includes(filter));

if (files.length === 0) {
  console.error(`No test files match "${filter}".`);
  process.exit(1);
}

const run = (file) =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, [tsx, file], { timeout: 60_000 });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('close', (code) => {
      console.log(`${code === 0 ? 'PASS' : 'FAIL'}  ${file}`);
      if (code !== 0) console.log(output);
      resolve(code === 0);
    });
  });

const queue = [...files];
let failed = 0;
await Promise.all(
  Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      if (!(await run(file))) failed += 1;
    }
  })
);
console.log(`\n${files.length - failed} of ${files.length} test files passed.`);
process.exit(failed ? 1 : 0);
