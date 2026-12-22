import { afterEach, describe, expect, test, vi } from 'vitest';
import { compilerExplorer, parseDiagnostics, wandbox } from '../../src/compiler/backends';
import { classifyResult } from '../../src/compiler/classify';
import { explainDiagnostic } from '../../src/compiler/explain';

const reply = (body: unknown, status = 200) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));
afterEach(() => vi.unstubAllGlobals());
const req = { code: 'int main(){}', stdin: '' };
const L = (...t: string[]) => t.map((text) => ({ text }));

// Svaren nedan är hämtade från de riktiga tjänsterna 2026-12-21.
describe('kompilatorns svar', () => {
  test('Wandbox: länkfel räknas som kompileringsfel, inte som att programmet kördes', async () => {
    reply({ status: '1', compiler_error: "/usr/bin/ld: /tmp/ccI7KKMX.o: in function `main':\nprog.cc:(.text+0x5): undefined reference to `f()'\ncollect2: error: ld returned 1 exit status\n" });
    const r = await wandbox.run(req);
    expect(r.phase).toBe('compile');
    expect(classifyResult(r).kind).toBe('link');
    expect(r.diagnostics[0].message).toContain("undefined reference to 'f()'");
    expect(explainDiagnostic(r.diagnostics[0])?.category).toBe('lankning');
  });
  test('Compiler Explorer: länkfel får en förklarad diagnos', async () => {
    reply({ code: -1, didExecute: false, stdout: [], stderr: L('Build failed'), buildResult: { code: 1, stderr: L('/x/ld: /tmp/a.o: in function `main\':', "<source>:5:(.text+0x5): undefined reference to `f()'", 'collect2: error: ld returned 1 exit status') } });
    const r = await compilerExplorer.run(req);
    expect(classifyResult(r).kind).toBe('link');
    expect(r.diagnostics[0].line).toBe(5);
  });
  test('varningar plus lyckad körning på Wandbox är fortfarande en körning', async () => {
    reply({ status: '0', compiler_error: "prog.cc:5:27: warning: unused variable 'a' [-Wunused-variable]\n" });
    const r = await wandbox.run(req);
    expect(r.phase).toBe('run');
    expect(classifyResult(r).kind).toBe('ok');
  });
  test('krasch utan output är körningsfel', async () => {
    reply({ status: '139' });
    const r = await wandbox.run(req);
    expect(classifyResult(r)).toMatchObject({ kind: 'runtime' });
  });
  test('tidsgräns hos Compiler Explorer', async () => {
    reply({ code: 143, didExecute: true, timedOut: true, stdout: [], stderr: L('Killed - execution timed out after 20s'), buildResult: { code: 0, stderr: [] } });
    expect(classifyResult(await compilerExplorer.run(req)).kind).toBe('timeout');
  });
  test('oändlig utskrift skiljs från tidsgräns', async () => {
    reply({ code: 143, didExecute: true, timedOut: false, truncated: true, stdout: L('hej'), stderr: [], buildResult: { code: 0, stderr: [] } });
    expect(classifyResult(await compilerExplorer.run(req)).kind).toBe('output');
  });
  test('egen tidsgräns (Wandbox svarar inte på oändliga loopar) är timeout, inte nätverksfel', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new DOMException('x', 'AbortError'); }));
    const r = await wandbox.run(req);
    expect(classifyResult(r).kind).toBe('timeout');
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    expect(classifyResult(await wandbox.run(req)).kind).toBe('network');
  });
  test('syntaxfel skiljs från andra kompileringsfel', () => {
    const base = { phase: 'compile' as const, compilerOutput: '', stdout: '', stderr: '', exitCode: null, killed: false, truncated: false, backend: '', durationMs: 0 };
    expect(classifyResult({ ...base, diagnostics: parseDiagnostics("<source>:5:1: error: expected ',' or ';' before 'cout'") }).kind).toBe('syntax');
    expect(classifyResult({ ...base, diagnostics: parseDiagnostics("<source>:5:1: error: 'x' was not declared in this scope") }).kind).toBe('compile');
  });
  test('cin som får slut på inmatning pekas ut', () => {
    const r = { phase: 'run' as const, diagnostics: [], compilerOutput: '', stdout: 'Val: ', stderr: '', exitCode: 0, killed: false, truncated: false, backend: '', durationMs: 0 };
    expect(classifyResult(r, { code: 'int main(){int a; cin >> a;}', stdin: '' }).kind).toBe('input');
    expect(classifyResult(r, { code: 'int main(){int a; cin >> a;}', stdin: '4' }).kind).toBe('ok');
    expect(classifyResult(r, { code: 'int main(){ // cin >> a\n}', stdin: '' }).kind).toBe('ok');
  });
});

describe('flera filer', () => {
  test('diagnoser i andra filer får filnamn', () => {
    const [d] = parseDiagnostics("player.cpp:1:25: error: 'y' was not declared in this scope");
    expect(d).toMatchObject({ file: 'player.cpp', line: 1, column: 25 });
    expect(parseDiagnostics("prog.cc:2:1: error: x")[0].file).toBeUndefined();
  });
  test('typografiska citattecken från g++ i UTF-8-miljö blir raka, så att förklaringarna känner igen dem', () => {
    expect(parseDiagnostics('<source>:5:1: error: ‘guld’ was not declared in this scope')[0].message).toBe("'guld' was not declared in this scope");
  });
  test('egna .h-filer hos Compiler Explorer har sökvägen /app/', () => {
    const [d] = parseDiagnostics("In file included from <source>:2:\n/app/a.h:4:5: error: expected ',' or ';' before 'return'");
    expect(d).toMatchObject({ file: 'a.h', line: 4, column: 5 });
  });
  test('fel inne i standardbiblioteket pekar på elevens rad som orsakade det', () => {
    const t = "/opt/gcc/include/c++/14.2.0/bits/stl_algo.h:1:2:   required from 'void std::sort(_It, _It)'\n<source>:9:9:   required from here\n/opt/gcc/include/c++/14.2.0/bits/predefined_ops.h:45:23: error: no match for 'operator<'";
    expect(parseDiagnostics(t)).toEqual([{ line: 9, column: 9, severity: 'error', message: "no match for 'operator<'" }]);
  });
  test('systemhuvuden räknas inte som elevens fel men tappas inte bort', () => {
    const ds = parseDiagnostics("/usr/include/c++/13/ostream:12:3: note: candidate: x\n<source>:4:6: error: no match for 'operator>>'");
    expect(ds).toHaveLength(1);
  });
  test('filerna skickas på det sätt som respektive tjänst kompilerar på riktigt', async () => {
    const files = [{ name: 'player.h', code: 'int f();' }, { name: 'player.cpp', code: 'int f(){return 1;}' }];
    reply({ status: '0' });
    await wandbox.run({ ...req, files });
    let body = JSON.parse(vi.mocked(fetch).mock.calls[0][1]!.body as string);
    expect(body.codes).toEqual([{ file: 'player.h', code: 'int f();' }, { file: 'player.cpp', code: 'int f(){return 1;}' }]);
    expect(body['compiler-option-raw'].split('\n')).toContain('player.cpp');
    expect(body['compiler-option-raw']).not.toContain('player.h');
    reply({ code: 0, didExecute: true, stdout: [], stderr: [], buildResult: { code: 0, stderr: [] } });
    await compilerExplorer.run({ ...req, files });
    body = JSON.parse(vi.mocked(fetch).mock.calls[0][1]!.body as string);
    expect(body.files).toHaveLength(2);
    expect(body.options.userArguments).toMatch(/ player\.cpp$/);
  });
});
