import { describe, expect, test } from 'vitest';
import { DEBUG_CASES } from '../../src/content/debugging';
import { debugStats, nextCase, openHelp } from '../../src/learning/debugging';
import { defaultState, type WorkshopFile } from '../../src/lib/store';
import { claudeText } from '../../src/studio/claudeText';
import type { RunResult } from '../../src/compiler/types';

describe('felsökningsträningen', () => {
  test('hjälpen öppnas senare ju fler man har löst själv, men stängs aldrig för gott', () => {
    expect(openHelp(0, 0)).toBe(5);
    expect(openHelp(2, 0)).toBe(3);
    expect(openHelp(5, 0)).toBe(2);
    for (const own of [0, 2, 5, 9]) expect(openHelp(own, 2)).toBe(5);
  });
  test('lösta med mycket hjälp räknas som lösta men inte som egna', () => {
    const s = defaultState();
    const [a, b] = DEBUG_CASES.filter((c) => c.kind === 'syntax');
    s.debug[a.id] = { tries: 1, solved: true, help: 2, explained: true, at: '' };
    s.debug[b.id] = { tries: 3, solved: true, help: 5, explained: false, at: '' };
    expect(debugStats(s).syntax).toMatchObject({ solved: 2, own: 1 });
  });
  test('nästa uppgift är olöst, och avancerade kommer sist', () => {
    const s = defaultState();
    expect(nextCase(s)?.id).toBe(DEBUG_CASES[0].id);
    for (const c of DEBUG_CASES.filter((x) => !x.advanced)) s.debug[c.id] = { tries: 1, solved: true, help: 0, explained: true, at: '' };
    expect(nextCase(s)?.advanced).toBe(true);
    for (const c of DEBUG_CASES) s.debug[c.id] = { tries: 1, solved: true, help: 0, explained: true, at: '' };
    expect(nextCase(s)).toBeUndefined();
  });
});

describe('text till Claude Code', () => {
  const p: WorkshopFile = { id: 'a', name: 'Spel', code: 'int main(){}', stdin: '', updatedAt: '', files: [{ name: 'Enemy.h', code: 'struct E{};' }], plan: 'min plan' };
  const o = { change: 'Lägg till en dryck', result: null, tests: [], includePlan: true, learn: true };
  test('innehåller filer, önskemål och plan, och påstår inte att koden är körd', () => {
    const t = claudeText(p, o);
    for (const x of ['### main.cpp', '### Enemy.h', 'Lägg till en dryck', 'min plan', 'ledtrådar', 'inte körd']) expect(t).toContain(x);
    expect(claudeText(p, { ...o, includePlan: false })).not.toContain('min plan');
  });
  test('kompileringsfel och underkända tester följer med', () => {
    const r: RunResult = { phase: 'compile', diagnostics: [{ line: 1, column: 1, severity: 'error', message: "expected ';'" }], compilerOutput: "main.cpp:1:1: error: expected ';'", stdout: '', stderr: '', exitCode: null, killed: false, truncated: false, backend: 'X', durationMs: 1 };
    const t = claudeText(p, { ...o, result: r, tests: [{ name: 'T1', stdin: '1', expected: '2', actual: '3', passed: false }] });
    expect(t).toContain("expected ';'");
    expect(t).toContain('UNDERKÄNT: T1');
  });
});
