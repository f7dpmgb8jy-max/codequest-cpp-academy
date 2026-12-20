// Kompilerar och kör C++ lokalt med g++ för att verifiera facit i innehållet.
import { execFile } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface LocalRun {
  compiled: boolean;
  compileErrors: string;
  stdout: string;
  code: number | null;
  timedOut: boolean;
}

function exec(cmd: string, args: string[], opts: { input?: string; timeout?: number; cwd?: string }) {
  return new Promise<{ stdout: string; stderr: string; code: number | null; killed: boolean }>((resolve) => {
    const child = execFile(cmd, args, { timeout: opts.timeout ?? 20000, cwd: opts.cwd, maxBuffer: 1 << 20 }, (err, stdout, stderr) => {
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
      const r = await exec('g++', ['-std=c++20', '-Wall', '-o', 'prog', 'main.cpp'], { cwd: dir, timeout: 60000 });
      return { dir, ok: r.code === 0, errors: r.stderr };
    })();
    cache.set(code, p);
  }
  return p;
}

export async function runLocal(code: string, stdin = ''): Promise<LocalRun> {
  const c = await compile(code);
  if (!c.ok) return { compiled: false, compileErrors: c.errors, stdout: '', code: null, timedOut: false };
  const r = await exec(join(c.dir, 'prog'), [], { input: stdin, timeout: 5000, cwd: c.dir });
  return { compiled: true, compileErrors: '', stdout: r.stdout, code: r.code, timedOut: r.killed };
}

export function cleanup() {
  for (const p of cache.values()) p.then((c) => rmSync(c.dir, { recursive: true, force: true }));
}
