// Kompilerar och kör C++ lokalt med g++ för att verifiera facit i innehållet.
import { execFile } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';

export interface LocalRun {
  compiled: boolean;
  compileErrors: string;
  stdout: string;
  code: number | null;
  timedOut: boolean;
}

// Högst ett program per kärna åt gången, så att tidsgränserna är rättvisa när testerna körs parallellt.
let free = Math.max(1, availableParallelism());
const waiting: (() => void)[] = [];
async function slot<T>(job: () => Promise<T>): Promise<T> {
  if (free > 0) free--;
  else await new Promise<void>((r) => waiting.push(r));
  try {
    return await job();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else free++;
  }
}

const FLAGS = ['-std=c++20', '-Wall'];

// <iostream> förkompileras en gång: samma strikta kontroll, men ungefär halva tiden per program.
const headers = (async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cq-pch-'));
  writeFileSync(join(dir, 'probe.cpp'), '#include <iostream>\n');
  const deps = await exec('g++', [...FLAGS, '-M', 'probe.cpp'], { cwd: dir });
  const file = deps.stdout.split(/\s+/).find((x) => x.endsWith('/iostream'));
  if (file) await exec('g++', [...FLAGS, '-x', 'c++-header', file, '-o', 'iostream.gch'], { cwd: dir, timeout: 60000 });
  return dir;
})();

function exec(cmd: string, args: string[], opts: { input?: string; timeout?: number; cwd?: string }) {
  return new Promise<{ stdout: string; stderr: string; code: number | null; killed: boolean }>((resolve) => {
    const child = execFile(cmd, args, { timeout: opts.timeout ?? 20000, cwd: opts.cwd, maxBuffer: 1 << 20, env: { ...process.env, LC_ALL: 'C' } }, (err, stdout, stderr) => {
      resolve({ stdout, stderr, code: err ? ((err as NodeJS.ErrnoException & { code?: number }).code as unknown as number) ?? 1 : 0, killed: Boolean(err && (err as { killed?: boolean }).killed) });
    });
    child.stdin?.on('error', () => {});
    if (opts.input !== undefined) child.stdin?.end(opts.input);
    else child.stdin?.end();
  });
}

const cache = new Map<string, Promise<{ dir: string; ok: boolean; errors: string }>>();

function compile(code: string) {
  let p = cache.get(code);
  if (!p) {
    p = (async () => {
      const dir = mkdtempSync(join(tmpdir(), 'cq-'));
      writeFileSync(join(dir, 'main.cpp'), code);
      const pch = await headers;
      const r = await slot(() => exec('g++', [...FLAGS, '-I', pch, '-o', 'prog', 'main.cpp'], { cwd: dir, timeout: 60000 }));
      return { dir, ok: r.code === 0, errors: r.stderr };
    })();
    cache.set(code, p);
  }
  return p;
}

export async function runLocal(code: string, stdin = ''): Promise<LocalRun> {
  const c = await compile(code);
  if (!c.ok) return { compiled: false, compileErrors: c.errors, stdout: '', code: null, timedOut: false };
  const r = await slot(() => exec(join(c.dir, 'prog'), [], { input: stdin, timeout: 3000, cwd: c.dir }));
  return { compiled: true, compileErrors: '', stdout: r.stdout, code: r.code, timedOut: r.killed };
}

export function cleanup() {
  void headers.then((dir) => rmSync(dir, { recursive: true, force: true }));
  for (const p of cache.values()) p.then((c) => rmSync(c.dir, { recursive: true, force: true }));
}
