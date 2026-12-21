// Varje mall i kodgeneratorn: alla tre nivåer kompileras och körs mot mallens testfall, med
// standardvärden och med flera slumpade (men återupprepbara) parametrar.
import { afterAll, describe, expect, test } from 'vitest';
import { compareOutput } from '../../src/compiler/grading';
import { alternatives } from '../../src/intel/alternatives';
import { clampParams, defaults, TEMPLATES, type GenMode } from '../../src/intel/generator';
import { rng } from '../../src/lib/random';
import { MODULES } from '../../src/content';
import { cleanup, runLocal } from './harness';

afterAll(cleanup);

describe('kodgeneratorn', () => {
  for (const t of TEMPLATES)
    for (const mode of ['A', 'B', 'C'] as GenMode[])
      test.concurrent(`${t.id} ${mode}`, async () => {
        const r = rng(t.id.length * 31 + mode.charCodeAt(0));
        const sets = [defaults(t), ...(t.params.length ? [1, 2].map(() => clampParams(t, Object.fromEntries(t.params.map((p) => [p.key, r.int(p.min, Math.min(p.max, p.min + 80))])))) : [])];
        for (const p of sets) {
          const code = t.code[mode](p);
          for (const x of t.tests(p)) {
            const run = await runLocal(code, x.stdin);
            expect(run.compileErrors, JSON.stringify(p)).toBe('');
            expect(run.timedOut).toBe(false);
            const c = compareOutput({ name: x.name, stdin: x.stdin, expected: x.expected, mode: 'exact' }, run.stdout);
            expect(c.passed, `${x.name} ${JSON.stringify(p)}\n${run.stdout}`).toBe(true);
          }
        }
      });
});

describe('alternativa lösningar ger samma resultat', () => {
  const list = MODULES.flatMap((m) => m.exercises).flatMap((e) => (e.kind === 'write' || e.kind === 'fix' ? [{ id: e.id, code: e.solution, stdin: e.tests[0]?.stdin ?? '' }] : []));
  const cases = list.flatMap((x) => alternatives(x.code).map((a) => ({ ...x, a })));
  test('det finns tillräckligt många fall', () => expect(cases.length).toBeGreaterThan(20));
  for (const c of cases.filter((_, i) => i % Math.ceil(cases.length / 40) === 0))
    test.concurrent(`${c.id}: ${c.a.title}`, async () => {
      const [x, y] = await Promise.all([runLocal(c.code, c.stdin), runLocal(c.a.code, c.stdin)]);
      expect(y.compileErrors).toBe('');
      expect(y.stdout).toBe(x.stdout);
    });
});
