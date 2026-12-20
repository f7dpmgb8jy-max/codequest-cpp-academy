// Rättning av koduppgifter: kör koden mot testfall och jämför output.
// Kodkontroller (t.ex. "använder while") är enkla textmönster, inte en analys av
// programmets logik – det framgår också i gränssnittet.
import type { CodeRequirement, TestCase } from '../content/types';
import type { RunResult } from './types';
import { runCode } from './index';

export function normalizeOutput(s: string): string {
  return s
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''))
    .join('\n')
    .replace(/\n+$/, '')
    .replace(/^\n+/, '');
}

export interface TestOutcome {
  test: TestCase;
  passed: boolean;
  actual: string;
  detail: string;
  run: RunResult;
}

export function compareOutput(test: TestCase, actual: string): { passed: boolean; detail: string } {
  const out = normalizeOutput(actual);
  const exp = normalizeOutput(test.expected);
  if ((test.mode ?? 'exact') === 'exact') {
    if (out === exp) return { passed: true, detail: '' };
    const a = out.split('\n');
    const e = exp.split('\n');
    for (let i = 0; i < Math.max(a.length, e.length); i++) {
      if (a[i] !== e[i]) {
        if (a[i] === undefined) return { passed: false, detail: `Rad ${i + 1} saknas. Förväntat: "${e[i]}"` };
        if (e[i] === undefined) return { passed: false, detail: `Extra rad ${i + 1}: "${a[i]}"` };
        if (a[i].trim() === e[i].trim()) return { passed: false, detail: `Rad ${i + 1}: blanksteg skiljer sig. Förväntat "${e[i]}", fick "${a[i]}"` };
        return { passed: false, detail: `Rad ${i + 1}: förväntat "${e[i]}", fick "${a[i]}"` };
      }
    }
    return { passed: false, detail: 'Outputen skiljer sig.' };
  }
  // contains: varje förväntad rad ska finnas i ordning
  let pos = 0;
  for (const line of exp.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const idx = out.indexOf(line, pos);
    if (idx === -1) {
      const anywhere = out.indexOf(line) !== -1;
      return { passed: false, detail: anywhere ? `"${line}" finns men i fel ordning.` : `Hittade inte "${line}" i outputen.` };
    }
    pos = idx + line.length;
  }
  return { passed: true, detail: '' };
}

/** Tar bort kommentarer och sträng-/teckenliteraler så att kodkontroller inte luras av text. */
export function stripForChecks(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ')
    .replace(/"(?:\\.|[^"\\\n])*"/g, '""')
    .replace(/'(?:\\.|[^'\\\n])'/g, "''");
}

export function checkRequirements(code: string, reqs: CodeRequirement[] = []): { req: CodeRequirement; ok: boolean }[] {
  const clean = stripForChecks(code);
  return reqs.map((req) => {
    const found = new RegExp(req.pattern, 'm').test(clean);
    return { req, ok: req.forbid ? !found : found };
  });
}

export type GradeStatus = 'service' | 'compile' | 'wrong' | 'partial' | 'passed';

export interface GradeResult {
  status: GradeStatus;
  outcomes: TestOutcome[];
  requirements: { req: CodeRequirement; ok: boolean }[];
  score: number; // 0..1
  firstRun: RunResult | null;
}

export async function gradeCode(code: string, tests: TestCase[], reqs?: CodeRequirement[]): Promise<GradeResult> {
  const requirements = checkRequirements(code, reqs);
  const outcomes: TestOutcome[] = [];
  let firstRun: RunResult | null = null;
  for (const test of tests) {
    const run = await runCode({ code, stdin: test.stdin ?? '' });
    if (!firstRun) firstRun = run;
    if (run.phase === 'service') return { status: 'service', outcomes, requirements, score: 0, firstRun: run };
    if (run.phase === 'compile') return { status: 'compile', outcomes, requirements, score: 0, firstRun: run };
    let { passed, detail } = compareOutput(test, run.stdout);
    if (passed && run.killed) {
      passed = false;
      detail = 'Programmet stoppades (tidsgräns) – troligen en oändlig loop.';
    }
    outcomes.push({ test, passed, actual: run.stdout, detail, run });
  }
  const passedCount = outcomes.filter((o) => o.passed).length;
  const reqOk = requirements.every((r) => r.ok);
  const testScore = tests.length ? passedCount / tests.length : 1;
  const score = reqOk ? testScore : testScore * 0.5;
  let status: GradeStatus;
  if (passedCount === tests.length && reqOk) status = 'passed';
  else if (passedCount === 0) status = 'wrong';
  else status = 'partial';
  if (passedCount === tests.length && !reqOk) status = 'partial';
  return { status, outcomes, requirements, score, firstRun };
}

export const GRADE_TEXT: Record<GradeStatus, string> = {
  service: 'Kunde inte köra koden',
  compile: 'Koden kompilerar inte',
  wrong: 'Koden kompilerar men ger fel resultat',
  partial: 'Delvis rätt',
  passed: 'Alla testfall godkända',
};
