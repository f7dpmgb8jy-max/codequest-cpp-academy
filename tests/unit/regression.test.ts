// Regressionstester för funktioner som redan fungerar i appen. De ska fånga
// om en senare ändring råkar ta sönder kompilering, inmatning, rättning,
// felförklaringar, autocomplete, mallar eller sparade framsteg.
import { describe, test, expect, vi, afterEach } from 'vitest';
import { explainDiagnostic, explainRuntime } from '../../src/compiler/explain';
import { parseDiagnostics } from '../../src/compiler/backends';
import { runCode, wrapProgram } from '../../src/compiler';
import type { RunResult } from '../../src/compiler';
import { checkRequirements, compareOutput, gradeCode } from '../../src/compiler/grading';
import { CPP_COMPLETIONS } from '../../src/editor/completions';
import { migrate, importJson, exportJson, defaultState, SCHEMA_VERSION } from '../../src/lib/store';
import { fillSlotCorrect, orderCorrect } from '../../src/learning/answers';
import { ALL_EXERCISES } from '../../src/content';

/** Svar från Compiler Explorer i det format appen läser. */
function ceRun(stdout: string, extra: Record<string, unknown> = {}) {
  return { buildResult: { code: 0, stderr: [] }, didExecute: true, code: 0, stdout: stdout ? stdout.split('\n').map((text) => ({ text })) : [], stderr: [], ...extra };
}
function ceCompileError(msg: string) {
  return { buildResult: { code: 1, stderr: [{ text: `<source>:3:5: error: ${msg}` }] }, didExecute: false, stdout: [], stderr: [] };
}
function mockFetch(handler: (url: string, body: Record<string, unknown>) => unknown) {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    calls.push({ url, body });
    const res = handler(url, body);
    if (res instanceof Error) throw res;
    if (typeof res === 'number') return new Response('', { status: res });
    return new Response(JSON.stringify(res), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }));
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('kompilering och inmatning (mockad tjänst)', () => {
  test('stdin skickas med till Compiler Explorer och outputen läses tillbaka', async () => {
    const calls = mockFetch(() => ceRun('Hej Anna'));
    const r = await runCode({ code: 'int main(){}', stdin: 'Anna\n' });
    expect(calls[0].url).toContain('godbolt.org');
    const opts = calls[0].body.options as { executeParameters: { stdin: string } };
    expect(opts.executeParameters.stdin).toBe('Anna\n');
    expect(r.phase).toBe('run');
    expect(r.stdout).toBe('Hej Anna\n');
  });

  test('om Compiler Explorer inte svarar provas Wandbox med samma stdin och save:false', async () => {
    const calls = mockFetch((url) => (url.includes('godbolt') ? 503 : { status: '0', program_output: '5\n' }));
    const r = await runCode({ code: 'int main(){}', stdin: '2 3' });
    expect(calls.map((c) => new URL(c.url).host)).toEqual(['godbolt.org', 'wandbox.org']);
    expect(calls[1].body.stdin).toBe('2 3');
    expect(calls[1].body.save).toBe(false);
    expect(r.backend).toBe('Wandbox');
    expect(r.stdout).toBe('5\n');
  });

  test('kompileringsfel, nätverksfel och tidsgräns blir olika status – inget påhittat resultat', async () => {
    mockFetch(() => ceCompileError("expected ';' before 'return'"));
    expect((await runCode({ code: 'x', stdin: '' })).phase).toBe('compile');

    vi.stubGlobal('navigator', { onLine: true });
    mockFetch(() => new TypeError('Failed to fetch'));
    const net = await runCode({ code: 'x', stdin: '' });
    expect(net.phase).toBe('service');
    expect(net.stdout).toBe('');
    expect(net.serviceMessage).toMatch(/nå kompileringstjänsten/);
    vi.stubGlobal('navigator', { onLine: false });
    expect((await runCode({ code: 'x', stdin: '' })).serviceMessage).toMatch(/offline/);

    mockFetch(() => ceRun('1\n2', { timedOut: true }));
    const slow = await runCode({ code: 'x', stdin: '' });
    expect(slow.phase).toBe('run');
    expect(slow.killed).toBe(true);
  });
});

describe('felförklaringar på svenska', () => {
  test('GCC-rader tolkas till rad, kolumn och allvarlighet', () => {
    const d = parseDiagnostics("<source>:5:12: error: 'hp' was not declared in this scope\nprog.cc:2:1: warning: unused variable 'x'");
    expect(d).toEqual([
      { line: 5, column: 12, severity: 'error', message: "'hp' was not declared in this scope" },
      { line: 2, column: 1, severity: 'warning', message: "unused variable 'x'" },
    ]);
  });
  test('vanliga fel får svensk förklaring', () => {
    const semi = explainDiagnostic({ line: 4, column: 1, severity: 'error', message: "expected ';' before 'return'" });
    expect(semi?.title).toBe('Semikolon saknas');
    const undecl = explainDiagnostic({ line: 4, column: 1, severity: 'error', message: "'hp' was not declared in this scope" });
    expect(undecl?.text).toContain('"hp" används men har inte deklarerats');
  });
  test('oändlig loop och krasch förklaras', () => {
    const base: RunResult = { phase: 'run', diagnostics: [], compilerOutput: '', stdout: '', stderr: '', exitCode: 0, killed: false, truncated: false, backend: 't', durationMs: 1 };
    expect(explainRuntime({ ...base, killed: true })).toMatch(/oändlig loop/);
    expect(explainRuntime({ ...base, exitCode: 139 })).toMatch(/segmenteringsfel/);
    expect(explainRuntime(base)).toBeNull();
  });
});

describe('rättning', () => {
  test('flera testfall: alla körs med sin egen stdin och delvis rätt räknas', async () => {
    const calls = mockFetch((_url, body) => {
      const stdin = (body.options as { executeParameters: { stdin: string } }).executeParameters.stdin;
      return ceRun(stdin === '3' ? 'Udda' : 'Udda');
    });
    const g = await gradeCode('int main(){}', [
      { stdin: '3', expected: 'Udda' },
      { stdin: '4', expected: 'Jämn' },
    ]);
    expect(calls.map((c) => (c.body.options as { executeParameters: { stdin: string } }).executeParameters.stdin)).toEqual(['3', '4']);
    expect(g.status).toBe('partial');
    expect(g.score).toBe(0.5);
    expect(g.outcomes[1].detail).toBe('Rad 1: förväntat "Jämn", fick "Udda"');
  });

  test('rätt output men stoppad av tidsgräns godkänns inte', async () => {
    mockFetch(() => ceRun('Klar', { timedOut: true }));
    const g = await gradeCode('x', [{ expected: 'Klar' }]);
    expect(g.status).toBe('wrong');
    expect(g.outcomes[0].detail).toMatch(/oändlig loop/);
  });

  test('tjänstfel och kompileringsfel får egna statusar', async () => {
    mockFetch(() => 500);
    expect((await gradeCode('x', [{ expected: '' }])).status).toBe('service');
    mockFetch(() => ceCompileError('expected'));
    expect((await gradeCode('x', [{ expected: '' }])).status).toBe('compile');
  });

  test('exakt jämförelse ignorerar avslutande blanksteg men inte blanksteg inne i raden', () => {
    expect(compareOutput({ expected: 'HP: 10' }, 'HP: 10  \n\n').passed).toBe(true);
    const r = compareOutput({ expected: 'HP: 10' }, 'HP:  10');
    expect(r.passed).toBe(false);
  });

  test('contains: raderna ska finnas i rätt ordning', () => {
    expect(compareOutput({ expected: 'Start\nSlut', mode: 'contains' }, 'Start\nmitten\nSlut').passed).toBe(true);
    const wrong = compareOutput({ expected: 'Start\nSlut', mode: 'contains' }, 'Slut\nStart');
    expect(wrong.passed).toBe(false);
    expect(wrong.detail).toBe('"Slut" finns men i fel ordning.');
  });

  test('kodkrav luras inte av kommentarer eller strängar', () => {
    const req = { pattern: '\\bwhile\\s*\\(', label: 'Använder while' };
    const fake = '// while (true) här\nint main(){ cout << "while (x)"; /* while ( */ }';
    expect(checkRequirements(fake, [req])[0].ok).toBe(false);
    expect(checkRequirements('int main(){ while (i < 3) i++; }', [req])[0].ok).toBe(true);
    const forbid = { pattern: '\\bgoto\\b', label: 'Ingen goto', forbid: true };
    expect(checkRequirements('// goto är förbjudet\nint main(){}', [forbid])[0].ok).toBe(true);
  });
});

describe('alternativa lösningar', () => {
  test('luckor: alla accepterade svar godkänns och blanksteg spelar ingen roll', () => {
    expect(fillSlotCorrect(['i < 5', 'i <= 4'], 'i<=4')).toBe(true);
    expect(fillSlotCorrect(['i < 5', 'i <= 4'], '  i   <  5 ')).toBe(true);
    expect(fillSlotCorrect(['i < 5'], 'i < 6')).toBe(false);
  });
  test('ordning: huvudordningen och alternativa ordningar godkänns, rader med samma text är utbytbara', () => {
    const ex = { lines: ['int a = 1;', 'int b = 2;', 'cout << a + b;'], alternatives: [[1, 0, 2]] };
    expect(orderCorrect(ex, [0, 1, 2])).toBe(true);
    expect(orderCorrect(ex, [1, 0, 2])).toBe(true);
    expect(orderCorrect(ex, [2, 0, 1])).toBe(false);
    const dup = { lines: ['}', 'x++;', '}'] };
    expect(orderCorrect(dup, [2, 1, 0])).toBe(true);
  });
});

describe('mallar och autocomplete', () => {
  test('kodutdrag får include, using och main; fullständiga program lämnas orörda', () => {
    const w = wrapProgram('cout << 1;');
    expect(w).toContain('#include <iostream>');
    expect(w).toContain('#include <vector>');
    expect(w).toContain('using namespace std;');
    expect(w).toContain('int main() {\n    cout << 1;\n    return 0;\n}');
    const full = '#include <iostream>\nint main() { return 0; }';
    expect(wrapProgram(full)).toBe(full);
  });
  test('autocomplete innehåller nyckelord och kodmallar', () => {
    const labels = CPP_COMPLETIONS.map((c) => c.label);
    for (const l of ['main', 'if else', 'while', 'for', 'for each', 'cout <<', 'cin >>', 'vector<>', 'struct', 'switch', 'getline', 'push_back']) {
      expect(labels).toContain(l);
    }
    expect(CPP_COMPLETIONS.find((c) => c.label === 'for')?.detail).toBe('räkneloop');
  });
});

describe('sparade framsteg', () => {
  function v2Save() {
    const s = defaultState() as unknown as Record<string, unknown>;
    // En v2-fil från innan version 2.0: saknar nyare fält.
    delete s.course;
    return {
      ...s,
      version: 2,
      xp: 1234,
      savedCode: { 'm05-e03': 'int main(){ return 0; }' },
      attempts: [{ exerciseId: 'm01-e01', topic: 'output', at: '2026-12-01T10:00:00Z', correct: true, score: 1, hints: 0, solutionShown: false }],
      workshop: [{ id: 'w1', name: 'spel.cpp', code: 'int main(){}', updatedAt: '2026-12-01' }],
    };
  }
  test('migrering behåller XP, försök, sparad kod och egna filer', () => {
    const m = migrate(v2Save());
    expect(m.version).toBe(SCHEMA_VERSION);
    expect(m.xp).toBe(1234);
    expect(m.savedCode['m05-e03']).toBe('int main(){ return 0; }');
    expect(m.attempts).toHaveLength(1);
    expect(m.workshop[0].name).toBe('spel.cpp');
    expect(m.course.done).toEqual({});
    expect(m.course.checks).toEqual({});
    expect(typeof m.course.startedAt).toBe('string');
  });
  test('export och import ger tillbaka samma framsteg', () => {
    const back = importJson(exportJson());
    expect(back.version).toBe(SCHEMA_VERSION);
    expect(importJson(JSON.stringify({ app: 'codequest-cpp-academy', state: v2Save() })).xp).toBe(1234);
    expect(() => importJson('{"foo":1}')).toThrow(/CodeQuest-säkerhetskopia/);
  });
});

describe('innehåll som ska finnas kvar', () => {
  type Ex = (typeof ALL_EXERCISES)[number];
  const code = (e: Ex) => ('solution' in e ? (e.solution ?? '') : '') + ('code' in e ? (e.code ?? '') : '');
  const tests = (e: Ex) => ('tests' in e ? (e.tests ?? []) : []);
  test('uppgifter med cin, flera testfall, standardbiblioteket och vector finns', () => {
    const tested = ALL_EXERCISES.filter((e) => tests(e).length > 1);
    expect(tested.length).toBeGreaterThan(50);
    expect(tested.some((e) => tests(e).some((t) => (t.stdin ?? '') !== ''))).toBe(true);
    expect(ALL_EXERCISES.filter((e) => /\bcin\s*>>/.test(code(e))).length).toBeGreaterThan(30);
    expect(ALL_EXERCISES.filter((e) => /vector</.test(code(e))).length).toBeGreaterThan(10);
    expect(ALL_EXERCISES.some((e) => /#include <(cmath|algorithm|string)>/.test(code(e)))).toBe(true);
  });
  test('alternativa lösningar och loopvisualiseringar finns', () => {
    expect(ALL_EXERCISES.some((e) => e.kind === 'order' && (e.alternatives?.length ?? 0) > 0)).toBe(true);
    expect(ALL_EXERCISES.some((e) => e.kind === 'fill' && e.answers.some((a) => a.length > 1))).toBe(true);
    const loopViz = ALL_EXERCISES.filter((e) => e.kind === 'visualize' && (e.topic === 'while' || e.topic === 'for'));
    expect(loopViz.length).toBeGreaterThan(1);
  });
});
