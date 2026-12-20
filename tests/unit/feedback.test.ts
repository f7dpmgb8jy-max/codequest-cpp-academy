import { describe, test, expect } from 'vitest';
import type { GradeResult, TestOutcome } from '../../src/compiler/grading';
import type { RunResult } from '../../src/compiler/types';
import { classifyGrade, classifyAnswer, FEEDBACK_TEXT, helpLabel, similarExercise, conceptLink } from '../../src/learning/feedback';
import { GENERATORS } from '../../src/content/generators';
import { ALL_EXERCISES } from '../../src/content';
import { resolveExercise } from '../../src/learning/session';

const run = (extra: Partial<RunResult> = {}): RunResult => ({ phase: 'run', diagnostics: [], compilerOutput: '', stdout: '', stderr: '', exitCode: 0, killed: false, truncated: false, backend: 'test', durationMs: 1, ...extra });
const outcome = (expected: string, actual: string, passed: boolean, r: Partial<RunResult> = {}): TestOutcome => ({ test: { expected }, actual, passed, detail: '', run: run(r) });
const grade = (status: GradeResult['status'], outcomes: TestOutcome[], reqOk = true): GradeResult => ({
  status,
  outcomes,
  requirements: [{ req: { pattern: 'x', label: 'x' }, ok: reqOk }],
  score: 0,
  firstRun: outcomes[0]?.run ?? run({ phase: status === 'compile' ? 'compile' : status === 'service' ? 'service' : 'run' }),
});

describe('återkoppling', () => {
  test('kompileringsfel är syntaxfel och tjänstfel är eget', () => {
    expect(classifyGrade(grade('compile', []))).toBe('syntax');
    expect(classifyGrade(grade('service', []))).toBe('tjanst');
  });
  test('alla tester fel men koden kör → logikfel', () => {
    expect(classifyGrade(grade('wrong', [outcome('5', '4', false), outcome('7', '6', false)]))).toBe('logik');
  });
  test('output som bara skiljer i blanksteg eller versaler → format', () => {
    expect(classifyGrade(grade('wrong', [outcome('HP: 5', 'hp:5', false), outcome('Klar', 'klar ', false)]))).toBe('format');
  });
  test('oändlig loop som stoppades → tidsgräns', () => {
    expect(classifyGrade(grade('wrong', [outcome('1', '1\n1\n1', false, { killed: true })]))).toBe('tidsgrans');
  });
  test('tester rätt men kodkrav saknas → koncept', () => {
    expect(classifyGrade(grade('partial', [outcome('1', '1', true)], false))).toBe('koncept');
  });
  test('några tester rätt → delvis; alla rätt → rätt', () => {
    expect(classifyGrade(grade('partial', [outcome('1', '1', true), outcome('2', '3', false)]))).toBe('delvis');
    expect(classifyGrade(grade('passed', [outcome('1', '1', true)]))).toBe('ratt');
  });
  test('förutsägelse: format eller fel svar', () => {
    expect(classifyAnswer('Hej Anna', 'hej  anna')).toBe('format');
    expect(classifyAnswer('Hej Anna', 'Hej Bo')).toBe('lasfel');
  });
  test('varje kategori har titel och förklaring', () => {
    for (const v of Object.values(FEEDBACK_TEXT)) {
      expect(v.title.length).toBeGreaterThan(3);
      expect(v.why.length).toBeGreaterThan(20);
    }
  });
  test('hjälpnivå', () => {
    expect(helpLabel(0, false)).toBe('Självständigt');
    expect(helpLabel(2, false)).toBe('Med ledtrådar');
    expect(helpLabel(2, true)).toBe('Med lösning');
  });
  test('liknande uppgift: samma generator med nya värden', () => {
    const g = GENERATORS[3];
    const ex = g.make(55);
    const id = similarExercise(ex, 99)!;
    expect(id.split('~')[0]).toBe(g.id);
    expect(id).not.toBe(ex.id);
  });
  test('liknande uppgift för en vanlig övning: samma ämne, annan övning', () => {
    const ex = ALL_EXERCISES.find((e) => e.topic === 'while' && e.kind === 'write')!;
    const id = similarExercise(ex, 3)!;
    expect(id).not.toBe(ex.id);
    const sim = resolveExercise(id)!;
    expect(sim.topic === 'while' || sim.also?.includes('while')).toBe(true);
  });
  test('begreppslänk pekar på ämnets första lektion', () => {
    expect(conceptLink('while')?.href).toMatch(/^\/lektion\//);
  });
});
