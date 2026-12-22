import type { CompilerBackend, Diagnostic, RunRequest, RunResult, SourceFile } from './types';
import { MAX_OUTPUT_CHARS } from './types';

const MAIN_NAMES = ['<source>', 'prog.cc', 'example.cpp', 'main.cpp'];
const DIAG_RE = /^([^\s:]+):(\d+):(\d+):\s*(fatal error|error|warning|note):\s*(.*)$/;
const LINK_RE = /^(?:.*?([^\s/:]+):(?:(\d+):)?\([^)]*\):\s*)?(?:.*:\s*)?((?:undefined reference to|multiple definition of) .*)$/;

// eslint-disable-next-line no-control-regex
const stripAnsi = (s: string) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');

export function parseDiagnostics(text: string): Diagnostic[] {
  const out: Diagnostic[] = [];
  let caller: RegExpExecArray | null = null;
  let inLibrary: string | null = null;
  for (const raw of text.split('\n')) {
    // Compiler Explorer lägger projektets övriga filer i /app/.
    const line = stripAnsi(raw).trim().replace(/^\/app\//, '').replace(/[‘’]/g, "'");
    caller ??= /^([^\s:/]+):(\d+):(\d+):\s+required from here/.exec(line);
    const m = DIAG_RE.exec(line);
    if (m) {
      if (m[1].startsWith('/')) {
        // Rader i standardbibliotekets egna filer.
        if (/error/.test(m[4])) inLibrary ??= m[5];
        continue;
      }
      const sev = m[4] === 'fatal error' ? 'error' : (m[4] as Diagnostic['severity']);
      const d: Diagnostic = { line: Number(m[2]), column: Number(m[3]), severity: sev, message: m[5] };
      if (!MAIN_NAMES.includes(m[1])) d.file = m[1];
      out.push(d);
      continue;
    }
    const l = LINK_RE.exec(line);
    if (l) {
      const d: Diagnostic = { line: Number(l[2] ?? 0), column: 0, severity: 'error', message: l[3].replace(/`/g, "'") };
      if (l[1] && !MAIN_NAMES.includes(l[1]) && /\.(cpp|cc|h|hpp)$/.test(l[1])) d.file = l[1];
      if (!out.some((x) => x.message === d.message)) out.push(d);
    }
  }
  // Felet märks ibland först inne i biblioteket, till exempel när sort får något som inte kan jämföras.
  if (inLibrary && caller && !out.some((d) => d.severity === 'error')) out.push({ line: Number(caller[2]), column: Number(caller[3]), severity: 'error', message: inLibrary, ...(MAIN_NAMES.includes(caller[1]) ? {} : { file: caller[1] }) });
  return out;
}

const cppFiles = (files: SourceFile[] = []) => files.filter((f) => /\.(cpp|cc|cxx)$/i.test(f.name)).map((f) => f.name);

function limit(s: string): { text: string; truncated: boolean } {
  if (s.length <= MAX_OUTPUT_CHARS) return { text: s, truncated: false };
  return { text: s.slice(0, MAX_OUTPUT_CHARS), truncated: true };
}

function serviceError(backend: string, started: number, message: string, timedOut = false): RunResult {
  return {
    phase: 'service',
    diagnostics: [],
    compilerOutput: '',
    stdout: '',
    stderr: '',
    exitCode: null,
    killed: false,
    truncated: false,
    backend,
    durationMs: Date.now() - started,
    serviceMessage: message,
    ...(timedOut ? { timedOut } : {}),
  };
}

async function postJson(url: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
}

const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

function networkMessage(e: unknown): string {
  if (isAbort(e)) return 'Inget svar inom 30 sekunder, så körningen stoppades. Har programmet en oändlig loop, eller väntar det på mer inmatning?';
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'Du verkar vara offline. Kodkörning kräver internet.';
  return 'Kunde inte nå kompileringstjänsten. Försök igen eller byt tjänst i Inställningar.';
}

/** Compiler Explorer (godbolt.org) – öppet REST-API, kör koden i en sandlåda med tidsgräns. */
export const compilerExplorer: CompilerBackend = {
  id: 'ce',
  name: 'Compiler Explorer',
  host: 'godbolt.org',
  description: 'GCC 14.2, C++20. Koden skickas till godbolt.org, kompileras och körs i deras sandlåda.',
  async run(req: RunRequest, signal?: AbortSignal): Promise<RunResult> {
    const started = Date.now();
    let res: Response;
    try {
      res = await postJson(
        'https://godbolt.org/api/compiler/g142/compile',
        {
          source: req.code,
          options: {
            userArguments: ['-std=c++20 -Wall -fdiagnostics-color=never', ...cppFiles(req.files)].join(' '),
            executeParameters: { args: [], stdin: req.stdin },
            compilerOptions: { executorRequest: true },
            filters: { execute: true },
            tools: [],
            libraries: [],
          },
          files: (req.files ?? []).map((f) => ({ filename: f.name, contents: f.code })),
          lang: 'c++',
          allowStoreCodeDebug: false,
        },
        signal,
      );
    } catch (e) {
      return serviceError(this.name, started, networkMessage(e), isAbort(e));
    }
    if (res.status === 429) return serviceError(this.name, started, 'Tjänsten säger att det gjorts för många körningar. Vänta en stund.');
    if (!res.ok) return serviceError(this.name, started, `Tjänsten svarade med fel (${res.status}).`);
    const d = await res.json();
    const lines = (arr: { text: string }[] | undefined) => (arr ?? []).map((x) => stripAnsi(x.text)).join('\n');
    const build = d.buildResult ?? {};
    const compilerOutput = lines(build.stderr);
    const diagnostics = parseDiagnostics(compilerOutput);
    if (build.code !== 0 || !d.didExecute) {
      if (!diagnostics.some((x) => x.severity === 'error') && !compilerOutput && build.code === 0) {
        return serviceError(this.name, started, 'Programmet kunde inte köras av tjänsten.');
      }
      return {
        phase: 'compile',
        diagnostics,
        compilerOutput,
        stdout: '',
        stderr: '',
        exitCode: null,
        killed: false,
        truncated: false,
        backend: this.name,
        durationMs: Date.now() - started,
      };
    }
    const stdoutRaw = (d.stdout ?? []).length ? lines(d.stdout) + '\n' : '';
    const out = limit(stdoutRaw);
    const code: number = typeof d.code === 'number' ? d.code : 0;
    return {
      phase: 'run',
      diagnostics,
      compilerOutput,
      stdout: out.text,
      stderr: lines(d.stderr),
      exitCode: code,
      killed: Boolean(d.timedOut) || code === 137 || code === 143 || code === -1,
      truncated: out.truncated || Boolean(d.truncated),
      backend: this.name,
      durationMs: Date.now() - started,
    };
  },
};

/** Wandbox (wandbox.org) – öppen onlinekompilator, tillåten för undervisning enligt dess FAQ. */
export const wandbox: CompilerBackend = {
  id: 'wandbox',
  name: 'Wandbox',
  host: 'wandbox.org',
  description: 'GCC 13.2, C++20. Koden skickas till wandbox.org, kompileras och körs i deras sandlåda.',
  async run(req: RunRequest, signal?: AbortSignal): Promise<RunResult> {
    const started = Date.now();
    let res: Response;
    try {
      res = await postJson(
        'https://wandbox.org/api/compile.json',
        {
          code: req.code,
          codes: (req.files ?? []).map((f) => ({ file: f.name, code: f.code })),
          compiler: 'gcc-13.2.0',
          options: 'warning,c++20',
          'compiler-option-raw': cppFiles(req.files).join('\n'),
          stdin: req.stdin,
          save: false,
        },
        signal,
      );
    } catch (e) {
      return serviceError(this.name, started, networkMessage(e), isAbort(e));
    }
    if (res.status === 429) return serviceError(this.name, started, 'Tjänsten säger att det gjorts för många körningar. Vänta en stund.');
    if (!res.ok) return serviceError(this.name, started, `Tjänsten svarade med fel (${res.status}).`);
    const d = await res.json();
    const compilerOutput = stripAnsi(d.compiler_error ?? '');
    const diagnostics = parseDiagnostics(compilerOutput);
    const status = d.status !== undefined && d.status !== '' ? Number(d.status) : null;
    if (diagnostics.some((x) => x.severity === 'error') && !d.program_output && !d.program_error) {
      return {
        phase: 'compile',
        diagnostics,
        compilerOutput,
        stdout: '',
        stderr: '',
        exitCode: null,
        killed: false,
        truncated: false,
        backend: this.name,
        durationMs: Date.now() - started,
      };
    }
    const out = limit(d.program_output ?? '');
    return {
      phase: 'run',
      diagnostics,
      compilerOutput,
      stdout: out.text,
      stderr: d.program_error ?? '',
      exitCode: status,
      killed: Boolean(d.signal) || status === 137 || status === 143,
      truncated: out.truncated,
      backend: this.name,
      durationMs: Date.now() - started,
    };
  },
};

export const BACKENDS: CompilerBackend[] = [compilerExplorer, wandbox];
